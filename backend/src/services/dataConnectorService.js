// CRUD tenant-scopé des connecteurs de données. Les identifiants (mot de passe
// DB, token API) sont chiffrés et jamais renvoyés : seul `hasCredentials` l'est.
const { DataConnector } = require('../models');
const { AppError } = require('../middleware/errorMiddleware');
const cryptoUtils = require('../utils/cryptoUtils');
const adapters = require('./dataAccess');
const accessPolicy = require('./dataAccess/accessPolicy');

const MAX_CONNECTORS = 10;

const CREDENTIAL_FIELDS = {
  postgres: ['user', 'password'],
  mysql: ['user', 'password'],
  mongodb: ['user', 'password'],
  airtable: ['token'],
  notion: ['token'],
  google_sheets: ['apiKey'],
};

function normalizeConfig(type, config = {}) {
  const bad = message => new AppError(message, 400, { code: 'INVALID_CONNECTOR_CONFIG' });
  if (type === 'postgres' || type === 'mysql' || type === 'mongodb') {
    if (!config.host || !config.database) throw bad('host et database sont requis');
    return {
      host: String(config.host), port: Number(config.port) || ({ mysql: 3306, mongodb: 27017 }[type] || 5432), database: String(config.database),
      ...(type === 'postgres' && { schema: String(config.schema || 'public') }),
      ...(type === 'mongodb' && config.authSource && { authSource: String(config.authSource) }),
      ...(config.ssl === false && { ssl: false }),
      ...(config.ssl !== false && config.sslRejectUnauthorized === false && { sslRejectUnauthorized: false }),
    };
  }
  if (type === 'airtable') {
    if (!/^app[A-Za-z0-9]{10,}$/.test(config.baseId || '')) throw bad('baseId Airtable invalide (appXXXX)');
    return { baseId: config.baseId };
  }
  if (type === 'notion') {
    const ids = Array.isArray(config.databaseIds) ? config.databaseIds.map(String) : [];
    if (!ids.length || ids.length > 10 || ids.some(id => !/^[0-9a-f-]{32,36}$/i.test(id))) throw bad('databaseIds Notion invalides');
    return { databaseIds: ids };
  }
  if (type === 'google_sheets') {
    if (!/^[A-Za-z0-9_-]{20,}$/.test(config.spreadsheetId || '')) throw bad('spreadsheetId invalide');
    return { spreadsheetId: config.spreadsheetId };
  }
  throw bad('Type de connecteur inconnu');
}

function pickCredentials(type, raw = {}) {
  const picked = {};
  for (const field of CREDENTIAL_FIELDS[type] || []) if (raw[field]) picked[field] = String(raw[field]);
  return picked;
}

function decryptCredentials(connector) {
  return connector.credentialsEncrypted ? JSON.parse(cryptoUtils.decrypt(connector.credentialsEncrypted)) : {};
}

function toPublic(connector) {
  return {
    id: connector.id, name: connector.name, type: connector.type, description: connector.description,
    config: connector.config, hasCredentials: Boolean(connector.credentialsEncrypted),
    accessPolicy: connector.accessPolicy,
    resources: Object.fromEntries(Object.entries(connector.schemaCache?.resources || {}).map(([name, r]) => [name, r.columns])),
    schemaRefreshedAt: connector.schemaRefreshedAt, isActive: connector.isActive,
    createdAt: connector.createdAt, updatedAt: connector.updatedAt,
  };
}

async function findOwned(tenantId, id) {
  const connector = await DataConnector.findOne({ where: { tenantId, id } });
  if (!connector) throw new AppError('Connecteur introuvable', 404, { code: 'DATA_CONNECTOR_NOT_FOUND' });
  return connector;
}

async function list(tenantId) {
  return (await DataConnector.findAll({ where: { tenantId }, order: [['name', 'ASC']] })).map(toPublic);
}

/** Interne (boucle d'outils) : lignes complètes. */
function listActiveByTenant(tenantId) {
  return DataConnector.findAll({ where: { tenantId, isActive: true } });
}

async function introspect(connector) {
  try {
    const schema = await adapters.get(connector.type).describe(connector, decryptCredentials(connector));
    // `set`, pas `update` : à la création le connecteur n'est pas encore enregistré, et un update
    // l'insérerait de façon partielle. L'appelant enregistre.
    connector.set({ schemaCache: schema, schemaRefreshedAt: new Date() });
  } catch (error) {
    if (error instanceof AppError) throw error;
    // Cause réelle côté serveur seulement (jamais d'identifiants : le message du pilote n'en contient pas).
    console.warn('data_connector_introspection_failed', { type: connector.type, message: error.message });
    throw new AppError('Impossible de lire la source de données. Vérifiez la configuration et les identifiants.', 502, { code: 'DATA_CONNECTOR_UNREACHABLE' });
  }
}

function checkPolicy(policy, schema) {
  try { return accessPolicy.validatePolicy(policy, schema); } catch (error) {
    throw new AppError(`Politique d'accès invalide : ${error.message}`, 400, { code: 'INVALID_ACCESS_POLICY' });
  }
}

async function create(tenantId, payload) {
  if (await DataConnector.count({ where: { tenantId } }) >= MAX_CONNECTORS) {
    throw new AppError(`Maximum de ${MAX_CONNECTORS} connecteurs atteint`, 400, { code: 'DATA_CONNECTOR_LIMIT_REACHED' });
  }
  const config = normalizeConfig(payload.type, payload.config);
  const credentials = pickCredentials(payload.type, payload.credentials);
  const connector = DataConnector.build({
    tenantId, name: payload.name, type: payload.type, description: payload.description || '', config,
    credentialsEncrypted: Object.keys(credentials).length ? cryptoUtils.encrypt(JSON.stringify(credentials)) : null,
    // Ouvert par défaut : tout est lisible (hors colonnes sensibles) ; le propriétaire ajoute des restrictions ensuite.
    accessPolicy: { default: 'open', resources: {} }, isActive: payload.isActive !== false,
  });
  await introspect(connector); // valide connexion + identifiants avant d'enregistrer
  if (payload.accessPolicy) connector.accessPolicy = checkPolicy(payload.accessPolicy, connector.schemaCache);
  try { await connector.save(); } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') throw new AppError('Un connecteur portant ce nom existe déjà', 409, { code: 'DATA_CONNECTOR_NAME_EXISTS' });
    throw error;
  }
  return toPublic(connector);
}

/** Teste connexion et identifiants sans rien enregistrer. */
async function testConnection(payload) {
  const credentials = pickCredentials(payload.type, payload.credentials);
  const connector = DataConnector.build({
    tenantId: null, name: payload.name || 'test', type: payload.type, config: normalizeConfig(payload.type, payload.config),
    credentialsEncrypted: Object.keys(credentials).length ? cryptoUtils.encrypt(JSON.stringify(credentials)) : null,
    accessPolicy: { resources: {} },
  });
  await introspect(connector);
  const names = Object.keys(connector.schemaCache?.resources || {});
  return { resourceCount: names.length, resources: names.slice(0, 20) };
}

async function update(tenantId, id, payload) {
  const connector = await findOwned(tenantId, id);
  let reintrospect = false;
  if (payload.name !== undefined) connector.name = payload.name;
  if (payload.description !== undefined) connector.description = payload.description;
  if (payload.isActive !== undefined) connector.isActive = payload.isActive;
  if (payload.config !== undefined) { connector.config = normalizeConfig(connector.type, payload.config); reintrospect = true; }
  const credentials = pickCredentials(connector.type, payload.credentials);
  if (Object.keys(credentials).length) {
    connector.credentialsEncrypted = cryptoUtils.encrypt(JSON.stringify({ ...decryptCredentials(connector), ...credentials }));
    reintrospect = true;
  }
  if (reintrospect) await introspect(connector);
  if (payload.accessPolicy !== undefined) connector.accessPolicy = checkPolicy(payload.accessPolicy, connector.schemaCache);
  await connector.save();
  return toPublic(connector);
}

async function refreshSchema(tenantId, id) {
  const connector = await findOwned(tenantId, id);
  await introspect(connector);
  await connector.save();
  return toPublic(connector);
}

async function remove(tenantId, id) {
  await (await findOwned(tenantId, id)).destroy();
}

module.exports = { testConnection, list, listActiveByTenant, findOwned, create, update, refreshSchema, remove, toPublic, decryptCredentials, normalizeConfig };
