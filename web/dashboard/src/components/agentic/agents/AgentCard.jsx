'use client'

import { useState } from 'react'
import { BookOpen, ChevronDown, ChevronRight, Save, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Checklist } from './Checklist'
import { AgentAccessSection } from './AgentAccessSection'
import { draftFromAgent, payloadFromDraft } from './agent-access.mjs'

const KNOWLEDGE_ID = '__knowledge__'

export function AgentCard({ agent, connectors, actions, busy, readOnly, defaultOpen = false, onSave, onMakeDefault, onRemove }) {
  const t = useTranslations('Agents')
  const [open, setOpen] = useState(defaultOpen)
  const [draft, setDraft] = useState(() => draftFromAgent(agent))
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFromAgent(agent))
  const toggle = (key, id) => setDraft(current => {
    const adding = !current[key].includes(id)
    const next = { ...current, [key]: adding ? [...current[key], id] : current[key].filter(value => value !== id) }
    // Une source ajoutée n'expose aucune table tant qu'on ne les coche pas.
    if (key === 'connectorIds' && adding && !current.resources[id]) next.resources = { ...current.resources, [id]: [] }
    return next
  })

  return <div className={`rounded-md border bg-card shadow-sm transition-shadow hover:shadow-md ${agent.isActive ? '' : 'opacity-70'}`}>
    <div className="flex flex-wrap items-center gap-3 p-4">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-primary to-indigo-500 text-sm font-semibold text-white shadow-sm" aria-hidden="true">
          {agent.name.trim().slice(0, 2).toUpperCase()}
          <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${agent.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
        </span>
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

    {open && <div className="space-y-5 border-t bg-muted/20 p-5">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm"><span className="font-medium">{t('name')}</span><Input value={draft.name} maxLength={80} disabled={readOnly} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label className="space-y-1 text-sm"><span className="font-medium">{t('model')}</span><Input value={draft.model} placeholder={t('modelPlaceholder')} disabled={readOnly} onChange={event => setDraft({ ...draft, model: event.target.value })} /></label>
      </div>
      <label className="block space-y-1 text-sm"><span className="font-medium">{t('descriptionLabel')}</span><Input value={draft.description} maxLength={300} disabled={readOnly} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
      <label className="block space-y-1 text-sm"><span className="font-medium">{t('instructions')}</span><Textarea rows={4} maxLength={4000} value={draft.instructions} placeholder={t('instructionsPlaceholder')} disabled={readOnly} onChange={event => setDraft({ ...draft, instructions: event.target.value })} /></label>

      <Checklist title={t('sources')} hint={t('sourcesHint')} items={[{ id: KNOWLEDGE_ID, name: t('knowledgeSource'), icon: BookOpen, color: 'text-violet-600' }, ...connectors]}
        selected={draft.permissions.knowledge ? [KNOWLEDGE_ID, ...draft.connectorIds] : draft.connectorIds} disabled={readOnly}
        onToggle={id => id === KNOWLEDGE_ID ? setDraft(current => ({ ...current, permissions: { ...current.permissions, knowledge: !current.permissions.knowledge } })) : toggle('connectorIds', id)} />
      {connectors.length === 0 && <p className="text-xs text-muted-foreground">{t('noSources')}</p>}
      {actions.length > 0 && <Checklist title={t('actions')} hint={t('actionsHint')} items={actions} selected={draft.actionIds} disabled={readOnly} onToggle={id => toggle('actionIds', id)} />}

      <AgentAccessSection draft={draft} setDraft={setDraft} connectors={connectors} readOnly={readOnly} />

      <div className="rounded-md border border-dashed bg-background p-3 text-xs text-muted-foreground">{t('usage', { slug: agent.slug })}</div>
      {!readOnly && <div className="flex justify-end"><Button disabled={busy || !dirty || !draft.name.trim()} onClick={() => onSave(agent, payloadFromDraft(draft))}><Save className="mr-2 h-4 w-4" />{t('save')}</Button></div>}
    </div>}
  </div>
}
