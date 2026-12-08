// Adaptateur : expose `client.chat.completions.create(...)` au format chat.completions
// au-dessus de l'API Messages native d'Anthropic. Le reste du backend (boucle
// d'outils, vision, prompts) continue de parler le format chat-completions.
const Anthropic = require('@anthropic-ai/sdk');
const { normalizeDashes } = require('../../utils/dashNormalizer');

const DEFAULT_MAX_TOKENS = 1000;
const JSON_INSTRUCTION = 'Réponds uniquement avec un unique objet JSON valide, sans texte avant ni après, sans bloc de code.';

const STOP_REASONS = { end_turn: 'stop', stop_sequence: 'stop', max_tokens: 'length', tool_use: 'tool_calls' };

function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.filter(p => p?.type === 'text').map(p => p.text).join('\n');
}

function imageBlock(url) {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(url || '');
  if (match) return { type: 'image', source: { type: 'base64', media_type: match[1], data: match[2] } };
  return { type: 'image', source: { type: 'url', url } };
}

function userBlocks(content) {
  if (typeof content === 'string') return content ? [{ type: 'text', text: content }] : [];
  if (!Array.isArray(content)) return [];
  return content.map(part => {
    if (part?.type === 'image_url') return imageBlock(part.image_url?.url);
    return { type: 'text', text: part?.text ?? '' };
  });
}

function parseArguments(raw) {
  if (raw && typeof raw === 'object') return raw;
  try { return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}

/** Convertit les messages chat.completions en { system, messages } Anthropic. */
function toAnthropicMessages(messages) {
  const system = [];
  const out = [];
  const push = (role, blocks) => {
    if (blocks.length === 0) return;
    const last = out[out.length - 1];
    if (last && last.role === role) last.content.push(...blocks);
    else out.push({ role, content: [...blocks] });
  };

  for (const message of messages) {
    if (message.role === 'system') {
      const text = textOf(message.content);
      if (text) system.push(text);
    } else if (message.role === 'user') {
      push('user', userBlocks(message.content));
    } else if (message.role === 'assistant') {
      const blocks = [];
      const text = textOf(message.content);
      if (text) blocks.push({ type: 'text', text });
      for (const call of message.tool_calls || []) {
        blocks.push({
          type: 'tool_use', id: call.id, name: call.function.name, input: parseArguments(call.function.arguments),
        });
      }
      push('assistant', blocks);
    } else if (message.role === 'tool') {
      push('user', [{ type: 'tool_result', tool_use_id: message.tool_call_id, content: textOf(message.content) }]);
    }
  }
  return { system: system.join('\n\n'), messages: out };
}

function toAnthropicTools(tools) {
  return tools.map(tool => ({
    name: tool.function.name,
    description: tool.function.description || '',
    input_schema: tool.function.parameters || { type: 'object', properties: {} },
  }));
}

function stripFence(text) {
  const match = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i.exec(text);
  return match ? match[1] : text;
}

function toChatCompletion(response, wantsJson) {
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const toolCalls = response.content.filter(b => b.type === 'tool_use').map(b => ({
    id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input ?? {}) },
  }));
  // Toute génération IA passe ici : le tiret demi-cadratin y est remplacé par « - ».
  const content = text ? normalizeDashes(wantsJson ? stripFence(text) : text) : null;
  const input = response.usage?.input_tokens || 0;
  const output = response.usage?.output_tokens || 0;
  return {
    id: response.id,
    model: response.model,
    choices: [{
      index: 0,
      message: { role: 'assistant', content, ...(toolCalls.length ? { tool_calls: toolCalls } : {}) },
      finish_reason: STOP_REASONS[response.stop_reason] || 'stop',
    }],
    usage: { prompt_tokens: input, completion_tokens: output, total_tokens: input + output },
  };
}

function createAnthropicChatClient({ apiKey, baseURL, sdk } = {}) {
  const anthropic = sdk || (baseURL
    ? new Anthropic({ baseURL, authToken: apiKey, apiKey: null })
    : new Anthropic({ apiKey }));

  async function create(params) {
    const { system, messages } = toAnthropicMessages(params.messages || []);
    const wantsJson = ['json_object', 'json_schema'].includes(params.response_format?.type);
    const systemText = wantsJson ? [system, JSON_INSTRUCTION].filter(Boolean).join('\n\n') : system;

    const request = {
      model: params.model,
      max_tokens: params.max_tokens || params.max_completion_tokens || DEFAULT_MAX_TOKENS,
      messages,
      ...(systemText ? { system: systemText } : {}),
      ...(typeof params.temperature === 'number' ? { temperature: Math.min(Math.max(params.temperature, 0), 1) } : {}),
    };
    if (params.tools?.length) {
      request.tools = toAnthropicTools(params.tools);
      request.tool_choice = { type: 'auto' };
    } else {
      // L'API exige des définitions d'outils dès que l'historique contient des
      // tool_use/tool_result (appel final sans outils) : on les déclare, interdits.
      const used = [...new Set(messages.flatMap(m => m.content.filter(b => b.type === 'tool_use').map(b => b.name)))];
      if (used.length) {
        request.tools = used.map(name => ({ name, description: name, input_schema: { type: 'object', properties: {} } }));
        request.tool_choice = { type: 'none' };
      }
    }
    return toChatCompletion(await anthropic.messages.create(request), wantsJson);
  }

  return { chat: { completions: { create } }, provider: 'anthropic' };
}

module.exports = { createAnthropicChatClient, toAnthropicMessages, toAnthropicTools, toChatCompletion };
