'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SearchSelect } from '@/components/ui/select'

export function ConversationEmailExportDialog({ open, onOpenChange, recipients, exporting, onSend }) {
  const t = useTranslations('Conversations')
  const [recipient, setRecipient] = useState(recipients[0] || '')
  const submit = async () => { if (recipient && await onSend(recipient)) onOpenChange(false) }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
    <DialogHeader><DialogTitle>{t('emailExportTitle')}</DialogTitle><DialogDescription>{t('emailExportDescription')}</DialogDescription></DialogHeader>
    <DialogBody>
      {recipients.length ? <SearchSelect value={recipient} onChange={value => setRecipient(value)} placeholder={t('emailExportChoose')} options={recipients.map(email => ({ value: email, label: email }))} /> : <p className="text-sm text-muted-foreground">{t('emailExportNoRecipients')}</p>}
    </DialogBody>
    <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>{t('cancel')}</Button><Button disabled={!recipient || exporting} onClick={submit}>{exporting ? t('sending') : t('send')}</Button></DialogFooter>
  </DialogContent></Dialog>
}
