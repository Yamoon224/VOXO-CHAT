const { createAnthropicChatClient, toAnthropicMessages } = require('./anthropicChatClient');

function fakeSdk(response) {
  const calls = [];
  return { calls, messages: { create: async (req) => { calls.push(req); return response; } } };
}

const textResponse = (text) => ({
  id: 'msg_1', model: 'claude-sonnet-5-5', stop_reason: 'end_turn',
  content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 5 },
});

describe('anthropicChatClient', () => {
  test('moves system messages to the system param and maps usage', async () => {
    const sdk = fakeSdk(textResponse('Bonjour'));
    const client = createAnthropicChatClient({ sdk });
    const res = await client.chat.completions.create({
      model: 'm', max_tokens: 50, temperature: 1.7, presence_penalty: 0.1,
      messages: [{ role: 'system', content: 'Sois bref' }, { role: 'user', content: 'Salut' }],
    });
    expect(sdk.calls[0].system).toBe('Sois bref');
    expect(sdk.calls[0].messages).toEqual([{ role: 'user', content: [{ type: 'text', text: 'Salut' }] }]);
    expect(sdk.calls[0].temperature).toBe(1);
    expect(sdk.calls[0]).not.toHaveProperty('presence_penalty');
    expect(res.choices[0].message.content).toBe('Bonjour');
    expect(res.choices[0].finish_reason).toBe('stop');
    expect(res.usage).toEqual({ prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 });
  });

  test('replaces the en dash in generated text with a plain hyphen', async () => {
    const sdk = fakeSdk(textResponse('Tarifs – offre pro &#8211; promo'));
    const client = createAnthropicChatClient({ sdk });
    const res = await client.chat.completions.create({ model: 'm', messages: [{ role: 'user', content: 'Salut' }] });
    expect(res.choices[0].message.content).toBe('Tarifs - offre pro - promo');
  });

  test('converts tools and returns tool_calls', async () => {
    const sdk = fakeSdk({
      id: 'm', model: 'x', stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 },
      content: [{ type: 'tool_use', id: 'tu_1', name: 'data_query', input: { resource: 'orders' } }],
    });
    const client = createAnthropicChatClient({ sdk });
    const res = await client.chat.completions.create({
      model: 'm', messages: [{ role: 'user', content: 'x' }],
      tools: [{ type: 'function', function: { name: 'data_query', description: 'd', parameters: { type: 'object', properties: {} } } }],
    });
    expect(sdk.calls[0].tools[0]).toEqual({ name: 'data_query', description: 'd', input_schema: { type: 'object', properties: {} } });
    expect(sdk.calls[0].tool_choice).toEqual({ type: 'auto' });
    expect(res.choices[0].finish_reason).toBe('tool_calls');
    expect(res.choices[0].message.content).toBeNull();
    expect(res.choices[0].message.tool_calls[0]).toEqual({
      id: 'tu_1', type: 'function', function: { name: 'data_query', arguments: '{"resource":"orders"}' },
    });
  });

  test('replays tool results as one user turn and keeps tools declared for the final call', async () => {
    const sdk = fakeSdk(textResponse('Voici'));
    const client = createAnthropicChatClient({ sdk });
    await client.chat.completions.create({
      model: 'm',
      messages: [
        { role: 'user', content: 'commandes ?' },
        { role: 'assistant', content: null, tool_calls: [
          { id: 'a', type: 'function', function: { name: 'data_query', arguments: '{"x":1}' } },
          { id: 'b', type: 'function', function: { name: 'data_query', arguments: '{"x":2}' } },
        ] },
        { role: 'tool', tool_call_id: 'a', content: '{"ok":1}' },
        { role: 'tool', tool_call_id: 'b', content: '{"ok":2}' },
      ],
    });
    const req = sdk.calls[0];
    expect(req.messages[1].content.map(b => b.type)).toEqual(['tool_use', 'tool_use']);
    expect(req.messages[1].content[0].input).toEqual({ x: 1 });
    expect(req.messages[2].role).toBe('user');
    expect(req.messages[2].content.map(b => b.tool_use_id)).toEqual(['a', 'b']);
    expect(req.tools.map(t => t.name)).toEqual(['data_query']);
    expect(req.tool_choice).toEqual({ type: 'none' });
  });

  test('maps data-URL images to base64 image blocks', () => {
    const { messages } = toAnthropicMessages([{ role: 'user', content: [
      { type: 'text', text: 'Que vois-tu ?' },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,QUJD' } },
    ] }]);
    expect(messages[0].content[1]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } });
  });

  test('json mode adds an instruction and strips code fences', async () => {
    const sdk = fakeSdk(textResponse('```json\n{"a":1}\n```'));
    const client = createAnthropicChatClient({ sdk });
    const res = await client.chat.completions.create({
      model: 'm', messages: [{ role: 'user', content: 'x' }], response_format: { type: 'json_object' },
    });
    expect(sdk.calls[0].system).toMatch(/JSON/);
    expect(JSON.parse(res.choices[0].message.content)).toEqual({ a: 1 });
  });
});
