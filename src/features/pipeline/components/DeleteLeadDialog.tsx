import { useEffect, useState } from 'react'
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
import { Button, buttonVariants } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'
import type { Customer } from '@/features/customers/types/customer.types'
import { useLeadDeletionMutation } from '@/features/leadDeletions/hooks/useLeadDeletionMutation'

interface DeleteLeadDialogProps {
  /** The lead to remove; the dialog is open while this is non-null. */
  customer: Customer | null
  onOpenChange: (open: boolean) => void
}

/** Confirms removal of a pipeline lead and requires a reason (علت حذف) that is
 *  recorded to the deletions audit log before the customer is removed. */
export function DeleteLeadDialog({
  customer,
  onOpenChange,
}: DeleteLeadDialogProps) {
  const { t } = useTranslation(['leadDeletions', 'common'])
  const { remove } = useLeadDeletionMutation()
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)

  // Reset the form each time a different lead is targeted.
  useEffect(() => {
    setReason('')
    setTouched(false)
  }, [customer?.id])

  const trimmed = reason.trim()
  const invalid = trimmed.length === 0

  const submit = async () => {
    setTouched(true)
    if (!customer || invalid) return
    try {
      await remove.mutateAsync({ customer, reason: trimmed })
      onOpenChange(false)
    } catch {
      // Error toast handled by the mutation; keep the dialog open to retry.
    }
  }

  return (
    <Dialog open={customer !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('delete.title')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {customer && (
            <p className="text-sm text-muted-foreground">
              {t('delete.confirm', { name: customer.fullName })}
            </p>
          )}
          <div className="space-y-1.5">
            <Label>{t('delete.reasonLabel')}</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onBlur={() => setTouched(true)}
              placeholder={t('delete.reasonPlaceholder')}
              rows={3}
            />
            {touched && invalid && (
              <p className="text-xs text-destructive">
                {t('delete.reasonRequired')}
              </p>
            )}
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
            onClick={submit}
            disabled={invalid || remove.isPending}
            className={cn(buttonVariants({ variant: 'destructive' }))}
          >
            {remove.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('delete.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
