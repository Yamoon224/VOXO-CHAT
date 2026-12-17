export const CHANNELS = ['web', 'whatsapp', 'messenger', 'telegram']

export const CHANNEL_NAMES = { web: 'Web', whatsapp: 'WhatsApp', messenger: 'Messenger', telegram: 'Telegram' }

// Meta n'accepte une réponse libre que dans les 24 h suivant le dernier message du client.
const WINDOWED_CHANNELS = new Set(['whatsapp', 'messenger'])
const REPLY_WINDOW_MS = 24 * 60 * 60 * 1000

export function isReplyWindowClosed(conversation, now = Date.now()) {
  if (!WINDOWED_CHANNELS.has(conversation?.channel)) return false
  const times = (conversation.messages || [])
    .filter(message => message.role === 'user')
    .map(message => Date.parse(message.timestamp))
    .filter(Number.isFinite)
  return times.length > 0 && now - Math.max(...times) > REPLY_WINDOW_MS
}
