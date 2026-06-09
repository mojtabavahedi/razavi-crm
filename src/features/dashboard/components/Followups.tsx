import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/shared/components/ui/card'
import { Badge } from '@/shared/components/ui/badge'
import { Select } from '@/shared/components/ui/select'
import { useAdvisorRoles } from '@/shared/hooks/useAdvisorRoles'
import { useAuth } from '@/shared/hooks/useAuth'
import { customersService } from '@/services/customers.service'
import { customerKeys } from '@/features/customers/hooks/useCustomers'
import { toPersianDigits } from '@/shared/utils/persian'
import {
  dashboardKeys,
  type AdvisorFollowups,
  type FollowupCustomer,
} from '../hooks/useDashboardData'

interface FollowupsProps {
  data: AdvisorFollowups[]
}

const PRIORITIES = ['high', 'medium', 'low'] as const

/** Admin/senior follow-ups menu: nested by role (مسئول هر بخش از بالا به پایین),
 *  each opening to its sub-advisors and finally the direct قیف-فروش customers
 *  with their progress %. A supervisor may tag a customer فوری/متوسط/عادی (#13).
 *  Auto-prioritization is removed (#14). */
export function Followups({ data }: FollowupsProps) {
  const { t, i18n } = useTranslation(['dashboard', 'customers'])
  const { roleLabel } = useAdvisorRoles()
  const { user } = useAuth()
  const fa = i18n.language === 'fa'
  const pct = (n: number) => (fa ? `${toPersianDigits(n)}٪` : `${n}%`)
  const Chevron = i18n.dir() === 'rtl' ? ChevronLeft : ChevronDown

  const qc = useQueryClient()
  const setPriority = useMutation({
    mutationFn: (vars: {
      id: string
      priority: FollowupCustomer['priority']
    }) => customersService.setFollowupPriority(vars.id, vars.priority),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: dashboardKeys.all })
      qc.invalidateQueries({ queryKey: customerKeys.all })
    },
  })

  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const priorityVariant: Record<string, 'destructive' | 'warning' | 'muted'> = {
    high: 'destructive',
    medium: 'warning',
    low: 'muted',
  }

  const renderCustomer = (c: FollowupCustomer, canSetPriority: boolean) => (
    <div
      key={c.id}
      className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background p-2 text-sm"
    >
      <span className="flex items-center gap-2">
        {c.name}
        <Badge variant="outline">
          {t(`stages.${c.stage}`, { ns: 'customers' })}
        </Badge>
        <span className="text-xs font-medium text-muted-foreground">
          {pct(c.progress)}
        </span>
        {c.priority && (
          <Badge variant={priorityVariant[c.priority]}>
            {t(`reminders.priority.${c.priority}`)}
          </Badge>
        )}
      </span>
      {/* A supervisor sets the manual priority for their SUBORDINATES only — not
          for their own customers (#6 of this round). */}
      {canSetPriority && (
        <Select
          className="h-8 w-28 text-xs"
          value={c.priority ?? ''}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) =>
            setPriority.mutate({
              id: c.id,
              priority: (e.target.value || undefined) as
                | FollowupCustomer['priority']
                | undefined,
            })
          }
        >
          <option value="">{t('followups.noPriority')}</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {t(`reminders.priority.${p}`)}
            </option>
          ))}
        </Select>
      )}
    </div>
  )

  const renderNode = (node: AdvisorFollowups, depth: number) => {
    const isOpen = expanded.has(node.agentId)
    return (
      <div
        key={node.agentId}
        className="rounded-lg border"
        style={{ marginInlineStart: depth ? 12 : 0 }}
      >
        <button
          type="button"
          onClick={() => toggle(node.agentId)}
          className="flex w-full items-center justify-between gap-2 p-3 text-start"
        >
          <span className="flex items-center gap-1.5 font-medium">
            <Chevron
              className={`h-4 w-4 text-muted-foreground transition-transform ${
                isOpen ? '-rotate-90 sm:rotate-180' : ''
              }`}
            />
            {node.agentName}
            <span className="text-xs font-normal text-muted-foreground">
              ({roleLabel(node.agentId)})
            </span>
          </span>
          <Badge variant="secondary">
            {t('followups.openRequests', { count: node.teamOpenCount })}
          </Badge>
        </button>

        {isOpen && (
          <div className="space-y-2 border-t bg-muted/30 p-3">
            {/* The viewer can tag their subordinates' customers, but not their
                own (node.agentId === the viewer). */}
            {node.customers.map((c) =>
              renderCustomer(c, node.agentId !== user?.id),
            )}
            {node.reports.map((r) => renderNode(r, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('followups.title')}</CardTitle>
        <CardDescription>{t('followups.subtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {data.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t('followups.empty')}
          </p>
        ) : (
          data.map((node) => renderNode(node, 0))
        )}
      </CardContent>
    </Card>
  )
}
