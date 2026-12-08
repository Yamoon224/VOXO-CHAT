const messengerService = require('../services/messengerService');
const messengerMediaService = require('../services/messengerMediaService');
const channelSettingsService = require('../services/channelSettingsService');
const inboundMessageService = require('../services/inboundMessageService');
const { logChannelEvent } = require('../utils/channelLogger');

function logIgnored(tenantId, result) {
  logChannelEvent('info', 'webhook.ignored', { channel: 'messenger', provider: 'meta', tenantId, status: 'ignored', reason: result.reason });
}

function verifyMessengerWebhook(req, res) {
  const challenge = messengerService.verifyWebhookChallenge(req.query, req.tenant?.settings?.channels?.messenger?.verifyToken);
  return challenge ? res.status(200).send(challenge) : res.sendStatus(403);
}

async function handleEvent(tenant, settings, { pageId, event }) {
  const mapped = messengerService.mapInboundEvent(event);
  if (mapped.status === 'ignored') return logIgnored(tenant.id, mapped);
  // Une seule Page par canal : un évènement d'une autre Page est ignoré.
  if (pageId !== settings.pageId || (mapped.message.metadata.pageId && mapped.message.metadata.pageId !== settings.pageId)) {
    return logIgnored(tenant.id, { reason: 'page_mismatch' });
  }
  await channelSettingsService.updateChannelSettings(tenant, 'messenger', { lastWebhookAt: new Date().toISOString(), lastError: null, updatedAt: new Date().toISOString() });
  const result = await inboundMessageService.processInboundMessage({
    tenant, message: mapped.message,
    sendReply: (text, options) => messengerService.sendMessage(settings.accessToken, mapped.message.externalConversationId, text, options || {}),
    loadMedia: (message) => messengerMediaService.loadMedia(message),
  });
  if (result.status === 'ignored') logIgnored(tenant.id, result);
  return undefined;
}

async function handleMessengerWebhook(req, res) {
  const tenant = req.tenant;
  const settings = tenant?.settings?.channels?.messenger;
  if (!settings?.webhookActive || !settings.appSecret || !settings.accessToken) return res.status(200).send('Messenger not configured');
  if (!messengerService.verifySignature(req.headers, req.rawBody, settings.appSecret)) return res.sendStatus(401);
  // Meta exige une réponse rapide : on accuse réception puis on traite.
  res.status(200).send('EVENT_RECEIVED');
  for (const item of messengerService.extractEvents(req.body)) {
    try {
      await handleEvent(tenant, settings, item);
    } catch (error) {
      logChannelEvent('error', 'webhook.processing_failed', { channel: 'messenger', provider: 'meta', tenantId: tenant.id, status: 'error', error });
      await channelSettingsService.updateChannelSettings(tenant, 'messenger', { lastError: messengerService.describeError(error), updatedAt: new Date().toISOString() });
    }
  }
  return undefined;
}

module.exports = { handleMessengerWebhook, verifyMessengerWebhook };
