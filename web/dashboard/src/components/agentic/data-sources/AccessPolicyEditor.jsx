'use client'

import { useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronRight, Plus, Trash2, UserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ROLE_PATTERN, SUGGESTED_ROLES, columnRisk, policyStats } from './constants'
import { SearchSelect } from '@/components/ui/select'

const RISK_STYLE = { secret: 'border-red-300 bg-red-50 text-red-800', personal: 'border-amber-300 bg-amber-50 text-amber-900' }

function ColumnChip({ column, selected, disabled, onToggle }) {
  const t = useTranslations('DataConnectors')
  const risk = columnRisk(column.name)
  return <button type="button" disabled={disabled} aria-pressed={selected} onClick={onToggle}
    title={risk ? t(`risk_${risk}`) : column.type}
    className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60',
      selected ? (risk ? RISK_STYLE[risk] : 'border-primary bg-primary text-primary-foreground') : 'bg-background text-muted-foreground hover:bg-muted',
      selected && risk && 'font-medium')}>
    {risk && selected && <AlertTriangle className="h-3 w-3" />}{column.name}
  </button>
}

function RoleRule({ resource, role, rule, columns, readOnly, onPatch, onRemove, onRename }) {
  const t = useTranslations('DataConnectors')
  const all = rule.columns === '*'
  const selected = all ? columns.map(column => column.name) : (rule.columns || [])
  const [nameError, setNameError] = useState(false)
  const exposesRisk = selected.filter(name => columnRisk(name))
  const unfiltered = !rule.rowFilter
  const hasId = columns.some(column => /(user|customer|client|owner|account|member)/i.test(column.name))

  return <div className="space-y-3 rounded-md border bg-muted/30 p-3">
    <div className="flex flex-wrap items-center gap-2">
      <UserRound className="h-4 w-4 text-muted-foreground" />
      <Input className={cn('h-8 w-40', nameError && 'border-red-400')} defaultValue={role} list="voxo-roles" disabled={readOnly} aria-label={t('roleName')} aria-invalid={nameError}
        onChange={() => setNameError(false)}
        onBlur={event => { const value = event.target.value.trim(); if (value !== role && !onRename(value)) { event.target.value = role; setNameError(true) } }} />
      {nameError && <span className="text-xs text-red-600">{t('invalidRole')}</span>}
      <div className="ml-auto flex items-center gap-1">
        {!readOnly && <>
          <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => onPatch({ columns: '*' })}>{t('selectAll')}</Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => onPatch({ columns: [] })}>{t('selectNone')}</Button>
          <Button type="button" size="sm" variant="ghost" className="h-7" aria-label={t('removeRole')} onClick={onRemove}><Trash2 className="h-4 w-4" /></Button>
        </>}
      </div>
    </div>

    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('readableColumns')}>
      {columns.map(column => <ColumnChip key={column.name} column={column} disabled={readOnly} selected={selected.includes(column.name)}
        onToggle={() => onPatch({ columns: selected.includes(column.name) ? selected.filter(name => name !== column.name) : [...selected, column.name] })} />)}
    </div>
    {selected.length === 0 && <p className="text-xs text-amber-700">{t('noColumnSelected')}</p>}

    <div className="flex flex-wrap items-center gap-2 text-xs">
      <label className="flex items-center gap-1.5 font-medium"><input type="checkbox" disabled={readOnly} checked={!unfiltered}
        onChange={event => onPatch({ rowFilter: event.target.checked ? { column: columns.find(column => /(user|customer|client|owner|account|member)/i.test(column.name))?.name || columns[0]?.name, claim: 'sub' } : undefined })} />{t('rowFilter')}</label>
      {rule.rowFilter && <>
        <SearchSelect className="h-8 w-auto min-w-32 text-xs" disabled={readOnly} value={rule.rowFilter.column} ariaLabel={t('rowFilterColumn')}
          onChange={value => onPatch({ rowFilter: { ...rule.rowFilter, column: value } })} options={columns.map(column => ({ value: column.name, label: column.name }))} />
        <span>=</span>
        <Input className="h-8 w-32" disabled={readOnly} value={rule.rowFilter.claim} aria-label={t('claim')} list="voxo-claims"
          onChange={event => onPatch({ rowFilter: { ...rule.rowFilter, claim: event.target.value.replace(/[^a-zA-Z0-9_]/g, '') } })} />
        <span className="text-muted-foreground">{t('claimHint')}</span>
      </>}
    </div>

    {unfiltered && hasId && <p className="flex items-start gap-1.5 text-xs text-amber-800"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t('warnNoRowFilter', { resource })}</p>}
    {exposesRisk.length > 0 && <p className="flex items-start gap-1.5 text-xs text-red-700"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t('warnSensitive', { columns: exposesRisk.join(', ') })}</p>}
  </div>
}

/** Politique { resources: { table: { roles: { role: { columns, rowFilter } } } } }, éditée telle quelle. */
export function AccessPolicyEditor({ resources, policy, onChange, readOnly, onError }) {
  const t = useTranslations('DataConnectors')
  const names = Object.keys(resources)
  const [expanded, setExpanded] = useState(() => new Set(names.filter(name => Object.keys(policy.resources?.[name]?.roles || {}).length).slice(0, 1).concat(names.length === 1 ? names : [])))
  const toggle = name => setExpanded(current => { const next = new Set(current); if (next.has(name)) next.delete(name); else next.add(name); return next })
  const usedRoles = policyStats(policy).roles
  const [bulkRole, setBulkRole] = useState('admin')

  const rolesOf = resource => policy.resources?.[resource]?.roles || {}
  const setRoles = (resource, roles) => {
    const next = { ...policy.resources }
    if (Object.keys(roles).length) next[resource] = { roles }; else delete next[resource]
    onChange({ ...policy, default: policy.default || 'open', resources: next })
  }
  const patchRole = (resource, role, patch) => setRoles(resource, { ...rolesOf(resource), [role]: { ...rolesOf(resource)[role], ...patch } })
  const removeRole = (resource, role) => { const roles = { ...rolesOf(resource) }; delete roles[role]; setRoles(resource, roles) }
  const addRole = resource => {
    const existing = rolesOf(resource)
    const name = [...SUGGESTED_ROLES, ...usedRoles].find(candidate => !existing[candidate]) || `role${Object.keys(existing).length + 1}`
    setRoles(resource, { ...existing, [name]: { columns: [] } })
    setExpanded(current => new Set(current).add(resource))
  }
  // Ouvre un rôle sur toutes les tables, hors colonnes sensibles (mots de passe, jetons, données personnelles) : à enregistrer ensuite.
  const grantAll = () => {
    if (!ROLE_PATTERN.test(bulkRole)) { onError?.(t('invalidRole')); return }
    const next = { ...policy.resources }
    for (const resource of names) {
      const safe = resources[resource].filter(column => !columnRisk(column.name)).map(column => column.name)
      const existing = rolesOf(resource)
      if (!safe.length || existing[bulkRole]) continue
      next[resource] = { roles: { ...existing, [bulkRole]: { columns: safe } } }
    }
    onChange({ ...policy, default: policy.default || 'open', resources: next })
  }
  const renameRole = (resource, from, to) => {
    const roles = rolesOf(resource)
    if (!ROLE_PATTERN.test(to) || (to !== from && roles[to])) { onError?.(t('invalidRole')); return false }
    setRoles(resource, Object.fromEntries(Object.entries(roles).map(([key, value]) => [key === from ? to : key, value])))
    return true
  }

  return <div className="space-y-3">
    <datalist id="voxo-roles">{[...new Set([...SUGGESTED_ROLES, ...usedRoles])].map(role => <option key={role} value={role} />)}</datalist>
    <datalist id="voxo-claims"><option value="sub" /><option value="accountId" /><option value="customerId" /></datalist>
    <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-700">{t('policyHelp')}</p>
    {!readOnly && names.length > 0 && <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-xs">
      <span className="font-medium">{t('grantAllLabel')}</span>
      <Input className="h-8 w-36" value={bulkRole} list="voxo-roles" aria-label={t('roleName')} onChange={event => setBulkRole(event.target.value.trim().toLowerCase())} />
      <Button type="button" size="sm" variant="outline" onClick={grantAll}>{t('grantAllButton')}</Button>
      <span className="text-muted-foreground">{t('grantAllHint')}</span>
    </div>}
    {names.map(resource => {
      const roles = rolesOf(resource)
      const roleNames = Object.keys(roles)
      const isOpen = expanded.has(resource)
      return <div key={resource} className="rounded-md border">
        <button type="button" className="flex w-full items-center gap-2 p-3 text-left" aria-expanded={isOpen} onClick={() => toggle(resource)}>
          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          <strong className="text-sm">{resource}</strong>
          <span className="text-xs text-muted-foreground">{t('columnCount', { count: resources[resource].length })}</span>
          <span className="ml-auto flex flex-wrap justify-end gap-1">{roleNames.length === 0 ? <Badge variant="outline" className="text-muted-foreground">{t('hidden')}</Badge> : roleNames.map(role => <Badge key={role} variant="secondary">{role}</Badge>)}</span>
        </button>
        {isOpen && <div className="space-y-3 border-t p-3">
          {roleNames.length === 0 && <p className="text-xs text-muted-foreground">{t('noRole')}</p>}
          {roleNames.map(role => <RoleRule key={role} resource={resource} role={role} rule={roles[role]} columns={resources[resource]} readOnly={readOnly}
            onPatch={patch => patchRole(resource, role, patch)} onRemove={() => removeRole(resource, role)} onRename={to => renameRole(resource, role, to)} />)}
          {!readOnly && <Button type="button" size="sm" variant="outline" onClick={() => addRole(resource)}><Plus className="mr-1 h-3.5 w-3.5" />{t('addRole')}</Button>}
        </div>}
      </div>
    })}
  </div>
}
