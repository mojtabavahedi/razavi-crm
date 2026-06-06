import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, X, Loader2, Phone, UserRound, ShieldCheck } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Button } from '@/shared/components/ui/button'
import { Textarea } from '@/shared/components/ui/textarea'
import { Label } from '@/shared/components/ui/label'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { canDecide } from '@/services/approvals.service'
import { useContract } from '@/features/contracts/hooks/useContracts'
import { ApprovalStatusBadge } from './ApprovalStatusBadge'
import { useApprovalMutation } from '../hooks/useApprovalMutation'
import type { ContractApproval } from '../types/approval.types'

// The PDF renderer is heavy, so the draft-contract export button loads on demand.
const ContractPdfButton = lazy(
  () => import('@/features/contracts/components/ContractPdf'),
)

interface ApprovalDetailDialogProps {
  approval: ContractApproval | null
  onOpenChange: (open: boolean) => void
}

/** Read the deal behind an approval request + its audit trail, and (for the
 *  responsible role) approve or reject it. */
export function ApprovalDetailDialog({
  approval,
  onOpenChange,
}: ApprovalDetailDialogProps) {
  const { t, i18n } = useTranslation([
    'approvals',
    'customers',
    'properties',
    'contracts',
  ])
  const { user } = useAuth()
  const { formatDateTime } = useDateFormat()
  const { decide } = useApprovalMutation()
  const lang = i18n.language
  // The linked draft contract — used for the PDF export ("read the draft").
  const { data: contract } = useContract(approval?.contractId)
  // Reject requires a reason so the advisor (and senior) learn why the deal was
  // turned down; the reason is recorded on the approval's audit trail.
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(false)

  if (!approval) return null

  const actionable = canDecide(approval, user)
  const r = approval.requirement
  const budget =
    r.budgetMin || r.budgetMax
      ? `${r.budgetMin ? formatPriceUnit(r.budgetMin, lang) : ''}${
          r.budgetMin && r.budgetMax ? ' – ' : ''
        }${r.budgetMax ? formatPriceUnit(r.budgetMax, lang) : ''}`
      : '—'

  const approve = async () => {
    try {
      await decide.mutateAsync({ id: approval.id, action: 'approved' })
      onOpenChange(false)
    } catch {
      // error toast raised by the mutation
    }
  }

  const confirmReject = async () => {
    const note = reason.trim()
    if (!note) {
      setReasonError(true)
      return
    }
    try {
      await decide.mutateAsync({ id: approval.id, action: 'rejected', note })
      onOpenChange(false)
    } catch {
      // error toast raised by the mutation
    }
  }

  const detail = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-end">{value}</span>
    </div>
  )

  return (
    <Dialog open={Boolean(approval)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {approval.customerName}
            <ApprovalStatusBadge status={approval.status} />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground" dir="ltr">
              <Phone className="h-4 w-4" />
              <span className="text-start">{approval.customerPhone}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <UserRound className="h-4 w-4" />
              {t('fields.agent')}: {approval.agentName}
            </div>
            {approval.seniorName && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="h-4 w-4" />
                {t('fields.senior')}: {approval.seniorName}
              </div>
            )}
          </section>

          <section className="space-y-2 rounded-lg border p-3">
            <h4 className="font-semibold">{t('deal.title')}</h4>
            {detail(
              t('fields.transactionType', { ns: 'customers' }),
              r.transactionType
                ? t(`transactionType.${r.transactionType}`, { ns: 'properties' })
                : '—',
            )}
            {detail(
              t('fields.propertyType', { ns: 'customers' }),
              r.propertyType
                ? t(`types.${r.propertyType}`, { ns: 'properties' })
                : '—',
            )}
            {detail(
              t('fields.regions', { ns: 'customers' }),
              r.regions.length ? r.regions.join('، ') : '—',
            )}
            {detail(t('deal.budget'), budget)}
            {contract && (
              <div className="pt-2">
                <Suspense
                  fallback={
                    <Button variant="outline" size="sm" disabled>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('pdf.export', { ns: 'contracts' })}
                    </Button>
                  }
                >
                  <ContractPdfButton contract={contract} />
                </Suspense>
              </div>
            )}
          </section>

          <section className="space-y-2">
            <h4 className="font-semibold">{t('deal.history')}</h4>
            <ul className="space-y-2">
              {approval.history.map((ev) => (
                <li key={ev.id} className="space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <span>
                      {t(`actions.${ev.action}`)} — {ev.actorName}
                      <span className="text-muted-foreground">
                        {' '}
                        ({t(`roles.${ev.actorRole}`, { ns: 'users' })})
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDateTime(ev.at)}
                    </span>
                  </div>
                  {ev.note && (
                    <p className="rounded-md bg-destructive/10 px-2 py-1 text-xs text-destructive">
                      {t('reject.reasonLabel')}: {ev.note}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {actionable && (
          <>
            {rejecting && (
              <div className="space-y-1.5">
                <Label>{t('reject.reasonLabel')}</Label>
                <Textarea
                  autoFocus
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value)
                    if (reasonError) setReasonError(false)
                  }}
                  placeholder={t('reject.reasonPlaceholder')}
                />
                {reasonError && (
                  <p className="text-xs text-destructive">
                    {t('reject.required')}
                  </p>
                )}
              </div>
            )}
            <DialogFooter>
              {rejecting ? (
                <>
                  <Button
                    variant="outline"
                    disabled={decide.isPending}
                    onClick={() => {
                      setRejecting(false)
                      setReason('')
                      setReasonError(false)
                    }}
                  >
                    {t('actions.cancel', { ns: 'common' })}
                  </Button>
                  <Button
                    variant="outline"
                    className="text-destructive"
                    disabled={decide.isPending}
                    onClick={confirmReject}
                  >
                    {decide.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                    {t('reject.confirm')}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="text-destructive"
                    disabled={decide.isPending}
                    onClick={() => setRejecting(true)}
                  >
                    <X className="h-4 w-4" />
                    {t('actions.reject')}
                  </Button>
                  <Button disabled={decide.isPending} onClick={approve}>
                    {decide.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    {t('actions.approve')}
                  </Button>
                </>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
