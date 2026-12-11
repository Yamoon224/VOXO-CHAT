const config = require('../config/config');
const agentActionService = require('./agentActionService');
const agentToolExecutorService = require('./agentToolExecutorService');
const agentTurnBudgetService = require('./agentTurnBudgetService');
const dataToolService = require('./dataToolService');
const chartService = require('./chartService');
const identityService = require('./identityService');

const BUDGET_FALLBACK = "Désolé, je ne peux pas traiter cette demande de façon fiable pour le moment. Veuillez réessayer plus tard.";

function toToolDefinitions(actions) {
  return actions.map(action => ({ type: 'function', function: {
    name: action.name, description: action.description, parameters: action.parametersSchema,
  } }));
}

function roleAllowed(action, identity) {
  const roles = action.allowedRoles;
  return !Array.isArray(roles) || roles.length === 0 || roles.includes(identity.role);
}

// `identity` : rôle vérifié de la conversation (anonymous par défaut). Il filtre
// les actions API (allowedRoles) et les données accessibles.
async function loadTools(tenantId, tenantSettings, identity = identityService.ANONYMOUS, agent = null) {
  // Le mode agentique n'active que les actions API : une source de données explicitement liée à l'agent reste lisible même s'il est désactivé.
  const agentic = tenantSettings?.chatbot?.options?.features?.agentActions === true;
  const hasLinkedData = Array.isArray(agent?.connectorIds) && agent.connectorIds.length > 0;
  if (!agentic && !hasLinkedData) {
    return { tools: undefined, actionsByName: new Map() };
  }
  const actions = (!agentic ? [] : await agentActionService.listActiveByTenant(tenantId))
    .filter(action => !dataToolService.isDataTool(action.name) && roleAllowed(action, identity))
    .filter(action => !agent || (agent.permissions?.apiActions !== false && (agent.actionIds || []).includes(action.id)));
  const connectorIds = agent ? (agent.connectorIds || []) : undefined;
  const restrictions = agent?.restrictions && Object.keys(agent.restrictions).length ? agent.restrictions : undefined;
  const dataTools = agent?.permissions?.dataRead === false ? null : await dataToolService.buildTools(tenantId, identity, connectorIds, restrictions);
  // Graphiques : seulement si l'agent peut lire des données (sinon il n'aurait rien à tracer) et que la permission n'est pas retirée.
  const chartTool = dataTools && agent?.permissions?.charts !== false ? chartService.definition() : null;
  const tools = [...(dataTools || []), ...(chartTool ? [chartTool] : []), ...toToolDefinitions(actions)];
  // Sources rattachées à l'agent mais aucune table autorisée pour ce rôle : l'agent doit le dire, pas répondre « je ne sais pas ».
  const dataRestricted = !dataTools && agent?.permissions?.dataRead !== false && Array.isArray(connectorIds) && connectorIds.length > 0;
  if (!tools.length) return { tools: undefined, actionsByName: new Map(), dataRestricted };
  const actionsByName = new Map(actions.map(action => [action.name, action]));
  for (const tool of dataTools || []) actionsByName.set(tool.function.name, { kind: 'data', name: tool.function.name, connectorIds, restrictions });
  if (chartTool) actionsByName.set(chartService.TOOL_CHART, { kind: 'chart', name: chartService.TOOL_CHART });
  return { tools, actionsByName, dataRestricted };
}

async function resolveToolCalls(toolCalls, actionsByName, remainingCalls, tenantId, identity = identityService.ANONYMOUS, charts = []) {
  const messages = [];
  let executed = 0;
  for (const call of toolCalls) {
    const action = actionsByName.get(call.function.name);
    let args = {};
    try { args = JSON.parse(call.function.arguments || '{}'); } catch { args = {}; }
    let toolResult;
    if (!action) toolResult = { success: false, error: 'unknown_tool' };
    else if (executed >= remainingCalls) toolResult = { success: false, error: 'tool_call_limit_reached' };
    else {
      if (action.kind === 'chart') {
        const { chart, error } = chartService.validate(args);
        if (error) toolResult = { success: false, error };
        else if (charts.length >= chartService.MAX_CHARTS_PER_TURN) toolResult = { success: false, error: 'chart_limit_reached' };
        else { charts.push(chart); toolResult = { success: true, displayed: true, note: "Le graphique est affiché à l'utilisateur ; ajoute une courte analyse en texte." }; }
      } else toolResult = action.kind === 'data'
        ? await dataToolService.execute({ tenantId, identity, name: action.name, args, connectorIds: action.connectorIds, restrictions: action.restrictions })
        : await agentToolExecutorService.execute(action, args);
      executed += 1;
      console.info('agent_tool_execution', { tenantId, actionName: action.name });
    }
    messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(toolResult) });
  }
  return { messages, executed };
}

function finish(content, budget, stopReason, toolCalls, tenantId, charts = []) {
  const summary = budget.summary();
  console.info('agent_turn_budget', { ...summary, tenantId, stopReason, toolCalls });
  return { content, tokensUsed: summary.tokensUsed, stopReason, toolCalls, llmCalls: summary.llmCalls, budget, charts };
}

async function runWithTools({ messages, tools, actionsByName, callCompletion, tenantId, identity, budget = agentTurnBudgetService.create(), maxOutputTokens = 1000 }) {
  const conversation = [...messages];
  let toolCalls = 0;
  const charts = [];
  let stopReason = 'max_iterations';

  for (let iteration = 0; iteration < config.agentAction.maxToolIterations; iteration += 1) {
    const prepared = budget.prepareCall({
      messages: conversation,
      tools,
      desiredOutputTokens: maxOutputTokens,
      reservedTokens: config.agentAction.reservedFinalTokens + config.agentAction.reservedCorrectionTokens,
    });
    if (!prepared) { stopReason = 'token_budget'; break; }

    const completion = await callCompletion(conversation, tools, { maxOutputTokens: prepared.maxOutputTokens });
    budget.recordCompletion(completion, prepared);
    const choice = completion.choices[0].message;
    if (!choice.tool_calls?.length) return finish(choice.content, budget, 'answered', toolCalls, tenantId, charts);

    conversation.push(choice);
    const resolved = await resolveToolCalls(choice.tool_calls, actionsByName, config.agentAction.maxToolCallsPerTurn - toolCalls, tenantId, identity, charts);
    toolCalls += resolved.executed;
    conversation.push(...resolved.messages);
    if (toolCalls >= config.agentAction.maxToolCallsPerTurn) {
      stopReason = 'max_tool_calls';
      break;
    }
  }

  const finalPrepared = budget.prepareCall({
    messages: conversation,
    desiredOutputTokens: config.agentAction.reservedFinalTokens,
    minimumOutputTokens: config.agentAction.reservedFinalTokens,
    reservedTokens: config.agentAction.reservedCorrectionTokens,
  });
  if (!finalPrepared) return finish(BUDGET_FALLBACK, budget, 'fallback_no_budget', toolCalls, tenantId, charts);

  const finalCompletion = await callCompletion(conversation, undefined, { maxOutputTokens: finalPrepared.maxOutputTokens });
  budget.recordCompletion(finalCompletion, finalPrepared);
  return finish(finalCompletion.choices[0].message.content, budget, stopReason, toolCalls, tenantId, charts);
}

module.exports = { BUDGET_FALLBACK, loadTools, runWithTools, resolveToolCalls };
