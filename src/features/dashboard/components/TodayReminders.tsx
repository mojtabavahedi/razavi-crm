import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/shared/components/ui/card'
import { Badge, type BadgeProps } from '@/shared/components/ui/badge'
import { toPersianDigits } from '@/shared/utils/persian'
import type { Reminder } from '../hooks/useDashboardData'

const priorityVariant: Record<string, BadgeProps['variant']> = {
  high: 'destructive',
  medium: 'warning',
  low: 'muted',
}

interface TodayRemindersProps {
  data: Reminder[]
}

export function TodayReminders({ data }: TodayRemindersProps) {
  const { t, i18n } = useTranslation(['dashboard', 'customers'])
  const fa = i18n.language === 'fa'
  const pct = (n: number) => (fa ? `${toPersianDigits(n)}٪` : `${n}%`)
  const [openId, setOpenId] = useState<string | null>(null)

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
            {data.map((reminder) => {
              const isOpen = openId === reminder.id
              return (
                <li
                  key={reminder.id}
                  className="rounded-lg border"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : reminder.id)}
                    className="flex w-full items-center justify-between gap-3 p-3 text-start"
                  >
                    <div className="min-w-0">
                      {/* Action follows the customer's قیف فروش stage, so the
                          list always mirrors the sales funnel. */}
                      <p className="truncate text-sm font-medium">
                        {t(`reminders.actions.${reminder.stage}`)}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {reminder.customer}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      {reminder.priority && (
                        <Badge variant={priorityVariant[reminder.priority]}>
                          {t(`reminders.priority.${reminder.priority}`)}
                        </Badge>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        {lastContactLabel(reminder.lastContactAt)}
                      </span>
                    </span>
                  </button>

                  {/* Clicking reveals how far the customer has progressed through
                      the قیف فروش (#8). */}
                  {isOpen && (
                    <div className="flex items-center gap-2 border-t p-3">
                      <span className="text-xs text-muted-foreground">
                        {t(`stages.${reminder.stage}`, { ns: 'customers' })}
                      </span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${reminder.progress}%` }}
                        />
                      </span>
                      <span className="text-xs font-medium">
                        {pct(reminder.progress)}
                      </span>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
