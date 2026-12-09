const axios = require('axios');
const crypto = require('crypto');
const config = require('../config/config');
const { AppError } = require('../middleware/errorMiddleware');
const { MESSAGE_TYPES, createInboundMessage, ignored } = require('./channelMessage');

const TYPE_MAP = { TEXT: MESSAGE_TYPES.TEXT, IMAGE: MESSAGE_TYPES.IMAGE, DOCUMENT: MESSAGE_TYPES.DOCUMENT, VOICE: MESSAGE_TYPES.VOICE, AUDIO: MESSAGE_TYPES.VOICE };

// Infobip attend les numéros au format international sans « + » ni espaces.
function digits(value) { return String(value || '').replace(/\D/g, ''); }

// L'URL de base peut être saisie avec ou sans schéma (« xxxx.api.infobip.com »).
// Seuls les domaines Infobip sont acceptés : la clé API part dans chaque appel.
function normalizeBaseUrl(value) {
  const raw = String(value || '').trim().replace(/\/+$/, '');
  if (!raw) throw new AppError('L’URL de base Infobip est requise', 400, { code: 'INFOBIP_BASE_URL_REQUIRED' });
  const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  if (url.protocol !== 'https:' || !/(^|\.)infobip\.com$/i.test(url.hostname)) {
    throw new AppError('L’URL de base doit être un domaine infobip.com en HTTPS', 400, { code: 'INFOBIP_BASE_URL_INVALID' });
  }
  return url.origin;
}

class InfobipWhatsAppService {
  constructor() { this.timeoutMs = config.whatsapp?.timeoutMs || 10000; }

  async request(settings, method, path, data, responseType) {
    if (!settings?.apiKey) throw new AppError('La clé API Infobip est requise', 400, { code: 'INFOBIP_API_KEY_REQUIRED' });
    const response = await axios.request({
      method, url: `${normalizeBaseUrl(settings.baseUrl)}${path}`, data, responseType, timeout: this.timeoutMs,
      headers: { Authorization: `App ${settings.apiKey}`, Accept: 'application/json' },
    });
    return response.data;
  }

  // Vérifie la clé et que l'expéditeur existe bien sur ce compte.
  async getSender(settings) {
    const senders = await this.request(settings, 'get', '/whatsapp/1/senders');
    const wanted = digits(settings.sender);
    const found = (Array.isArray(senders) ? senders : []).find((item) => digits(item.sender) === wanted);
    if (!found) throw new AppError('Cet expéditeur WhatsApp est introuvable sur le compte Infobip', 404, { code: 'INFOBIP_SENDER_NOT_FOUND' });
    return { sender: found.sender, displayName: found.displayName || null, qualityRating: found.qualityRating || null, connectionStatus: found.connectionStatus || null };
  }

  sendMessage(settings, to, text) {
    return this.request(settings, 'post', '/whatsapp/1/message/text', { from: digits(settings.sender), to: digits(to), content: { text } });
  }

  sendImage(settings, to, mediaUrl, caption = '') {
    return this.request(settings, 'post', '/whatsapp/1/message/image', { from: digits(settings.sender), to: digits(to), content: { mediaUrl, ...(caption && { caption }) } });
  }

  sendDocument(settings, to, mediaUrl, filename, caption = '') {
    return this.request(settings, 'post', '/whatsapp/1/message/document', { from: digits(settings.sender), to: digits(to), content: { mediaUrl, filename, ...(caption && { caption }) } });
  }

  // Le secret voyage dans l'URL du webhook (Infobip ne signe pas ses envois).
  verifySecret(provided, expected) {
    if (!provided || !expected) return false;
    const actual = Buffer.from(String(provided));
    const wanted = Buffer.from(String(expected));
    return actual.length === wanted.length && crypto.timingSafeEqual(actual, wanted);
  }

  // Un POST Infobip peut regrouper plusieurs messages : on les renvoie tous.
  mapInboundMessages(body = {}) {
    const results = Array.isArray(body.results) ? body.results : [];
    if (!results.length) return [ignored('unsupported_event')];
    return results.map((item) => {
      const message = item.message || {};
      const type = TYPE_MAP[String(message.type || '').toUpperCase()];
      if (!type) return ignored('unsupported_type', { type: message.type });
      return createInboundMessage({
        channel: 'whatsapp', provider: 'infobip', externalMessageId: item.messageId, externalConversationId: digits(item.from),
        sender: { externalUserId: digits(item.from), displayName: item.contact?.name || digits(item.from), username: null },
        type, text: message.text || message.caption || null,
        media: { reference: message.url || null, mimeType: null, fileName: message.fileName || null, sizeBytes: null, durationSeconds: null },
        occurredAt: item.receivedAt || null,
        metadata: { sender: digits(item.to) },
      });
    });
  }

  async downloadMedia(settings, mediaUrl) {
    // La clé API n'est envoyée qu'à l'hôte Infobip configuré.
    const base = new URL(normalizeBaseUrl(settings.baseUrl));
    const target = new URL(mediaUrl);
    if (target.protocol !== 'https:' || target.hostname !== base.hostname) {
      throw new AppError('Le média n’est pas hébergé par Infobip', 400, { code: 'MEDIA_HOST_INVALID' });
    }
    const response = await axios.get(target.href, { responseType: 'arraybuffer', timeout: this.timeoutMs, headers: { Authorization: `App ${settings.apiKey}` } });
    const mimeType = String(response.headers?.['content-type'] || '').split(';')[0] || null;
    return { buffer: Buffer.from(response.data), mimeType, fileName: null };
  }
}

module.exports = new InfobipWhatsAppService();
module.exports.normalizeBaseUrl = normalizeBaseUrl;
module.exports.digits = digits;
