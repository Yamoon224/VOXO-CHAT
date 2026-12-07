'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { CornerDownLeft, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { NAV_ITEMS, canAccessNavItem } from '@/lib/navigation.mjs'
import { NAV_ICONS } from '@/components/layout/nav-icons'
import { useAuth } from '@/hooks/use-auth'
import { usePermissions } from '@/hooks/use-permissions'

const norm = value => value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/**
 * Palette de navigation (Ctrl/Cmd + K) : atteindre une page au clavier.
 * Elle n'expose que les destinations auxquelles le membre a droit (même règle que la barre latérale).
 */
export function CommandPalette({ open, onOpenChange }) {
  const t = useTranslations('Shell')
  const tp = useTranslations('Palette')
  const locale = useLocale()
  const router = useRouter()
  const { user } = useAuth()
  const { canRead, ready } = usePermissions()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef(null)

  const items = useMemo(() => {
    if (!ready) return []
    const needle = norm(query.trim())
    return NAV_ITEMS
      .filter(item => canAccessNavItem(item, { canRead, role: user?.role }))
      .map(item => ({ ...item, label: t(item.labelKey), Icon: NAV_ICONS[item.icon] }))
      .filter(item => !needle || norm(item.label).includes(needle))
  }, [ready, query, canRead, user?.role, t])

  useEffect(() => { setActive(0) }, [query, open])
  useEffect(() => { if (!open) setQuery('') }, [open])
  useEffect(() => { listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }) }, [active])

  const go = useCallback(item => {
    onOpenChange(false)
    router.push(`/${locale}${item.href}`)
  }, [locale, onOpenChange, router])

  const onKeyDown = event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => Math.min(index + 1, items.length - 1)) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => Math.max(index - 1, 0)) }
    else if (event.key === 'Enter' && items[active]) { event.preventDefault(); go(items[active]) }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="top-[20%] max-w-lg translate-y-0 gap-0 overflow-hidden p-0 [&>button]:hidden">
      <DialogTitle className="sr-only">{tp('title')}</DialogTitle>
      <DialogDescription className="sr-only">{tp('hint')}</DialogDescription>
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={tp('placeholder')}
          aria-label={tp('placeholder')}
          className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Esc</kbd>
      </div>
      <ul ref={listRef} role="listbox" className="max-h-72 overflow-y-auto p-2">
        {items.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{tp('empty')}</li>}
        {items.map((item, index) => <li key={item.href} role="option" aria-selected={index === active} data-active={index === active}>
          <button
            type="button"
            onClick={() => go(item)}
            onMouseMove={() => setActive(index)}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${index === active ? 'bg-accent text-accent-foreground' : 'text-foreground/80'}`}
          >
            {item.Icon && <item.Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
            <span className="flex-1 truncate">{item.label}</span>
            {index === active && <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />}
          </button>
        </li>)}
      </ul>
    </DialogContent>
  </Dialog>
}
