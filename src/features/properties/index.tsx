import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { useAuth } from '@/shared/hooks/useAuth'
import { LISTING_STATUS, ROLE } from '@/types/enums'
import { useAgents } from '@/features/customers/hooks/useCustomers'
import { PropertyFilters } from './components/PropertyFilters'
import { PropertyCard } from './components/PropertyCard'
import { PropertyForm } from './components/PropertyForm'
import { AssignPropertyDialog } from './components/AssignPropertyDialog'
import { useProperties } from './hooks/useProperties'
import { usePropertyMutation } from './hooks/usePropertyMutation'
import type {
  Property,
  PropertyFilters as Filters,
} from './types/property.types'

export default function PropertiesPage() {
  const { t } = useTranslation('properties')
  const { agentIds } = useDataScope()
  const { user } = useAuth()
  // The system manager and senior advisors can allocate files (تخصیص فایل);
  // a plain advisor only works their own files.
  const canAssign =
    user?.role === ROLE.ADMIN || user?.role === ROLE.SENIOR
  // Full advisor list to resolve a file's owner name (not scoped, so an admin
  // can read every owner). The dropdown inside the dialog stays scoped.
  const { data: allAgents = [] } = useAgents()
  const agentNameById = useMemo(
    () => new Map(allAgents.map((a) => [a.id, a.name])),
    [allAgents],
  )
  const [filters, setFilters] = useState<Filters>({ page: 1 })
  const debouncedFilters = useDebounce(filters, 350)

  const { data, isLoading, isFetching } = useProperties({
    ...debouncedFilters,
    agentIds: agentIds ?? undefined,
  })
  const { remove } = usePropertyMutation()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Property | undefined>()
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null)
  const [assignTarget, setAssignTarget] = useState<Property | null>(null)

  const openCreate = () => {
    setEditing(undefined)
    setFormOpen(true)
  }
  const openEdit = (property: Property) => {
    setEditing(property)
    setFormOpen(true)
  }

  const confirmDelete = () => {
    if (deleteTarget) remove.mutate(deleteTarget.id)
    setDeleteTarget(null)
  }

  const properties = data?.data ?? []

  // Comma-joined names of the advisors a file is allocated to (falls back to the
  // primary owner). Returns undefined when the file is unassigned.
  const ownerNames = (property: Property): string | undefined => {
    const ids = property.assignedAgentIds?.length
      ? property.assignedAgentIds
      : property.agentId
        ? [property.agentId]
        : []
    if (ids.length === 0) return undefined
    const names = ids
      .map((id) => agentNameById.get(id))
      .filter((n): n is string => Boolean(n))
    return names.length ? names.join('، ') : undefined
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={
          data ? t('count', { count: data.meta.total }) : undefined
        }
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('addProperty')}
          </Button>
        }
      />

      <PropertyFilters value={filters} onChange={setFilters} />

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-lg border border-dashed py-16 text-center text-muted-foreground">
          {t('states.empty', { ns: 'common' })}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
            isFetching ? 'opacity-60 transition-opacity' : ''
          }`}
        >
          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onAssign={
                canAssign && property.status === LISTING_STATUS.ACTIVE
                  ? setAssignTarget
                  : undefined
              }
              ownerName={
                property.assignedToAll
                  ? t('assign.allAdvisors')
                  : ownerNames(property)
              }
            />
          ))}
        </div>
      )}

      <PropertyForm
        key={editing?.id ?? 'new'}
        open={formOpen}
        onOpenChange={setFormOpen}
        property={editing}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        destructive
        description={deleteTarget?.title}
        onConfirm={confirmDelete}
      />

      <AssignPropertyDialog
        property={assignTarget}
        onOpenChange={(o) => !o && setAssignTarget(null)}
      />
    </div>
  )
}
