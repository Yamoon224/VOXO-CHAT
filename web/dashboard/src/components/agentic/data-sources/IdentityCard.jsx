'use client'

import { useState } from 'react'
import { Check, Copy, KeyRound, ShieldCheck, ShieldOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'

const SNIPPET = `// Backend de votre site, à la connexion de l'utilisateur
const token = jwt.sign(
  { sub: user.id, role: 'customer', claims: { accountId: user.accountId } },
  process.env.VOXO_IDENTITY_SECRET,
  { algorithm: 'HS256', expiresIn: '1h' }
)
// Widget : VoxoChat.init({ tenantId, getIdentityToken: () => fetchToken() })`

export function CopyButton({ value, label, className }) {
  const t = useTranslations('DataConnectors')
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* presse-papiers indisponible */ }
  }
  return <Button type="button" size="sm" variant="outline" className={className} onClick={copy} aria-label={label || t('copy')}>
    {copied ? <Check className="mr-1 h-3.5 w-3.5 text-green-600" /> : <Copy className="mr-1 h-3.5 w-3.5" />}{copied ? t('copied') : t('copy')}
  </Button>
}

export function IdentityCard({ configured, secret, busy, readOnly, onRotate }) {
  const t = useTranslations('DataConnectors')
  return <div className="space-y-3 rounded-xl border p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex gap-3">
        <div className={`mt-0.5 rounded-lg p-2 ${configured ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{configured ? <ShieldCheck className="h-5 w-5" /> : <ShieldOff className="h-5 w-5" />}</div>
        <div>
          <div className="flex items-center gap-2"><h3 className="font-medium">{t('identityTitle')}</h3><Badge variant={configured ? 'secondary' : 'outline'}>{configured ? t('identityOn') : t('identityOff')}</Badge></div>
          <p className="max-w-xl text-sm text-muted-foreground">{configured ? t('identityOnDescription') : t('identityOffDescription')}</p>
        </div>
      </div>
      {!readOnly && <Button size="sm" variant={configured ? 'outline' : 'default'} disabled={busy} onClick={onRotate}><KeyRound className="mr-2 h-4 w-4" />{configured ? t('rotateSecret') : t('generateSecret')}</Button>}
    </div>
    {secret && <Alert variant="warning" className="space-y-3">
      <p className="font-medium">{t('secretOnce')}</p>
      <div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all rounded bg-white/70 p-2 text-xs">{secret}</code><CopyButton value={secret} /></div>
      <div className="relative"><pre className="overflow-auto rounded bg-slate-950 p-3 pr-20 text-xs text-slate-100">{SNIPPET}</pre><CopyButton value={SNIPPET} label={t('copySnippet')} className="absolute right-2 top-2 h-7" /></div>
    </Alert>}
  </div>
}
