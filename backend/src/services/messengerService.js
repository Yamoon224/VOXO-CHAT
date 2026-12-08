// Canal Facebook Messenger (Messenger Platform, Graph API).
// Même enveloppe Meta que WhatsApp (signature `x-hub-signature-256`, vérification `hub.*`),
// mais côté Page : l'identifiant d'un visiteur est son PSID, propre à chaque Page.
const axios = require('axios');
const crypto = require('crypto');
const config = require('../config/config');
const { AppError } = require('../middleware/errorMiddleware');
const { MESSAGE_TYPES, createInboundMessage, ignored } = require('./channelMessage');

const SUGGESTION_PREFIX = 'SUGGEST:';
const MAX_TEXT = 1900; // Messenger refuse > 2000 caractères par message
const MAX_QUICK_REPLIES = 13;
const QUICK_REPLY_TITLE = 20;
// Les pièces jointes sont servies par le CDN de Meta : on refuse tout autre hôte (SSRF).
const MEDIA_HOSTS = /(^|\.)(fbcdn\.net|fbsbx\.com|facebook\.com|messenger\.com)$/i;

const graphUrl = path => `/${config.messenger?.apiVersion || 'v22.0'}${path}`;
const truncate = (value, max) => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

function splitText(text, max = MAX_TEXT) {
  const chunks = [];
  let rest = String(text ?? '').trim();
  while (rest.length > max) {
    let cut = rest.lastIndexOf('\n', max);
    if (cut < max * 0.5) cut = rest.lastIndexOf(' ', max);
    if (cut < max * 0.5) cut = max;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

class MessengerService {
  constructor() {
    this.client = axios.create({
      baseURL: config.messenger?.graphApiUrl || 'https://graph.facebook.com',
      timeout: config.messenger?.timeoutMs || 10000,
    });
  }

  headers(accessToken) {
    if (!accessToken) throw new AppError('Le jeton d’accès de la Page est requis', 400, { code: 'MESSENGER_ACCESS_TOKEN_REQUIRED' });
    return { Authorization: `Bearer ${accessToken}` };
  }

  async request(method, path, accessToken, data) {
    const response = await this.client.request({ method, url: graphUrl(path), data, headers: this.headers(accessToken) });
    return response.data;
  }

  verifySignature(headers = {}, rawBody = '', appSecret) {
    const signature = headers['x-hub-signature-256'];
    if (!signature || !rawBody || !appSecret) return false;
    const expected = `sha256=${crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
    const actual = Buffer.from(String(signature));
    const wanted = Buffer.from(expected);
    return actual.length === wanted.length && crypto.timingSafeEqual(actual, wanted);
  }

  verifyWebhookChallenge(query = {}, verifyToken) {
    return Boolean(verifyToken) && query['hub.mode'] === 'subscribe' && query['hub.verify_token'] === verifyToken && query['hub.challenge'];
  }

  /** Un POST Meta peut regrouper plusieurs évènements : on les mappe tous. */
  extractEvents(body = {}) {
    if (body.object !== 'page') return [];
    return (body.entry || []).flatMap(entry => (entry.messaging || []).map(event => ({ pageId: String(entry.id || event.recipient?.id || ''), event })));
  }

  mapInboundEvent(event = {}) {
    const message = event.message;
    if (!message) return ignored('unsupported_event'); // accusés de lecture/livraison, postbacks…
    if (message.is_echo) return ignored('echo');
    const senderId = event.sender?.id;
    if (!senderId) return ignored('invalid_message');

    const attachment = message.attachments?.[0];
    let type = MESSAGE_TYPES.TEXT;
    let text = message.text || null;
    let media = null;
    if (!text && attachment) {
      type = this.getMessageType(attachment.type);
      if (!type || !attachment.payload?.url) return ignored('unsupported_type', { type: attachment.type });
      media = { reference: attachment.payload.url, mimeType: null, fileName: null, sizeBytes: null, durationSeconds: null };
    }
    // Un clic sur une suggestion renvoie le texte complet (le titre du bouton est tronqué à 20 caractères).
    const payload = message.quick_reply?.payload;
    if (typeof payload === 'string' && payload.startsWith(SUGGESTION_PREFIX)) text = payload.slice(SUGGESTION_PREFIX.length);

    return createInboundMessage({
      channel: 'messenger', provider: 'meta', externalMessageId: message.mid,
      externalConversationId: senderId,
      sender: { externalUserId: senderId, displayName: null, username: null },
      type, text, media,
      occurredAt: event.timestamp || null,
      metadata: { pageId: event.recipient?.id || null },
    });
  }

  getMessageType(type) {
    if (type === 'image') return MESSAGE_TYPES.IMAGE;
    if (type === 'audio') return MESSAGE_TYPES.VOICE;
    if (type === 'file') return MESSAGE_TYPES.DOCUMENT;
    return null; // vidéo, position, fallback : non pris en charge
  }

  getPage(accessToken) {
    return this.request('get', '/me?fields=id,name,category', accessToken);
  }

  /** Abonne l'application aux messages de la Page (sans quoi Meta n'envoie rien). */
  subscribePage(pageId, accessToken) {
    return this.request('post', `/${pageId}/subscribed_apps`, accessToken, { subscribed_fields: 'messages,messaging_postbacks' });
  }

  unsubscribePage(pageId, accessToken) {
    return this.request('delete', `/${pageId}/subscribed_apps`, accessToken);
  }

  async sendMessage(accessToken, recipientId, text, options = {}) {
    const chunks = splitText(text);
    const suggestions = (options.suggestions || []).filter(item => typeof item === 'string' && item.trim()).slice(0, MAX_QUICK_REPLIES);
    let last;
    for (const [index, chunk] of chunks.entries()) {
      const message = { text: chunk };
      if (suggestions.length && index === chunks.length - 1) {
        message.quick_replies = suggestions.map(item => ({
          content_type: 'text', title: truncate(item.trim(), QUICK_REPLY_TITLE), payload: `${SUGGESTION_PREFIX}${item.trim().slice(0, 900)}`,
        }));
      }
      last = await this.request('post', '/me/messages', accessToken, { recipient: { id: recipientId }, messaging_type: 'RESPONSE', message });
    }
    return last;
  }

  sendAttachment(accessToken, recipientId, type, url) {
    return this.request('post', '/me/messages', accessToken, {
      recipient: { id: recipientId }, messaging_type: 'RESPONSE',
      message: { attachment: { type, payload: { url, is_reusable: false } } },
    });
  }

  async sendImage(accessToken, recipientId, url, caption = '') {
    const result = await this.sendAttachment(accessToken, recipientId, 'image', url);
    if (caption) await this.sendMessage(accessToken, recipientId, caption);
    return result;
  }

  async sendDocument(accessToken, recipientId, url, _filename, caption = '') {
    const result = await this.sendAttachment(accessToken, recipientId, 'file', url);
    if (caption) await this.sendMessage(accessToken, recipientId, caption);
    return result;
  }

  async downloadMedia(url) {
    let parsed;
    try { parsed = new URL(url); } catch { throw new AppError('Adresse de pièce jointe invalide', 400, { code: 'MEDIA_DOWNLOAD_FAILED' }); }
    if (parsed.protocol !== 'https:' || !MEDIA_HOSTS.test(parsed.hostname)) {
      throw new AppError('Pièce jointe hébergée hors de Meta : refusée', 400, { code: 'MEDIA_DOWNLOAD_FAILED' });
    }
    const response = await axios.get(parsed.toString(), {
      responseType: 'arraybuffer', timeout: config.messenger?.timeoutMs || 10000, maxRedirects: 0, maxContentLength: config.media.maxBytes,
    });
    const mimeType = String(response.headers['content-type'] || '').split(';')[0] || null;
    const fileName = decodeURIComponent(parsed.pathname.split('/').pop() || '') || null;
    return { buffer: Buffer.from(response.data), mimeType, fileName };
  }
}

// Message lisible pour une erreur de l'API Meta : un « Request failed with status code 401 » brut
// ne dit pas quoi corriger.
function describeError(error) {
  const meta = error?.response?.data?.error;
  const status = error?.response?.status;
  if (status === 401 || meta?.code === 190) return 'Facebook a refusé le jeton d’accès de la Page (invalide, expiré ou révoqué). Générez un nouveau jeton de Page et enregistrez-le de nouveau.';
  if (meta?.message) return meta.message;
  return error?.message || 'Impossible de joindre Meta';
}

module.exports = new MessengerService();
module.exports.splitText = splitText;
module.exports.SUGGESTION_PREFIX = SUGGESTION_PREFIX;
module.exports.describeError = describeError;
