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
import { Button } from '@/shared/components/ui/button'

interface StageNoteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Localized label of the stage being moved into. */
  stageLabel: string
  /** Move + log with an optional note (empty when skipped). */
  onSubmit: (note: string) => void
  pending?: boolean
}

/** Opened when a card moves into a non-visit / non-contract column so a note for
 *  that stage can be recorded (requirement #12). The note is optional — the
 *  advisor may skip it and just move the card. */
export function StageNoteDialog({
  open,
  onOpenChange,
  stageLabel,
  onSubmit,
  pending = false,
}: StageNoteDialogProps) {
  const { t } = useTranslation('pipeline')
  const [note, setNote] = useState('')

  const submit = (withNote: boolean) => {
    onSubmit(withNote ? note.trim() : '')
    setNote('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('stageNote.title')} — {stageLabel}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {t('stageNote.description')}
          </p>
          <Textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('stageNote.placeholder')}
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => submit(false)}
          >
            {t('stageNote.skip')}
          </Button>
          <Button
            type="button"
            disabled={pending || !note.trim()}
            onClick={() => submit(true)}
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('stageNote.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
