import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Loader2, Pencil, History, Power } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useAuth } from '@/shared/hooks/useAuth'
import { ROLE, USER_STATUS } from '@/types/enums'
import { UserFilters } from './components/UserFilters'
import { UserForm } from './components/UserForm'
import { UserStatusBadge } from './components/UserStatusBadge'
import { UserActivityLog } from './components/UserActivityLog'
import { useUsers } from './hooks/useUsers'
import { useUserMutation } from './hooks/useUserMutation'
import type { ManagedUser, UserFilters as Filters } from './types/user.types'

export default function UsersPage() {
  const { t } = useTranslation('users')
  const { formatDate } = useDateFormat()
  const { user } = useAuth()
  // A senior manages only their own team and can only create agents under
  // themselves; an admin manages everyone with full role choice.
  const isSenior = user?.role === ROLE.SENIOR
  const teamManagerId = isSenior ? user?.id : undefined
  // A legal advisor (مشاور حقوقی) has full read access here but cannot add,
  // edit or deactivate users — the page is read-only for them.
  const canManageUsers = user?.role !== ROLE.LEGAL

  const [filters, setFilters] = useState<Filters>({ page: 1 })
  const debouncedFilters = useDebounce(filters, 350)
  const { data, isLoading, isFetching } = useUsers({
    ...debouncedFilters,
    managerId: teamManagerId,
  })
  const { setStatus } = useUserMutation()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ManagedUser | undefined>()
  const [activityUser, setActivityUser] = useState<ManagedUser | null>(null)

  const openCreate = () => {
    setEditing(undefined)
    setFormOpen(true)
  }
  const openEdit = (user: ManagedUser) => {
    setEditing(user)
    setFormOpen(true)
  }
  const toggleStatus = (user: ManagedUser) =>
    setStatus.mutate({
      id: user.id,
      status:
        user.status === USER_STATUS.ACTIVE
          ? USER_STATUS.INACTIVE
          : USER_STATUS.ACTIVE,
    })

  const users = data?.data ?? []

  const columns: Column<ManagedUser>[] = [
    {
      key: 'user',
      header: t('table.user'),
      cell: (u) => (
        <div>
          <p className="font-medium">{u.fullName}</p>
          <p className="text-xs text-muted-foreground" dir="ltr">
            {u.email}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('fields.role'),
      cell: (u) => <span className="text-sm">{t(`roles.${u.role}`)}</span>,
    },
    {
      key: 'status',
      header: t('fields.status'),
      cell: (u) => <UserStatusBadge status={u.status} />,
    },
    {
      key: 'lastActive',
      header: t('table.lastActive'),
      cell: (u) => (
        <span className="text-sm text-muted-foreground">
          {u.lastActiveAt
            ? formatDate(u.lastActiveAt, { month: 'short', day: 'numeric' })
            : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-px whitespace-nowrap',
      cell: (u) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setActivityUser(u)}
            aria-label={t('activity.title')}
          >
            <History className="h-4 w-4" />
          </Button>
          {canManageUsers && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => openEdit(u)}
                aria-label={t('actions.edit', { ns: 'common' })}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={
                  u.status === USER_STATUS.ACTIVE
                    ? 'h-8 w-8 text-destructive'
                    : 'h-8 w-8 text-emerald-600'
                }
                onClick={() => toggleStatus(u)}
                aria-label={
                  u.status === USER_STATUS.ACTIVE
                    ? t('actions.deactivate')
                    : t('actions.activate')
                }
              >
                <Power className="h-4 w-4" />
              </Button>
            </>
          )}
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
          canManageUsers ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('addUser')}
            </Button>
          ) : undefined
        }
      />

      <UserFilters value={filters} onChange={setFilters} />

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className={isFetching ? 'opacity-60 transition-opacity' : ''}>
          <DataTable
            columns={columns}
            rows={users}
            rowKey={(u) => u.id}
            emptyMessage={t('states.empty', { ns: 'common' })}
          />
        </div>
      )}

      <UserForm
        key={editing?.id ?? 'new'}
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editing}
        lockedRole={isSenior ? ROLE.AGENT : undefined}
        managerId={teamManagerId}
      />

      <UserActivityLog
        user={activityUser}
        onOpenChange={(o) => !o && setActivityUser(null)}
      />
    </div>
  )
}
