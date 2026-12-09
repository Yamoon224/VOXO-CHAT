'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Menu,
  LogOut,
  User,
  Search,
  Settings
} from 'lucide-react'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { NotificationBell } from '@/components/shared/NotificationBell'
import { useHeaderSlot } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher'
import { useTranslations, useLocale } from 'next-intl'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'

export function Header({ user, setSidebarOpen, handleLogout }) {
  const t = useTranslations('Account')
  const tp = useTranslations('Palette')
  const [paletteOpen, setPaletteOpen] = useState(false)
  useEffect(() => {
    const onKey = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPaletteOpen(open => !open) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const locale = useLocale()
  // Cible du portail : c'est ici que chaque page projette ses contrôles
  // (période, actions), comme la maquette les place en haut plutôt que dans le
  // corps de la page.
  const { setContainer } = useHeaderSlot()

  return (
    <div className="sticky top-0 z-30 px-3 pt-3 lg:pl-0">
      <div className="rounded-md border border-border/80 bg-white/85 shadow-md backdrop-blur supports-[backdrop-filter]:bg-white/75">
      {/* `flex-wrap` + hauteur minimale : sur petit écran les contrôles passent
          à la ligne au lieu de déborder. */}
      <div className="flex min-h-16 flex-nowrap items-center justify-between gap-x-2 py-2 px-2 sm:flex-wrap sm:gap-x-4 sm:gap-y-2 sm:px-6 lg:px-8">
        {/* Mobile menu button */}
        <button
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
          onClick={() => setSidebarOpen(true)}
          aria-label={tp('openMenu')}
        >
          <Menu className="h-6 w-6" />
        </button>

        {/* Emplacement d'actions. Remplace un champ de recherche qui n'avait ni
            état ni gestionnaire : il ne cherchait rien. */}
        <div ref={setContainer} className="flex min-w-0 flex-1 items-center gap-2 [&>*]:min-w-0 [&>*]:max-w-full" />

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="hidden h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm text-muted-foreground shadow-sm transition-colors hover:border-primary/30 hover:text-foreground md:flex"
        >
          <Search className="h-4 w-4" />
          <span>{tp('trigger')}</span>
          <kbd className="ml-6 rounded border bg-muted px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
        </button>
        <button type="button" onClick={() => setPaletteOpen(true)} className="rounded-md p-2 text-muted-foreground hover:bg-muted md:hidden" aria-label={tp('trigger')}>
          <Search className="h-5 w-5" />
        </button>
        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

        {/* Right side */}
        <div className="flex flex-shrink-0 items-center space-x-1 sm:space-x-4">
          <LanguageSwitcher />
          <NotificationBell />

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex h-auto items-center space-x-2 rounded-md px-2 py-1.5 hover:bg-muted">
                <Avatar className="h-8 w-8">
                  {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium leading-tight text-foreground">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs leading-tight text-muted-foreground">{user?.email}</p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{t('title')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/${locale}/dashboard/settings?tab=profile`} className="cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  <span>{t('profile')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/${locale}/dashboard/settings`} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t('settings')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                <span>{t('logout')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      </div>
    </div>
  )
}
