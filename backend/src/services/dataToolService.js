// Outils de données exposés au LLM : `data_list_sources` et `data_query`.
// Le LLM ne fournit que des noms de source/ressource/colonnes et des filtres ;
// l'identité (rôle, sub) vient exclusivement de la conversation vérifiée et
// chaque requête repasse par accessPolicy.buildQuery (refus par défaut).
const config = require('../config/config');
const dataConnectorService = require('./dataConnectorService');
const adapters = require('./dataAccess');
const accessPolicy = require('./dataAccess/accessPolicy');

const TOOL_LIST = 'data_list_sources';
const TOOL_QUERY = 'data_query';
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

/** Définitions de tools OpenAI pour cette identité ; null si rien n'est accessible. */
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
  ];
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

module.exports = { TOOL_LIST, TOOL_QUERY, isDataTool: name => name === TOOL_LIST || name === TOOL_QUERY, buildTools, execute };
