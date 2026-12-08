'use client'

import { useState } from 'react'
import { Loader2, Play, ShieldAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'
import { tenantAPI } from '@/lib/api'
import { policyStats } from './constants'
import { SearchSelect } from '@/components/ui/select'

const selectClass = 'h-9 min-w-32 text-sm'

function parseClaims(text) {
  return Object.fromEntries(String(text || '').split(',').map(pair => pair.split('=').map(part => part.trim())).filter(([key, value]) => key && value))
}

function ResultTable({ rows }) {
  const t = useTranslations('DataConnectors')
  if (!rows.length) return <p className="text-sm text-muted-foreground">{t('noRows')}</p>
  const columns = Object.keys(rows[0])
  return <div className="max-h-64 overflow-auto rounded-md border bg-background">
    <table className="w-full text-xs"><thead className="sticky top-0 bg-muted"><tr>{columns.map(column => <th key={column} className="px-2 py-1.5 text-left font-medium">{column}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index} className="border-t">{columns.map(column => <td key={column} className="max-w-[16rem] truncate px-2 py-1.5" title={String(row[column] ?? '')}>{String(row[column] ?? '-')}</td>)}</tr>)}</tbody></table>
  </div>
}

export function PolicySimulator({ connector, policy, dirty, disabled, onError }) {
  const t = useTranslations('DataConnectors')
  const roles = ['anonymous', ...policyStats(policy).roles]
  const resources = Object.keys(connector.resources)
  const [input, setInput] = useState({ role: 'anonymous', sub: '', claims: '', resource: resources[0] || '' })
  const [state, setState] = useState({ running: false, result: null, ran: null })
  const needsIdentity = Object.values(policy.resources || {}).some(resource => Object.values(resource.roles || {}).some(rule => rule.rowFilter))

  const run = async () => {
    setState({ running: true, result: null, ran: null })
    try {
      const response = await tenantAPI.testDataConnector(connector.id, { role: input.role, sub: input.sub || null, claims: parseClaims(input.claims), query: { resource: input.resource, limit: 5 } })
      setState({ running: false, result: response.data.result, ran: { ...input } })
    } catch (error) { setState({ running: false, result: null, ran: null }); onError?.(error.message) }
  }

  const { result } = state
  return <div className="space-y-3 rounded-md border bg-muted/30 p-3">
    <div><h4 className="text-sm font-medium">{t('simulate')}</h4><p className="text-xs text-muted-foreground">{t('simulateHint')}</p></div>
    <div className="flex flex-wrap items-end gap-2">
      <label className="space-y-1 text-xs">{t('roleName')}<SearchSelect className={`${selectClass} block`} ariaLabel={t('roleName')} value={input.role} onChange={value => setInput({ ...input, role: value })} options={roles.map(role => ({ value: role, label: role }))} /></label>
      <label className="space-y-1 text-xs">{t('table')}<SearchSelect className={`${selectClass} block`} ariaLabel={t('table')} value={input.resource} onChange={value => setInput({ ...input, resource: value })} options={resources.map(name => ({ value: name, label: name }))} /></label>
      {needsIdentity && <>
        <label className="space-y-1 text-xs">{t('subPlaceholder')}<Input className="h-9 w-36" value={input.sub} onChange={event => setInput({ ...input, sub: event.target.value })} /></label>
        <label className="space-y-1 text-xs">{t('claimsLabel')}<Input className="h-9 w-44" placeholder="accountId=A1" value={input.claims} onChange={event => setInput({ ...input, claims: event.target.value })} /></label>
      </>}
      <Button type="button" size="sm" disabled={disabled || state.running || !input.resource} onClick={run}>{state.running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}{t('runTest')}</Button>
    </div>
    {dirty && <p className="text-xs text-amber-700">{t('simulateDirty')}</p>}
    {result && (result.success
      ? <div className="space-y-2"><p className="text-xs text-green-700">{t('testOk', { role: state.ran.role, count: result.rowCount })}{result.truncated && ` ${t('truncated')}`}</p><ResultTable rows={result.rows || []} /></div>
      : <Alert variant="warning" className="flex items-start gap-2"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /><div><p className="font-medium">{t('testDenied', { role: state.ran.role })}</p><p className="text-xs">{t.has(`reason_${result.error}`) ? t(`reason_${result.error}`) : result.error}</p></div></Alert>)}
  </div>
}
