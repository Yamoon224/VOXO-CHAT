'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations, useLocale } from 'next-intl'
import { Building2, X } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { NAV_ITEMS, canAccessNavItem } from '@/lib/navigation.mjs'
import { NAV_ICONS } from '@/components/layout/nav-icons'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'
import { useTenantQuota } from '@/hooks/use-tenant-quota'

// Regroupement visuel : la table NAV_ITEMS reste la source unique des droits d'accès.
const GROUPS = [
  { key: 'groupWork', items: ['overview', 'conversations', 'chat', 'knowledge'] },
  { key: 'groupBuild', items: ['channels', 'agentic', 'integration'] },
  { key: 'groupAccount', items: ['team', 'billing', 'support', 'settings'] },
]

export function Sidebar({ tenant, sidebarOpen, setSidebarOpen }) {
  const pathname = usePathname()
  const t = useTranslations('Shell')
  const tp = useTranslations('Palette')
  const locale = useLocale()
  const { canRead, ready } = usePermissions()
  const { user } = useAuth()
  const { quota } = useTenantQuota(Boolean(tenant))

  // Une entrée inaccessible disparaît, selon la même règle que `RouteGuard`.
  // Tant que `ready` est faux, on n'affiche rien plutôt que d'ouvrir à tort.
  const allowed = ready ? NAV_ITEMS.filter(item => canAccessNavItem(item, { canRead, role: user?.role })) : []
  const groups = GROUPS
    .map(group => ({ ...group, entries: group.items.map(key => allowed.find(item => item.labelKey === key)).filter(Boolean) }))
    .filter(group => group.entries.length > 0)

  const percent = quota && !quota.messages.unlimited ? Math.min(Math.round((quota.messages.used / quota.messages.limit) * 100), 100) : null

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        aria-label={t('openNavigation')}
        className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r bg-white transition-transform duration-300 ease-out lg:translate-x-0 ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 flex-shrink-0 items-center justify-between gap-2 px-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary to-indigo-500 shadow-sm">
                {tenant?.logoUrl ? <img src={tenant.logoUrl} alt="" className="h-full w-full object-cover" /> : <Building2 className="h-[18px] w-[18px] text-white" />}
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-semibold text-foreground">{tenant?.name || 'Dashboard'}</p>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{quota?.planLabel || tenant?.subscriptionPlan || t('free')}</p>
              </div>
            </div>
            <button className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden" onClick={() => setSidebarOpen(false)} aria-label={t('closeNavigation')}>
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
            {groups.map(group => (
              <div key={group.key}>
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">{tp(group.key)}</p>
                <ul className="space-y-0.5">
                  {group.entries.map(item => {
                    const Icon = NAV_ICONS[item.icon]
                    const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href.split('?')[0]))
                    return (
                      <li key={item.labelKey}>
                        <Link
                          href={`/${locale}${item.href}`}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setSidebarOpen(false)}
                          className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${isActive ? 'bg-accent font-medium text-primary' : 'text-foreground/70 hover:bg-muted hover:text-foreground'}`}
                        >
                          {isActive && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-primary" />}
                          {Icon && <Icon className={`h-[18px] w-[18px] flex-shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />}
                          <span className="truncate">{t(item.labelKey)}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* Consommation du forfait : rappel discret, la carte détaillée vit sur la page d'accueil. */}
          <div className="flex-shrink-0 p-3">
            <div className="rounded-xl border bg-muted/50 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-foreground">{t('messagesThisMonth')}</p>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {quota ? `${quota.messages.used.toLocaleString()} / ${quota.messages.unlimited ? '∞' : quota.messages.limit.toLocaleString()}` : '-'}
                </span>
              </div>
              {percent !== null && <Progress value={percent} className={`mt-2 h-1.5 ${percent >= 90 ? '[&>div]:bg-red-500' : ''}`} />}
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
