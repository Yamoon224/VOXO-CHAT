// RBAC des connecteurs de données - fonctions pures, refus par défaut.
//
// accessPolicy = { resources: { <resource>: { roles: { <role>: {
//   columns: '*' | ['col', ...],        // colonnes lisibles ET filtrables
//   rowFilter: { column, claim }        // filtre de ligne forcé (ex. customer_id = sub)
// } } } } }
//
// Mode ouvert (défaut) : une politique sans règle (ou avec default:'open') laisse tout rôle lire
// toutes les tables et colonnes du schéma, hors colonnes sensibles (mots de passe, jetons...).
// Les restrictions s'ajoutent ensuite : une ressource listée suit ses règles (rôle absent = refusé).
// default:'closed' rétablit le refus par défaut : rien n'est lisible hors des couples listés.
// Toute colonne doit en plus exister dans le schéma introspecté.

const OPERATORS = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'contains', 'in'];
const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 20;
const MAX_FILTERS = 8;
const MAX_IN_VALUES = 50;

class AccessError extends Error {
  constructor(code) { super(code); this.code = code; }
}

function schemaColumns(schema, resource) {
  return (schema?.resources?.[resource]?.columns || []).map(column => column.name);
}

const SENSITIVE_COLUMN = /(^|_)(password|passwd|pwd|secret|token|api_?key|private_?key|salt|otp|remember_token|credentials?)(_|$)/i;

/** Politique ouverte par défaut : explicite, ou aucune ressource configurée. */
function isOpen(policy) {
  if (policy?.default === 'closed') return false;
  return policy?.default === 'open' || Object.keys(policy?.resources || {}).length === 0;
}

function claimValue(identity, claim) {
  const value = claim === 'sub' ? identity.sub : identity.claims?.[claim];
  return (typeof value === 'string' || typeof value === 'number') && value !== '' ? value : null;
}

/** Droits effectifs pour (ressource, identité) ; null si accès refusé. */
function resolveAccess(policy, schema, resource, identity) {
  const real = schemaColumns(schema, resource);
  if (!real.length) return null;
  // Périmètre d'un agent (restrictConnector) : prioritaire, y compris en mode ouvert.
  const scope = policy?._agent;
  if (scope?.resources && !scope.resources.includes(resource)) return null;
  const def = policy?.resources?.[resource];
  if (!def) {
    if (!isOpen(policy)) return null;
    const columns = real.filter(column => !SENSITIVE_COLUMN.test(column) && !scope?.hidden?.includes(column));
    return columns.length ? { columns, forcedFilters: [] } : null;
  }
  const entry = def.roles?.[identity.role];
  if (!entry) return null;

  const columns = entry.columns === '*' ? real : (Array.isArray(entry.columns) ? entry.columns.filter(c => real.includes(c)) : []);
  if (!columns.length) return null;

  const forcedFilters = [];
  if (entry.rowFilter) {
    const { column, claim } = entry.rowFilter;
    const value = claimValue(identity, claim);
    // Fail closed : filtre de ligne sans valeur d'identité = pas d'accès du tout.
    if (!real.includes(column) || value === null) return null;
    forcedFilters.push({ column, op: 'eq', value });
  }
  return { columns, forcedFilters };
}

/** Catalogue visible par ce rôle : { resource: [columns] } pour un connecteur. */
function accessibleCatalog(connector, identity) {
  const catalog = {};
  const names = isOpen(connector.accessPolicy)
    ? [...new Set([...Object.keys(connector.schemaCache?.resources || {}), ...Object.keys(connector.accessPolicy?.resources || {})])]
    : Object.keys(connector.accessPolicy?.resources || {});
  for (const resource of names) {
    const access = resolveAccess(connector.accessPolicy, connector.schemaCache, resource, identity);
    if (access) catalog[resource] = access.columns;
  }
  return catalog;
}

function asScalar(value) {
  if (typeof value === 'string' && value.length <= 500) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'boolean') return value;
  throw new AccessError('invalid_filter_value');
}

/**
 * Valide une requête demandée par le LLM contre les droits. Retourne une
 * requête normalisée où les filtres forcés sont ajoutés (et non contournables).
 */
function buildQuery(connector, identity, request = {}) {
  const resource = String(request.resource || '');
  const access = resolveAccess(connector.accessPolicy, connector.schemaCache, resource, identity);
  // Même erreur pour « n'existe pas » et « interdit » : pas d'oracle d'existence.
  if (!access) throw new AccessError('not_available');

  const allowed = new Set(access.columns);
  const select = Array.isArray(request.select) && request.select.length ? request.select.map(String) : access.columns;
  if (select.length > 30 || select.some(column => !allowed.has(column))) throw new AccessError('column_not_available');

  const filters = [];
  const rawFilters = Array.isArray(request.filters) ? request.filters : [];
  if (rawFilters.length > MAX_FILTERS) throw new AccessError('too_many_filters');
  for (const filter of rawFilters) {
    if (!filter || !allowed.has(filter.column)) throw new AccessError('column_not_available');
    if (!OPERATORS.includes(filter.op)) throw new AccessError('invalid_operator');
    if (filter.op === 'in') {
      if (!Array.isArray(filter.value) || !filter.value.length || filter.value.length > MAX_IN_VALUES) throw new AccessError('invalid_filter_value');
      filters.push({ column: filter.column, op: 'in', value: filter.value.map(asScalar) });
    } else {
      filters.push({ column: filter.column, op: filter.op, value: asScalar(filter.value) });
    }
  }
  filters.push(...access.forcedFilters);

  let orderBy = null;
  if (request.order_by?.column) {
    if (!allowed.has(request.order_by.column)) throw new AccessError('column_not_available');
    orderBy = { column: request.order_by.column, direction: request.order_by.direction === 'desc' ? 'desc' : 'asc' };
  }

  const limit = Math.min(Math.max(parseInt(request.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  return { resource, select, filters, orderBy, limit };
}

const METRIC_FUNCTIONS = ['count', 'sum', 'avg', 'min', 'max'];
const BUCKETS = ['day', 'month', 'year'];
const ALIAS = /^[a-z][a-z0-9_]{0,30}$/;
const SQL_TYPES = new Set(['postgres', 'mysql']);
const SQL_NUMERIC = /^(smallint|integer|int|int2|int4|int8|bigint|tinyint|mediumint|decimal|numeric|real|double|double precision|float|float4|float8|money)$/i;
const MAX_GROUPS = 50;

/**
 * Agrégation demandée par le LLM (regroupement + métriques). Mêmes garde-fous que
 * buildQuery : colonnes issues des droits du rôle (donc agent/restrictions inclus),
 * filtres forcés (rowFilter) ajoutés, refus par défaut. Le LLM ne fournit jamais de SQL.
 */
function buildAggregate(connector, identity, request = {}) {
  const resource = String(request.resource || '');
  const access = resolveAccess(connector.accessPolicy, connector.schemaCache, resource, identity);
  if (!access) throw new AccessError('not_available');
  const allowed = new Set(access.columns);
  const typeOf = name => (connector.schemaCache?.resources?.[resource]?.columns || []).find(column => column.name === name)?.type;

  const rawGroups = Array.isArray(request.group_by) ? request.group_by : (request.group_by ? [request.group_by] : []);
  if (rawGroups.length > 2) throw new AccessError('too_many_groups');
  const groupBy = rawGroups.map(item => {
    const column = typeof item === 'string' ? item : item?.column;
    const bucket = typeof item === 'object' ? item?.bucket : undefined;
    if (!allowed.has(column)) throw new AccessError('column_not_available');
    if (bucket !== undefined && !BUCKETS.includes(bucket)) throw new AccessError('invalid_bucket');
    return { column, bucket: bucket || null };
  });

  const rawMetrics = Array.isArray(request.metrics) && request.metrics.length ? request.metrics : [{ fn: 'count' }];
  if (rawMetrics.length > 5) throw new AccessError('too_many_metrics');
  const aliases = new Set(groupBy.map(group => group.column));
  const metrics = rawMetrics.map(metric => {
    if (!metric || !METRIC_FUNCTIONS.includes(metric.fn)) throw new AccessError('invalid_metric');
    const column = metric.column === undefined || metric.column === null || metric.column === '' ? null : String(metric.column);
    if (metric.fn !== 'count' && !column) throw new AccessError('invalid_metric');
    if (column && !allowed.has(column)) throw new AccessError('column_not_available');
    if ((metric.fn === 'sum' || metric.fn === 'avg') && column && SQL_TYPES.has(connector.type) && !SQL_NUMERIC.test(String(typeOf(column) || ''))) {
      throw new AccessError('metric_not_numeric');
    }
    const alias = metric.as ? String(metric.as) : [metric.fn, column].filter(Boolean).join('_').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 31);
    if (!ALIAS.test(alias) || aliases.has(alias)) throw new AccessError('invalid_metric');
    aliases.add(alias);
    return { fn: metric.fn, column, alias };
  });

  const { filters } = buildQuery(connector, identity, { resource, select: [[...allowed][0]], filters: request.filters, limit: 1 });
  let orderBy = null;
  if (request.order_by?.column) {
    if (!aliases.has(request.order_by.column)) throw new AccessError('column_not_available');
    orderBy = { key: request.order_by.column, direction: request.order_by.direction === 'asc' ? 'asc' : 'desc' };
  }
  const limit = Math.min(Math.max(parseInt(request.limit, 10) || DEFAULT_LIMIT, 1), MAX_GROUPS);
  return { resource, filters, groupBy, metrics, orderBy, limit };
}

/** Validation d'une politique saisie par le propriétaire (dashboard/API). */
function validatePolicy(policy, schema) {
  if (!policy || typeof policy !== 'object' || typeof policy.resources !== 'object') throw new AccessError('invalid_policy');
  if (policy.default !== undefined && !['open', 'closed'].includes(policy.default)) throw new AccessError('invalid_policy');
  const rolePattern = /^[a-z][a-z0-9_-]{0,31}$/;
  for (const [resource, def] of Object.entries(policy.resources)) {
    const real = schemaColumns(schema, resource);
    if (!real.length) throw new AccessError(`unknown_resource:${resource}`);
    for (const [role, rule] of Object.entries(def?.roles || {})) {
      if (!rolePattern.test(role)) throw new AccessError(`invalid_role:${role}`);
      if (rule.columns !== '*' && !(Array.isArray(rule.columns) && rule.columns.every(c => real.includes(c)))) {
        throw new AccessError(`unknown_column:${resource}`);
      }
      if (rule.rowFilter && !(real.includes(rule.rowFilter.column) && /^[a-zA-Z_][a-zA-Z0-9_]{0,31}$/.test(rule.rowFilter.claim || ''))) {
        throw new AccessError(`invalid_row_filter:${resource}`);
      }
    }
  }
  return policy;
}

/**
 * Copie du connecteur dont la politique est RÉDUITE par les restrictions d'un
 * agent : jamais élargie. Ressources hors liste et colonnes masquées disparaissent
 * du catalogue comme des requêtes (même réponse « not_available »).
 */
function restrictConnector(connector, restrictions = {}) {
  const allowedResources = restrictions.resources?.[connector.id];
  const hidden = new Set(restrictions.hiddenColumns || []);
  if (!Array.isArray(allowedResources) && hidden.size === 0) return connector;
  const resources = {};
  for (const [resource, def] of Object.entries(connector.accessPolicy?.resources || {})) {
    if (Array.isArray(allowedResources) && !allowedResources.includes(resource)) continue;
    const real = schemaColumns(connector.schemaCache, resource);
    const roles = {};
    for (const [role, rule] of Object.entries(def?.roles || {})) {
      const base = rule.columns === '*' ? real : (Array.isArray(rule.columns) ? rule.columns : []);
      roles[role] = { ...rule, columns: base.filter(column => !hidden.has(column)) };
    }
    resources[resource] = { ...def, roles };
  }
  const scope = { resources: Array.isArray(allowedResources) ? allowedResources : null, hidden: [...hidden] };
  return Object.create(connector, { accessPolicy: { value: { ...connector.accessPolicy, resources, _agent: scope }, enumerable: true } });
}

module.exports = { isOpen, AccessError, restrictConnector, buildAggregate, MAX_GROUPS, METRIC_FUNCTIONS, BUCKETS, OPERATORS, MAX_LIMIT, resolveAccess, accessibleCatalog, buildQuery, validatePolicy };
