'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { TYPES, TYPE_COLORS } from '@/components/agentic/data-sources/constants'

export function Checklist({ title, hint, items, selected, onToggle, disabled }) {
  return <fieldset className="space-y-2">
    <legend className="text-sm font-medium">{title}</legend>
    <p className="text-xs text-muted-foreground">{hint}</p>
    <div className="flex flex-wrap gap-2">{items.map(item => {
      const on = selected.includes(item.id)
      const meta = TYPES[item.type]
      const Icon = item.icon || meta?.icon
      const color = item.color || TYPE_COLORS[item.type] || ''
      return <label key={item.id} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${on ? 'border-primary bg-primary/5' : ''} ${item.isActive === false ? 'opacity-60' : ''}`}>
        <Checkbox checked={on} disabled={disabled} onChange={() => onToggle(item.id)} />{Icon && <Icon className={`h-4 w-4 shrink-0 ${color}`} aria-hidden title={meta?.label} />}{item.name}
      </label>
    })}</div>
  </fieldset>
}
