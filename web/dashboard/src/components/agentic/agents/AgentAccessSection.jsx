'use client'

import { ShieldCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Input } from '@/components/ui/input'
import { policyStats } from '@/components/agentic/data-sources/constants'
import { Switch } from '@/components/ui/switch'

// Rôle, permissions et restrictions d'un agent. Ne fait que RÉDUIRE ce que les droits par rôle
// des sources autorisent déjà : un agent n'obtient jamais plus que la politique de la source.
export function AgentAccessSection({ draft, setDraft, connectors, readOnly }) {
  const t = useTranslations('Agents')
  const selected = connectors.filter(connector => draft.connectorIds.includes(connector.id))

  const toggleResource = (connector, resource) => setDraft(current => {
    const all = Object.keys(connector.resources || {})
    const now = current.resources[connector.id] || all
    const next = now.includes(resource) ? now.filter(name => name !== resource) : [...now, resource]
    const resources = { ...current.resources }
    if (next.length === all.length) delete resources[connector.id] // tout coché = pas de restriction
    else resources[connector.id] = next
    return { ...current, resources }
  })

  // Tout coché = pas de restriction (entrée supprimée) ; tout décoché = aucune table lisible.
  const setAll = (connector, on) => setDraft(current => {
    const resources = { ...current.resources }
    if (on) delete resources[connector.id]; else resources[connector.id] = []
    return { ...current, resources }
  })

  return <fieldset className="space-y-4 rounded-md border bg-background p-4">
    <legend className="flex items-center gap-2 px-1 text-sm font-medium"><ShieldCheck className="h-4 w-4" />{t('accessTitle')}</legend>

    <div className="grid gap-3 md:grid-cols-2">
      <label className="space-y-1 text-sm"><span className="font-medium">{t('roleLabel')}</span>
        <Input value={draft.role} maxLength={80} disabled={readOnly} placeholder={t('rolePlaceholder')} onChange={event => setDraft({ ...draft, role: event.target.value })} />
        <span className="block text-xs text-muted-foreground">{t('roleHint')}</span></label>
      <label className="space-y-1 text-sm"><span className="font-medium">{t('allowedRoles')}</span>
        <Input value={draft.allowedRolesText} disabled={readOnly} placeholder={t('allowedRolesPlaceholder')} onChange={event => setDraft({ ...draft, allowedRolesText: event.target.value })} />
        <span className="block text-xs text-muted-foreground">{t('allowedRolesHint')}</span></label>
    </div>

    <div className="space-y-2">
      <p className="text-sm font-medium">{t('permissions')}</p>
      {[['dataRead', 'permDataRead'], ['charts', 'permCharts'], ['apiActions', 'permApiActions']].map(([key, label]) => (
        <label key={key} className="flex items-center justify-between gap-3 text-sm">{t(label)}
          <Switch checked={draft.permissions[key]} disabled={readOnly} onCheckedChange={value => setDraft({ ...draft, permissions: { ...draft.permissions, [key]: value } })} aria-label={t(label)} />
        </label>
      ))}
    </div>

    {draft.permissions.dataRead && <div className="space-y-3">
      <p className="text-sm font-medium">{t('restrictions')}</p>
      {selected.map(connector => {
        const all = Object.keys(connector.resources || {})
        const allowed = draft.resources[connector.id] || all
        return <div key={connector.id} className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-muted-foreground">{t('restrictResources', { name: connector.name })}</p>
            {!readOnly && <>
              <button type="button" className="text-xs font-medium text-primary underline" onClick={() => setAll(connector, true)}>{t('selectAllTables')}</button>
              <button type="button" className="text-xs font-medium text-primary underline" onClick={() => setAll(connector, false)}>{t('clearTables')}</button>
            </>}
          </div>
          {connector.accessPolicy?.default === 'closed' && policyStats(connector.accessPolicy).tables === 0 && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">{t('sourcePolicyEmpty', { name: connector.name })}</p>}
          {allowed.length === 0 && all.length > 0 && <p className="text-xs text-amber-700">{t('noTableHint')}</p>}
          <div className="flex flex-wrap gap-2">{all.map(resource => <label key={resource} className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-xs ${allowed.includes(resource) ? 'border-primary bg-primary/5' : 'opacity-60'}`}>
            <input type="checkbox" checked={allowed.includes(resource)} disabled={readOnly} onChange={() => toggleResource(connector, resource)} />{resource}
          </label>)}</div>
        </div>
      })}
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm"><span className="font-medium">{t('hiddenColumns')}</span>
          <Input value={draft.hiddenColumnsText} disabled={readOnly} placeholder="email, password, iban" onChange={event => setDraft({ ...draft, hiddenColumnsText: event.target.value })} />
          <span className="block text-xs text-muted-foreground">{t('hiddenColumnsHint')}</span></label>
        <label className="space-y-1 text-sm"><span className="font-medium">{t('maxRows')}</span>
          <Input type="number" min={1} max={50} value={draft.maxRows} disabled={readOnly} placeholder="50" onChange={event => setDraft({ ...draft, maxRows: event.target.value })} />
          <span className="block text-xs text-muted-foreground">{t('maxRowsHint')}</span></label>
      </div>
    </div>}
  </fieldset>
}
