'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Facebook, KeyRound, Power, RefreshCw, ShieldCheck, Zap } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function MessengerChannelCard({ status, loading, onTest, onRegister, onDisconnect }) {
  const t = useTranslations('Channels')
  const [settings, setSettings] = useState({ accessToken: '', appSecret: '' })
  const update = (key) => (event) => setSettings((current) => ({ ...current, [key]: event.target.value }))
  const configured = Boolean(status.pageId)
  const canTest = Boolean(settings.accessToken || configured)
  const canRegister = Boolean(settings.accessToken && settings.appSecret) || (configured && Boolean(settings.appSecret || status.webhookUrl))

  return (
    <Card className="overflow-hidden">
      <div className="h-1 bg-blue-600" />
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="rounded-lg bg-blue-600 p-2 text-white"><Facebook className="h-6 w-6" /></div>
            <div><CardTitle className="text-xl">{t('messengerTitle')}</CardTitle><CardDescription>{t('messengerDescription')}</CardDescription></div>
          </div>
          <Badge variant={status.webhookActive ? 'success' : 'secondary'} className={status.webhookActive ? 'bg-blue-100 text-blue-700' : ''}>{status.webhookActive ? t('connected') : t('notConfigured')}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2"><Label htmlFor="messenger-token">{t('pageAccessToken')}</Label><Input id="messenger-token" type="password" value={settings.accessToken} onChange={update('accessToken')} placeholder="EAAG..." /><p className="text-xs text-gray-500">{t('messengerPageHint')}</p></div>
        <div className="space-y-2"><Label htmlFor="messenger-secret">App Secret</Label><Input id="messenger-secret" type="password" value={settings.appSecret} onChange={update('appSecret')} placeholder={t('metaAppSecretPlaceholder')} /></div>
        {(status.pageName || status.lastError) && (
          <div className="rounded-lg border border-dashed bg-gray-50 p-4 text-sm">
            {status.pageName && <><p className="font-semibold">{status.pageName}</p><p className="text-xs text-gray-500">{t('pageLabel')} {status.pageId}</p></>}
            {status.lastError && <p className="mt-1 text-xs text-red-600">{status.lastError}</p>}
          </div>
        )}
        {status.webhookActive && status.webhookUrl && (
          <div className="space-y-1 rounded-lg border bg-gray-50 p-3 text-xs">
            <p className="font-semibold">{t('metaConfigToCopy')}</p>
            <p className="break-all"><span className="text-gray-500">URL : </span>{status.webhookUrl}</p>
            <p className="break-all"><span className="text-gray-500">{t('tokenLabel')} </span>{status.verifyToken}</p>
          </div>
        )}
        {status.webhookActive && status.pageSubscribed === false && <p className="text-xs text-amber-700">{t('messengerNotSubscribed')}</p>}
        <div className="flex items-start space-x-3 rounded-lg bg-blue-50 p-4 text-sm text-blue-900"><ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0" /><p>{t('messengerSetupHint')} <code>messages</code>.</p></div>
      </CardContent>
      <CardFooter className="flex justify-between border-t bg-gray-50 py-4">
        <Button variant="outline" onClick={() => onTest(settings)} disabled={loading || !canTest}>{loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}{t('verify')}</Button>
        {status.webhookActive
          ? <Button variant="destructive" onClick={onDisconnect} disabled={loading}><Power className="mr-2 h-4 w-4" />{t('disconnect')}</Button>
          : <Button onClick={() => onRegister(settings)} disabled={loading || !canRegister} className="bg-blue-600 hover:bg-blue-700"><Zap className="mr-2 h-4 w-4" />{t('register')}</Button>}
      </CardFooter>
    </Card>
  )
}
