'use client'

import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import Cookies from 'js-cookie'
import useAuthStore from '@/stores/auth-store'
import useAdminAuthStore from '@/stores/admin-auth-store'
import { adminAuthAPI } from '@/lib/api-admin'
import { Flag } from '@/components/shared/Flag'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'

// Pays affiché : drapeau + code pays à 2 lettres (le français renvoie à FR, l'anglais à US).
const LANGUAGES = [{ locale: 'fr', country: 'FR' }, { locale: 'en', country: 'US' }]

export function LanguageSwitcher({ className = '' }) {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const t = useTranslations('Locale')
  const user = useAuthStore(state => state.user)
  const updateProfile = useAuthStore(state => state.updateProfile)
  const admin = useAdminAuthStore(state => state.admin)

  const changeLocale = async (nextLocale) => {
    Cookies.set('NEXT_LOCALE', nextLocale, { expires: 365, sameSite: 'lax' })
    if (user) await updateProfile({
      firstName: user.firstName, lastName: user.lastName, email: user.email,
      preferredLocale: nextLocale,
    })
    if (admin) await adminAuthAPI.updateLocale(nextLocale)
    const parts = pathname.split('/')
    if (['fr', 'en'].includes(parts[1])) parts[1] = nextLocale
    else parts.splice(1, 0, nextLocale)
    router.push(`${parts.join('/')}${window.location.search}`)
    router.refresh()
  }

  const current = LANGUAGES.find((item) => item.locale === locale) || LANGUAGES[0]
  return (
    <div className={`inline-flex items-center text-sm ${className}`}>
      <Select value={locale} onValueChange={changeLocale}>
        <SelectTrigger aria-label={t('label')} className="h-9 w-auto min-w-[5.5rem] gap-2 border-current/20 bg-transparent px-2.5">
          <div className="flex items-center gap-2"><Flag country={current.country} /><span className="font-medium">{current.country}</span></div>
        </SelectTrigger>
        <SelectContent className="min-w-[8rem]">
          {LANGUAGES.map((item) => (
            <SelectItem key={item.locale} value={item.locale}>
              <span className="flex items-center gap-2"><Flag country={item.country} /><span className="font-medium">{item.country}</span><span className="sr-only">{item.locale}</span></span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
