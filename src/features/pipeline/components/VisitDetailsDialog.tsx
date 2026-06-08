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
import { Input } from '@/shared/components/ui/input'
import { DateField } from '@/shared/components/ui/DateField'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'

interface VisitDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Submit the exact visit date (ISO yyyy-mm-dd) and time (HH:mm). */
  onSubmit: (date: string, time: string) => void
  pending?: boolean
}

/** Required when a customer card is dropped into the «بازدید» column: the
 *  advisor must record the exact visit date and time (requirement #11). */
export function VisitDetailsDialog({
  open,
  onOpenChange,
  onSubmit,
  pending = false,
}: VisitDetailsDialogProps) {
  const { t } = useTranslation('pipeline')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  const submit = () => {
    if (!date || !time) return
    onSubmit(date, time)
    setDate('')
    setTime('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('visitForm.title')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t('visitForm.description')}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('visitForm.date')}</Label>
              <DateField value={date} onChange={setDate} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('visitForm.time')}</Label>
              <Input
                type="time"
                dir="ltr"
                className="text-start"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('actions.cancel', { ns: 'common' })}
          </Button>
          <Button
            type="button"
            disabled={pending || !date || !time}
            onClick={submit}
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('visitForm.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
