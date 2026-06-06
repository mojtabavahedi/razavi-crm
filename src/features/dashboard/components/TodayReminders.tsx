import { useTranslation } from 'react-i18next'
import { Clock } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { Badge, type BadgeProps } from '@/shared/components/ui/badge'
import type { Reminder } from '../hooks/useDashboardData'

const priorityVariant: Record<Reminder['priority'], BadgeProps['variant']> = {
  high: 'destructive',
  medium: 'warning',
  low: 'muted',
}

interface TodayRemindersProps {
  data: Reminder[]
}

export function TodayReminders({ data }: TodayRemindersProps) {
  const { t, i18n } = useTranslation('dashboard')

  // Last-contact date, localized — or "no contact" when never reached.
  const lastContactLabel = (iso?: string) => {
    if (!iso) return t('reminders.noContact')
    const date = new Intl.DateTimeFormat(
      i18n.language === 'fa' ? 'fa-IR' : 'en-US',
      { month: 'short', day: 'numeric' },
    ).format(new Date(iso))
    return t('reminders.lastContact', { date })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('reminders.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t('reminders.empty')}
          </p>
        ) : (
          <ul className="space-y-3">
            {data.map((reminder) => (
              <li
                key={reminder.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  {/* Action follows the customer's قیف فروش stage, so the list
                      always mirrors the sales funnel. */}
                  <p className="truncate text-sm font-medium">
                    {t(`reminders.actions.${reminder.stage}`)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {reminder.customer}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={priorityVariant[reminder.priority]}>
                    {t(`reminders.priority.${reminder.priority}`)}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {lastContactLabel(reminder.lastContactAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
