import test from 'node:test'
import assert from 'node:assert/strict'
import { isReplyWindowClosed } from './conversation-channels.mjs'

const now = Date.parse('2026-01-02T12:00:00Z')
const conversation = (channel, ...messages) => ({ channel, messages })
const message = (role, timestamp) => ({ role, timestamp })

test('WhatsApp et Messenger : la fenêtre se ferme 24 h après le dernier message client', () => {
  const old = message('user', '2026-01-01T11:00:00Z')
  assert.equal(isReplyWindowClosed(conversation('whatsapp', old), now), true)
  assert.equal(isReplyWindowClosed(conversation('messenger', old), now), true)
  assert.equal(isReplyWindowClosed(conversation('whatsapp', old, message('user', '2026-01-02T10:00:00Z')), now), false)
})

test('une réponse de l’équipe ne rouvre pas la fenêtre', () => {
  const messages = [message('user', '2026-01-01T11:00:00Z'), message('agent', '2026-01-02T11:00:00Z')]
  assert.equal(isReplyWindowClosed(conversation('whatsapp', ...messages), now), true)
})

test('pas de fenêtre pour le web, Telegram ou sans message client', () => {
  const old = message('user', '2026-01-01T00:00:00Z')
  assert.equal(isReplyWindowClosed(conversation('telegram', old), now), false)
  assert.equal(isReplyWindowClosed(conversation('web', old), now), false)
  assert.equal(isReplyWindowClosed(conversation('whatsapp'), now), false)
})
