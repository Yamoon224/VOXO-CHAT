const axios = require('axios');

const API = 'https://api.airtable.com/v0';
const client = axios.create({ timeout: 10000, maxRedirects: 0 });
const headers = credentials => ({ Authorization: `Bearer ${credentials.token}` });
const NUMERIC = new Set(['number', 'currency', 'percent', 'rating', 'autoNumber', 'count']);

const str = value => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

async function describe(connector, credentials) {
  const { baseId } = connector.config;
  const response = await client.get(`${API}/meta/bases/${encodeURIComponent(baseId)}/tables`, { headers: headers(credentials) });
  const resources = {};
  for (const table of response.data.tables || []) {
    // `}` casserait la syntaxe {Champ} des formules : champ exclu plutôt que risqué.
    const columns = (table.fields || []).filter(f => !/[}{"\\]/.test(f.name)).map(f => ({ name: f.name, type: f.type }));
    resources[table.name] = { columns, tableId: table.id };
  }
  return { resources };
}

function formula(connector, query) {
  const columns = connector.schemaCache.resources[query.resource].columns;
  const typeOf = name => columns.find(c => c.name === name)?.type;
  const parts = query.filters.map(({ column, op, value }) => {
    const field = `{${column}}`;
    const numeric = NUMERIC.has(typeOf(column)) && Number.isFinite(Number(value));
    const literal = v => (numeric ? String(Number(v)) : str(v));
    switch (op) {
      case 'eq': return `${field}=${literal(value)}`;
      case 'neq': return `${field}!=${literal(value)}`;
      case 'contains': return `FIND(LOWER(${str(value)}),LOWER({${column}}&""))>0`;
      case 'in': return `OR(${value.map(v => `${field}=${literal(v)}`).join(',')})`;
      case 'gt': case 'gte': case 'lt': case 'lte': {
        if (!numeric) throw new Error('invalid_operator');
        return `${field}${{ gt: '>', gte: '>=', lt: '<', lte: '<=' }[op]}${Number(value)}`;
      }
      default: throw new Error('invalid_operator');
    }
  });
  return parts.length ? `AND(${parts.join(',')})` : undefined;
}

async function query(connector, credentials, request) {
  const params = { maxRecords: request.limit, fields: request.select };
  const filterByFormula = formula(connector, request);
  if (filterByFormula) params.filterByFormula = filterByFormula;
  if (request.orderBy) { params['sort[0][field]'] = request.orderBy.column; params['sort[0][direction]'] = request.orderBy.direction; }
  const response = await client.get(`${API}/${encodeURIComponent(connector.config.baseId)}/${encodeURIComponent(request.resource)}`, {
    headers: headers(credentials),
    params,
    paramsSerializer: { indexes: false },
  });
  return (response.data.records || []).map(record => Object.fromEntries(request.select.map(c => [c, record.fields?.[c] ?? null])));
}

module.exports = { describe, query, formula, SCAN_CAP: 100 };
