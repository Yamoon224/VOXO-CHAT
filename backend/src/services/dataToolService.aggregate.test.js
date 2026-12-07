const mockQuery = jest.fn();
const mockAggregate = jest.fn();
jest.mock('./dataConnectorService', () => ({ listActiveByTenant: jest.fn(), decryptCredentials: jest.fn(() => ({})) }));
jest.mock('./dataAccess', () => ({ get: jest.fn(type => (type === 'postgres' ? { query: mockQuery, aggregate: mockAggregate } : { query: mockQuery, SCAN_CAP: 100 })) }));
const dataConnectorService = require('./dataConnectorService');
const dataToolService = require('./dataToolService');
const { aggregateRows } = require('./dataAccess/memoryQuery');
const { compileAggregate } = require('./dataAccess/postgresAdapter');
const { compileAggregate: compileMysql } = require('./dataAccess/mysqlAdapter');
const { buildAggregate } = require('./dataAccess/accessPolicy');

const col = (name, type = 'text') => ({ name, type });
const connector = (type = 'postgres') => ({
  id: 'c1', name: 'shop', description: '', type, config: { schema: 'public', database: 'shop' },
  schemaCache: { resources: { orders: { columns: [col('id', 'integer'), col('status'), col('total', 'numeric'), col('created_at', 'timestamp'), col('customer_id', 'integer'), col('email')] } } },
  accessPolicy: { resources: { orders: { roles: {
    admin: { columns: '*' },
    customer: { columns: ['status', 'total', 'customer_id', 'created_at'], rowFilter: { column: 'customer_id', claim: 'sub' } },
  } } } },
});
const admin = { role: 'admin', sub: 'a', claims: {}, verified: true };
const customer = { role: 'customer', sub: '42', claims: {}, verified: true };

describe('buildAggregate', () => {
  test('normalises groups and metrics, with a default count', () => {
    const q = buildAggregate(connector(), admin, { resource: 'orders', group_by: [{ column: 'created_at', bucket: 'month' }], metrics: [{ fn: 'sum', column: 'total', as: 'ca' }] });
    expect(q.groupBy).toEqual([{ column: 'created_at', bucket: 'month' }]);
    expect(q.metrics).toEqual([{ fn: 'sum', column: 'total', alias: 'ca' }]);
    expect(buildAggregate(connector(), admin, { resource: 'orders' }).metrics).toEqual([{ fn: 'count', column: null, alias: 'count' }]);
  });

  test('columns outside the role rights are refused, and the row filter is forced', () => {
    expect(() => buildAggregate(connector(), customer, { resource: 'orders', group_by: ['email'] })).toThrow('column_not_available');
    expect(() => buildAggregate(connector(), customer, { resource: 'orders', metrics: [{ fn: 'max', column: 'email' }] })).toThrow('column_not_available');
    const q = buildAggregate(connector(), customer, { resource: 'orders', group_by: ['status'], filters: [{ column: 'status', op: 'eq', value: 'paid' }] });
    expect(q.filters).toContainEqual({ column: 'customer_id', op: 'eq', value: '42' });
  });

  test('rejects sum on a non numeric SQL column, unknown functions and bad aliases', () => {
    expect(() => buildAggregate(connector(), admin, { resource: 'orders', metrics: [{ fn: 'sum', column: 'status' }] })).toThrow('metric_not_numeric');
    expect(() => buildAggregate(connector(), admin, { resource: 'orders', metrics: [{ fn: 'median', column: 'total' }] })).toThrow('invalid_metric');
    expect(() => buildAggregate(connector(), admin, { resource: 'orders', metrics: [{ fn: 'sum', column: 'total', as: 'x; DROP' }] })).toThrow('invalid_metric');
    expect(() => buildAggregate(connector(), admin, { resource: 'orders', group_by: ['status', 'id', 'total'] })).toThrow('too_many_groups');
    expect(() => buildAggregate(connector(), admin, { resource: 'orders', order_by: { column: 'email' } })).toThrow('column_not_available');
  });
});

describe('SQL compilation', () => {
  const q = buildAggregate(connector(), admin, { resource: 'orders', group_by: [{ column: 'created_at', bucket: 'month' }], metrics: [{ fn: 'sum', column: 'total', as: 'ca' }], filters: [{ column: 'status', op: 'eq', value: 'paid' }], order_by: { column: 'ca' }, limit: 12 });
  test('postgres: grouped, bound values, no raw input', () => {
    const { sql, values } = compileAggregate(connector(), q);
    expect(sql).toBe('SELECT to_char("created_at", \'YYYY-MM\') AS "created_at", SUM("total") AS "ca" FROM "public"."orders" WHERE "status" = $1 GROUP BY 1 ORDER BY "ca" DESC LIMIT 12');
    expect(values).toEqual(['paid']);
  });
  test('mysql: DATE_FORMAT bucket and placeholders', () => {
    const { sql, values } = compileMysql(connector('mysql'), q);
    expect(sql).toContain("DATE_FORMAT(`created_at`, '%Y-%m') AS `created_at`");
    expect(sql).toContain('GROUP BY 1');
    expect(values).toEqual(['paid']);
  });
});

describe('aggregateRows (in-memory fallback)', () => {
  const rows = [
    { status: 'paid', total: '10', created_at: '2026-01-05' }, { status: 'paid', total: '5,5', created_at: '2026-01-20' },
    { status: 'open', total: 7, created_at: '2026-02-01' }, { status: 'open', total: '', created_at: '2026-02-02' },
  ];
  test('groups by month with sum/avg/count and ignores empty numbers', () => {
    const q = { groupBy: [{ column: 'created_at', bucket: 'month' }], metrics: [{ fn: 'sum', column: 'total', alias: 'ca' }, { fn: 'avg', column: 'total', alias: 'moy' }, { fn: 'count', column: null, alias: 'n' }], orderBy: null, limit: 10 };
    expect(aggregateRows(rows, q)).toEqual([
      { created_at: '2026-01', ca: 15.5, moy: 7.75, n: 2 },
      { created_at: '2026-02', ca: 7, moy: 7, n: 2 },
    ]);
  });
});

describe('data_aggregate tool', () => {
  beforeEach(() => { jest.clearAllMocks(); });
  const run = (type, args, identity = admin) => dataToolService.execute({ tenantId: 't', identity, name: dataToolService.TOOL_AGGREGATE, connectorIds: ['c1'], args: { source: 'shop', resource: 'orders', ...args } });

  test('uses the database engine when the adapter has one, casting numerics', async () => {
    dataConnectorService.listActiveByTenant.mockResolvedValue([connector('postgres')]);
    mockAggregate.mockResolvedValue([{ status: 'paid', ca: '25.50' }]);
    const result = await run('postgres', { group_by: ['status'], metrics: [{ fn: 'sum', column: 'total', as: 'ca' }] });
    expect(result).toMatchObject({ success: true, rows: [{ status: 'paid', ca: 25.5 }] });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test('falls back to a bounded scan and flags a truncated extract', async () => {
    dataConnectorService.listActiveByTenant.mockResolvedValue([connector('airtable')]);
    mockQuery.mockResolvedValue(Array.from({ length: 100 }, () => ({ status: 'paid', total: 1 })));
    const result = await run('airtable', { group_by: ['status'], metrics: [{ fn: 'sum', column: 'total', as: 'ca' }] });
    expect(result).toMatchObject({ success: true, truncated: true, rows: [{ status: 'paid', ca: 100 }] });
    expect(mockQuery.mock.calls[0][2]).toMatchObject({ select: ['status', 'total'], limit: 100 });
  });

  test('a forbidden column is refused like any unavailable data and never reaches the source', async () => {
    dataConnectorService.listActiveByTenant.mockResolvedValue([connector('postgres')]);
    const result = await run('postgres', { group_by: ['email'] }, customer);
    expect(result).toEqual({ success: false, error: 'column_not_available' });
    expect(mockAggregate).not.toHaveBeenCalled();
  });

  test('the tool list exposes data_aggregate next to the others', async () => {
    dataConnectorService.listActiveByTenant.mockResolvedValue([connector('postgres')]);
    const tools = await dataToolService.buildTools('t', admin, ['c1']);
    expect(tools.map(t => t.function.name)).toEqual(['data_list_sources', 'data_query', 'data_aggregate']);
  });
});
