'use client'

import { Globe, MessageCircle, MessageSquare, Send } from 'lucide-react'
import { CHANNEL_NAMES } from '@/lib/conversation-channels.mjs'

const STYLES = {
  web: { Icon: Globe, color: 'text-gray-500' },
  whatsapp: { Icon: MessageSquare, color: 'text-green-600' },
  messenger: { Icon: MessageCircle, color: 'text-[#0084ff]' },
  telegram: { Icon: Send, color: 'text-[#0088cc]' },
}

export function ChannelBadge({ channel, className = '' }) {
  const key = STYLES[channel] ? channel : 'web'
  const { Icon, color } = STYLES[key]
  return <span className={`inline-flex items-center gap-1 text-xs font-medium ${color} ${className}`}><Icon className="h-3.5 w-3.5" />{CHANNEL_NAMES[key]}</span>
}
