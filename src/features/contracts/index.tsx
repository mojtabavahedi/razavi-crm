import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Loader2, Pencil, Trash2, MessageSquarePlus } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { useAuth } from '@/shared/hooks/useAuth'
import { useAdvisorRoles } from '@/shared/hooks/useAdvisorRoles'
import {
  CONTRACT_STATUS,
  ROLE,
  isFullAccessRole,
  isRentLikeTransaction,
} from '@/types/enums'
import { formatPrice } from '@/shared/utils/formatters'
import ApprovalsPage from '@/features/approvals'
import { ContractFilters } from './components/ContractFilters'
import { ContractForm } from './components/ContractForm'
import { ContractStatusBadge } from './components/ContractStatusBadge'
import { EditRequestDialog } from './components/EditRequestDialog'
import { IncomingEditRequests } from './components/IncomingEditRequests'
import { useContracts } from './hooks/useContracts'
import { useContractMutation } from './hooks/useContractMutation'
import { computeCommission } from './utils/commission'
import type { Contract, ContractFilters as Filters } from './types/contract.types'

// The PDF renderer (@react-pdf/renderer) is heavy, so it loads on demand rather
// than blocking the contract table.
const ContractPdfButton = lazy(() => import('./components/ContractPdf'))

export default function ContractsPage() {
  const { t, i18n } = useTranslation(['contracts', 'properties'])
  const { formatDate } = useDateFormat()
  const lang = i18n.language

  const { agentIds } = useDataScope()
  const { user } = useAuth()
  const { roleLabel } = useAdvisorRoles()
  // Only full-access roles (مدیر سیستم / مشاور حقوقی) register contracts
  // directly; advisors and senior advisors reach the contract stage through the
  // sales pipeline instead.
  const canAddContract = user ? isFullAccessRole(user.role) : false
  const [filters, setFilters] = useState<Filters>({ page: 1 })
  const debouncedFilters = useDebounce(filters, 350)
  const { data, isLoading, isFetching } = useContracts({
    ...debouncedFilters,
    agentIds: agentIds ?? undefined,
  })
  const { remove } = useContractMutation()

  // Merged menu: «قراردادها» list + «تأیید قراردادها» (approvals) queue.
  const [tab, setTab] = useState<'contracts' | 'approvals'>('contracts')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Contract | undefined>()
  const [deleteTarget, setDeleteTarget] = useState<Contract | null>(null)
  const [editRequestTarget, setEditRequestTarget] = useState<Contract | null>(null)

  const openCreate = () => {
    setEditing(undefined)
    setFormOpen(true)
  }
  const openEdit = (contract: Contract) => {
    setEditing(contract)
    setFormOpen(true)
  }
  const confirmDelete = () => {
    if (deleteTarget) remove.mutate(deleteTarget.id)
    setDeleteTarget(null)
  }

  const contracts = data?.data ?? []

  /** Direct edit: admin → all; senior → their team's contracts. Everyone else
   *  (and a senior on their own deal) must file an edit-request ticket. */
  const canEditDirectly = (c: Contract) => {
    if (user && isFullAccessRole(user.role)) return true
    if (user?.role === ROLE.SENIOR) {
      return (user.managedAgentIds ?? []).includes(c.agentId)
    }
    return false
  }

  /** Open a contract's edit form from the incoming-requests panel. */
  const editContractById = (id: string) => {
    const found = contracts.find((c) => c.id === id)
    if (found) openEdit(found)
  }
  const money = (n: number) => `${formatPrice(n, lang)} ${t('toman')}`

  /** Numeric deal volume for totals: rent-like = deposit + rent, sale = price. */
  const dealVolume = (c: Contract) =>
    isRentLikeTransaction(c.type)
      ? (c.deposit ?? 0) + (c.rent ?? 0)
      : c.price ?? 0

  const dealAmount = (c: Contract) =>
    isRentLikeTransaction(c.type)
      ? `${money(c.deposit ?? 0)} + ${money(c.rent ?? 0)}`
      : money(c.price ?? 0)

  // Totals count only finalized (signed) contracts — drafts awaiting approval
  // and cancelled ones are excluded.
  const signedContracts = contracts.filter(
    (c) => c.status === CONTRACT_STATUS.SIGNED,
  )
  const totalAmount = signedContracts.reduce((s, c) => s + dealVolume(c), 0)
  const totalCommission = signedContracts.reduce(
    (s, c) => s + computeCommission(c).total,
    0,
  )

  const columns: Column<Contract>[] = [
    {
      key: 'number',
      header: t('fields.number'),
      cell: (c) => (
        <div>
          <p className="font-medium">{c.number}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(c.signedAt, { month: 'short', day: 'numeric' })}
          </p>
        </div>
      ),
    },
    {
      key: 'property',
      header: t('fields.property'),
      cell: (c) => <span className="text-sm">{c.propertyTitle}</span>,
    },
    {
      key: 'parties',
      header: `${t('parties.seller')} / ${t('parties.buyer')}`,
      cell: (c) => (
        <div className="text-sm">
          <p>{c.seller.name}</p>
          <p className="text-muted-foreground">{c.buyer.name}</p>
        </div>
      ),
    },
    {
      key: 'agent',
      header: t('fields.agent'),
      cell: (c) => (
        <div className="text-sm">
          <p>{c.agentName}</p>
          <p className="text-xs text-muted-foreground">{roleLabel(c.agentId)}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('fields.type'),
      cell: (c) => (
        <span className="text-sm">
          {t(`transactionType.${c.type}`, { ns: 'properties' })}
        </span>
      ),
    },
    {
      key: 'amount',
      header: t('fields.amount'),
      cell: (c) => <span className="text-sm" dir="ltr">{dealAmount(c)}</span>,
    },
    {
      key: 'commission',
      header: t('fields.commission'),
      cell: (c) => (
        <span className="text-sm font-medium" dir="ltr">
          {money(computeCommission(c).total)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('fields.status'),
      cell: (c) => <ContractStatusBadge status={c.status} />,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-px whitespace-nowrap',
      cell: (c) => (
        <div className="flex items-center gap-1">
          <Suspense
            fallback={
              <Button variant="outline" size="sm" type="button" disabled>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('pdf.export')}
              </Button>
            }
          >
            <ContractPdfButton contract={c} />
          </Suspense>
          {canEditDirectly(c) ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => openEdit(c)}
              aria-label={t('actions.edit', { ns: 'common' })}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setEditRequestTarget(c)}
              aria-label={t('editRequest.title')}
              title={t('editRequest.title')}
            >
              <MessageSquarePlus className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive"
            onClick={() => setDeleteTarget(c)}
            aria-label={t('actions.delete', { ns: 'common' })}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={data ? t('count', { count: data.meta.total }) : undefined}
        actions={
          canAddContract && tab === 'contracts' ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('addContract')}
            </Button>
          ) : undefined
        }
      />

      <div className="flex gap-2 border-b">
        {(['contracts', 'approvals'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={
              tab === key
                ? 'border-b-2 border-primary px-4 py-2 text-sm font-medium text-foreground'
                : 'px-4 py-2 text-sm text-muted-foreground hover:text-foreground'
            }
          >
            {t(`tabs.${key}`)}
          </button>
        ))}
      </div>

      {tab === 'approvals' ? (
        <ApprovalsPage embedded />
      ) : (
        <>
      <ContractFilters value={filters} onChange={setFilters} />

      <IncomingEditRequests onEditContract={editContractById} />

      {signedContracts.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">
                {t('summary.totalAmount')}
              </p>
              <p className="mt-1 text-lg font-bold" dir="ltr">
                {money(totalAmount)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">
                {t('summary.totalCommission')}
              </p>
              <p className="mt-1 text-lg font-bold" dir="ltr">
                {money(totalCommission)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className={isFetching ? 'opacity-60 transition-opacity' : ''}>
          <DataTable
            columns={columns}
            rows={contracts}
            rowKey={(c) => c.id}
            emptyMessage={t('states.empty', { ns: 'common' })}
          />
        </div>
      )}
        </>
      )}

      <ContractForm
        key={editing?.id ?? 'new'}
        open={formOpen}
        onOpenChange={setFormOpen}
        contract={editing}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        destructive
        description={deleteTarget?.number}
        onConfirm={confirmDelete}
      />

      <EditRequestDialog
        contract={editRequestTarget}
        onOpenChange={(o) => !o && setEditRequestTarget(null)}
      />
    </div>
  )
}
