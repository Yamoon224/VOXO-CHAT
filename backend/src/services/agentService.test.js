jest.mock('../models', () => ({
  Agent: { findAll: jest.fn(), count: jest.fn() },
  DataConnector: {}, AgentAction: {}, sequelize: {},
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
