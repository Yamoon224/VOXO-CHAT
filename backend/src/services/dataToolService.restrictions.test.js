const mockQuery = jest.fn(async () => [{ id: 1 }]);
jest.mock('./dataConnectorService', () => ({ listActiveByTenant: jest.fn(), decryptCredentials: jest.fn(() => ({})) }));
jest.mock('./dataAccess', () => ({ get: jest.fn(() => ({ query: mockQuery })) }));
const dataConnectorService = require('./dataConnectorService');
const dataToolService = require('./dataToolService');
const { restrictConnector } = require('./dataAccess/accessPolicy');

const col = name => ({ name, type: 'text' });
const connector = {
  id: 'c1', name: 'shop', description: '', type: 'postgres',
  schemaCache: { resources: { orders: { columns: [col('id'), col('email'), col('total')] }, users: { columns: [col('id'), col('password')] } } },
  accessPolicy: { resources: {
    orders: { roles: { admin: { columns: '*' } } },
    users: { roles: { admin: { columns: '*' } } },
  } },
};
const admin = { role: 'admin', sub: 'u1', claims: {}, verified: true };
const ask = (restrictions, args) => dataToolService.execute({
  tenantId: 't', identity: admin, name: dataToolService.TOOL_QUERY, connectorIds: ['c1'], restrictions,
  args: { source: 'shop', ...args },
});

describe('agent restrictions on data access', () => {
  beforeEach(() => { dataConnectorService.listActiveByTenant.mockResolvedValue([connector]); mockQuery.mockClear(); });

  test('restrictConnector never widens and leaves the original untouched', () => {
    const restricted = restrictConnector(connector, { resources: { c1: ['orders'] }, hiddenColumns: ['email'] });
    expect(Object.keys(restricted.accessPolicy.resources)).toEqual(['orders']);
    expect(restricted.accessPolicy.resources.orders.roles.admin.columns).toEqual(['id', 'total']);
    expect(Object.keys(connector.accessPolicy.resources)).toEqual(['orders', 'users']);
    expect(connector.accessPolicy.resources.orders.roles.admin.columns).toBe('*');
  });

  test('a resource outside the agent list is refused like an unknown one', async () => {
    const result = await ask({ resources: { c1: ['orders'] } }, { resource: 'users' });
    expect(result).toEqual({ success: false, error: 'not_available' });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  test('hidden columns cannot be selected nor filtered', async () => {
    const restrictions = { hiddenColumns: ['email'] };
    expect((await ask(restrictions, { resource: 'orders', select: ['email'] })).error).toBe('column_not_available');
    expect((await ask(restrictions, { resource: 'orders', filters: [{ column: 'email', op: 'eq', value: 'a' }] })).error).toBe('column_not_available');
    const ok = await ask(restrictions, { resource: 'orders' });
    expect(ok.success).toBe(true);
    expect(mockQuery.mock.calls[0][2].select).toEqual(['id', 'total']);
  });

  test('maxRows caps the limit asked by the model', async () => {
    await ask({ maxRows: 3 }, { resource: 'orders', limit: 50 });
    expect(mockQuery.mock.calls[0][2].limit).toBe(3);
  });

  test('tool catalog only lists what the agent may see', async () => {
    const tools = await dataToolService.buildTools('t', admin, ['c1'], { resources: { c1: ['orders'] }, hiddenColumns: ['email'] });
    const description = tools[1].function.description;
    expect(description).toMatch(/orders\[id, total\]/);
    expect(description).not.toMatch(/users|email|password/);
  });
});
