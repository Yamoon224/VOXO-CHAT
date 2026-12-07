jest.mock('../middleware/authMiddleware', () => ({
  authenticate: (req, res, next) => { req.user = { tenantId: 'tenant-1' }; next(); },
}));

let mockTenant;
const tenantWith = (messenger = {}) => ({
  id: 'tenant-1', name: 'Tenant test',
  settings: { channels: { messenger: { provider: 'meta', pageId: 'page-1', accessToken: 'page-token', appSecret: 'app-secret', verifyToken: 'verify-1', webhookActive: true, ...messenger } } },
  update: jest.fn(async function update(payload) { this.settings = payload.settings; return this; }),
});

jest.mock('../models', () => ({
  Tenant: { findByPk: jest.fn(async () => mockTenant), findOne: jest.fn(async () => mockTenant) },
}));
jest.mock('../services/inboundMessageService', () => ({ processInboundMessage: jest.fn(async () => ({ status: 'processed' })) }));
jest.mock('../services/messengerService', () => {
  const actual = jest.requireActual('../services/messengerService');
  return Object.assign(actual, {
    getPage: jest.fn(async () => ({ id: 'page-1', name: 'Ma Page' })),
    subscribePage: jest.fn(async () => ({ success: true })),
    unsubscribePage: jest.fn(async () => ({ success: true })),
    sendMessage: jest.fn(async () => ({})),
  });
});

const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const webhookRoutes = require('./webhookRoutes');
const inboundMessageService = require('../services/inboundMessageService');
const messengerService = require('../services/messengerService');

const app = express();
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf.toString('utf8'); } }));
app.use('/api/webhooks', webhookRoutes);

const body = (overrides = {}) => ({ object: 'page', entry: [{ id: 'page-1', messaging: [{ sender: { id: 'psid-1' }, recipient: { id: 'page-1' }, timestamp: 1780000000000, message: { mid: 'm1', text: 'Bonjour' } }] }], ...overrides });
const sign = (payload, secret = 'app-secret') => `sha256=${crypto.createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex')}`;
const post = (payload, signature = sign(payload)) => request(app).post('/api/webhooks/messenger/tenant-1').set('x-hub-signature-256', signature).send(payload);
const flush = () => new Promise(resolve => setImmediate(resolve));

describe('Messenger webhooks', () => {
  beforeEach(() => { jest.clearAllMocks(); mockTenant = tenantWith(); });

  test('GET answers the Meta subscribe challenge only with the right verify token', async () => {
    const ok = await request(app).get('/api/webhooks/messenger/tenant-1').query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'verify-1', 'hub.challenge': '4242' });
    expect([ok.status, ok.text]).toEqual([200, '4242']);
    const bad = await request(app).get('/api/webhooks/messenger/tenant-1').query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'nope', 'hub.challenge': '4242' });
    expect(bad.status).toBe(403);
  });

  test('POST with a bad signature is rejected and nothing is processed', async () => {
    const response = await post(body(), 'sha256=deadbeef');
    expect(response.status).toBe(401);
    await flush();
    expect(inboundMessageService.processInboundMessage).not.toHaveBeenCalled();
  });

  test('POST with a valid signature acknowledges, then processes the message and replies through the Page token', async () => {
    const response = await post(body());
    expect(response.status).toBe(200);
    await flush();
    expect(inboundMessageService.processInboundMessage).toHaveBeenCalledTimes(1);
    const call = inboundMessageService.processInboundMessage.mock.calls[0][0];
    expect(call.message).toMatchObject({ channel: 'messenger', externalConversationId: 'psid-1', text: 'Bonjour' });
    await call.sendReply('Salut', { suggestions: ['Prix'] });
    expect(messengerService.sendMessage).toHaveBeenCalledWith('page-token', 'psid-1', 'Salut', { suggestions: ['Prix'] });
  });

  test('events for another Page, echoes and an inactive channel are ignored', async () => {
    await post(body({ entry: [{ id: 'page-2', messaging: [{ sender: { id: 'p' }, recipient: { id: 'page-2' }, message: { mid: 'x', text: 'hi' } }] }] }));
    await post(body({ entry: [{ id: 'page-1', messaging: [{ sender: { id: 'p' }, recipient: { id: 'page-1' }, message: { mid: 'y', text: 'hi', is_echo: true } }] }] }));
    mockTenant = tenantWith({ webhookActive: false });
    const inactive = await post(body());
    expect(inactive.status).toBe(200);
    await flush();
    expect(inboundMessageService.processInboundMessage).not.toHaveBeenCalled();
  });

  test('a failing event is recorded without breaking the webhook response', async () => {
    inboundMessageService.processInboundMessage.mockResolvedValueOnce({ status: 'processed' }).mockRejectedValueOnce(new Error('boom'));
    const second = { sender: { id: 'psid-2' }, recipient: { id: 'page-1' }, message: { mid: 'm2', text: 'Deux' } };
    const payload = body(); payload.entry[0].messaging.push(second);
    await post(payload);
    await flush(); await flush();
    expect(inboundMessageService.processInboundMessage).toHaveBeenCalledTimes(2);
    expect(mockTenant.settings.channels.messenger.lastError).toBe('boom');
  });
});

describe('Messenger channel management', () => {
  beforeEach(() => { jest.clearAllMocks(); mockTenant = tenantWith({ webhookActive: false, verifyToken: undefined, appSecret: undefined }); });

  test('register verifies the Page, subscribes the app, and returns the webhook URL and verify token', async () => {
    const response = await request(app).post('/api/webhooks/messenger/tenant-1/register').send({ accessToken: 'page-token', appSecret: 's3cret' });
    expect(response.status).toBe(200);
    expect(response.body.webhookUrl).toMatch(/\/api\/webhooks\/messenger\/tenant-1$/);
    expect(response.body.verifyToken).toBeTruthy();
    expect(messengerService.subscribePage).toHaveBeenCalledWith('page-1', 'page-token');
    expect(response.body.data.channel).toMatchObject({ pageId: 'page-1', pageName: 'Ma Page', webhookActive: true, pageSubscribed: true });
    expect(response.body.data.channel).not.toHaveProperty('accessToken');
    expect(response.body.data.channel).not.toHaveProperty('appSecret');
  });

  test('register still succeeds when the automatic subscription fails, and says so', async () => {
    messengerService.subscribePage.mockRejectedValueOnce({ response: { data: { error: { message: 'permission manquante' } } } });
    const response = await request(app).post('/api/webhooks/messenger/tenant-1/register').send({ accessToken: 'page-token', appSecret: 's3cret' });
    expect(response.status).toBe(200);
    expect(response.body.data.channel).toMatchObject({ webhookActive: true, pageSubscribed: false, lastError: 'permission manquante' });
  });

  test('register requires the token and the app secret; a bad token is reported as an error', async () => {
    expect((await request(app).post('/api/webhooks/messenger/tenant-1/register').send({ accessToken: 'only-token' })).status).toBe(400);
    messengerService.getPage.mockRejectedValueOnce({ response: { data: { error: { message: 'Invalid OAuth access token' } } } });
    const bad = await request(app).post('/api/webhooks/messenger/tenant-1/register').send({ accessToken: 'bad', appSecret: 's' });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe('Invalid OAuth access token');
  });

  test('disconnect unsubscribes the Page (best effort) and deactivates the channel', async () => {
    mockTenant = tenantWith();
    messengerService.unsubscribePage.mockRejectedValueOnce(new Error('network'));
    const response = await request(app).delete('/api/webhooks/messenger/tenant-1/webhook');
    expect(response.status).toBe(200);
    expect(response.body.data.channel.webhookActive).toBe(false);
  });
});
