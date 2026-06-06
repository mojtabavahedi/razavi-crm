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
import { useEditRequestMutation } from '../hooks/useEditRequestMutation'
import type { Contract } from '../types/contract.types'

interface EditRequestDialogProps {
  /** The contract to request an edit for; null = closed. */
  contract: Contract | null
  onOpenChange: (open: boolean) => void
}

/** Lets an agent (→ their senior) or a senior (→ the system manager) submit a
 *  detailed edit request for a contract they cannot edit directly. */
export function EditRequestDialog({
  contract,
  onOpenChange,
}: EditRequestDialogProps) {
  const { t } = useTranslation('contracts')
  const { create } = useEditRequestMutation()
  const [details, setDetails] = useState('')

  const submit = async () => {
    if (!contract || !details.trim()) return
    try {
      await create.mutateAsync({ contract, details: details.trim() })
      setDetails('')
      onOpenChange(false)
    } catch {
      // error toast raised by the mutation
    }
  }

  return (
    <Dialog open={Boolean(contract)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('editRequest.title')} — {contract?.number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label>{t('editRequest.details')}</Label>
          <Textarea
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={t('editRequest.placeholder')}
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
          <Button
            type="button"
            disabled={create.isPending || !details.trim()}
            onClick={submit}
          >
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('editRequest.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
