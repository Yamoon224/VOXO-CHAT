jest.mock('./dataConnectorService', () => ({ listActiveByTenant: jest.fn(), decryptCredentials: jest.fn(() => ({})) }));
jest.mock('./dataAccess', () => ({ get: jest.fn(() => ({ query: jest.fn(async () => [{ id: 1 }]) })) }));
const dataConnectorService = require('./dataConnectorService');
const dataToolService = require('./dataToolService');

const connector = (id, name) => ({
  id, name, description: '', type: 'postgres',
  schemaCache: { resources: { orders: { columns: [{ name: 'id', type: 'integer' }] } } },
  accessPolicy: { resources: { orders: { roles: { admin: { columns: '*' } } } } },
});
const admin = { role: 'admin', sub: 'u1', claims: {}, verified: true };

describe('dataToolService agent scoping', () => {
  beforeEach(() => {
    dataConnectorService.listActiveByTenant.mockResolvedValue([connector('a', 'src_a'), connector('b', 'src_b')]);
  });

  test('a source outside the agent scope is reported like an unknown source', async () => {
    const result = await dataToolService.execute({
      tenantId: 't', identity: admin, name: dataToolService.TOOL_QUERY, connectorIds: ['a'],
      args: { source: 'src_b', resource: 'orders' },
    });
    expect(result.success).toBe(false);
  });

  test('an empty scope exposes no tool at all', async () => {
    await expect(dataToolService.buildTools('t', admin, [])).resolves.toBeNull();
  });

  test('without agent (undefined scope) every source stays available', async () => {
    const tools = await dataToolService.buildTools('t', admin, undefined);
    expect(tools).not.toBeNull();
    expect(tools[1].function.description).toMatch(/src_a/);
    expect(tools[1].function.description).toMatch(/src_b/);
  });
});
