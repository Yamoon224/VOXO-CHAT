const { v4: uuidv4 } = require('uuid');
const infobipWhatsAppService = require('../services/infobipWhatsAppService');
const whatsappService = require('../services/whatsappService');
const channelSettingsService = require('../services/channelSettingsService');
const { logChannelEvent } = require('../utils/channelLogger');

function currentSettings(tenant) { return tenant.settings?.channels?.whatsapp || {}; }
function errorMessage(error) { return error.response?.data?.error?.message || error.message || 'Impossible de joindre Meta'; }

function infobipSettings(req) {
  const current = currentSettings(req.tenant);
  const keep = current.provider === 'infobip' ? current : {};
  const { baseUrl, apiKey, sender } = req.body;
  return {
    baseUrl: baseUrl ? infobipWhatsAppService.normalizeBaseUrl(baseUrl) : keep.baseUrl,
    apiKey: apiKey || keep.apiKey, sender: sender || keep.sender,
    webhookSecret: keep.webhookSecret,
  };
}

function infobipError(error) {
  return error.response?.data?.requestError?.serviceException?.text || error.message || 'Impossible de joindre Infobip';
}

async function testInfobipConnection(req, res) {
  const tenant = req.tenant;
  try {
    const settings = infobipSettings(req);
    if (!settings.baseUrl || !settings.apiKey || !settings.sender) return res.status(400).json({ success: false, error: 'L’URL de base, la clé API et le numéro expéditeur Infobip sont requis' });
    const sender = await infobipWhatsAppService.getSender(settings);
    const channel = await channelSettingsService.updateChannelSettings(tenant, 'whatsapp', {
      provider: 'infobip', ...settings, sender: infobipWhatsAppService.digits(settings.sender), displayPhoneNumber: sender.sender, verifiedName: sender.displayName,
      qualityRating: sender.qualityRating, lastError: null, lastTestedAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
    return res.json({ success: true, message: 'Connexion Infobip vérifiée', data: { phoneNumber: sender, channel: channelSettingsService.sanitizeChannelStatus({ whatsapp: channel }).whatsapp } });
  } catch (error) {
    const message = infobipError(error);
    await channelSettingsService.updateChannelSettings(tenant, 'whatsapp', { lastError: message, updatedAt: new Date().toISOString() });
    return res.status(error.statusCode || 400).json({ success: false, error: message });
  }
}

async function registerInfobipWebhook(req, res) {
  const tenant = req.tenant;
  try {
    const settings = infobipSettings(req);
    if (!settings.baseUrl || !settings.apiKey || !settings.sender) return res.status(400).json({ success: false, error: 'L’URL de base, la clé API et le numéro expéditeur Infobip sont requis' });
    const sender = await infobipWhatsAppService.getSender(settings);
    const webhookSecret = settings.webhookSecret || uuidv4();
    const channel = await channelSettingsService.updateChannelSettings(tenant, 'whatsapp', {
      provider: 'infobip', ...settings, sender: infobipWhatsAppService.digits(settings.sender), webhookSecret, webhookActive: true,
      displayPhoneNumber: sender.sender, verifiedName: sender.displayName, qualityRating: sender.qualityRating, lastError: null, updatedAt: new Date().toISOString(),
    });
    const webhookUrl = `${channelSettingsService.getWebhookUrl(req, 'whatsapp', req.params.tenantId)}?secret=${webhookSecret}`;
    logChannelEvent('info', 'channel.registered', { channel: 'whatsapp', provider: 'infobip', tenantId: tenant.id, status: 'registered' });
    return res.json({ success: true, message: 'Configuration Infobip enregistrée', data: { channel: channelSettingsService.sanitizeChannelStatus({ whatsapp: channel }).whatsapp }, webhookUrl });
  } catch (error) {
    return res.status(error.statusCode || 400).json({ success: false, error: infobipError(error) });
  }
}

async function testWhatsAppConnection(req, res) {
  if (req.body.provider === 'infobip' || (!req.body.provider && currentSettings(req.tenant).provider === 'infobip')) return testInfobipConnection(req, res);
  const { phoneNumberId, accessToken } = req.body;
  const tenant = req.tenant;
  const current = currentSettings(tenant);
  const phoneId = phoneNumberId || current.phoneNumberId;
  const token = accessToken || current.accessToken;
  if (!phoneId || !token) return res.status(400).json({ success: false, error: 'Le Phone Number ID et le jeton d’accès Meta sont requis' });
  try {
    const phoneNumber = await whatsappService.getPhoneNumber(phoneId, token);
    const channel = await channelSettingsService.updateChannelSettings(tenant, 'whatsapp', {
      provider: 'meta', phoneNumberId: phoneId, accessToken: token, displayPhoneNumber: phoneNumber.display_phone_number || null,
      verifiedName: phoneNumber.verified_name || null, qualityRating: phoneNumber.quality_rating || null, lastError: null, lastTestedAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    });
    return res.json({ success: true, message: 'Connexion Meta vérifiée', data: { phoneNumber, channel: channelSettingsService.sanitizeChannelStatus({ whatsapp: channel }).whatsapp } });
  } catch (error) {
    await channelSettingsService.updateChannelSettings(tenant, 'whatsapp', { provider: 'meta', phoneNumberId: phoneId || null, lastError: errorMessage(error), updatedAt: new Date().toISOString() });
    return res.status(400).json({ success: false, error: errorMessage(error) });
  }
}

async function registerWhatsAppWebhook(req, res) {
  if (req.body.provider === 'infobip' || (!req.body.provider && currentSettings(req.tenant).provider === 'infobip')) return registerInfobipWebhook(req, res);
  const { phoneNumberId, accessToken, appSecret } = req.body;
  const tenant = req.tenant;
  const current = currentSettings(tenant);
  const phoneId = phoneNumberId || current.phoneNumberId;
  const token = accessToken || current.accessToken;
  const secret = appSecret || current.appSecret;
  if (!phoneId || !token || !secret) return res.status(400).json({ success: false, error: 'Le Phone Number ID, le jeton d’accès et l’App Secret Meta sont requis' });
  try {
    const phoneNumber = await whatsappService.getPhoneNumber(phoneId, token);
    const verifyToken = current.verifyToken || uuidv4();
    const webhookUrl = channelSettingsService.getWebhookUrl(req, 'whatsapp', req.params.tenantId);
    const channel = await channelSettingsService.updateChannelSettings(tenant, 'whatsapp', {
      provider: 'meta', phoneNumberId: phoneId, accessToken: token, appSecret: secret, verifyToken, webhookActive: true,
      displayPhoneNumber: phoneNumber.display_phone_number || null, verifiedName: phoneNumber.verified_name || null, qualityRating: phoneNumber.quality_rating || null, lastError: null, updatedAt: new Date().toISOString(),
    });
    logChannelEvent('info', 'channel.registered', { channel: 'whatsapp', provider: 'meta', tenantId: tenant.id, phoneNumberId: phoneId, status: 'registered' });
    return res.json({ success: true, message: 'Configuration Meta enregistrée', data: { channel: channelSettingsService.sanitizeChannelStatus({ whatsapp: channel }).whatsapp }, webhookUrl, verifyToken });
  } catch (error) {
    return res.status(400).json({ success: false, error: errorMessage(error) });
  }
}

async function deleteWhatsAppWebhook(req, res) {
  const channel = await channelSettingsService.updateChannelSettings(req.tenant, 'whatsapp', { webhookActive: false, lastError: null, updatedAt: new Date().toISOString() });
  return res.json({ success: true, message: 'Canal WhatsApp désactivé', data: { channel: channelSettingsService.sanitizeChannelStatus({ whatsapp: channel }).whatsapp } });
}

module.exports = { deleteWhatsAppWebhook, registerWhatsAppWebhook, testWhatsAppConnection };
