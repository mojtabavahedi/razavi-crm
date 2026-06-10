import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Loader2,
  LogIn,
  Plus,
  Pencil,
  Trash2,
  FileSignature,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Select } from '@/shared/components/ui/select'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import { DateField } from '@/shared/components/ui/DateField'
import { DataTable, type Column } from '@/shared/components/DataTable'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useAuth } from '@/shared/hooks/useAuth'
import { ACTIVITY_ACTION, ROLE, type ActivityAction } from '@/types/enums'
import { useAllActivity } from '@/features/users/hooks/useUsers'
import type {
  ActivityFilters,
  ActivityLogItem,
} from '@/features/users/types/user.types'

const ICONS: Record<ActivityAction, LucideIcon> = {
  [ACTIVITY_ACTION.LOGIN]: LogIn,
  [ACTIVITY_ACTION.CREATE]: Plus,
  [ACTIVITY_ACTION.UPDATE]: Pencil,
  [ACTIVITY_ACTION.DELETE]: Trash2,
  [ACTIVITY_ACTION.CONTRACT]: FileSignature,
}

/** Roles offered in the monitor's role filter. */
const FILTER_ROLES = [ROLE.ADMIN, ROLE.LEGAL, ROLE.SENIOR, ROLE.AGENT] as const

export default function UserMonitoringPage() {
  const { t } = useTranslation(['users', 'common'])
  const { formatDateTimeSeconds } = useDateFormat()
  const { user } = useAuth()
  // A senior advisor monitors only their own team; an admin/legal sees everyone.
  const teamManagerId = user?.role === ROLE.SENIOR ? user?.id : undefined

  const [filters, setFilters] = useState<ActivityFilters>({})
  const debounced = useDebounce(filters, 350)
  const { data: entries = [], isLoading } = useAllActivity({
    ...debounced,
    managerId: teamManagerId,
  })

  const patch = (next: Partial<ActivityFilters>) =>
    setFilters((f) => ({ ...f, ...next }))

  const columns: Column<ActivityLogItem>[] = [
    {
      key: 'user',
      header: t('monitoring.table.user'),
      cell: (e) => (
        <div>
          <p className="font-medium">{e.userName}</p>
          <p className="text-xs text-muted-foreground">
            {t(`roles.${e.userRole}`)}
          </p>
        </div>
      ),
    },
    {
      key: 'action',
      header: t('monitoring.table.action'),
      cell: (e) => {
        const Icon = ICONS[e.action]
        return (
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm">
              {e.entity
                ? `${t(`activity.actions.${e.action}`)} ${t(
                    `activity.entities.${e.entity}`,
                  )}`
                : t(`activity.actions.${e.action}`)}
              {e.target && <span className="font-medium"> — {e.target}</span>}
            </span>
          </div>
        )
      },
    },
    {
      key: 'datetime',
      header: t('monitoring.table.datetime'),
      cell: (e) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTimeSeconds(e.createdAt)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('monitoring.title')}
        description={t('monitoring.subtitle')}
      />

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label>{t('table.user')}</Label>
            <Input
              value={filters.search ?? ''}
              placeholder={t('monitoring.filters.search')}
              onChange={(e) => patch({ search: e.target.value || undefined })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t('fields.role')}</Label>
            <Select
              value={filters.role ?? ''}
              onChange={(e) =>
                patch({ role: (e.target.value || undefined) as ActivityFilters['role'] })
              }
            >
              <option value="">{t('monitoring.filters.allRoles')}</option>
              {FILTER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('monitoring.filters.from')}</Label>
            <DateField
              value={filters.from ?? ''}
              onChange={(v) => patch({ from: v || undefined })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t('monitoring.filters.to')}</Label>
            <DateField
              value={filters.to ?? ''}
              onChange={(v) => patch({ to: v || undefined })}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <Button variant="ghost" size="sm" onClick={() => setFilters({})}>
              {t('monitoring.filters.reset')}
            </Button>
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
          rows={entries}
          rowKey={(e) => e.id}
          emptyMessage={t('monitoring.empty')}
        />
      )}
    </div>
  )
}
