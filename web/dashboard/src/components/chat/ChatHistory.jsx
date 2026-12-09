'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Archive, ArchiveRestore, Loader2, MessageSquarePlus, Search, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { chatAPI } from '@/lib/api'
import { useToast } from '@/hooks/use-toast'
import { useTimeAgo } from '@/hooks/use-format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'

/**
 * Historique des conversations du Chat : actives ou archivées, recherche, ouverture et archivage.
 * `refreshKey` change à chaque message envoyé pour relire la liste.
 */
export function ChatHistory({ currentSessionId, refreshKey, onOpen, onNew, onArchived, onDeleted, className }) {
  const t = useTranslations('ChatPage')
  const timeAgo = useTimeAgo()
  const { toast } = useToast()
  const [archived, setArchived] = useState(false)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await chatAPI.listDashboardSessions(archived)
      const data = res.data?.data || res.data
      setSessions(data.sessions || [])
    } catch (error) {
      toast.error(error.message || t('historyLoadFailed'))
    } finally {
      setLoading(false)
    }
  }, [archived, toast, t])

  useEffect(() => { setLoading(true); load() }, [load, refreshKey])

  const toggleArchive = async (event, session) => {
    event.stopPropagation()
    try {
      await chatAPI.archiveDashboardSession(session.sessionId, !session.archived)
      setSessions(list => list.filter(item => item.sessionId !== session.sessionId))
      toast.success(session.archived ? t('restored') : t('archivedDone'))
      if (!session.archived) onArchived?.(session.sessionId)
    } catch (error) {
      toast.error(error.message || t('archiveFailed'))
    }
  }

  // Suppression définitive (irréversible), confirmée par une boîte de dialogue.
  const confirmDelete = async event => {
    event.preventDefault()
    if (!toDelete || deleting) return
    setDeleting(true)
    try {
      await chatAPI.deleteDashboardSession(toDelete.sessionId)
      setSessions(list => list.filter(item => item.sessionId !== toDelete.sessionId))
      toast.success(t('deletedDone'))
      onDeleted?.(toDelete.sessionId)
      setToDelete(null)
    } catch (error) {
      toast.error(error.message || t('deleteSessionFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return sessions
    return sessions.filter(item => `${item.title || ''} ${item.lastMessage || ''}`.toLowerCase().includes(needle))
  }, [sessions, query])

  return (
    <aside className={cn('flex min-h-0 flex-col overflow-hidden rounded-md border bg-card shadow', className)} aria-label={t('history')}>
      <div className="flex items-center justify-between gap-2 border-b px-3 py-3">
        <p className="text-sm font-semibold">{t('history')}</p>
        <Button size="sm" variant="outline" onClick={onNew}><MessageSquarePlus className="h-3.5 w-3.5" />{t('new')}</Button>
      </div>

      <div className="space-y-2 border-b p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('searchHistory')} aria-label={t('searchHistory')} className="h-9 pl-8 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1 text-xs font-medium" role="tablist">
          {[false, true].map(value => (
            <button key={String(value)} type="button" role="tab" aria-selected={archived === value} onClick={() => setArchived(value)}
              className={cn('rounded-sm px-2 py-1.5 transition-colors', archived === value ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
              {value ? t('archivedTab') : t('activeTab')}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading && <div className="flex justify-center py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /></div>}
        {!loading && shown.length === 0 && <p className="px-3 py-8 text-center text-xs text-muted-foreground">{archived ? t('noArchived') : t('noHistory')}</p>}
        <ul className="space-y-1">
          {shown.map(session => (
            <li key={session.sessionId}>
              <div role="button" tabIndex={0} onClick={() => onOpen(session)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(session) } }}
                className={cn('group flex w-full cursor-pointer items-start gap-2 rounded-md border border-transparent px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  session.sessionId === currentSessionId && 'border-primary/30 bg-primary/10')}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{session.title || t('untitled')}</p>
                  <p className="truncate text-xs text-muted-foreground">{session.lastMessage}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{timeAgo(session.updatedAt)} · {t('messageCount', { count: session.messageCount })}</p>
                </div>
                <button type="button" onClick={event => toggleArchive(event, session)} title={session.archived ? t('restore') : t('archive')} aria-label={session.archived ? t('restore') : t('archive')}
                  className="shrink-0 rounded-sm p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100">
                  {session.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                </button>
                <button type="button" onClick={event => { event.stopPropagation(); setToDelete(session) }} title={t('delete')} aria-label={t('delete')}
                  className="shrink-0 rounded-sm p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <AlertDialog open={Boolean(toDelete)} onOpenChange={open => { if (!open && !deleting) setToDelete(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteDescription', { title: toDelete?.title || t('untitled') })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={deleting} className="bg-red-600 text-white hover:bg-red-700">
              {deleting ? t('deleting') : t('deleteConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  )
}
