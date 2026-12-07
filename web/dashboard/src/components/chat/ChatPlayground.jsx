'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp, Bot, RotateCcw, Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { chatAPI, tenantAPI } from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { SurfaceCard } from '@/components/shared/SurfaceCard'
import { ChartView } from './ChartView'
import { MessageBody } from './MessageBody'

const newSessionId = () => `dash-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const SUGGESTIONS = ['suggestCapabilities', 'suggestData', 'suggestChart', 'suggestSummary']

function Avatar({ assistant }) {
  return <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${assistant ? 'bg-gradient-to-br from-primary to-indigo-500 text-white' : 'bg-secondary text-muted-foreground'}`}>
    {assistant ? <Sparkles className="h-4 w-4" /> : <span className="text-xs font-semibold">Vous</span>}
  </span>
}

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
  const inputRef = useRef(null)

  useEffect(() => {
    let alive = true
    tenantAPI.listAgents()
      .then(res => { if (alive) setAgents((res.data.agents || []).filter(a => a.isActive !== false)) })
      .catch(() => {}) // sans agent déclaré, le comportement historique s'applique
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (messages.length > 0 || sending) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  // La zone de saisie grandit avec le texte (6 lignes max), puis défile.
  useEffect(() => {
    const node = inputRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 144)}px`
  }, [input])

  const reset = useCallback(() => { setMessages([]); setSessionId(newSessionId()); setInput('') }, [])

  // Changer d'agent démarre une nouvelle conversation : l'agent est figé par conversation côté serveur.
  const changeAgent = value => { setAgent(value); reset() }

  const send = async text => {
    const message = String(text ?? input).trim()
    if (!message || sending) return
    setInput('')
    setMessages(list => [...list, { role: 'user', content: message }])
    setSending(true)
    try {
      const res = await chatAPI.sendMessage({ message, sessionId, ...(agent ? { agent } : {}) })
      const data = res.data?.data || res.data
      setMessages(list => [...list, { role: 'assistant', content: data.response, sources: data.sources, charts: data.charts || [] }])
    } catch (error) {
      toast.error(error.message || t('sendFailed'))
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  const onKeyDown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send() }
  }

  const current = agents.find(item => item.slug === agent) || agents.find(item => item.isDefault)

  return (
    <SurfaceCard className="flex h-[calc(100vh-13rem)] min-h-[520px] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Bot className="h-5 w-5" /></span>
          <div className="leading-tight">
            {agents.length > 0 ? (
              <select
                aria-label={t('agent')}
                value={agent}
                onChange={e => changeAgent(e.target.value)}
                className="-ml-1 cursor-pointer rounded-md bg-transparent px-1 py-0.5 text-sm font-semibold hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">{t('defaultAgent')}</option>
                {agents.map(a => <option key={a.id} value={a.slug}>{a.name}</option>)}
              </select>
            ) : <p className="text-sm font-semibold">{t('assistant')}</p>}
            <p className="truncate text-xs text-muted-foreground">{current?.role || current?.description || (agents.length ? t('agentHint') : t('noAgents'))}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={reset} disabled={sending || messages.length === 0}>
          <RotateCcw className="h-3.5 w-3.5" />{t('newConversation')}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6" aria-live="polite">
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          {messages.length === 0 && (
            <div className="animate-rise flex flex-col items-center gap-5 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-500 text-white shadow-lg shadow-primary/20"><Sparkles className="h-7 w-7" /></span>
              <div>
                <p className="text-lg font-semibold">{t('emptyTitle')}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t('empty')}</p>
              </div>
              <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map(key => (
                  <button key={key} type="button" onClick={() => send(t(key))} className="rounded-xl border bg-background px-4 py-3 text-left text-sm shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                    {t(key)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`animate-rise flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <Avatar assistant={m.role === 'assistant'} />
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-tr-md bg-primary text-primary-foreground' : 'rounded-tl-md border bg-card shadow-sm'}`}>
                {m.role === 'user' ? <p className="whitespace-pre-wrap break-words">{m.content}</p> : <MessageBody text={m.content} />}
                {m.charts?.map((chart, index) => <ChartView key={index} chart={chart} />)}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex gap-3">
              <Avatar assistant />
              <div className="flex items-center gap-1 rounded-2xl rounded-tl-md border bg-card px-4 py-3.5 text-muted-foreground shadow-sm" role="status" aria-label={t('thinking')}>
                <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <form onSubmit={event => { event.preventDefault(); send() }} className="border-t bg-background p-3 sm:p-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border bg-card p-2 shadow-sm transition-shadow focus-within:border-primary/50 focus-within:shadow-md">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t('placeholder')}
            aria-label={t('placeholder')}
            rows={1}
            maxLength={2000}
            className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" size="icon" className="h-10 w-10 shrink-0 rounded-xl" disabled={sending || !input.trim()} aria-label={t('send')}>
            <ArrowUp className="h-5 w-5" />
          </Button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">{t('composerHint')}</p>
      </form>
    </SurfaceCard>
  )
}
