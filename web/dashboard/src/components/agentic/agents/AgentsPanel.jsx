'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bot, BookOpen, Plus, Star } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { tenantAPI } from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SurfaceCard } from '@/components/shared/SurfaceCard'
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AgentCard } from './AgentCard'
import { Checklist } from './Checklist'

const SLUG = /^[a-z][a-z0-9_-]{0,47}$/
const slugify = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+/, '').replace(/-+$/, '').slice(0, 48)

export function AgentsPanel({ readOnly }) {
  const t = useTranslations('Agents')
  const { toast } = useToast()
  const [agents, setAgents] = useState([])
  const [connectors, setConnectors] = useState([])
  const [actions, setActions] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [role, setRole] = useState('')
  const [sourceIds, setSourceIds] = useState([])
  const [useKnowledge, setUseKnowledge] = useState(true)
  const [createdId, setCreatedId] = useState(null)

  const reload = useCallback(async () => {
    try {
      const [a, c, x] = await Promise.all([tenantAPI.listAgents(), tenantAPI.listDataConnectors(), tenantAPI.listAgentActions()])
      setAgents(a.data.agents || [])
      setConnectors(c.data.connectors || [])
      setActions(x.data.actions || x.data.agentActions || [])
    } catch (error) { toast.error(error.message || t('loadFailed')) } finally { setLoading(false) }
  }, [toast, t])
  useEffect(() => { const timer = setTimeout(reload, 0); return () => clearTimeout(timer) }, [reload])

  const run = async (work, success) => {
    setBusy(true)
    try { const result = await work(); if (success) toast.success(success); return result } catch (error) { toast.error(error.message); return undefined } finally { setBusy(false) }
  }

  const create = async event => {
    event.preventDefault()
    const agent = await run(async () => (await tenantAPI.createAgent({ name: name.trim(), slug, ...(role.trim() ? { role: role.trim() } : {}), connectorIds: sourceIds, ...(useKnowledge ? {} : { permissions: { knowledge: false } }), ...(sourceIds.length ? { restrictions: { resources: Object.fromEntries(sourceIds.map(id => [id, []])) } } : {}) })).data.agent, t('created'))
    if (!agent) return
    setName(''); setSlug(''); setSlugTouched(false); setRole(''); setSourceIds([]); setUseKnowledge(true)
    setCreatedId(agent.id) // la fiche s'ouvre : rôle, permissions et restrictions se règlent tout de suite
    await reload() // le premier agent devient « par défaut » : on resynchronise
  }
  const save = async (agent, payload) => {
    const next = await run(async () => (await tenantAPI.updateAgent(agent.id, payload)).data.agent, t('saved'))
    if (next) setAgents(current => current.map(item => item.id === next.id ? next : item))
    return Boolean(next)
  }
  const makeDefault = async agent => { if (await run(async () => (await tenantAPI.setDefaultAgent(agent.id)).data.agent, t('defaultSet'))) await reload() }
  const remove = async agent => {
    if (!window.confirm(t('confirmDelete', { name: agent.name }))) return
    if (await run(async () => { await tenantAPI.deleteAgent(agent.id); return true }, t('deleted'))) await reload()
  }

  return <SurfaceCard>
    <CardHeader><CardTitle className="flex items-center gap-2"><Bot className="h-5 w-5" />{t('title')}</CardTitle><CardDescription>{t('description')}</CardDescription></CardHeader>
    <CardContent className="space-y-5">
      {loading ? <div className="space-y-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
        : agents.length === 0
          ? <div className="flex flex-col items-center gap-2 rounded-md border border-dashed p-8 text-center"><Star className="h-8 w-8 text-muted-foreground" /><p className="font-medium">{t('emptyTitle')}</p><p className="max-w-md text-sm text-muted-foreground">{t('emptyDescription')}</p></div>
          : <div className="space-y-3">{agents.map(agent => <AgentCard key={agent.id} agent={agent} connectors={connectors} actions={actions} busy={busy} readOnly={readOnly} defaultOpen={agent.id === createdId}
            onSave={save} onMakeDefault={makeDefault} onRemove={remove} />)}</div>}

      {!readOnly && <form onSubmit={create} className="grid gap-3 rounded-md border border-dashed bg-muted/30 p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
        <Input required maxLength={80} placeholder={t('namePlaceholder')} aria-label={t('name')} value={name} onChange={event => { setName(event.target.value); if (!slugTouched) setSlug(slugify(event.target.value)) }} />
        <Input required placeholder="slug" aria-label="slug" value={slug} onChange={event => { setSlugTouched(true); setSlug(event.target.value.toLowerCase()) }} />
        <Input maxLength={80} placeholder={t('rolePlaceholder')} aria-label={t('roleLabel')} value={role} onChange={event => setRole(event.target.value)} />
        <Button type="submit" disabled={busy || !name.trim() || !SLUG.test(slug)}><Plus className="mr-2 h-4 w-4" />{t('add')}</Button>
        <div className="md:col-span-4"><Checklist title={t('sources')} hint={t('createSourcesHint')} items={[{ id: '__knowledge__', name: t('knowledgeSource'), icon: BookOpen, color: 'text-violet-600' }, ...connectors]}
          selected={useKnowledge ? ['__knowledge__', ...sourceIds] : sourceIds} disabled={busy}
          onToggle={id => id === '__knowledge__' ? setUseKnowledge(value => !value) : setSourceIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])} /></div>
      </form>}
    </CardContent>
  </SurfaceCard>
}
