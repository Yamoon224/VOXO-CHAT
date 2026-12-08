'use client'

export function Checklist({ title, hint, items, selected, onToggle, disabled }) {
  return <fieldset className="space-y-2">
    <legend className="text-sm font-medium">{title}</legend>
    <p className="text-xs text-muted-foreground">{hint}</p>
    <div className="flex flex-wrap gap-2">{items.map(item => {
      const on = selected.includes(item.id)
      return <label key={item.id} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${on ? 'border-primary bg-primary/5' : ''} ${item.isActive === false ? 'opacity-60' : ''}`}>
        <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(item.id)} />{item.name}
      </label>
    })}</div>
  </fieldset>
}
