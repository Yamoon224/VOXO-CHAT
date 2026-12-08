'use client'

import { useCallback, useEffect, useState } from 'react'
import { Database, Plug } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { tenantAPI } from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { SurfaceCard } from '@/components/shared/SurfaceCard'
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IdentityCard } from './IdentityCard'
import { ConnectorCard } from './ConnectorCard'
import { NewConnectorForm } from './NewConnectorForm'

export function DataConnectorsPanel({ readOnly }) {
  const t = useTranslations('DataConnectors')
  const { toast } = useToast()
  const [connectors, setConnectors] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [identity, setIdentity] = useState(false)
  const [secret, setSecret] = useState(null)

  const reload = useCallback(async () => {
    try {
      const [list, status] = await Promise.all([tenantAPI.listDataConnectors(), tenantAPI.getIdentityStatus()])
      setConnectors(list.data.connectors || [])
      setIdentity(Boolean(status.data.configured))
    } catch (error) { toast.error(error.message || t('loadFailed')) } finally { setLoading(false) }
  }, [toast, t])
  useEffect(() => { const timer = setTimeout(reload, 0); return () => clearTimeout(timer) }, [reload])

  // Exécute une action serveur ; retourne le résultat, ou undefined après avoir signalé l'erreur.
  const run = async (work, success) => {
    setBusy(true)
    try { const result = await work(); if (success) toast.success(success); return result } catch (error) { toast.error(error.message); return undefined } finally { setBusy(false) }
  }
  const replace = connector => setConnectors(current => current.map(item => item.id === connector.id ? connector : item))

  const create = async payload => {
    const connector = await run(async () => (await tenantAPI.createDataConnector(payload)).data.connector, t('created'))
    if (!connector) return false
    setConnectors(current => [...current, connector].sort((a, b) => a.name.localeCompare(b.name)))
    return true
  }
  const testConnection = async payload => {
    const result = await run(async () => (await tenantAPI.testDataConnection(payload)).data)
    if (result) toast.success(t('connectionOk', { count: result.resourceCount }))
    return Boolean(result)
  }
  const savePolicy = async (connector, accessPolicy) => {
    const next = await run(async () => (await tenantAPI.updateDataConnector(connector.id, { accessPolicy })).data.connector, t('policySaved'))
    if (next) replace(next)
  }
  const refresh = async connector => { const next = await run(async () => (await tenantAPI.refreshDataConnector(connector.id)).data.connector, t('refreshed')); if (next) replace(next) }
  const toggle = async connector => { const next = await run(async () => (await tenantAPI.updateDataConnector(connector.id, { isActive: !connector.isActive })).data.connector); if (next) replace(next) }
  const remove = async connector => {
    if (!window.confirm(t('confirmDelete', { name: connector.name }))) return
    const done = await run(async () => { await tenantAPI.deleteDataConnector(connector.id); return true }, t('deleted'))
    if (done) setConnectors(current => current.filter(item => item.id !== connector.id))
  }
  const rotate = async () => {
    if (identity && !window.confirm(t('confirmRotate'))) return
    const value = await run(async () => (await tenantAPI.rotateIdentitySecret()).data.secret)
    if (value) { setSecret(value); setIdentity(true) }
  }

  return <SurfaceCard>
    <CardHeader><CardTitle className="flex items-center gap-2"><Database className="h-5 w-5" />{t('title')}</CardTitle><CardDescription>{t('description')}</CardDescription></CardHeader>
    <CardContent className="space-y-5">
      <IdentityCard configured={identity} secret={secret} busy={busy} readOnly={readOnly} onRotate={rotate} />

      {loading ? <div className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>
        : connectors.length === 0
          ? <div className="flex flex-col items-center gap-2 rounded-md border border-dashed p-8 text-center"><Plug className="h-8 w-8 text-muted-foreground" /><p className="font-medium">{t('emptyTitle')}</p><p className="max-w-md text-sm text-muted-foreground">{t('emptyDescription')}</p></div>
          : <div className="space-y-3">{connectors.map(connector => <ConnectorCard key={connector.id} connector={connector} busy={busy} readOnly={readOnly}
            onSavePolicy={savePolicy} onRefresh={refresh} onToggle={toggle} onRemove={remove} onError={message => toast.error(message)} />)}</div>}

      {!readOnly && <NewConnectorForm busy={busy} onCreate={create} onTest={testConnection} />}
    </CardContent>
  </SurfaceCard>
}
