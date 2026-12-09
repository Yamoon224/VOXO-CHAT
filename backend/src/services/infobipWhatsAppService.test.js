jest.mock('../config/config', () => ({ whatsapp: { timeoutMs: 1000 } }));
jest.mock('axios', () => ({ request: jest.fn(), get: jest.fn() }));

const axios = require('axios');
const service = require('./infobipWhatsAppService');

const settings = { baseUrl: 'abc123.api.infobip.com', apiKey: 'key', sender: '+1 234 401 8090' };

beforeEach(() => jest.clearAllMocks());

test('normalizes the base url and rejects non Infobip hosts', () => {
  expect(service.normalizeBaseUrl('abc123.api.infobip.com/')).toBe('https://abc123.api.infobip.com');
  expect(() => service.normalizeBaseUrl('https://evil.example.com')).toThrow();
  expect(() => service.normalizeBaseUrl('http://abc123.api.infobip.com')).toThrow();
});

test('sends a text message with the App authorization and digits only numbers', async () => {
  axios.request.mockResolvedValue({ data: {} });
  await service.sendMessage(settings, '+225 01 02 03 04 05', 'Bonjour');
  expect(axios.request).toHaveBeenCalledWith(expect.objectContaining({
    method: 'post', url: 'https://abc123.api.infobip.com/whatsapp/1/message/text',
    data: { from: '12344018090', to: '2250102030405', content: { text: 'Bonjour' } },
    headers: expect.objectContaining({ Authorization: 'App key' }),
  }));
});

test('finds the sender among the account senders', async () => {
  axios.request.mockResolvedValue({ data: [{ sender: '12344018090', displayName: 'EZOUA', connectionStatus: 'CONNECTED' }] });
  await expect(service.getSender(settings)).resolves.toMatchObject({ displayName: 'EZOUA', connectionStatus: 'CONNECTED' });
  await expect(service.getSender({ ...settings, sender: '999' })).rejects.toMatchObject({ statusCode: 404 });
});

test('maps inbound text and media messages, one per result', () => {
  const results = service.mapInboundMessages({ results: [
    { from: '2250102030405', to: '12344018090', messageId: 'm1', receivedAt: '2026-12-09T10:00:00.000+0000', contact: { name: 'Alice' }, message: { type: 'TEXT', text: 'Bonjour' } },
    { from: '2250102030405', to: '12344018090', messageId: 'm2', message: { type: 'IMAGE', url: 'https://abc123.api.infobip.com/media/1', caption: 'photo' } },
    { from: '2250102030405', to: '12344018090', messageId: 'm3', message: { type: 'LOCATION' } },
  ] });
  expect(results[0].message).toMatchObject({ provider: 'infobip', externalMessageId: 'm1', externalConversationId: '2250102030405', text: 'Bonjour', metadata: { sender: '12344018090' } });
  expect(results[1].message).toMatchObject({ type: 'image', media: { reference: 'https://abc123.api.infobip.com/media/1' } });
  expect(results[2]).toMatchObject({ status: 'ignored', reason: 'unsupported_type' });
});

test('checks the webhook secret in constant time', () => {
  expect(service.verifySecret('s3cret', 's3cret')).toBe(true);
  expect(service.verifySecret('other', 's3cret')).toBe(false);
  expect(service.verifySecret(undefined, 's3cret')).toBe(false);
});

test('never sends the API key to a foreign media host', async () => {
  await expect(service.downloadMedia(settings, 'https://evil.example.com/x')).rejects.toMatchObject({ statusCode: 400 });
  expect(axios.get).not.toHaveBeenCalled();
});
