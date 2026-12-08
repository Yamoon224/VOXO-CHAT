'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, RefreshCw, RotateCcw, Save, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { AccessPolicyEditor } from './AccessPolicyEditor'
import { PolicySimulator } from './PolicySimulator'
import { TYPES, policyStats } from './constants'

export function ConnectorCard({ connector, busy, readOnly, onSavePolicy, onRefresh, onToggle, onRemove, onError }) {
  const t = useTranslations('DataConnectors')
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const [policy, setPolicy] = useState(connector.accessPolicy || { resources: {} })
  const meta = TYPES[connector.type] || TYPES.postgres
  const Icon = meta.icon
  const dirty = JSON.stringify(policy) !== JSON.stringify(connector.accessPolicy || { resources: {} })
  const stats = policyStats(connector.accessPolicy)
  const tableCount = Object.keys(connector.resources).length
  const refreshed = connector.schemaRefreshedAt && new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(connector.schemaRefreshedAt))

  return <div className={`rounded-md border ${connector.isActive ? '' : 'opacity-70'}`}>
    <div className="flex flex-wrap items-center gap-3 p-4">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <div className="rounded-md bg-slate-100 p-2"><Icon className="h-5 w-5" /></div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><strong className="truncate">{connector.name}</strong><Badge variant="outline">{meta.label}</Badge>
            {stats.tables === 0 ? <Badge variant="outline" className="border-amber-300 text-amber-800">{t('noAccessBadge')}</Badge> : <Badge variant="secondary">{t('accessBadge', { tables: stats.tables, roles: stats.roles.length })}</Badge>}</div>
          <p className="truncate text-xs text-muted-foreground">{connector.description || t('noDescription')} · {t('resourceCount', { count: tableCount })}{refreshed && ` · ${t('refreshedAt', { date: refreshed })}`}</p>
        </div>
        {open ? <ChevronDown className="ml-auto h-4 w-4 shrink-0" /> : <ChevronRight className="ml-auto h-4 w-4 shrink-0" />}
      </button>
      {!readOnly && <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-xs"><Switch checked={connector.isActive} disabled={busy} onCheckedChange={() => onToggle(connector)} aria-label={connector.isActive ? t('disable') : t('enable')} />{connector.isActive ? t('active') : t('inactive')}</label>
        <Button size="sm" variant="outline" disabled={busy} aria-label={t('refresh')} title={t('refresh')} onClick={() => onRefresh(connector)}><RefreshCw className="h-4 w-4" /></Button>
        <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700" aria-label={t('delete')} onClick={() => onRemove(connector)}><Trash2 className="h-4 w-4" /></Button>
      </div>}
    </div>

    {open && <div className="space-y-4 border-t p-4">
      {tableCount === 0
        ? <Alert variant="warning">{t('noResources')}</Alert>
        : <>
          {stats.tables === 0 && !dirty && <Alert variant="warning">{t('denyByDefault')}</Alert>}
          <AccessPolicyEditor resources={connector.resources} policy={policy} onChange={setPolicy} readOnly={readOnly} onError={onError} />
          {!readOnly && <div className={`sticky bottom-2 flex items-center justify-between gap-3 rounded-md border bg-background/95 p-3 shadow-sm backdrop-blur ${dirty ? 'border-amber-300' : ''}`}>
            <span className="text-xs text-muted-foreground">{dirty ? t('unsaved') : t('upToDate')}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" disabled={!dirty || busy} onClick={() => setPolicy(connector.accessPolicy || { resources: {} })}><RotateCcw className="mr-1 h-3.5 w-3.5" />{t('discard')}</Button>
              <Button size="sm" disabled={!dirty || busy} onClick={async () => { await onSavePolicy(connector, policy) }}><Save className="mr-1 h-3.5 w-3.5" />{t('savePolicy')}</Button>
            </div>
          </div>}
          <PolicySimulator connector={connector} policy={connector.accessPolicy || { resources: {} }} dirty={dirty} disabled={readOnly} onError={onError} />
        </>}
    </div>}
  </div>
}
