// Mini-Markdown des réponses de l'agent : paragraphes, titres, listes, tableaux, **gras**, *italique*, `code`.
// Produit des données (jamais du HTML) : le rendu React échappe tout, aucune injection possible.

export function parseInline(text) {
  const out = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) out.push({ type: 'text', value: text.slice(last, match.index) })
    const token = match[0]
    if (token.startsWith('**')) out.push({ type: 'bold', value: token.slice(2, -2) })
    else if (token.startsWith('`')) out.push({ type: 'code', value: token.slice(1, -1) })
    else out.push({ type: 'italic', value: token.slice(1, -1) })
    last = match.index + token.length
  }
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) })
  return out
}

const isTableRow = line => /^\s*\|.*\|\s*$/.test(line)
const isSeparator = line => /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && line.includes('-')
const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())

export function parseMarkdown(source) {
  const lines = String(source ?? '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index]
    if (!line.trim()) { index += 1; continue }

    if (isTableRow(line) && index + 1 < lines.length && isSeparator(lines[index + 1])) {
      const head = cells(line)
      index += 2
      const rows = []
      while (index < lines.length && isTableRow(lines[index])) { rows.push(cells(lines[index])); index += 1 }
      blocks.push({ type: 'table', head, rows })
      continue
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/)
    if (heading) { blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] }); index += 1; continue }

    const bullet = /^\s*[-*•]\s+/
    const ordered = /^\s*\d+[.)]\s+/
    if (bullet.test(line) || ordered.test(line)) {
      const isOrdered = ordered.test(line)
      const matcher = isOrdered ? ordered : bullet
      const items = []
      while (index < lines.length && matcher.test(lines[index])) { items.push(lines[index].replace(matcher, '')); index += 1 }
      blocks.push({ type: isOrdered ? 'ol' : 'ul', items })
      continue
    }

    const paragraph = []
    while (index < lines.length && lines[index].trim() && !isTableRow(lines[index]) && !/^(#{1,4})\s/.test(lines[index]) && !bullet.test(lines[index]) && !ordered.test(lines[index])) {
      paragraph.push(lines[index]); index += 1
    }
    blocks.push({ type: 'p', text: paragraph.join('\n') })
  }
  return blocks
}
