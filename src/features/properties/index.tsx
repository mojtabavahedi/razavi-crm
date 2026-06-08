import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { useAuth } from '@/shared/hooks/useAuth'
import { LISTING_STATUS, ROLE, isFullAccessRole } from '@/types/enums'
import { useAgents } from '@/features/customers/hooks/useCustomers'
import { PropertyFilters } from './components/PropertyFilters'
import { PropertyCard } from './components/PropertyCard'
import { PropertyForm } from './components/PropertyForm'
import { AssignPropertyDialog } from './components/AssignPropertyDialog'
import { AssignmentRequestDialog } from './components/AssignmentRequestDialog'
import { IncomingAssignmentRequests } from './components/IncomingAssignmentRequests'
import { useProperties } from './hooks/useProperties'
import { usePropertyMutation } from './hooks/usePropertyMutation'
import { useAssignmentRequests } from './hooks/useAssignmentRequests'
import type {
  Property,
  PropertyFilters as Filters,
} from './types/property.types'

export default function PropertiesPage() {
  const { t } = useTranslation('properties')
  const { agentIds } = useDataScope()
  const { user } = useAuth()
  // The system manager, legal advisor and senior advisors can allocate files
  // (تخصیص فایل). A plain advisor only requests allocation via a ticket.
  const canAssign =
    (!!user && isFullAccessRole(user.role)) || user?.role === ROLE.SENIOR
  // A plain advisor (مشاور عادی) sees every file (no ownership restriction) but
  // capped by their value limit, and must request allocation to work one.
  const isPlainAgent = user?.role === ROLE.AGENT

  // Full advisor list to resolve a file's owner name + the viewer's value cap.
  const { data: allAgents = [] } = useAgents()
  const agentNameById = useMemo(
    () => new Map(allAgents.map((a) => [a.id, a.name])),
    [allAgents],
  )
  const maxValue = useMemo(() => {
    if (!isPlainAgent) return undefined
    return allAgents.find((a) => a.id === user?.id)?.maxFileValue
  }, [isPlainAgent, allAgents, user?.id])

  const [filters, setFilters] = useState<Filters>({ page: 1 })
  const debouncedFilters = useDebounce(filters, 350)

  const { data, isLoading, isFetching } = useProperties({
    ...debouncedFilters,
    // Plain advisors are not scoped to ownership for *viewing* — they see all
    // files (capped by value). Other roles keep their ownership scope.
    agentIds: isPlainAgent ? undefined : agentIds ?? undefined,
    maxValue,
  })
  const { remove } = usePropertyMutation()

  // The viewer's own open assignment requests (to flag pending files).
  const { data: myRequests = [] } = useAssignmentRequests()
  const pendingPropertyIds = useMemo(() => {
    const set = new Set<string>()
    for (const r of myRequests) {
      if (r.status === 'open' && r.requesterId === user?.id) {
        set.add(r.propertyId)
      }
    }
    return set
  }, [myRequests, user?.id])

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Property | undefined>()
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null)
  const [assignTarget, setAssignTarget] = useState<Property | null>(null)
  const [requestTarget, setRequestTarget] = useState<Property | null>(null)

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

  /** Advisor ids a file is currently allocated to (primary owner included). */
  const ownerIdsOf = (property: Property): string[] => {
    const ids = new Set(property.assignedAgentIds ?? [])
    if (property.agentId) ids.add(property.agentId)
    return [...ids]
  }

  // Comma-joined names of the advisors a file is allocated to (falls back to the
  // primary owner). Returns undefined when the file is unassigned.
  const ownerNames = (property: Property): string | undefined => {
    const ids = ownerIdsOf(property)
    if (ids.length === 0) return undefined
    const names = ids
      .map((id) => agentNameById.get(id))
      .filter((n): n is string => Boolean(n))
    return names.length ? names.join('، ') : undefined
  }

  /** Whether the viewer may see the owner's (مالک) contact details — full-access
   *  roles always, otherwise only when the file is allocated to them / their
   *  team scope (requirement #7). */
  const canSeeOwner = (property: Property): boolean => {
    if (user && isFullAccessRole(user.role)) return true
    if (property.assignedToAll) return true
    if (agentIds === null) return true
    const owners = new Set(ownerIdsOf(property))
    return agentIds.some((id) => owners.has(id))
  }

  /** A plain advisor can request allocation for a file not already theirs. */
  const canRequestAssign = (property: Property): boolean => {
    if (!isPlainAgent || !user) return false
    if (property.assignedToAll) return false
    return !ownerIdsOf(property).includes(user.id)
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

      <IncomingAssignmentRequests />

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
              canSeeOwner={canSeeOwner(property)}
              onRequestAssign={
                canRequestAssign(property) ? setRequestTarget : undefined
              }
              assignmentPending={pendingPropertyIds.has(property.id)}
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

      <AssignmentRequestDialog
        property={requestTarget}
        onOpenChange={(o) => !o && setRequestTarget(null)}
      />
    </div>
  )
}
