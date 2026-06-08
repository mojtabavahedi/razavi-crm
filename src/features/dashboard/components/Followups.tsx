import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronLeft, ChevronUp } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import type { AdvisorFollowups } from '../hooks/useDashboardData'

interface FollowupsProps {
  data: AdvisorFollowups[]
}

/** Admin/senior follow-ups menu: «اسم مشاور + تعداد درخواست‌های باز». Click an
 *  advisor to expand their open requests. Auto-prioritization is removed; the
 *  senior orders the list manually (up/down). Requirement #14. */
export function Followups({ data }: FollowupsProps) {
  const { t, i18n } = useTranslation(['dashboard', 'customers'])
  const Chevron = i18n.dir() === 'rtl' ? ChevronLeft : ChevronDown

  // Local manual ordering, keyed by advisor id. Re-seeded when the data set of
  // advisors changes (a new advisor appears / one drops off).
  const [order, setOrder] = useState<string[]>(() => data.map((d) => d.agentId))
  useEffect(() => {
    setOrder((prev) => {
      const ids = data.map((d) => d.agentId)
      const kept = prev.filter((id) => ids.includes(id))
      const added = ids.filter((id) => !kept.includes(id))
      return [...kept, ...added]
    })
  }, [data])

  const [expanded, setExpanded] = useState<string | null>(null)

  const ordered = order
    .map((id) => data.find((d) => d.agentId === id))
    .filter((d): d is AdvisorFollowups => Boolean(d))

  const move = (id: string, dir: -1 | 1) => {
    setOrder((prev) => {
      const i = prev.indexOf(id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('followups.title')}</CardTitle>
        <CardDescription>{t('followups.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {ordered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t('followups.empty')}
          </p>
        ) : (
          ordered.map((adv, idx) => {
            const isOpen = expanded === adv.agentId
            return (
              <div key={adv.agentId} className="rounded-lg border">
                <div className="flex items-center gap-2 p-3">
                  <div className="flex flex-col">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-6"
                      disabled={idx === 0}
                      onClick={() => move(adv.agentId, -1)}
                      aria-label={t('followups.moveUp')}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-6"
                      disabled={idx === ordered.length - 1}
                      onClick={() => move(adv.agentId, 1)}
                      aria-label={t('followups.moveDown')}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded(isOpen ? null : adv.agentId)
                    }
                    className="flex flex-1 items-center justify-between gap-2 text-start"
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <Chevron
                        className={`h-4 w-4 text-muted-foreground transition-transform ${
                          isOpen ? '-rotate-90 sm:rotate-180' : ''
                        }`}
                      />
                      {adv.agentName}
                    </span>
                    <Badge variant="secondary">
                      {t('followups.openRequests', { count: adv.openCount })}
                    </Badge>
                  </button>
                </div>

                {isOpen && (
                  <ul className="space-y-2 border-t bg-muted/30 p-3">
                    {adv.customers.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span>{c.name}</span>
                        <Badge variant="outline">
                          {t(`stages.${c.stage}`, { ns: 'customers' })}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
