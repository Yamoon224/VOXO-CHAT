'use client'

import { useEffect, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { formatLimit, formatPrice } from '@/lib/admin-plans.mjs'
import { SearchSelect } from '@/components/ui/select'

function PlanCard({ plan, currentPlan, selected, disabled, onSelect, currency, locale, t }) {
  const isCurrent = plan.name === currentPlan
  const selectable = !disabled && !isCurrent
  const choose = () => { if (selectable) onSelect(plan) }
  return (
    <Card
      role="radio"
      aria-checked={selected}
      aria-disabled={!selectable}
      tabIndex={selectable ? 0 : -1}
      onClick={choose}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose() } }}
      className={`flex h-full flex-col transition-all ${selectable ? 'cursor-pointer hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md' : ''} ${isCurrent ? 'border-blue-500 ring-1 ring-blue-500' : ''} ${selected ? 'border-primary bg-primary/5 shadow-md ring-2 ring-primary' : ''}`}>
      <CardHeader>
        <CardTitle className="flex flex-col items-start gap-1 text-lg">
          <span className="capitalize">{plan.label}</span>
          <span className="text-base font-semibold text-primary">{plan.prices?.[currency] == null ? t('priceUnavailable') : formatPrice(plan.prices[currency], currency, locale)}</span>
        </CardTitle>
        <CardDescription>{formatLimit(plan.messagesPerMonth, t('messagesUnit'), t)} {t('perMonth')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>{formatLimit(plan.activeDocuments, t('documentsUnit'), t)}</li>
          <li>{formatLimit(plan.maxUsers, t('usersUnit'), t)}</li>
          {Object.entries(plan.features || {}).filter(([, enabled]) => enabled).map(([name]) => (
            <li key={name} className="flex items-center gap-1"><Check className="h-3 w-3" />{name}</li>
          ))}
        </ul>
        <Button className="mt-auto w-full" variant={selected ? 'default' : 'outline'} disabled={!selectable && !selected} tabIndex={-1}
          onClick={event => { event.stopPropagation(); choose() }}>
          {isCurrent ? t('currentPlanBadge') : selected ? <><Check className="mr-1.5 h-4 w-4" />{t('selectedPlan')}</> : t('chooseThisPlan')}
        </Button>
      </CardContent>
    </Card>
  )
}

export function BillingTab({ billing }) {
  const t = useTranslations('Plans')
  const locale = useLocale()
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [note, setNote] = useState('')
  const confirmRef = useRef(null)
  // Le choix d'une carte amène directement à la confirmation.
  useEffect(() => { if (selectedPlan) confirmRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [selectedPlan])
  const submit = async () => {
    if (selectedPlan && await billing.requestPlanChange(selectedPlan.name, note)) {
      setSelectedPlan(null)
      setNote('')
    }
  }

  if (billing.loading) return <div className="py-12 text-center">{t('loadingBilling')}</div>
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>{t('currentPlan')}</CardTitle><CardDescription>{t('usageRealtime')}</CardDescription></CardHeader>
        <CardContent>
          <label className="mb-4 block text-sm font-medium">{t('displayCurrency')} <SearchSelect className="ml-2 inline-flex h-8 w-40 text-xs" ariaLabel={t('displayCurrency')} value={billing.currency} onChange={value => billing.updateCurrency(value)} options={[{ value: 'EUR', label: 'Euro (€)' }, { value: 'USD', label: 'Dollar ($)' }, { value: 'XOF', label: 'FCFA' }]} /></label>
          <p className="text-lg font-semibold">{billing.quota?.planLabel || '-'}</p>
          <p className="text-sm text-muted-foreground">
            {billing.quota ? t('messagesThisMonth', { used: billing.quota.messages.used, limit: billing.quota.messages.unlimited ? '∞' : billing.quota.messages.limit }) : '-'}
          </p>
          {billing.pendingRequest && <p className="mt-3 text-sm text-amber-700">{t('pendingRequest', { plan: billing.pendingRequest.requestedPlan })}</p>}
        </CardContent>
      </Card>

      <div role="radiogroup" aria-label={t('choosePlan')} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {billing.plans.map(plan => <PlanCard key={plan.name} plan={plan} currency={billing.currency} currentPlan={billing.quota?.plan} selected={selectedPlan?.name === plan.name}
          disabled={Boolean(billing.pendingRequest) || billing.submitting} onSelect={setSelectedPlan} locale={locale} t={t} />)}
      </div>

      {selectedPlan && (
        <Card ref={confirmRef} className="border-blue-200">
          <CardHeader><CardTitle>{t('confirmRequestTitle')}</CardTitle><CardDescription>{t('requestedPlanLabel', { plan: selectedPlan.label })}</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Textarea value={note} onChange={event => setNote(event.target.value)} placeholder={t('needsPlaceholder')} maxLength={5000} />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setSelectedPlan(null)}>{t('cancel')}</Button>
              <Button onClick={submit} disabled={billing.submitting}>
                {billing.submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t('sendRequest')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
