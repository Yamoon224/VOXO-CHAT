// Postgres en lecture seule. Aucune SQL n'est écrite par le LLM : la requête est
// compilée ici à partir d'identifiants issus de l'introspection (liste blanche)
// et de valeurs toujours passées en paramètres liés.
const { Client } = require('pg');
const { resolvePublicAddress } = require('./publicHost');

const STATEMENT_TIMEOUT_MS = 5000;
const quote = identifier => `"${String(identifier).replace(/"/g, '""')}"`;

async function connect(connector, credentials) {
  const { host, port = 5432, database, schema = 'public', ssl } = connector.config;
  const address = await resolvePublicAddress(host);
  const client = new Client({
    host: address,
    port: Number(port),
    database,
    user: credentials.user,
    password: credentials.password,
    connectionTimeoutMillis: 5000,
    statement_timeout: STATEMENT_TIMEOUT_MS,
    query_timeout: STATEMENT_TIMEOUT_MS + 1000,
    ssl: ssl === false ? false : { servername: host, rejectUnauthorized: connector.config.sslRejectUnauthorized !== false },
    options: '-c default_transaction_read_only=on',
  });
  await client.connect();
  return { client, schema };
}

async function describe(connector, credentials) {
  const { client, schema } = await connect(connector, credentials);
  try {
    const { rows } = await client.query(
      `SELECT c.table_name, c.column_name, c.data_type
         FROM information_schema.columns c
         JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
        WHERE c.table_schema = $1 AND t.table_type IN ('BASE TABLE', 'VIEW')
        ORDER BY c.table_name, c.ordinal_position`,
      [schema]
    );
    const resources = {};
    for (const row of rows) {
      (resources[row.table_name] ||= { columns: [] }).columns.push({ name: row.column_name, type: row.data_type });
    }
    return { resources };
  } finally { await client.end().catch(() => {}); }
}

function compile(connector, query) {
  const schema = connector.config.schema || 'public';
  const values = [];
  const bind = value => { values.push(value); return `$${values.length}`; };
  const where = query.filters.map(({ column, op, value }) => {
    const col = quote(column);
    switch (op) {
      case 'eq': return `${col} = ${bind(value)}`;
      case 'neq': return `${col} <> ${bind(value)}`;
      case 'gt': return `${col} > ${bind(value)}`;
      case 'gte': return `${col} >= ${bind(value)}`;
      case 'lt': return `${col} < ${bind(value)}`;
      case 'lte': return `${col} <= ${bind(value)}`;
      case 'contains': return `${col}::text ILIKE ${bind(`%${String(value).replace(/[\\%_]/g, '\\$&')}%`)}`;
      case 'in': return `${col} = ANY(${bind(value)})`;
      default: throw new Error('invalid_operator');
    }
  });
  const sql = [
    `SELECT ${query.select.map(quote).join(', ')} FROM ${quote(schema)}.${quote(query.resource)}`,
    where.length ? `WHERE ${where.join(' AND ')}` : '',
    query.orderBy ? `ORDER BY ${quote(query.orderBy.column)} ${query.orderBy.direction === 'desc' ? 'DESC' : 'ASC'}` : '',
    `LIMIT ${Number(query.limit)}`,
  ].filter(Boolean).join(' ');
  return { sql, values };
}

async function query(connector, credentials, request) {
  const { sql, values } = compile(connector, request);
  const { client } = await connect(connector, credentials);
  try {
    await client.query('BEGIN READ ONLY');
    const result = await client.query(sql, values);
    await client.query('ROLLBACK');
    return result.rows;
  } finally { await client.end().catch(() => {}); }
}

module.exports = { describe, query, compile };
