import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Select } from '@/shared/components/ui/select'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import {
  CUSTOMER_SOURCE,
  PIPELINE_STAGES,
  ROLE,
  type CustomerSource,
  type PipelineStage,
  type Role,
} from '@/types/enums'
import type { CustomerFilters as Filters } from '../types/customer.types'

interface CustomerFiltersProps {
  value: Filters
  onChange: (next: Filters) => void
  /** Hide the advisor select for advisors (only senior+ filter by advisor). */
  showAgentFilter?: boolean
}

export function CustomerFilters({
  value,
  onChange,
  showAgentFilter = true,
}: CustomerFiltersProps) {
  const { t } = useTranslation(['customers', 'users'])

  const set = (patch: Partial<Filters>) =>
    onChange({ ...value, ...patch, page: 1 })

  const hasFilters =
    Boolean(value.search) ||
    Boolean(value.stage) ||
    Boolean(value.source) ||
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
            <Label>{t('fields.stage')}</Label>
            <Select
              value={value.stage ?? ''}
              onChange={(e) =>
                set({ stage: (e.target.value as PipelineStage) || undefined })
              }
            >
              <option value="">{t('filters.allStages')}</option>
              {PIPELINE_STAGES.map((s) => (
                <option key={s} value={s}>
                  {t(`stages.${s}`)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fields.source')}</Label>
            <Select
              value={value.source ?? ''}
              onChange={(e) =>
                set({ source: (e.target.value as CustomerSource) || undefined })
              }
            >
              <option value="">{t('filters.allSources')}</option>
              {Object.values(CUSTOMER_SOURCE).map((s) => (
                <option key={s} value={s}>
                  {t(`sources.${s}`)}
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
