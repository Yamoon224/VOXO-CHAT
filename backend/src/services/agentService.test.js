jest.mock('../models', () => ({
  Agent: { findAll: jest.fn(), count: jest.fn(), findOne: jest.fn() },
  DataConnector: { count: jest.fn(async () => 1) }, AgentAction: {},
  sequelize: { transaction: jest.fn(work => work({ LOCK: { UPDATE: 'UPDATE' } })) },
}));
const { Agent } = require('../models');
const agentService = require('./agentService');

const agent = (slug, extra = {}) => ({ slug, isActive: true, isDefault: false, ...extra });

describe('agentService.resolve', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns null for a tenant without any agent (legacy behaviour)', async () => {
    Agent.findAll.mockResolvedValue([]);
    Agent.count.mockResolvedValue(0);
    await expect(agentService.resolve('t1', null)).resolves.toBeNull();
  });

  test('returns the default agent when none is requested', async () => {
    Agent.findAll.mockResolvedValue([agent('sales'), agent('support', { isDefault: true })]);
    expect((await agentService.resolve('t1', null)).slug).toBe('support');
  });

  test('returns the requested active agent', async () => {
    Agent.findAll.mockResolvedValue([agent('sales'), agent('support', { isDefault: true })]);
    expect((await agentService.resolve('t1', 'sales')).slug).toBe('sales');
  });

  test('unknown, inactive and malformed slugs share one 404', async () => {
    Agent.findAll.mockResolvedValue([agent('support', { isDefault: true })]); // "sales" inactive => filtered out
    for (const slug of ['sales', 'nope', "x'; drop"]) {
      await expect(agentService.resolve('t1', slug)).rejects.toMatchObject({ statusCode: 404, code: 'AGENT_NOT_FOUND' });
    }
  });
});

describe('agentService.update role, permissions and restrictions', () => {
  const stored = (extra = {}) => {
    const row = { slug: 'support', name: 'S', isDefault: false, connectorIds: ['c1', 'c2'], restrictions: {}, ...extra };
    row.update = jest.fn(async patch => Object.assign(row, patch));
    Agent.findOne.mockResolvedValue(row);
    return row;
  };

  test('defaults are permissive and permissions are coerced to booleans', async () => {
    const row = stored();
    await agentService.update('t', 'id', { permissions: { dataRead: false } });
    expect(row.permissions).toEqual({ dataRead: false, apiActions: true, charts: true, knowledge: true });
    expect(agentService.toPublic({ ...row, permissions: undefined }).permissions).toEqual({ dataRead: true, apiActions: true, charts: true, knowledge: true });
  });

  test('restrictions on a source the agent does not use are dropped', async () => {
    const row = stored();
    await agentService.update('t', 'id', { restrictions: { resources: { c1: ['orders'], zzz: ['x'] }, hiddenColumns: [' email ', 'email'], maxRows: 10 } });
    expect(row.restrictions).toEqual({ resources: { c1: ['orders'] }, hiddenColumns: ['email'], maxRows: 10 });
  });

  test('removing a source also removes its restrictions', async () => {
    const row = stored({ restrictions: { resources: { c1: ['orders'], c2: ['users'] }, maxRows: 5 } });
    await agentService.update('t', 'id', { connectorIds: ['c2'] });
    expect(row.restrictions.resources).toEqual({ c2: ['users'] });
  });

  test('allowed roles are de-duplicated', async () => {
    const row = stored();
    await agentService.update('t', 'id', { allowedRoles: ['admin', 'admin', 'customer'] });
    expect(row.allowedRoles).toEqual(['admin', 'customer']);
  });
});
