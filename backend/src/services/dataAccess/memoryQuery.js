// Filtre/tri/limite en mémoire (Google Sheets). Valeurs déjà validées par accessPolicy.
function coerce(value) {
  if (typeof value === 'number') return value;
  const text = String(value ?? '').trim();
  if (text !== '' && Number.isFinite(Number(text))) return Number(text);
  return text.toLowerCase();
}

function matches(cell, filter) {
  const left = coerce(cell);
  switch (filter.op) {
    case 'eq': return left === coerce(filter.value);
    case 'neq': return left !== coerce(filter.value);
    case 'gt': return left > coerce(filter.value);
    case 'gte': return left >= coerce(filter.value);
    case 'lt': return left < coerce(filter.value);
    case 'lte': return left <= coerce(filter.value);
    case 'contains': return String(cell ?? '').toLowerCase().includes(String(filter.value).toLowerCase());
    case 'in': return filter.value.some(item => left === coerce(item));
    default: return false;
  }
}

function applyQuery(rows, query) {
  let result = rows.filter(row => query.filters.every(filter => matches(row[filter.column], filter)));
  if (query.orderBy) {
    const { column, direction } = query.orderBy;
    const sign = direction === 'desc' ? -1 : 1;
    result = [...result].sort((a, b) => {
      const x = coerce(a[column]); const y = coerce(b[column]);
      return x === y ? 0 : (x > y ? sign : -sign);
    });
  }
  return result.slice(0, query.limit).map(row => Object.fromEntries(query.select.map(column => [column, row[column] ?? null])));
}

function bucketOf(value, bucket) {
  if (value === null || value === undefined || value === '') return null;
  const iso = value instanceof Date ? value.toISOString() : String(value);
  return iso.slice(0, { year: 4, month: 7, day: 10 }[bucket]);
}

const numeric = value => { const n = typeof value === 'number' ? value : Number(String(value ?? '').trim().replace(',', '.')); return String(value ?? '').trim() === '' || !Number.isFinite(n) ? null : n; };

/** Agrégation en mémoire (sources sans moteur d'agrégation) ; `rows` contient les colonnes utiles. */
function aggregateRows(rows, query) {
  const groups = new Map();
  for (const row of rows) {
    const keyValues = query.groupBy.map(({ column, bucket }) => (bucket ? bucketOf(row[column], bucket) : (row[column] ?? null)));
    const key = JSON.stringify(keyValues);
    if (!groups.has(key)) groups.set(key, { keyValues, acc: query.metrics.map(() => ({ n: 0, sum: 0, min: null, max: null })) });
    const entry = groups.get(key);
    query.metrics.forEach((metric, index) => {
      const slot = entry.acc[index];
      if (metric.fn === 'count' && !metric.column) { slot.n += 1; return; }
      const raw = row[metric.column];
      if (raw === null || raw === undefined || raw === '') return;
      if (metric.fn === 'count') { slot.n += 1; return; }
      const value = metric.fn === 'min' || metric.fn === 'max' ? (numeric(raw) ?? String(raw)) : numeric(raw);
      if (value === null) return;
      slot.n += 1; slot.sum += typeof value === 'number' ? value : 0;
      if (slot.min === null || value < slot.min) slot.min = value;
      if (slot.max === null || value > slot.max) slot.max = value;
    });
  }
  let result = [...groups.values()].map(({ keyValues, acc }) => {
    const out = {};
    query.groupBy.forEach((group, index) => { out[group.column] = keyValues[index]; });
    query.metrics.forEach((metric, index) => {
      const slot = acc[index];
      out[metric.alias] = metric.fn === 'count' ? slot.n : metric.fn === 'sum' ? slot.sum
        : metric.fn === 'avg' ? (slot.n ? slot.sum / slot.n : null) : metric.fn === 'min' ? slot.min : slot.max;
    });
    return out;
  });
  const order = query.orderBy || (query.groupBy.length ? { key: query.groupBy[0].column, direction: 'asc' } : null);
  if (order) {
    const sign = order.direction === 'desc' ? -1 : 1;
    result.sort((a, b) => (a[order.key] === b[order.key] ? 0 : (a[order.key] > b[order.key] ? sign : -sign)));
  }
  return result.slice(0, query.limit);
}

module.exports = { applyQuery, aggregateRows };
