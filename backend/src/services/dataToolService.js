// Outils de données exposés au LLM : `data_list_sources` et `data_query`.
// Le LLM ne fournit que des noms de source/ressource/colonnes et des filtres ;
// l'identité (rôle, sub) vient exclusivement de la conversation vérifiée et
// chaque requête repasse par accessPolicy.buildQuery (refus par défaut).
const config = require('../config/config');
const dataConnectorService = require('./dataConnectorService');
const adapters = require('./dataAccess');
const { aggregateRows } = require('./dataAccess/memoryQuery');
const accessPolicy = require('./dataAccess/accessPolicy');

const TOOL_LIST = 'data_list_sources';
const TOOL_QUERY = 'data_query';
const TOOL_AGGREGATE = 'data_aggregate';
const SCAN_CAP = 1000;
const CATALOG_CHARS = 1500;

function visibleConnectors(connectors, identity) {
  return connectors
    .map(connector => ({ connector, catalog: accessPolicy.accessibleCatalog(connector, identity) }))
    .filter(entry => Object.keys(entry.catalog).length > 0);
}

function describeCatalog(entries) {
  const text = entries.map(({ connector, catalog }) => (
    `${connector.name}${connector.description ? ` (${connector.description})` : ''}: ${Object.entries(catalog).map(([r, cols]) => `${r}[${cols.join(', ')}]`).join('; ')}`
  )).join('\n');
  return text.length > CATALOG_CHARS ? `${text.slice(0, CATALOG_CHARS)}…` : text;
}

/** Définitions d'outils (format function calling) pour cette identité ; null si rien n'est accessible. */
// `connectorIds` : sources de l'agent courant ; undefined = toutes (sans agent).
async function scopedConnectors(tenantId, connectorIds, restrictions) {
  const connectors = await dataConnectorService.listActiveByTenant(tenantId);
  const scoped = Array.isArray(connectorIds) ? connectors.filter(connector => connectorIds.includes(connector.id)) : connectors;
  return restrictions ? scoped.map(connector => accessPolicy.restrictConnector(connector, restrictions)) : scoped;
}

async function buildTools(tenantId, identity, connectorIds, restrictions) {
  const entries = visibleConnectors(await scopedConnectors(tenantId, connectorIds, restrictions), identity);
  if (!entries.length) return null;
  return [
    { type: 'function', function: {
      name: TOOL_LIST,
      description: "Liste les sources de données, tables et colonnes que tu peux interroger pour cet utilisateur.",
      parameters: { type: 'object', properties: {}, required: [] },
    } },
    { type: 'function', function: {
      name: TOOL_QUERY,
      description: `Lit des données dans une source (lecture seule, 50 lignes max). Sources disponibles :\n${describeCatalog(entries)}`,
      parameters: {
        type: 'object',
        properties: {
          source: { type: 'string', description: 'Nom de la source' },
          resource: { type: 'string', description: 'Table / feuille / base à lire' },
          select: { type: 'array', items: { type: 'string' }, description: 'Colonnes à retourner (toutes les colonnes autorisées si omis)' },
          filters: {
            type: 'array',
            description: 'Conditions combinées par ET',
            items: {
              type: 'object',
              properties: {
                column: { type: 'string' },
                op: { type: 'string', enum: accessPolicy.OPERATORS },
                value: { description: 'Valeur (tableau pour op=in)' },
              },
              required: ['column', 'op', 'value'],
            },
          },
          order_by: { type: 'object', properties: { column: { type: 'string' }, direction: { type: 'string', enum: ['asc', 'desc'] } }, required: ['column'] },
          limit: { type: 'integer', description: 'Nombre de lignes (défaut 20, max 50)' },
        },
        required: ['source', 'resource'],
      },
    } },
    { type: 'function', function: {
      name: TOOL_AGGREGATE,
      description: "Calcule des totaux, moyennes, minima, maxima ou comptages, éventuellement regroupés par colonne (ou par jour/mois/année pour une date). "
        + "À utiliser pour toute analyse chiffrée ou avant un graphique : le calcul est exact, contrairement à une somme faite à partir de lignes lues. "
        + `Mêmes sources que data_query. Si le résultat indique truncated=true, dis à l'utilisateur que le calcul porte sur un extrait.`,
      parameters: {
        type: 'object',
        properties: {
          source: { type: 'string', description: 'Nom de la source' },
          resource: { type: 'string', description: 'Table / feuille / base' },
          group_by: {
            type: 'array', maxItems: 2,
            description: 'Colonnes de regroupement ; un objet {column, bucket: day|month|year} regroupe une date par période',
            items: { anyOf: [{ type: 'string' }, { type: 'object', properties: { column: { type: 'string' }, bucket: { type: 'string', enum: accessPolicy.BUCKETS } }, required: ['column'] }] },
          },
          metrics: {
            type: 'array', maxItems: 5,
            description: 'Calculs (count par défaut)',
            items: { type: 'object', properties: {
              fn: { type: 'string', enum: accessPolicy.METRIC_FUNCTIONS },
              column: { type: 'string', description: 'Colonne (facultative pour count)' },
              as: { type: 'string', description: 'Nom du résultat (a-z, 0-9, _)' },
            }, required: ['fn'] },
          },
          filters: { type: 'array', description: 'Conditions combinées par ET', items: { type: 'object', properties: { column: { type: 'string' }, op: { type: 'string', enum: accessPolicy.OPERATORS }, value: {} }, required: ['column', 'op', 'value'] } },
          order_by: { type: 'object', description: 'Tri sur une colonne de regroupement ou un nom de métrique', properties: { column: { type: 'string' }, direction: { type: 'string', enum: ['asc', 'desc'] } }, required: ['column'] },
          limit: { type: 'integer', description: `Nombre de groupes (défaut 20, max ${accessPolicy.MAX_GROUPS})` },
        },
        required: ['source', 'resource'],
      },
    } },
  ];
}

async function runAggregate(connector, identity, args, restrictions) {
  const query = accessPolicy.buildAggregate(connector, identity, args);
  if (restrictions?.maxRows) query.limit = Math.min(query.limit, restrictions.maxRows);
  const adapter = adapters.get(connector.type);
  const credentials = dataConnectorService.decryptCredentials(connector);
  let rows;
  let truncated = false;
  if (typeof adapter.aggregate === 'function') {
    rows = (await adapter.aggregate(connector, credentials, query)).map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, query.metrics.some(m => m.alias === key) && value !== null && Number.isFinite(Number(value)) ? Number(value) : value])));
  } else {
    // Sources sans moteur d'agrégation : calcul sur un extrait borné, signalé comme tel.
    const cap = Math.min(adapter.SCAN_CAP || SCAN_CAP, SCAN_CAP);
    const columns = [...new Set([...query.groupBy.map(g => g.column), ...query.metrics.map(m => m.column).filter(Boolean)])];
    const select = columns.length ? columns : [connector.schemaCache.resources[query.resource].columns[0].name]; // count(*) sans colonne
    const scanned = await adapter.query(connector, credentials, { resource: query.resource, select, filters: query.filters, orderBy: null, limit: cap });
    truncated = scanned.length >= cap;
    rows = aggregateRows(scanned, query);
  }
  console.info('data_tool_aggregate', { tenantId: connector.tenantId, role: identity.role, source: connector.name, resource: query.resource, groups: rows.length, metrics: query.metrics.map(m => m.fn), truncated });
  return { success: true, ...fit(rows), ...(truncated ? { truncated: true } : {}) };
}

function fit(rows) {
  const limit = config.agentAction.maxToolResultChars;
  const kept = [];
  let size = 2;
  for (const row of rows) {
    size += JSON.stringify(row).length + 1;
    if (size > limit) break;
    kept.push(row);
  }
  return { rows: kept, rowCount: kept.length, truncated: kept.length < rows.length };
}

async function execute({ tenantId, identity, name, args = {}, connectorIds, restrictions }) {
  // Même périmètre qu'à l'exposition des outils : une source hors agent = « inconnue ».
  const connectors = await scopedConnectors(tenantId, connectorIds, restrictions);
  if (name === TOOL_LIST) {
    return { success: true, sources: visibleConnectors(connectors, identity).map(({ connector, catalog }) => ({ source: connector.name, description: connector.description, resources: catalog })) };
  }
  const connector = connectors.find(item => item.name === args.source);
  try {
    // Source inconnue et source interdite : même réponse.
    if (!connector) throw new accessPolicy.AccessError('not_available');
    if (name === TOOL_AGGREGATE) return await runAggregate(connector, identity, args, restrictions);
    const query = accessPolicy.buildQuery(connector, identity, args);
    if (restrictions?.maxRows) query.limit = Math.min(query.limit, restrictions.maxRows);
    const rows = await adapters.get(connector.type).query(connector, dataConnectorService.decryptCredentials(connector), query);
    console.info('data_tool_query', {
      tenantId, role: identity.role, source: connector.name, resource: query.resource,
      columns: query.select, filterColumns: query.filters.map(f => f.column), rowCount: rows.length,
    });
    return { success: true, ...fit(rows) };
  } catch (error) {
    if (error instanceof accessPolicy.AccessError) {
      console.warn('data_tool_denied', { tenantId, role: identity.role, source: args.source, resource: args.resource, reason: error.code });
      return { success: false, error: error.code };
    }
    console.error('data_tool_error', { tenantId, source: args.source, message: error.message });
    return { success: false, error: 'source_unavailable' };
  }
}

module.exports = { TOOL_LIST, TOOL_QUERY, TOOL_AGGREGATE, isDataTool: name => name === TOOL_LIST || name === TOOL_QUERY || name === TOOL_AGGREGATE, buildTools, execute };
