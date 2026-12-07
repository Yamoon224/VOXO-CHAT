import test from 'node:test'
import assert from 'node:assert/strict'
import { parseInline, parseMarkdown } from './chat-markdown.mjs'

test('inline: bold, italic and code, everything else stays text', () => {
  assert.deepEqual(parseInline('a **b** *c* `d` e'), [
    { type: 'text', value: 'a ' }, { type: 'bold', value: 'b' }, { type: 'text', value: ' ' },
    { type: 'italic', value: 'c' }, { type: 'text', value: ' ' }, { type: 'code', value: 'd' }, { type: 'text', value: ' e' },
  ])
  assert.deepEqual(parseInline('2 * 3 = 6'), [{ type: 'text', value: '2 * 3 = 6' }])
})

test('blocks: paragraphs, headings, lists and tables', () => {
  const blocks = parseMarkdown('## Titre\n\nUn texte\nsur deux lignes\n\n- un\n- deux\n\n1. a\n2. b\n\n| N° | Statut |\n|---|---|\n| 1 | Livrée |\n| 2 | En cours |')
  assert.deepEqual(blocks.map(block => block.type), ['heading', 'p', 'ul', 'ol', 'table'])
  assert.equal(blocks[1].text, 'Un texte\nsur deux lignes')
  assert.deepEqual(blocks[2].items, ['un', 'deux'])
  assert.deepEqual(blocks[4], { type: 'table', head: ['N°', 'Statut'], rows: [['1', 'Livrée'], ['2', 'En cours']] })
})

test('html is never interpreted: it stays literal text', () => {
  const [block] = parseMarkdown('<img src=x onerror=alert(1)>')
  assert.equal(block.type, 'p')
  assert.deepEqual(parseInline(block.text), [{ type: 'text', value: '<img src=x onerror=alert(1)>' }])
})
