'use client'

import { RouteGuard } from '@/components/common/RouteGuard'
import { PageHeader } from '@/components/shared/PageHeader'
import { ChatPlayground } from '@/components/chat/ChatPlayground'
import { useTranslations } from 'next-intl'

export default function ChatPage() {
  const t = useTranslations('ChatPage')
  return (
    <RouteGuard resource="conversations">
      <div className="space-y-6">
        <PageHeader title={t('title')} description={t('description')} />
        <ChatPlayground />
      </div>
    </RouteGuard>
  )
}
