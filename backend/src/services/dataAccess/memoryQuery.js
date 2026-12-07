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

module.exports = { applyQuery };
