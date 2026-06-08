import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Textarea } from '@/shared/components/ui/textarea'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import { useAssignmentRequestMutation } from '../hooks/useAssignmentRequestMutation'
import type { Property } from '../types/property.types'

interface AssignmentRequestDialogProps {
  /** The file to request allocation for; null = closed. */
  property: Property | null
  onOpenChange: (open: boolean) => void
}

/** Lets a regular advisor file a ticket asking their senior to allocate a file
 *  to them (requirement #4). The owner's details stay hidden until approval. */
export function AssignmentRequestDialog({
  property,
  onOpenChange,
}: AssignmentRequestDialogProps) {
  const { t } = useTranslation('properties')
  const { create } = useAssignmentRequestMutation()
  const [note, setNote] = useState('')

  const submit = async () => {
    if (!property) return
    try {
      await create.mutateAsync({ property, note: note.trim() || undefined })
      setNote('')
      onOpenChange(false)
    } catch {
      // error toast raised by the mutation
    }
  }

  return (
    <Dialog open={Boolean(property)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('assignRequest.title')} — {property?.code}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground">
            {t('assignRequest.description')}
          </p>
          <Label>{t('assignRequest.note')}</Label>
          <Textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('assignRequest.placeholder')}
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('actions.cancel', { ns: 'common' })}
          </Button>
          <Button type="button" disabled={create.isPending} onClick={submit}>
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('assignRequest.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
