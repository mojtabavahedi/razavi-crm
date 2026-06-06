import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Select } from '@/shared/components/ui/select'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { ROLE, USER_STATUS, type Role, type UserStatus } from '@/types/enums'
import type { UserFilters as Filters } from '../types/user.types'

interface UserFiltersProps {
  value: Filters
  onChange: (next: Filters) => void
}

export function UserFilters({ value, onChange }: UserFiltersProps) {
  const { t } = useTranslation('users')

  const set = (patch: Partial<Filters>) =>
    onChange({ ...value, ...patch, page: 1 })

  const hasFilters =
    Boolean(value.search) || Boolean(value.role) || Boolean(value.status)

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="ps-9"
            placeholder={t('filters.search')}
            value={value.search ?? ''}
            onChange={(e) => set({ search: e.target.value || undefined })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t('fields.role')}</Label>
            <Select
              value={value.role ?? ''}
              onChange={(e) =>
                set({ role: (e.target.value as Role) || undefined })
              }
            >
              <option value="">{t('filters.allRoles')}</option>
              {Object.values(ROLE).map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fields.status')}</Label>
            <Select
              value={value.status ?? ''}
              onChange={(e) =>
                set({ status: (e.target.value as UserStatus) || undefined })
              }
            >
              <option value="">{t('filters.allStatuses')}</option>
              {Object.values(USER_STATUS).map((s) => (
                <option key={s} value={s}>
                  {t(`statuses.${s}`)}
                </option>
              ))}
            </Select>
          </div>

          {hasFilters && (
            <div className="flex items-end">
              <Button
                variant="ghost"
                onClick={() => onChange({ page: 1 })}
                className="text-muted-foreground"
              >
                <X className="h-4 w-4" />
                {t('filters.reset')}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
