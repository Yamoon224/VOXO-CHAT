'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Bot, Loader2, RotateCcw, Send, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { chatAPI, tenantAPI } from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ChartView } from './ChartView'
import { SurfaceCard } from '@/components/shared/SurfaceCard'

const newSessionId = () => `dash-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function ChatPlayground() {
  const t = useTranslations('ChatPage')
  const { toast } = useToast()
  const [agents, setAgents] = useState([])
  const [agent, setAgent] = useState('')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [sessionId, setSessionId] = useState(newSessionId)
  const bottomRef = useRef(null)

  useEffect(() => {
    let alive = true
    tenantAPI.listAgents()
      .then(res => { if (alive) setAgents((res.data.agents || []).filter(a => a.isActive !== false)) })
      .catch(() => {}) // sans agent déclaré, le comportement historique s'applique
    return () => { alive = false }
  }, [])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, sending])

  const reset = useCallback(() => { setMessages([]); setSessionId(newSessionId()) }, [])

  // Changer d'agent démarre une nouvelle conversation : l'agent est figé par conversation côté serveur.
  const changeAgent = value => { setAgent(value); reset() }

  const send = async event => {
    event?.preventDefault()
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    setMessages(list => [...list, { role: 'user', content: text }])
    setSending(true)
    try {
      const res = await chatAPI.sendMessage({ message: text, sessionId, ...(agent ? { agent } : {}) })
      const data = res.data?.data || res.data
      setMessages(list => [...list, { role: 'assistant', content: data.response, sources: data.sources, charts: data.charts || [] }])
    } catch (error) {
      toast.error(error.message || t('sendFailed'))
    } finally {
      setSending(false)
    }
  }

  const onKeyDown = event => {
    if (event.key === 'Enter' && !event.shiftKey) send(event)
  }

  return (
    <SurfaceCard className="flex h-[70vh] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div className="flex items-center gap-2 text-sm">
          <Bot className="h-4 w-4" />
          {agents.length > 0 ? (
            <label className="flex items-center gap-2">
              <span className="text-muted-foreground">{t('agent')}</span>
              <select
                value={agent}
                onChange={e => changeAgent(e.target.value)}
                className="rounded-md border bg-background px-2 py-1 text-sm"
              >
                <option value="">{t('defaultAgent')}</option>
                {agents.map(a => <option key={a.id} value={a.slug}>{a.name}</option>)}
              </select>
            </label>
          ) : <span className="text-muted-foreground">{t('noAgents')}</span>}
        </div>
        <Button variant="outline" size="sm" onClick={reset} disabled={sending || messages.length === 0}>
          <RotateCcw className="mr-2 h-4 w-4" />{t('newConversation')}
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && <p className="text-center text-sm text-muted-foreground">{t('empty')}</p>}
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'assistant' && <Bot className="mt-1 h-5 w-5 shrink-0 text-muted-foreground" />}
            <div className={`max-w-[80%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              {m.content}
              {m.charts?.map((chart, index) => <ChartView key={index} chart={chart} />)}
            </div>
            {m.role === 'user' && <User className="mt-1 h-5 w-5 shrink-0 text-muted-foreground" />}
          </div>
        ))}
        {sending && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />{t('thinking')}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t p-4">
        <Textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t('placeholder')}
          rows={2}
          maxLength={2000}
          className="resize-none"
        />
        <Button type="submit" disabled={sending || !input.trim()}>
          <Send className="mr-2 h-4 w-4" />{t('send')}
        </Button>
      </form>
    </SurfaceCard>
  )
}
