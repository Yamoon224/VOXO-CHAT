// MySQL/MariaDB en lecture seule. Même principe que Postgres : requête compilée
// depuis des identifiants de la liste blanche, valeurs toujours liées (`?`).
const mysql = require('mysql2/promise');
const { resolvePublicAddress } = require('./publicHost');

const TIMEOUT_MS = 5000;
const quote = identifier => `\`${String(identifier).replace(/`/g, '``')}\``;

async function connect(connector, credentials) {
  const { host, port = 3306, database, ssl } = connector.config;
  const address = await resolvePublicAddress(host);
  const connection = await mysql.createConnection({
    host: address, port: Number(port), database, user: credentials.user, password: credentials.password ?? '',
    connectTimeout: TIMEOUT_MS,
    ssl: ssl === false ? undefined : { servername: host, rejectUnauthorized: connector.config.sslRejectUnauthorized !== false },
  });
  return connection;
}

async function describe(connector, credentials) {
  const connection = await connect(connector, credentials);
  try {
    const [rows] = await connection.query(
      `SELECT c.TABLE_NAME AS table_name, c.COLUMN_NAME AS column_name, c.DATA_TYPE AS data_type
         FROM information_schema.COLUMNS c
         JOIN information_schema.TABLES t ON t.TABLE_SCHEMA = c.TABLE_SCHEMA AND t.TABLE_NAME = c.TABLE_NAME
        WHERE c.TABLE_SCHEMA = ? AND t.TABLE_TYPE IN ('BASE TABLE', 'VIEW')
        ORDER BY c.TABLE_NAME, c.ORDINAL_POSITION`,
      [connector.config.database]
    );
    const resources = {};
    for (const row of rows) (resources[row.table_name] ||= { columns: [] }).columns.push({ name: row.column_name, type: row.data_type });
    return { resources };
  } finally { await connection.end().catch(() => {}); }
}

function compileWhere(filters, bind) {
  return filters.map(({ column, op, value }) => {
    const col = quote(column);
    switch (op) {
      case 'eq': return `${col} = ${bind(value)}`;
      case 'neq': return `${col} <> ${bind(value)}`;
      case 'gt': return `${col} > ${bind(value)}`;
      case 'gte': return `${col} >= ${bind(value)}`;
      case 'lt': return `${col} < ${bind(value)}`;
      case 'lte': return `${col} <= ${bind(value)}`;
      case 'contains': return `CAST(${col} AS CHAR) LIKE ${bind(`%${String(value).replace(/[\\%_]/g, '\\$&')}%`)}`;
      case 'in': return `${col} IN (${value.map(bind).join(', ')})`;
      default: throw new Error('invalid_operator');
    }
  });
}

function compile(connector, query) {
  const values = [];
  const bind = value => { values.push(value); return '?'; };
  const where = compileWhere(query.filters, bind);
  const sql = [
    `SELECT ${query.select.map(quote).join(', ')} FROM ${quote(connector.config.database)}.${quote(query.resource)}`,
    where.length ? `WHERE ${where.join(' AND ')}` : '',
    query.orderBy ? `ORDER BY ${quote(query.orderBy.column)} ${query.orderBy.direction === 'desc' ? 'DESC' : 'ASC'}` : '',
    `LIMIT ${Number(query.limit)}`,
  ].filter(Boolean).join(' ');
  return { sql, values };
}

const BUCKET_FORMAT = { day: '%Y-%m-%d', month: '%Y-%m', year: '%Y' };

function compileAggregate(connector, query) {
  const values = [];
  const bind = value => { values.push(value); return '?'; };
  const where = compileWhere(query.filters, bind);
  const groups = query.groupBy.map(({ column, bucket }) => (bucket ? `DATE_FORMAT(${quote(column)}, '${BUCKET_FORMAT[bucket]}')` : quote(column)));
  const metrics = query.metrics.map(({ fn, column, alias }) => `${fn.toUpperCase()}(${column ? quote(column) : '*'}) AS ${quote(alias)}`);
  const order = query.orderBy
    ? `ORDER BY ${quote(query.orderBy.key)} ${query.orderBy.direction === 'desc' ? 'DESC' : 'ASC'}`
    : (groups.length ? 'ORDER BY 1 ASC' : '');
  const select = [...groups.map((expression, index) => `${expression} AS ${quote(query.groupBy[index].column)}`), ...metrics];
  const sql = [
    `SELECT ${select.join(', ')} FROM ${quote(connector.config.database)}.${quote(query.resource)}`,
    where.length ? `WHERE ${where.join(' AND ')}` : '',
    groups.length ? `GROUP BY ${groups.map((_, index) => index + 1).join(', ')}` : '',
    order,
    `LIMIT ${Number(query.limit)}`,
  ].filter(Boolean).join(' ');
  return { sql, values };
}

async function aggregate(connector, credentials, request) {
  const { sql, values } = compileAggregate(connector, request);
  const connection = await connect(connector, credentials);
  try {
    await connection.query('SET SESSION TRANSACTION READ ONLY');
    await connection.query(`SET SESSION MAX_EXECUTION_TIME = ${TIMEOUT_MS}`).catch(() => {});
    const [rows] = await connection.execute({ sql, timeout: TIMEOUT_MS + 1000 }, values);
    return rows.map(row => ({ ...row }));
  } finally { await connection.end().catch(() => {}); }
}

async function query(connector, credentials, request) {
  const { sql, values } = compile(connector, request);
  const connection = await connect(connector, credentials);
  try {
    // Lecture seule appliquée par le serveur, en plus du compte restreint conseillé.
    await connection.query('SET SESSION TRANSACTION READ ONLY');
    await connection.query(`SET SESSION MAX_EXECUTION_TIME = ${TIMEOUT_MS}`).catch(() => {}); // absent de MariaDB
    const [rows] = await connection.execute({ sql, timeout: TIMEOUT_MS + 1000 }, values);
    return rows.map(row => ({ ...row }));
  } finally { await connection.end().catch(() => {}); }
}

module.exports = { describe, query, compile, aggregate, compileAggregate };
