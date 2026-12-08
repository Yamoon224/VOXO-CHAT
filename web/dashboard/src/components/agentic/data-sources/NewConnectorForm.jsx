'use client'

import { useState } from 'react'
import { Loader2, Lock, Plus, PlugZap } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import { TLS_TYPES, TYPES, TYPE_ORDER } from './constants'
import { SearchSelect } from '@/components/ui/select'

const EMPTY = { type: 'postgres', name: '', description: '', config: {}, credentials: {} }

function toPayload(form) {
  const config = { ...form.config }
  if (form.type === 'notion') config.databaseIds = String(config.databaseIds || '').split(/[,\s]+/).filter(Boolean)
  if (config.port) config.port = Number(config.port)
  // 'verify' (défaut) : certificat vérifié. 'selfsigned' : chiffré mais certificat non vérifié. 'off' : sans TLS.
  if (config.tls === 'off') config.ssl = false
  if (config.tls === 'selfsigned') config.sslRejectUnauthorized = false
  delete config.tls
  for (const key of Object.keys(config)) if (config[key] === '' || config[key] === undefined) delete config[key]
  return { ...form, config }
}

export function NewConnectorForm({ busy, onCreate, onTest }) {
  const t = useTranslations('DataConnectors')
  const [form, setForm] = useState(EMPTY)
  const meta = TYPES[form.type]
  const setField = (section, key, value) => setForm(current => ({ ...current, [section]: { ...current[section], [key]: value } }))

  const submit = async event => {
    event.preventDefault()
    if (await onCreate(toPayload(form))) setForm(EMPTY)
  }

  return <form onSubmit={submit} className="space-y-4 rounded-md border p-4">
    <div><h3 className="font-medium">{t('newConnector')}</h3><p className="text-sm text-muted-foreground">{t('newConnectorHint')}</p></div>

    <div className="grid grid-cols-2 gap-2 md:grid-cols-3" role="radiogroup" aria-label={t('sourceType')}>
      {TYPE_ORDER.map(type => {
        const Icon = TYPES[type].icon
        const selected = form.type === type
        return <button key={type} type="button" role="radio" aria-checked={selected} onClick={() => setForm({ ...EMPTY, type, name: form.name, description: form.description })}
          className={cn('flex items-center gap-2 rounded-md border p-3 text-left text-sm transition-colors hover:bg-muted', selected && 'border-primary bg-primary/5 ring-1 ring-primary')}>
          <Icon className="h-4 w-4 shrink-0" /><span className="font-medium">{TYPES[type].label}</span>
        </button>
      })}
    </div>
    <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-700">{t(`help_${form.type}`)}</p>

    <div className="grid gap-3 md:grid-cols-2">
      <label className="space-y-1 text-xs font-medium">{t('sourceName')}
        <Input required pattern="[a-z][a-z0-9_]{0,63}" title={t('nameHint')} placeholder="shop_db" value={form.name} onChange={event => setForm({ ...form, name: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} />
      </label>
      <label className="space-y-1 text-xs font-medium">{t('descriptionLabel')}
        <Input maxLength={300} placeholder={t('descriptionPlaceholder')} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} />
      </label>
      {meta.fields.map(item => <label key={item.key} className="space-y-1 text-xs font-medium">
        <span className="flex items-center gap-1">{t(`field_${item.key}`)}{item.secret && <Lock className="h-3 w-3 text-muted-foreground" />}{!item.required && <span className="font-normal text-muted-foreground">({t('optional')})</span>}</span>
        <Input required={item.required} type={item.secret ? 'password' : 'text'} autoComplete="off" placeholder={item.placeholder} value={form[item.section][item.key] ?? ''} onChange={event => setField(item.section, item.key, event.target.value)} />
      </label>)}
      {TLS_TYPES.includes(form.type) && <label className="space-y-1 text-xs font-medium md:col-span-2">{t('field_tls')}
        <SearchSelect className="h-10 w-full" ariaLabel={t('field_tls')} value={form.config.tls || 'verify'} onChange={value => setField('config', 'tls', value)}
          options={[{ value: 'verify', label: t('tls_verify') }, { value: 'selfsigned', label: t('tls_selfsigned') }, { value: 'off', label: t('tls_off') }]} />
        {(form.config.tls === 'selfsigned' || form.config.tls === 'off') && <span className="block font-normal text-amber-700">{t('tls_warning')}</span>}
      </label>}
    </div>

    <Alert variant="nutshell" className="text-xs">{t('createHint')}</Alert>
    <div className="flex flex-wrap gap-2">
    <Button type="button" variant="outline" disabled={busy} onClick={event => { if (event.currentTarget.form.reportValidity()) onTest(toPayload(form)) }}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlugZap className="mr-2 h-4 w-4" />}{t('testConnection')}</Button>
    <Button type="submit" disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}{busy ? t('connecting') : t('addConnector')}</Button>
    </div>
  </form>
}
