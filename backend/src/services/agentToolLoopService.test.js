jest.mock('../config/config', () => ({ agentAction: {
  maxToolIterations: 2, maxTokensPerTurn: 6000, reservedFinalTokens: 512,
  reservedCorrectionTokens: 256, maxToolCallsPerTurn: 4, maxToolResultChars: 4096,
} }));
jest.mock('./agentActionService', () => ({ listActiveByTenant: jest.fn() }));
jest.mock('./agentToolExecutorService', () => ({ execute: jest.fn() }));
jest.mock('./dataToolService', () => ({
  isDataTool: name => name === 'data_query' || name === 'data_list_sources',
  buildTools: jest.fn(async () => null), execute: jest.fn(),
}));
jest.mock('./identityService', () => ({ ANONYMOUS: { role: 'anonymous', sub: null, claims: {}, verified: false } }));

const config = require('../config/config');
const agentActionService = require('./agentActionService');
const agentToolExecutorService = require('./agentToolExecutorService');
const dataToolService = require('./dataToolService');
const { BUDGET_FALLBACK, loadTools, runWithTools, resolveToolCalls } = require('./agentToolLoopService');

const tool = { type: 'function', function: { name: 'check_order_status' } };
const action = { name: 'check_order_status' };
const answer = content => ({ choices: [{ message: { content } }], usage: { total_tokens: 20 } });
const toolCall = id => ({ choices: [{ message: { tool_calls: [{ id, function: { name: 'check_order_status', arguments: '{}' } }] } }], usage: { total_tokens: 20 } });

describe('agentToolLoopService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(config.agentAction, { maxToolIterations: 2, maxTokensPerTurn: 6000, reservedFinalTokens: 512, reservedCorrectionTokens: 256, maxToolCallsPerTurn: 4 });
  });

  test('agent permissions switch data reading and API actions off independently', async () => {
    const settings = { chatbot: { options: { features: { agentActions: true } } } };
    agentActionService.listActiveByTenant.mockResolvedValue([{ id: 'a1', name: 'check_order_status', description: '', parametersSchema: {} }]);
    dataToolService.buildTools.mockResolvedValueOnce([{ type: 'function', function: { name: 'data_query' } }]);
    const agent = { actionIds: ['a1'], connectorIds: ['c1'], restrictions: { maxRows: 5 } };
    const noData = await loadTools('t', settings, undefined, { ...agent, permissions: { dataRead: false, apiActions: true } });
    expect(noData.tools.map(t => t.function.name)).toEqual(['check_order_status']);
    const noActions = await loadTools('t', settings, undefined, { ...agent, permissions: { dataRead: true, apiActions: false } });
    expect(noActions.tools.map(t => t.function.name)).toEqual(['data_query', 'render_chart']);
    expect(dataToolService.buildTools).toHaveBeenLastCalledWith('t', expect.anything(), ['c1'], { maxRows: 5 });
    expect(noActions.actionsByName.get('data_query').restrictions).toEqual({ maxRows: 5 });
  });

  test('charts need data to plot and can be switched off per agent', async () => {
    const settings = { chatbot: { options: { features: { agentActions: true } } } };
    agentActionService.listActiveByTenant.mockResolvedValue([]);
    const dataTool = [{ type: 'function', function: { name: 'data_query' } }];
    dataToolService.buildTools.mockResolvedValueOnce(dataTool);
    const off = await loadTools('t', settings, undefined, { connectorIds: ['c1'], actionIds: [], permissions: { charts: false } });
    expect(off.tools.map(t => t.function.name)).toEqual(['data_query']);
    dataToolService.buildTools.mockResolvedValueOnce(null);
    expect((await loadTools('t', settings, undefined, { connectorIds: [], actionIds: [] })).tools).toBeUndefined();
  });

  test('render_chart validates the spec, collects it out of band and caps charts per turn', async () => {
    const actionsByName = new Map([['render_chart', { kind: 'chart', name: 'render_chart' }]]);
    const call = (id, args) => ({ id, function: { name: 'render_chart', arguments: JSON.stringify(args) } });
    const good = { type: 'bar', title: 'T', labels: ['a', 'b'], series: [{ name: 's', values: [1, 2] }] };
    const charts = [];
    const { messages } = await resolveToolCalls([call('1', good), call('2', { ...good, type: 'radar' }), call('3', good), call('4', good), call('5', good)], actionsByName, 10, 't', undefined, charts);
    expect(charts).toHaveLength(3);
    expect(messages.map(m => JSON.parse(m.content).error)).toEqual([undefined, 'invalid_chart_type', undefined, undefined, 'chart_limit_reached']);
    expect(agentToolExecutorService.execute).not.toHaveBeenCalled();
  });

  test('does not load tools when the tenant has not enabled the feature and no data source is linked', async () => {
    const result = await loadTools('tenant-1', { chatbot: { options: { features: { agentActions: false } } } });
    expect(result.tools).toBeUndefined();
    expect(agentActionService.listActiveByTenant).not.toHaveBeenCalled();
  });

  test('an agent only gets its own API actions and data sources', async () => {
    const settings = { chatbot: { options: { features: { agentActions: true } } } };
    agentActionService.listActiveByTenant.mockResolvedValue([
      { id: 'a1', name: 'check_order_status', description: '', parametersSchema: {} },
      { id: 'a2', name: 'refund', description: '', parametersSchema: {} },
    ]);
    dataToolService.buildTools.mockResolvedValueOnce([{ type: 'function', function: { name: 'data_query' } }]);
    const result = await loadTools('t', settings, undefined, { actionIds: ['a1'], connectorIds: ['c1'] });
    expect(dataToolService.buildTools).toHaveBeenCalledWith('t', expect.anything(), ['c1'], undefined);
    expect(result.tools.map(t => t.function.name)).toEqual(['data_query', 'render_chart', 'check_order_status']);
    expect(result.actionsByName.get('data_query').connectorIds).toEqual(['c1']);
    expect(result.actionsByName.has('refund')).toBe(false);
  });

  test('returns an answered stop reason without a tool call', async () => {
    const callCompletion = jest.fn().mockResolvedValue(answer('Réponse directe'));
    const result = await runWithTools({ messages: [{ role: 'user', content: 'bonjour' }], tools: [tool], actionsByName: new Map(), callCompletion });
    expect(result).toMatchObject({ content: 'Réponse directe', tokensUsed: 20, stopReason: 'answered', toolCalls: 0, llmCalls: 1 });
    expect(callCompletion).toHaveBeenCalledWith(expect.any(Array), [tool], expect.objectContaining({ maxOutputTokens: 1000 }));
  });

  test('executes a tool and feeds its result back to the final text call', async () => {
    agentToolExecutorService.execute.mockResolvedValue({ success: true, data: { status: 'shipped' } });
    const callCompletion = jest.fn().mockResolvedValueOnce(toolCall('call-1')).mockResolvedValueOnce(answer('Commande expédiée'));
    const result = await runWithTools({ messages: [], tools: [tool], actionsByName: new Map([[action.name, action]]), callCompletion });
    expect(agentToolExecutorService.execute).toHaveBeenCalledWith(action, {});
    expect(callCompletion).toHaveBeenLastCalledWith(expect.any(Array), [tool], expect.any(Object));
    expect(result).toMatchObject({ content: 'Commande expédiée', stopReason: 'answered', toolCalls: 1, llmCalls: 2 });
  });

  test('enforces the total tool-call limit and returns tool errors for excess calls', async () => {
    config.agentAction.maxToolCallsPerTurn = 1;
    agentToolExecutorService.execute.mockResolvedValue({ success: true });
    const first = { choices: [{ message: { tool_calls: [
      { id: 'one', function: { name: action.name, arguments: '{}' } },
      { id: 'two', function: { name: action.name, arguments: '{}' } },
    ] } }], usage: { total_tokens: 10 } };
    const callCompletion = jest.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(answer('Réponse finale'));
    const result = await runWithTools({ messages: [], tools: [tool], actionsByName: new Map([[action.name, action]]), callCompletion });
    expect(agentToolExecutorService.execute).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ stopReason: 'max_tool_calls', toolCalls: 1 });
    const toolMessages = callCompletion.mock.calls[1][0].filter(message => message.role === 'tool');
    expect(JSON.parse(toolMessages[1].content)).toEqual({ success: false, error: 'tool_call_limit_reached' });
  });

  test('falls back without a final LLM call when even the final reserve is unsafe', async () => {
    config.agentAction.maxTokensPerTurn = 1024;
    config.agentAction.reservedFinalTokens = 512;
    config.agentAction.reservedCorrectionTokens = 256;
    const callCompletion = jest.fn();
    const result = await runWithTools({ messages: [{ role: 'user', content: 'x'.repeat(5000) }], tools: [tool], actionsByName: new Map(), callCompletion });
    expect(result).toMatchObject({ content: BUDGET_FALLBACK, stopReason: 'fallback_no_budget', llmCalls: 0 });
    expect(callCompletion).not.toHaveBeenCalled();
  });

  describe('RBAC', () => {
    const settings = { chatbot: { options: { features: { agentActions: true } } } };
    const adminOnly = { name: 'refund_order', description: 'd', parametersSchema: {}, allowedRoles: ['admin'] };

    test('une action restreinte est masquée aux autres rôles et visible du rôle autorisé', async () => {
      agentActionService.listActiveByTenant.mockResolvedValue([action, adminOnly]);
      const anon = await loadTools('t1', settings);
      expect([...anon.actionsByName.keys()]).toEqual(['check_order_status']);
      const admin = await loadTools('t1', settings, { role: 'admin', sub: 'a', claims: {}, verified: true });
      expect([...admin.actionsByName.keys()].sort()).toEqual(['check_order_status', 'refund_order']);
    });

    test('un tool call vers une action masquée est refusé même si le LLM la nomme', async () => {
      agentActionService.listActiveByTenant.mockResolvedValue([action, adminOnly]);
      const { actionsByName } = await loadTools('t1', settings);
      const { messages } = await resolveToolCalls([{ id: 'c1', function: { name: 'refund_order', arguments: '{}' } }], actionsByName, 4, 't1');
      expect(JSON.parse(messages[0].content)).toEqual({ success: false, error: 'unknown_tool' });
      expect(agentToolExecutorService.execute).not.toHaveBeenCalled();
    });

    test("les outils de données reçoivent l'identité vérifiée, pas celle des arguments", async () => {
      const identity = { role: 'customer', sub: 'c1', claims: {}, verified: true };
      dataToolService.execute.mockResolvedValue({ success: true, rows: [] });
      const actionsByName = new Map([['data_query', { kind: 'data', name: 'data_query' }]]);
      await resolveToolCalls([{ id: 'c1', function: { name: 'data_query', arguments: JSON.stringify({ source: 's', role: 'admin', identity: { role: 'admin' } }) } }], actionsByName, 4, 't1', identity);
      expect(dataToolService.execute).toHaveBeenCalledWith(expect.objectContaining({ tenantId: 't1', identity, name: 'data_query' }));
    });
  });
});
