jest.mock('../config/config', () => ({ messenger: { graphApiUrl: 'https://graph.example', apiVersion: 'v22.0', timeoutMs: 1000 }, media: { maxBytes: 10 * 1024 * 1024 } }));

const crypto = require('crypto');
const messengerService = require('./messengerService');

const event = (message, extra = {}) => ({ sender: { id: 'psid-1' }, recipient: { id: 'page-1' }, timestamp: 1780000000000, message, ...extra });

describe('messengerService webhook helpers', () => {
  test('validates Meta signatures and the subscribe challenge', () => {
    const body = '{"object":"page"}';
    const signature = `sha256=${crypto.createHmac('sha256', 'secret').update(body).digest('hex')}`;
    expect(messengerService.verifySignature({ 'x-hub-signature-256': signature }, body, 'secret')).toBe(true);
    expect(messengerService.verifySignature({ 'x-hub-signature-256': signature }, `${body} `, 'secret')).toBe(false);
    expect(messengerService.verifySignature({}, body, 'secret')).toBe(false);
    expect(messengerService.verifyWebhookChallenge({ 'hub.mode': 'subscribe', 'hub.verify_token': 't', 'hub.challenge': 'c' }, 't')).toBe('c');
    expect(messengerService.verifyWebhookChallenge({ 'hub.mode': 'subscribe', 'hub.verify_token': 'x', 'hub.challenge': 'c' }, 't')).toBe(false);
    expect(messengerService.verifyWebhookChallenge({ 'hub.mode': 'subscribe', 'hub.verify_token': undefined, 'hub.challenge': 'c' }, undefined)).toBe(false);
  });

  test('extracts every messaging event of a batched webhook, and only for Pages', () => {
    const body = { object: 'page', entry: [{ id: 'page-1', messaging: [event({ mid: 'm1', text: 'a' }), event({ mid: 'm2', text: 'b' })] }, { id: 'page-2', messaging: [event({ mid: 'm3', text: 'c' })] }] };
    expect(messengerService.extractEvents(body).map(item => `${item.pageId}:${item.event.message.mid}`)).toEqual(['page-1:m1', 'page-1:m2', 'page-2:m3']);
    expect(messengerService.extractEvents({ object: 'instagram', entry: [{ id: 'x', messaging: [event({ mid: 'm' })] }] })).toEqual([]);
  });
});

describe('messengerService.mapInboundEvent', () => {
  test('maps a text message into the canonical format', () => {
    const { message } = messengerService.mapInboundEvent(event({ mid: 'm1', text: ' Bonjour ' }));
    expect(message).toMatchObject({ channel: 'messenger', provider: 'meta', externalMessageId: 'm1', externalConversationId: 'psid-1', type: 'text', text: 'Bonjour', metadata: { pageId: 'page-1' } });
  });

  test('maps image, audio and file attachments, and ignores unsupported ones', () => {
    const attach = type => messengerService.mapInboundEvent(event({ mid: `m-${type}`, attachments: [{ type, payload: { url: 'https://scontent.xx.fbcdn.net/a.jpg' } }] }));
    expect(attach('image').message).toMatchObject({ type: 'image', media: { reference: 'https://scontent.xx.fbcdn.net/a.jpg' } });
    expect(attach('audio').message.type).toBe('voice');
    expect(attach('file').message.type).toBe('document');
    expect(attach('video')).toMatchObject({ status: 'ignored', reason: 'unsupported_type' });
    expect(attach('location')).toMatchObject({ status: 'ignored' });
  });

  test('ignores echoes, read receipts and events without sender', () => {
    expect(messengerService.mapInboundEvent(event({ mid: 'm', text: 'x', is_echo: true }))).toMatchObject({ status: 'ignored', reason: 'echo' });
    expect(messengerService.mapInboundEvent({ sender: { id: 'p' }, read: { watermark: 1 } })).toMatchObject({ status: 'ignored', reason: 'unsupported_event' });
    expect(messengerService.mapInboundEvent({ message: { mid: 'm', text: 'x' } })).toMatchObject({ status: 'ignored' });
  });

  test('a quick reply returns the full suggestion text, not the truncated button title', () => {
    const { message } = messengerService.mapInboundEvent(event({ mid: 'm', text: 'Quels sont vos…', quick_reply: { payload: 'SUGGEST:Quels sont vos horaires d’ouverture ?' } }));
    expect(message.text).toBe('Quels sont vos horaires d’ouverture ?');
  });
});

describe('messengerService sending', () => {
  let calls;
  beforeEach(() => {
    calls = [];
    messengerService.client.request = jest.fn(async request => { calls.push(request); return { data: { message_id: 'out' } }; });
  });

  test('sends a short message with a bearer token and RESPONSE messaging type', async () => {
    await messengerService.sendMessage('token', 'psid-1', 'Salut');
    expect(calls[0]).toMatchObject({ method: 'post', url: '/v22.0/me/messages', headers: { Authorization: 'Bearer token' } });
    expect(calls[0].data).toEqual({ recipient: { id: 'psid-1' }, messaging_type: 'RESPONSE', message: { text: 'Salut' } });
    await expect(messengerService.sendMessage('', 'psid-1', 'x')).rejects.toMatchObject({ statusCode: 400 });
  });

  test('splits long messages under the 2000 characters limit', async () => {
    const text = Array.from({ length: 60 }, (_, i) => `Phrase numéro ${i} pour remplir le message.`).join(' ');
    await messengerService.sendMessage('token', 'psid-1', text);
    expect(calls.length).toBeGreaterThan(1);
    expect(calls.every(call => call.data.message.text.length <= 1900)).toBe(true);
    expect(calls.map(call => call.data.message.text).join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' '));
  });

  test('suggestions become quick replies on the last chunk only, titles cut to 20 characters', async () => {
    const long = 'x'.repeat(2500);
    await messengerService.sendMessage('token', 'psid-1', long, { suggestions: ['Quels sont vos horaires d’ouverture ?', 'Prix'] });
    const last = calls.at(-1).data.message;
    expect(calls.slice(0, -1).every(call => !call.data.message.quick_replies)).toBe(true);
    expect(last.quick_replies).toHaveLength(2);
    expect(last.quick_replies[0].title.length).toBeLessThanOrEqual(20);
    expect(last.quick_replies[0].payload).toBe('SUGGEST:Quels sont vos horaires d’ouverture ?');
  });

  test('attachments are sent by URL, with the caption as a follow-up message', async () => {
    await messengerService.sendImage('token', 'psid-1', 'https://files.example/a.png', 'Voici');
    expect(calls[0].data.message.attachment).toEqual({ type: 'image', payload: { url: 'https://files.example/a.png', is_reusable: false } });
    expect(calls[1].data.message).toEqual({ text: 'Voici' });
  });
});

describe('messengerService.downloadMedia', () => {
  test('refuses anything that is not served by Meta over https (SSRF guard)', async () => {
    for (const url of ['http://scontent.xx.fbcdn.net/a.jpg', 'https://evil.example/a.jpg', 'https://169.254.169.254/latest', 'https://fbcdn.net.evil.example/a.jpg', 'not a url']) {
      await expect(messengerService.downloadMedia(url)).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED' });
    }
  });
});

describe('messengerService.describeError', () => {
  test('explains a rejected Page token instead of a bare 401', () => {
    expect(messengerService.describeError({ response: { status: 401, data: {} } })).toMatch(/jeton d’accès de la Page/);
    expect(messengerService.describeError({ response: { status: 400, data: { error: { code: 190, message: 'x' } } } })).toMatch(/jeton d’accès de la Page/);
  });

  test('keeps Meta messages for other errors and falls back to the plain message', () => {
    expect(messengerService.describeError({ response: { status: 400, data: { error: { message: 'Permission manquante' } } } })).toBe('Permission manquante');
    expect(messengerService.describeError(new Error('boom'))).toBe('boom');
  });
});
