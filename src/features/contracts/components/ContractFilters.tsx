import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Select } from '@/shared/components/ui/select'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import {
  CONTRACT_STATUS,
  ROLE,
  TRANSACTION_TYPE,
  type ContractStatus,
  type Role,
  type TransactionType,
} from '@/types/enums'
import { useScopedAgents } from '@/features/customers/hooks/useCustomers'
import type { ContractFilters as Filters } from '../types/contract.types'

interface ContractFiltersProps {
  value: Filters
  onChange: (next: Filters) => void
}

export function ContractFilters({ value, onChange }: ContractFiltersProps) {
  const { t } = useTranslation(['contracts', 'properties', 'users'])
  const { data: agents = [] } = useScopedAgents()
  // A plain agent only ever sees themselves — no point showing an advisor filter.
  const showAgentFilter = agents.length > 1

  const set = (patch: Partial<Filters>) =>
    onChange({ ...value, ...patch, page: 1 })

  const hasFilters =
    Boolean(value.search) ||
    Boolean(value.type) ||
    Boolean(value.status) ||
    Boolean(value.agentRole)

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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t('fields.type')}</Label>
            <Select
              value={value.type ?? ''}
              onChange={(e) =>
                set({ type: (e.target.value as TransactionType) || undefined })
              }
            >
              <option value="">{t('filters.allTypes')}</option>
              {Object.values(TRANSACTION_TYPE).map((tp) => (
                <option key={tp} value={tp}>
                  {t(`transactionType.${tp}`, { ns: 'properties' })}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fields.status')}</Label>
            <Select
              value={value.status ?? ''}
              onChange={(e) =>
                set({ status: (e.target.value as ContractStatus) || undefined })
              }
            >
              <option value="">{t('filters.allStatuses')}</option>
              {Object.values(CONTRACT_STATUS).map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </Select>
          </div>

          {showAgentFilter && (
            <div className="space-y-1.5">
              <Label>{t('fields.agent')}</Label>
              <Select
                value={value.agentRole ?? ''}
                onChange={(e) =>
                  set({ agentRole: (e.target.value as Role) || undefined })
                }
              >
                <option value="">{t('filters.allAgents')}</option>
                <option value={ROLE.AGENT}>
                  {t('roles.agent', { ns: 'users' })}
                </option>
                <option value={ROLE.SENIOR}>
                  {t('roles.senior', { ns: 'users' })}
                </option>
              </Select>
            </div>
          )}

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
