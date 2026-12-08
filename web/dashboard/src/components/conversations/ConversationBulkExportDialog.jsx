'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SearchSelect } from '@/components/ui/select'

export function ConversationBulkExportDialog({ open, onOpenChange, count, exporting, onExport }) {
  const t = useTranslations('Conversations')
  const [format, setFormat] = useState('csv')
  const submit = async () => { if (await onExport(format)) onOpenChange(false) }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent>
    <DialogHeader><DialogTitle>{t('bulkExportTitle')}</DialogTitle><DialogDescription>{t('bulkExportDescription', { count })}</DialogDescription></DialogHeader>
    <DialogBody>
      <SearchSelect value={format} onChange={value => setFormat(value)} options={[
        { value: 'csv', label: t('bulkExportCsv') },
        { value: 'zip', label: t('bulkExportZip') }
      ]} />
    </DialogBody>
    <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>{t('cancel')}</Button><Button disabled={exporting} onClick={submit}>{exporting ? t('creating') : t('download')}</Button></DialogFooter>
  </DialogContent></Dialog>
}
