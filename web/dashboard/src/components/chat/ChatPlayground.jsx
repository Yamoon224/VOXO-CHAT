'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp, Bot, Check, Copy, History, Pencil, RotateCcw, Sparkles, Trash2, User } from 'lucide-react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { chatAPI, tenantAPI } from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { SurfaceCard } from '@/components/shared/SurfaceCard'
import { ChartView } from './ChartView'
import { ChatHistory } from './ChatHistory'
import { MessageBody } from './MessageBody'
import { SearchSelect } from '@/components/ui/select'

const newSessionId = () => `dash-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const SUGGESTIONS = ['suggestCapabilities', 'suggestData', 'suggestChart', 'suggestSummary']

function Avatar({ assistant, user }) {
  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()
  return <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${assistant ? 'bg-gradient-to-br from-primary to-indigo-500 text-white' : 'bg-secondary text-muted-foreground'}`}>
    {assistant ? <Sparkles className="h-4 w-4" /> : (initials ? <span className="text-xs font-semibold">{initials}</span> : <User className="h-4 w-4" />)}
  </span>
}

const STORAGE_KEY = 'voxo.chat'
const MAX_STORED = 60

export function ChatPlayground() {
  const t = useTranslations('ChatPage')
  const locale = useLocale()
  const { user } = useAuth()
  const { toast } = useToast()
  const [agents, setAgents] = useState([])
  const [agent, setAgent] = useState('')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [sessionId, setSessionId] = useState(newSessionId)
  const [hydrated, setHydrated] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [historyOpen, setHistoryOpen] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  // La conversation survit au rechargement et à la navigation : elle est reprise telle qu'elle était
  // (même sessionId, donc le serveur poursuit le même fil). « Nouvelle conversation » l'efface.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
      if (saved && Array.isArray(saved.messages) && typeof saved.sessionId === 'string') {
        setMessages(saved.messages)
        setSessionId(saved.sessionId)
        setAgent(typeof saved.agent === 'string' ? saved.agent : '')
      }
    } catch { /* stockage illisible : on repart d'une conversation vide */ }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      if (messages.length === 0) localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, JSON.stringify({ agent, sessionId, messages: messages.slice(-MAX_STORED) }))
    } catch { /* quota plein ou stockage interdit : la conversation reste en mémoire */ }
  }, [hydrated, agent, sessionId, messages])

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

  const [copiedIndex, setCopiedIndex] = useState(null)
  const copyMessage = async (content, index) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(current => (current === index ? null : current)), 1500)
    } catch {
      toast.error(t('copyFailed'))
    }
  }
  // Modifier un message envoyé : le texte revient dans la zone de saisie pour être corrigé puis renvoyé.
  const editMessage = content => { setInput(content); inputRef.current?.focus() }
  // Supprime un message : côté serveur (il quitte aussi le contexte de l'IA), puis à l'écran.
  // Conversation pas encore enregistrée (404) : on retire simplement le message de l'écran.
  const deleteMessage = async (index) => {
    if (sending) return
    const target = messages[index]
    if (!target) return
    try {
      const occurrence = messages.slice(0, index).filter(item => item.role === target.role && item.content === target.content).length
      await chatAPI.deleteDashboardMessage(sessionId, { role: target.role, content: target.content, occurrence })
    } catch (error) {
      // Le client API renvoie une Error enrichie (status, code), pas la réponse axios brute.
      if (error?.code !== 'CONVERSATION_NOT_FOUND' && error?.code !== 'MESSAGE_NOT_FOUND') {
        toast.error(error.message || t('deleteFailed'))
        return
      }
    }
    setMessages(list => list.filter((_, position) => position !== index))
  }
  const reset = useCallback(() => { setMessages([]); setSessionId(newSessionId()); setInput('') }, [])

  // Rouvre une conversation de l'historique : mêmes messages, même sessionId (le fil continue côté serveur).
  const openSession = async session => {
    if (sending) return
    try {
      const res = await chatAPI.getConversationHistory(session.sessionId, { limit: 200 })
      const data = res.data?.data || res.data
      const restored = (data.messages || [])
        .filter(item => item.role === 'user' || item.role === 'assistant')
        .map(item => item.role === 'user'
          ? { role: 'user', content: item.content }
          : { role: 'assistant', content: item.content, sources: item.metadata?.sources, charts: item.metadata?.charts || [], dataAccessRestricted: Boolean(item.metadata?.dataAccessRestricted) })
      setMessages(restored)
      setSessionId(session.sessionId)
      setAgent(session.agent || '')
      setInput('')
      setHistoryOpen(false)
    } catch (error) {
      toast.error(error.message || t('openFailed'))
    }
  }

  // Changer d'agent démarre une nouvelle conversation : l'agent est figé par conversation côté serveur.
  const changeAgent = value => { setAgent(value); reset() }

  const send = async text => {
    const message = String(text ?? input).trim()
    if (!message || sending) return
    setInput('')
    setMessages(list => [...list, { role: 'user', content: message }])
    setSending(true)
    try {
      const res = await chatAPI.sendMessage({ message, sessionId, dashboardTest: true, ...(agent ? { agent } : {}) })
      const data = res.data?.data || res.data
      if (data.sessionId && data.sessionId !== sessionId) setSessionId(data.sessionId) // le serveur a ouvert un nouveau fil
      setRefreshKey(key => key + 1)
      setMessages(list => [...list, { role: 'assistant', content: data.response, sources: data.sources, charts: data.charts || [], dataAccessRestricted: Boolean(data.dataAccessRestricted) }])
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
    <div className="relative flex h-[calc(100vh-13rem)] min-h-[520px] gap-4">
    <ChatHistory
      className={`${historyOpen ? 'flex' : 'hidden'} absolute inset-x-4 top-40 bottom-4 z-30 lg:static lg:z-auto lg:flex lg:w-72 lg:shrink-0`}
      currentSessionId={sessionId}
      refreshKey={refreshKey}
      onOpen={openSession}
      onNew={() => { reset(); setHistoryOpen(false) }}
      onArchived={archivedId => { if (archivedId === sessionId) reset() }}
      onDeleted={deletedId => { if (deletedId === sessionId) reset() }}
    />
    <SurfaceCard className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary"><Bot className="h-5 w-5" /></span>
          <div className="leading-tight">
            {agents.length > 0 ? (
              <SearchSelect
                ariaLabel={t('agent')}
                value={agent}
                onChange={value => changeAgent(value)}
                className="h-8 w-auto min-w-40 text-sm font-semibold"
                options={[{ value: '', label: t('defaultAgent') }, ...agents.map(a => ({ value: a.slug, label: a.name }))]}
              />
            ) : <p className="text-sm font-semibold">{t('assistant')}</p>}
            <p className="truncate text-xs text-muted-foreground">{current?.role || current?.description || (agents.length ? t('agentHint') : t('noAgents'))}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setHistoryOpen(open => !open)} aria-expanded={historyOpen}>
            <History className="h-3.5 w-3.5" />{t('showHistory')}
          </Button>
          <Button variant="outline" size="sm" onClick={reset} disabled={sending || messages.length === 0}>
            <RotateCcw className="h-3.5 w-3.5" />{t('newConversation')}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6" aria-live="polite">
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          {messages.length === 0 && (
            <div className="animate-rise flex flex-col items-center gap-5 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-md bg-gradient-to-br from-primary to-indigo-500 text-white shadow-lg shadow-primary/20"><Sparkles className="h-7 w-7" /></span>
              <div>
                <p className="text-lg font-semibold">{t('emptyTitle')}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t('empty')}</p>
              </div>
              <div className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map(key => (
                  <button key={key} type="button" onClick={() => send(t(key))} className="rounded-md border bg-background px-4 py-3 text-left text-sm shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                    {t(key)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`animate-rise flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <Avatar assistant={m.role === 'assistant'} user={user} />
              <div className={`group flex min-w-0 max-w-[85%] flex-col gap-1 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-full rounded-md px-4 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'rounded-tr-md bg-primary text-primary-foreground' : 'rounded-tl-md border bg-card shadow-sm'}`}>
                {m.role === 'user' ? <p className="whitespace-pre-wrap break-words">{m.content}</p> : <MessageBody text={m.content} />}
                {m.charts?.map((chart, index) => <ChartView key={index} chart={chart} />)}
                {m.dataAccessRestricted && <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">{t('dataRestrictedHint')} <Link href={`/${locale}/dashboard/agentic`} className="font-medium underline">{t('dataRestrictedLink')}</Link></p>}
              </div>
              <div className="flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <button type="button" onClick={() => copyMessage(m.content, i)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t('copy')} title={t('copy')}>
                  {copiedIndex === i ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}{copiedIndex === i ? t('copied') : t('copy')}
                </button>
                {m.role === 'user' && (
                  <button type="button" onClick={() => editMessage(m.content)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t('editMessage')} title={t('editMessage')}>
                    <Pencil className="h-3.5 w-3.5" />{t('editMessage')}
                  </button>
                )}
                <button type="button" disabled={sending} onClick={() => deleteMessage(i)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50" aria-label={t('deleteMessage')} title={t('deleteMessage')}>
                  <Trash2 className="h-3.5 w-3.5" />{t('deleteMessage')}
                </button>
              </div>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex gap-3">
              <Avatar assistant />
              <div className="flex items-center gap-1 rounded-md rounded-tl-md border bg-card px-4 py-3.5 text-muted-foreground shadow-sm" role="status" aria-label={t('thinking')}>
                <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <form onSubmit={event => { event.preventDefault(); send() }} className="border-t bg-background p-3 sm:p-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-md border bg-card p-2 shadow-sm transition-shadow focus-within:border-primary/50 focus-within:shadow-md">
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
          <Button type="submit" size="icon" className="h-10 w-10 shrink-0 rounded-md" disabled={sending || !input.trim()} aria-label={t('send')}>
            <ArrowUp className="h-5 w-5" />
          </Button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">{t('composerHint')}</p>
      </form>
    </SurfaceCard>
    </div>
  )
}
