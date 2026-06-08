import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/shared/components/ui/card'
import { Badge } from '@/shared/components/ui/badge'
import { toPersianDigits } from '@/shared/utils/persian'
import type { TeamMember } from '../hooks/useDashboardData'

interface TeamViewProps {
  data: TeamMember[]
}

/** Senior-agent view: status of the team's files, with each advisor's funnel
 *  progress and an expandable per-customer stage breakdown (requirement #8). */
export function TeamView({ data }: TeamViewProps) {
  const { t, i18n } = useTranslation(['dashboard', 'customers'])
  const fa = i18n.language === 'fa'
  const num = (n: number) => (fa ? toPersianDigits(n) : String(n))
  const pct = (n: number) => {
    const v = Math.round(n)
    return fa ? `${toPersianDigits(v)}٪` : `${v}%`
  }
  const conv = (n: number) => pct(n * 100)

  const [expanded, setExpanded] = useState<string | null>(null)
  const Chevron = i18n.dir() === 'rtl' ? ChevronLeft : ChevronDown

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('team.title')}</CardTitle>
        <CardDescription>{t('team.expandHint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {/* Header row */}
        <div className="hidden grid-cols-12 gap-2 px-3 text-xs text-muted-foreground sm:grid">
          <span className="col-span-4">{t('team.agent')}</span>
          <span className="col-span-2">{t('team.activeFiles')}</span>
          <span className="col-span-2">{t('team.deals')}</span>
          <span className="col-span-2">{t('team.conversion')}</span>
          <span className="col-span-2">{t('team.progress')}</span>
        </div>

        {data.map((member) => {
          const isOpen = expanded === member.id
          return (
            <div key={member.id} className="rounded-lg border">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : member.id)}
                className="grid w-full grid-cols-2 items-center gap-2 p-3 text-start sm:grid-cols-12"
              >
                <span className="col-span-2 flex items-center gap-1.5 font-medium sm:col-span-4">
                  <Chevron
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      isOpen ? '-rotate-90 sm:rotate-180' : ''
                    }`}
                  />
                  {member.name}
                </span>
                <span className="text-sm text-muted-foreground sm:col-span-2">
                  {num(member.activeFiles)}
                </span>
                <span className="text-sm text-muted-foreground sm:col-span-2">
                  {num(member.deals)}
                </span>
                <span className="text-sm text-muted-foreground sm:col-span-2">
                  {conv(member.conversion)}
                </span>
                <span className="col-span-2 flex items-center gap-2 sm:col-span-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${member.progress}%` }}
                    />
                  </span>
                  <span className="text-xs font-medium">
                    {pct(member.progress)}
                  </span>
                </span>
              </button>

              {isOpen && (
                <div className="border-t bg-muted/30 p-3">
                  {member.customers.length === 0 ? (
                    <p className="text-center text-xs text-muted-foreground">
                      {t('team.noCustomers')}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {member.customers.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span>{c.name}</span>
                          <span className="flex items-center gap-2">
                            <Badge variant="secondary">
                              {t(`stages.${c.stage}`, { ns: 'customers' })}
                            </Badge>
                            <span className="text-xs font-medium text-muted-foreground">
                              {pct(c.progress)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
