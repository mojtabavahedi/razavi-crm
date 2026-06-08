import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, Eye, BadgeCheck } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Select } from '@/shared/components/ui/select'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Label } from '@/shared/components/ui/label'
import { Badge } from '@/shared/components/ui/badge'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useAuth } from '@/shared/hooks/useAuth'
import { canDecide } from '@/services/approvals.service'
import {
  PENDING_APPROVAL_STATUSES,
  isPendingApproval,
  type ApprovalStatus,
} from '@/types/enums'
import { ApprovalStatusBadge } from './components/ApprovalStatusBadge'
import { ApprovalDetailDialog } from './components/ApprovalDetailDialog'
import { useApprovals } from './hooks/useApprovals'
import type {
  ApprovalFilters,
  ContractApproval,
} from './types/approval.types'

interface ApprovalsPageProps {
  /** When embedded inside the merged قراردادها page (as the «تأیید قراردادها»
   *  tab) the standalone page header is hidden. */
  embedded?: boolean
}

export default function ApprovalsPage({ embedded = false }: ApprovalsPageProps) {
  const { t } = useTranslation('approvals')
  const { formatDate } = useDateFormat()
  const { user } = useAuth()

  const [filters, setFilters] = useState<ApprovalFilters>({})
  const { data: approvals = [], isLoading } = useApprovals(filters)
  // Only deals still awaiting a decision belong here — once a contract is
  // approved or rejected it leaves the queue (it lives on in قراردادها).
  const pendingApprovals = approvals.filter((a) => isPendingApproval(a.status))
  const [selected, setSelected] = useState<ContractApproval | null>(null)

  const columns: Column<ContractApproval>[] = [
    {
      key: 'customer',
      header: t('table.customer'),
      cell: (a) => (
        <div>
          <p className="font-medium">{a.customerName}</p>
          <p className="text-xs text-muted-foreground" dir="ltr">
            {a.customerPhone}
          </p>
        </div>
      ),
    },
    {
      key: 'agent',
      header: t('fields.agent'),
      cell: (a) => <span className="text-sm">{a.agentName}</span>,
    },
    {
      key: 'status',
      header: t('fields.status'),
      cell: (a) => (
        <div className="flex items-center gap-2">
          <ApprovalStatusBadge status={a.status} />
          {canDecide(a, user) && (
            <Badge variant="warning" className="gap-1">
              <BadgeCheck className="h-3 w-3" />
              {t('needsYou')}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'date',
      header: t('fields.date'),
      cell: (a) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(a.createdAt, { month: 'short', day: 'numeric' })}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-px whitespace-nowrap',
      cell: (a) => (
        <Button variant="outline" size="sm" onClick={() => setSelected(a)}>
          <Eye className="h-4 w-4" />
          {t('actions.review')}
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {!embedded && <PageHeader title={t('title')} description={t('subtitle')} />}

      <Card>
        <CardContent className="p-4">
          <div className="max-w-xs space-y-1.5">
            <Label>{t('fields.status')}</Label>
            <Select
              value={filters.status ?? ''}
              onChange={(e) =>
                setFilters({
                  status: (e.target.value as ApprovalStatus) || undefined,
                })
              }
            >
              <option value="">{t('filters.allStatuses')}</option>
              {PENDING_APPROVAL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={pendingApprovals}
          rowKey={(a) => a.id}
          emptyMessage={t('empty')}
        />
      )}

      <ApprovalDetailDialog
        approval={selected}
        onOpenChange={(o) => !o && setSelected(null)}
      />
    </div>
  )
}
