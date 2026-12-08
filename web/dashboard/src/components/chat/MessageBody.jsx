'use client'

import { parseInline, parseMarkdown } from '@/lib/chat-markdown.mjs'

function Inline({ text }) {
  return parseInline(text).map((part, index) => {
    if (part.type === 'bold') return <strong key={index} className="font-semibold">{part.value}</strong>
    if (part.type === 'italic') return <em key={index}>{part.value}</em>
    if (part.type === 'code') return <code key={index} className="rounded bg-black/5 px-1 py-0.5 font-mono text-[0.85em]">{part.value}</code>
    return <span key={index}>{part.value}</span>
  })
}

/** Réponse de l'agent mise en forme (tableaux, listes, gras) sans jamais injecter de HTML. */
export function MessageBody({ text }) {
  return <div className="space-y-2 break-words">
    {parseMarkdown(text).map((block, index) => {
      if (block.type === 'heading') return <p key={index} className="font-semibold"><Inline text={block.text} /></p>
      if (block.type === 'ul') return <ul key={index} className="list-disc space-y-0.5 pl-5">{block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}</ul>
      if (block.type === 'ol') return <ol key={index} className="list-decimal space-y-0.5 pl-5">{block.items.map((item, i) => <li key={i}><Inline text={item} /></li>)}</ol>
      if (block.type === 'table') {
        return <div key={index} className="overflow-x-auto rounded-md border bg-background">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60"><tr>{block.head.map((cell, i) => <th key={i} className="px-3 py-2 font-medium"><Inline text={cell} /></th>)}</tr></thead>
            <tbody>{block.rows.map((row, r) => <tr key={r} className="border-t">{row.map((cell, c) => <td key={c} className="px-3 py-1.5"><Inline text={cell} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      }
      return <p key={index} className="whitespace-pre-wrap"><Inline text={block.text} /></p>
    })}
  </div>
}
