const { v4: uuidv4 } = require('uuid');
const messengerService = require('../services/messengerService');
const channelSettingsService = require('../services/channelSettingsService');
const { logChannelEvent } = require('../utils/channelLogger');

const currentSettings = tenant => tenant.settings?.channels?.messenger || {};
const errorMessage = error => error.response?.data?.error?.message || error.message || 'Impossible de joindre Meta';
const view = channel => channelSettingsService.sanitizeChannelStatus({ messenger: channel }).messenger;
const now = () => new Date().toISOString();

async function testMessengerConnection(req, res) {
  const tenant = req.tenant;
  const current = currentSettings(tenant);
  const token = req.body.accessToken || current.accessToken;
  if (!token) return res.status(400).json({ success: false, error: 'Le jeton d’accès de la Page est requis' });
  try {
    const page = await messengerService.getPage(token);
    const channel = await channelSettingsService.updateChannelSettings(tenant, 'messenger', {
      provider: 'meta', pageId: page.id, pageName: page.name || null, accessToken: token, lastError: null, lastTestedAt: now(), updatedAt: now(),
    });
    return res.json({ success: true, message: 'Connexion Meta vérifiée', data: { page, channel: view(channel) } });
  } catch (error) {
    await channelSettingsService.updateChannelSettings(tenant, 'messenger', { provider: 'meta', lastError: errorMessage(error), updatedAt: now() });
    return res.status(400).json({ success: false, error: errorMessage(error) });
  }
}

async function registerMessengerWebhook(req, res) {
  const tenant = req.tenant;
  const current = currentSettings(tenant);
  const token = req.body.accessToken || current.accessToken;
  const secret = req.body.appSecret || current.appSecret;
  if (!token || !secret) return res.status(400).json({ success: false, error: 'Le jeton d’accès de la Page et l’App Secret Meta sont requis' });
  try {
    const page = await messengerService.getPage(token);
    // Abonnement de l'application à la Page : au mieux, la configuration manuelle côté Meta reste possible.
    let subscribed = true;
    let subscriptionError = null;
    try { await messengerService.subscribePage(page.id, token); } catch (error) { subscribed = false; subscriptionError = errorMessage(error); }
    const verifyToken = current.verifyToken || uuidv4();
    const webhookUrl = channelSettingsService.getWebhookUrl(req, 'messenger', req.params.tenantId);
    const channel = await channelSettingsService.updateChannelSettings(tenant, 'messenger', {
      provider: 'meta', pageId: page.id, pageName: page.name || null, accessToken: token, appSecret: secret, verifyToken,
      webhookActive: true, pageSubscribed: subscribed, lastError: subscriptionError, updatedAt: now(),
    });
    logChannelEvent('info', 'channel.registered', { channel: 'messenger', provider: 'meta', tenantId: tenant.id, pageId: page.id, status: 'registered' });
    return res.json({ success: true, message: 'Configuration Meta enregistrée', data: { channel: view(channel) }, webhookUrl, verifyToken });
  } catch (error) {
    return res.status(400).json({ success: false, error: errorMessage(error) });
  }
}

async function deleteMessengerWebhook(req, res) {
  const tenant = req.tenant;
  const current = currentSettings(tenant);
  // Désabonnement au mieux : même en cas d'échec, le canal est coupé côté VOXO.
  if (current.pageId && current.accessToken) await messengerService.unsubscribePage(current.pageId, current.accessToken).catch(() => {});
  const channel = await channelSettingsService.updateChannelSettings(tenant, 'messenger', { webhookActive: false, pageSubscribed: false, lastError: null, updatedAt: now() });
  return res.json({ success: true, message: 'Canal Messenger désactivé', data: { channel: view(channel) } });
}

module.exports = { deleteMessengerWebhook, registerMessengerWebhook, testMessengerConnection };
