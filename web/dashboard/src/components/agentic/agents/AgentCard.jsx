'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, Save, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { AgentAccessSection } from './AgentAccessSection'
import { draftFromAgent, payloadFromDraft } from './agent-access.mjs'

function Checklist({ title, hint, items, selected, onToggle, disabled }) {
  return <fieldset className="space-y-2">
    <legend className="text-sm font-medium">{title}</legend>
    <p className="text-xs text-muted-foreground">{hint}</p>
    <div className="flex flex-wrap gap-2">{items.map(item => {
      const on = selected.includes(item.id)
      return <label key={item.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${on ? 'border-primary bg-primary/5' : ''} ${item.isActive === false ? 'opacity-60' : ''}`}>
        <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(item.id)} />{item.name}
      </label>
    })}</div>
  </fieldset>
}

export function AgentCard({ agent, connectors, actions, busy, readOnly, defaultOpen = false, onSave, onMakeDefault, onRemove }) {
  const t = useTranslations('Agents')
  const [open, setOpen] = useState(defaultOpen)
  const [draft, setDraft] = useState(() => draftFromAgent(agent))
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFromAgent(agent))
  const toggle = (key, id) => setDraft(current => ({ ...current, [key]: current[key].includes(id) ? current[key].filter(value => value !== id) : [...current[key], id] }))

  return <div className={`rounded-xl border ${agent.isActive ? '' : 'opacity-70'}`}>
    <div className="flex flex-wrap items-center gap-3 p-4">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="truncate">{agent.name}</strong>
            <Badge variant="outline">{agent.slug}</Badge>
            {agent.isDefault && <Badge><Star className="mr-1 h-3 w-3" />{t('default')}</Badge>}
            {agent.role && <Badge variant="outline">{agent.role}</Badge>}
            {agent.allowedRoles?.length > 0 && <Badge variant="outline">{t('restrictedTo', { roles: agent.allowedRoles.join(', ') })}</Badge>}
            <Badge variant="secondary">{t('sourceCount', { count: agent.connectorIds.length })}</Badge>
            <Badge variant="secondary">{t('actionCount', { count: agent.actionIds.length })}</Badge>
          </div>
          <p className="truncate text-xs text-muted-foreground">{agent.description || t('noDescription')}</p>
        </div>
        {open ? <ChevronDown className="ml-auto h-4 w-4 shrink-0" /> : <ChevronRight className="ml-auto h-4 w-4 shrink-0" />}
      </button>
      {!readOnly && <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-xs"><Switch checked={agent.isActive} disabled={busy || agent.isDefault} onCheckedChange={value => onSave(agent, { isActive: value })} aria-label={agent.isActive ? t('disable') : t('enable')} />{agent.isActive ? t('active') : t('inactive')}</label>
        {!agent.isDefault && <Button size="sm" variant="outline" disabled={busy} onClick={() => onMakeDefault(agent)}><Star className="mr-1 h-4 w-4" />{t('makeDefault')}</Button>}
        <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700" disabled={busy} aria-label={t('delete')} onClick={() => onRemove(agent)}><Trash2 className="h-4 w-4" /></Button>
      </div>}
    </div>

    {open && <div className="space-y-4 border-t p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm"><span className="font-medium">{t('name')}</span><Input value={draft.name} maxLength={80} disabled={readOnly} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label className="space-y-1 text-sm"><span className="font-medium">{t('model')}</span><Input value={draft.model} placeholder={t('modelPlaceholder')} disabled={readOnly} onChange={event => setDraft({ ...draft, model: event.target.value })} /></label>
      </div>
      <label className="block space-y-1 text-sm"><span className="font-medium">{t('descriptionLabel')}</span><Input value={draft.description} maxLength={300} disabled={readOnly} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
      <label className="block space-y-1 text-sm"><span className="font-medium">{t('instructions')}</span><Textarea rows={4} maxLength={4000} value={draft.instructions} placeholder={t('instructionsPlaceholder')} disabled={readOnly} onChange={event => setDraft({ ...draft, instructions: event.target.value })} /></label>

      {connectors.length === 0 ? <p className="text-sm text-muted-foreground">{t('noSources')}</p>
        : <Checklist title={t('sources')} hint={t('sourcesHint')} items={connectors} selected={draft.connectorIds} disabled={readOnly} onToggle={id => toggle('connectorIds', id)} />}
      {actions.length > 0 && <Checklist title={t('actions')} hint={t('actionsHint')} items={actions} selected={draft.actionIds} disabled={readOnly} onToggle={id => toggle('actionIds', id)} />}

      <AgentAccessSection draft={draft} setDraft={setDraft} connectors={connectors} readOnly={readOnly} />

      <div className="rounded-lg bg-slate-50 p-3 text-xs text-muted-foreground">{t('usage', { slug: agent.slug })}</div>
      {!readOnly && <div className="flex justify-end"><Button disabled={busy || !dirty || !draft.name.trim()} onClick={() => onSave(agent, payloadFromDraft(draft))}><Save className="mr-2 h-4 w-4" />{t('save')}</Button></div>}
    </div>}
  </div>
}
