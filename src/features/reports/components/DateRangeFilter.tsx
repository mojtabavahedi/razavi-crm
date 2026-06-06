import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/shared/components/ui/card'
import { DateField } from '@/shared/components/ui/DateField'
import { Label } from '@/shared/components/ui/label'
import type { ReportRange } from '../types/report.types'

interface DateRangeFilterProps {
  value: ReportRange
  onChange: (next: ReportRange) => void
}

/** From/To date pickers driving every report query. */
export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const { t } = useTranslation('reports')

  return (
    <Card>
      <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t('range.from')}</Label>
          <DateField
            value={value.from}
            max={value.to}
            onChange={(from) => onChange({ ...value, from })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t('range.to')}</Label>
          <DateField
            value={value.to}
            min={value.from}
            onChange={(to) => onChange({ ...value, to })}
          />
        </div>
      </CardContent>
    </Card>
  )
}
