const axios = require('axios');

const API = 'https://api.notion.com/v1';
const client = axios.create({ timeout: 10000, maxRedirects: 0 });
const headers = credentials => ({ Authorization: `Bearer ${credentials.token}`, 'Notion-Version': '2022-06-28' });
const slug = title => String(title || 'database').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'database';
const TEXT = new Set(['title', 'rich_text', 'url', 'email', 'phone_number']);
const SUPPORTED = new Set([...TEXT, 'number', 'select', 'status', 'checkbox', 'date', 'multi_select']);

async function describe(connector, credentials) {
  const resources = {};
  for (const id of connector.config.databaseIds || []) {
    const { data } = await client.get(`${API}/databases/${encodeURIComponent(id)}`, { headers: headers(credentials) });
    const name = slug((data.title || []).map(t => t.plain_text).join(''));
    const columns = Object.entries(data.properties || {}).filter(([, p]) => SUPPORTED.has(p.type)).map(([n, p]) => ({ name: n, type: p.type }));
    resources[resources[name] ? `${name}_${id.slice(0, 4)}` : name] = { columns, databaseId: id };
  }
  return { resources };
}

function filterFor(type, op, value) {
  const num = Number(value);
  if (TEXT.has(type)) {
    if (op === 'eq') return { equals: String(value) };
    if (op === 'neq') return { does_not_equal: String(value) };
    if (op === 'contains') return { contains: String(value) };
  } else if (type === 'number' && Number.isFinite(num)) {
    const map = { eq: 'equals', neq: 'does_not_equal', gt: 'greater_than', gte: 'greater_than_or_equal_to', lt: 'less_than', lte: 'less_than_or_equal_to' };
    if (map[op]) return { [map[op]]: num };
  } else if (type === 'select' || type === 'status') {
    if (op === 'eq') return { equals: String(value) };
    if (op === 'neq') return { does_not_equal: String(value) };
  } else if (type === 'multi_select' && op === 'contains') {
    return { contains: String(value) };
  } else if (type === 'checkbox' && (op === 'eq' || op === 'neq')) {
    const bool = value === true || value === 'true';
    return { equals: op === 'eq' ? bool : !bool };
  } else if (type === 'date') {
    const map = { eq: 'equals', gt: 'after', gte: 'on_or_after', lt: 'before', lte: 'on_or_before' };
    if (map[op]) return { [map[op]]: String(value) };
  }
  throw new Error('invalid_operator');
}

function compileFilter(columns, filters) {
  const clauses = [];
  for (const { column, op, value } of filters) {
    const type = columns.find(c => c.name === column)?.type;
    const values = op === 'in' ? value : [value];
    const alternatives = values.map(v => ({ property: column, [type]: filterFor(type, op === 'in' ? 'eq' : op, v) }));
    clauses.push(alternatives.length === 1 ? alternatives[0] : { or: alternatives });
  }
  if (!clauses.length) return undefined;
  return clauses.length === 1 ? clauses[0] : { and: clauses };
}

function plain(property) {
  switch (property?.type) {
    case 'title': case 'rich_text': return (property[property.type] || []).map(t => t.plain_text).join('');
    case 'select': case 'status': return property[property.type]?.name ?? null;
    case 'multi_select': return (property.multi_select || []).map(o => o.name).join(', ');
    case 'date': return property.date?.start ?? null;
    default: return property?.[property?.type] ?? null;
  }
}

async function query(connector, credentials, request) {
  const resource = connector.schemaCache.resources[request.resource];
  const body = { page_size: request.limit };
  const filter = compileFilter(resource.columns, request.filters);
  if (filter) body.filter = filter;
  if (request.orderBy) body.sorts = [{ property: request.orderBy.column, direction: request.orderBy.direction === 'desc' ? 'descending' : 'ascending' }];
  const { data } = await client.post(`${API}/databases/${encodeURIComponent(resource.databaseId)}/query`, body, { headers: headers(credentials) });
  return (data.results || []).map(page => Object.fromEntries(request.select.map(c => [c, plain(page.properties?.[c])])));
}

module.exports = { describe, query, compileFilter, slug, SCAN_CAP: 100 };
