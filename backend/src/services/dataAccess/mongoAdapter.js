// MongoDB en lecture seule (`find` uniquement). Le schéma est déduit d'un
// échantillon de documents (champs de premier niveau scalaires). Les valeurs de
// filtre sont toujours des scalaires validés par accessPolicy : aucun opérateur
// ($where, $ne imbriqué...) ne peut venir du LLM.
const { MongoClient, ObjectId } = require('mongodb');
const { resolvePublicAddress } = require('./publicHost');

const SAMPLE = 50;
const TIMEOUT_MS = 5000;

async function connect(connector, credentials) {
  const { host, port = 27017, database, ssl, authSource } = connector.config;
  await resolvePublicAddress(host); // refuse les hôtes internes avant toute connexion
  const client = new MongoClient(`mongodb://${encodeURIComponent(host)}:${Number(port)}`, {
    auth: credentials.user ? { username: credentials.user, password: credentials.password ?? '' } : undefined,
    authSource: authSource || database,
    directConnection: true,
    tls: ssl !== false,
    ...(connector.config.sslRejectUnauthorized === false && { tlsAllowInvalidCertificates: true }),
    serverSelectionTimeoutMS: TIMEOUT_MS,
    connectTimeoutMS: TIMEOUT_MS,
    appName: 'voxo-chat-readonly',
  });
  await client.connect();
  return { client, db: client.db(database) };
}

function typeOf(value) {
  if (value instanceof ObjectId) return 'objectId';
  if (value instanceof Date) return 'date';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'string') return 'string';
  return null; // objets/tableaux : non exposés
}

async function describe(connector, credentials) {
  const { client, db } = await connect(connector, credentials);
  try {
    const resources = {};
    for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
      if (name.startsWith('system.')) continue;
      const fields = new Map();
      for (const doc of await db.collection(name).find({}, { limit: SAMPLE, maxTimeMS: TIMEOUT_MS }).toArray()) {
        for (const [key, value] of Object.entries(doc)) {
          const type = typeOf(value);
          if (type && /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(key) && !fields.has(key)) fields.set(key, type);
        }
      }
      if (fields.size) resources[name] = { columns: [...fields].map(([field, type]) => ({ name: field, type })) };
    }
    return { resources };
  } finally { await client.close().catch(() => {}); }
}

const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function coerce(type, value) {
  if (type === 'number' && value !== '' && Number.isFinite(Number(value))) return Number(value);
  if (type === 'boolean') return value === true || value === 'true';
  if (type === 'objectId') return /^[0-9a-f]{24}$/i.test(String(value)) ? new ObjectId(String(value)) : null;
  if (type === 'date') { const date = new Date(value); return Number.isNaN(date.getTime()) ? null : date; }
  return typeof value === 'string' ? value : String(value);
}

function compile(connector, query) {
  const columns = connector.schemaCache.resources[query.resource].columns;
  const clauses = query.filters.map(({ column, op, value }) => {
    const type = columns.find(c => c.name === column)?.type;
    if (op === 'contains') return { [column]: { $regex: escapeRegex(value), $options: 'i' } };
    const typed = op === 'in' ? value.map(v => coerce(type, v)) : coerce(type, value);
    if (op === 'in' ? typed.includes(null) : typed === null) throw new Error('invalid_filter_value');
    const operator = { eq: '$eq', neq: '$ne', gt: '$gt', gte: '$gte', lt: '$lt', lte: '$lte', in: '$in' }[op];
    return { [column]: { [operator]: typed } };
  });
  return {
    filter: clauses.length ? { $and: clauses } : {},
    projection: Object.fromEntries([...query.select.map(c => [c, 1]), ...(query.select.includes('_id') ? [] : [['_id', 0]])]),
    sort: query.orderBy ? { [query.orderBy.column]: query.orderBy.direction === 'desc' ? -1 : 1 } : undefined,
    limit: query.limit,
  };
}

function plain(value) {
  if (value instanceof ObjectId) return value.toHexString();
  if (value instanceof Date) return value.toISOString();
  return value ?? null;
}

async function query(connector, credentials, request) {
  const { filter, projection, sort, limit } = compile(connector, request);
  const { client, db } = await connect(connector, credentials);
  try {
    const docs = await db.collection(request.resource).find(filter, { projection, sort, limit, maxTimeMS: TIMEOUT_MS }).toArray();
    return docs.map(doc => Object.fromEntries(request.select.map(c => [c, plain(doc[c])])));
  } finally { await client.close().catch(() => {}); }
}

module.exports = { describe, query, compile };
