import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, Loader2, Pencil, Trash2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useRoleAccess } from '@/shared/hooks/useRoleAccess'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { useAdvisorRoles } from '@/shared/hooks/useAdvisorRoles'
import { ROLE } from '@/types/enums'
import { CustomerFilters } from './components/CustomerFilters'
import { CustomerForm } from './components/CustomerForm'
import { StageBadge } from './components/StageBadge'
import { useCustomers } from './hooks/useCustomers'
import { useCustomerMutation } from './hooks/useCustomerMutation'
import type { Customer, CustomerFilters as Filters } from './types/customer.types'

export default function CustomersPage() {
  const { t } = useTranslation('customers')
  const navigate = useNavigate()
  const { formatDate } = useDateFormat()
  const { hasRole } = useRoleAccess()
  const { agentIds } = useDataScope()
  const { roleLabel } = useAdvisorRoles()
  const canFilterByAgent = hasRole(ROLE.SENIOR)

  const [filters, setFilters] = useState<Filters>({ page: 1 })
  const debouncedFilters = useDebounce(filters, 350)
  const { data, isLoading, isFetching } = useCustomers({
    ...debouncedFilters,
    agentIds: agentIds ?? undefined,
  })
  const { remove } = useCustomerMutation()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | undefined>()
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)

  const openCreate = () => {
    setEditing(undefined)
    setFormOpen(true)
  }
  const openEdit = (customer: Customer) => {
    setEditing(customer)
    setFormOpen(true)
  }
  const confirmDelete = () => {
    if (deleteTarget) remove.mutate(deleteTarget.id)
    setDeleteTarget(null)
  }

  const customers = data?.data ?? []

  const columns: Column<Customer>[] = [
    {
      key: 'customer',
      header: t('table.customer'),
      cell: (c) => (
        <div>
          <p className="font-medium">{c.fullName}</p>
          <p className="text-xs text-muted-foreground">
            {t(`sources.${c.source}`)}
          </p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: t('table.contact'),
      cell: (c) => (
        <div className="text-sm" dir="ltr">
          <p className="text-start">{c.phone}</p>
          {c.email && (
            <p className="text-start text-xs text-muted-foreground">
              {c.email}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'agent',
      header: t('table.agent'),
      cell: (c) => (
        <div className="text-sm">
          <p>{c.assignedAgentName}</p>
          <p className="text-xs text-muted-foreground">
            {roleLabel(c.assignedAgentId)}
          </p>
        </div>
      ),
    },
    {
      key: 'stage',
      header: t('table.stage'),
      cell: (c) => <StageBadge stage={c.stage} />,
    },
    {
      key: 'lastContact',
      header: t('table.lastContact'),
      cell: (c) => (
        <span className="text-sm text-muted-foreground">
          {c.lastContactAt
            ? formatDate(c.lastContactAt, { month: 'short', day: 'numeric' })
            : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-px whitespace-nowrap',
      cell: (c) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => openEdit(c)}
            aria-label={t('profile.edit')}
          >
            <Pencil className="h-4 w-4" />
          </Button>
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
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('addCustomer')}
          </Button>
        }
      />

      <CustomerFilters
        value={filters}
        onChange={setFilters}
        showAgentFilter={canFilterByAgent}
      />

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className={isFetching ? 'opacity-60 transition-opacity' : ''}>
          <DataTable
            columns={columns}
            rows={customers}
            rowKey={(c) => c.id}
            onRowClick={(c) => navigate(`/customers/${c.id}`)}
            emptyMessage={t('states.empty', { ns: 'common' })}
          />
        </div>
      )}

      <CustomerForm
        key={editing?.id ?? 'new'}
        open={formOpen}
        onOpenChange={setFormOpen}
        customer={editing}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        destructive
        description={deleteTarget?.fullName}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
