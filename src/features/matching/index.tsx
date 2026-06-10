import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Loader2,
  Home,
  UserRound,
  Phone,
  Sparkles,
  Lock,
  Send,
  ArrowLeftRight,
} from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Card, CardContent } from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import { toast } from '@/shared/components/ui/toast'
import { cn } from '@/shared/utils/cn'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { toPersianDigits } from '@/shared/utils/persian'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { customersService } from '@/services/customers.service'
import { PIPELINE_STAGE, isFullAccessRole } from '@/types/enums'
import {
  useCustomers,
  customerKeys,
} from '@/features/customers/hooks/useCustomers'
import { useCustomerMutation } from '@/features/customers/hooks/useCustomerMutation'
import { useProperties } from '@/features/properties/hooks/useProperties'
import { useAssignmentRequests } from '@/features/properties/hooks/useAssignmentRequests'
import { useAssignmentRequestMutation } from '@/features/properties/hooks/useAssignmentRequestMutation'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import type { Property } from '@/features/properties/types/property.types'
import type { Customer } from '@/features/customers/types/customer.types'
import { buildNeedsMatches } from './utils/needsMatch'

export default function MatchingPage() {
  const { t, i18n } = useTranslation(['matching', 'properties'])
  const fa = i18n.language === 'fa'
  const num = (n: number) => (fa ? toPersianDigits(n) : String(n))
  const { user } = useAuth()
  const { agentIds } = useDataScope()
  const qc = useQueryClient()

  // Candidate customers are scoped to the viewer (own / team / all); the free
  // files are agency-wide so an advisor can spot and request any of them.
  const { data: customerData, isLoading: loadingCustomers } = useCustomers({
    perPage: 200,
    agentIds: agentIds ?? undefined,
  })
  const { data: propertyData, isLoading: loadingProperties } = useProperties({
    page: 1,
    perPage: 200,
  })

  const { moveStage } = useCustomerMutation()
  const { create: createAssignment } = useAssignmentRequestMutation()
  const { data: myAssignmentRequests = [] } = useAssignmentRequests()
  const pendingPropertyIds = useMemo(() => {
    const set = new Set<string>()
    for (const r of myAssignmentRequests) if (r.status === 'open') set.add(r.propertyId)
    return set
  }, [myAssignmentRequests])

  // Link a matched file to a customer, then refresh the lists + dashboard.
  const matchMutation = useMutation({
    mutationFn: (vars: {
      customerId: string
      propertyId: string
      pending: boolean
    }) =>
      customersService.setMatchedProperty(
        vars.customerId,
        vars.propertyId,
        vars.pending,
      ),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: customerKeys.all })
      qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
  })

  const matches = useMemo(
    () =>
      buildNeedsMatches(propertyData?.data ?? [], customerData?.data ?? []),
    [propertyData, customerData],
  )

  const isLoading = loadingCustomers || loadingProperties

  // Is a file allocated to the viewer (own scope / full access)?
  const allocatedToViewer = (p: Property): boolean => {
    if (user && isFullAccessRole(user.role)) return true
    if (p.assignedToAll) return true
    if (!user) return false
    if (p.agentId === user.id) return true
    return (p.assignedAgentIds ?? []).includes(user.id)
  }

  // Selecting a customer moves them into the «فایل مناسب با مشتری» column of the
  // pipeline. When the file is already the viewer's, the move is direct; if not,
  // an assignment ticket is filed and the customer waits «در انتظار تخصیص» (#6).
  const handleSelect = (property: Property, customer: Customer) => {
    if (allocatedToViewer(property)) {
      matchMutation.mutate({
        customerId: customer.id,
        propertyId: property.id,
        pending: false,
      })
      moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.MATCHED_FILE })
      toast({ variant: 'success', title: t('toast.moved') })
    } else {
      createAssignment.mutate({ property })
      matchMutation.mutate({
        customerId: customer.id,
        propertyId: property.id,
        pending: true,
      })
      moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.MATCHED_FILE })
      toast({ variant: 'success', title: t('toast.movedPending') })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : matches.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
            <Sparkles className="h-8 w-8" />
            <p className="max-w-md text-sm">{t('empty')}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {t('summary', {
              properties: num(matches.length),
              customers: num(
                matches.reduce((s, m) => s + m.customers.length, 0),
              ),
            })}
          </p>

          <div className="space-y-4">
            {matches.map(({ property, customers }) => {
              const allocated = allocatedToViewer(property)
              const pending = pendingPropertyIds.has(property.id)
              const amount =
                property.price || (property.deposit ?? 0) + (property.rent ?? 0)
              return (
                <Card key={property.id}>
                  <CardContent className="space-y-4 p-4">
                    {/* File header */}
                    <div className="flex flex-col gap-3 border-b pb-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <Home className="h-4 w-4 shrink-0 text-primary" />
                          {property.code} — {property.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t(`types.${property.propertyType}`, {
                            ns: 'properties',
                          })}{' '}
                          · {property.region} ·{' '}
                          {formatPriceUnit(amount, i18n.language)}
                        </p>
                        {/* Owner details only once the file is the viewer's. */}
                        {allocated && property.ownerName && (
                          <p className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <UserRound className="h-3.5 w-3.5" />
                              {t('owner')}: {property.ownerName}
                            </span>
                            {property.ownerPhone && (
                              <span className="flex items-center gap-1.5" dir="ltr">
                                <Phone className="h-3.5 w-3.5" />
                                {property.ownerPhone}
                              </span>
                            )}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                        <Badge variant="secondary">
                          {t('matchCount', { count: customers.length })}
                        </Badge>
                        {allocated ? (
                          <Badge variant="success">{t('status.assigned')}</Badge>
                        ) : pending ? (
                          <Badge variant="warning" className="gap-1">
                            <Lock className="h-3 w-3" />
                            {t('status.pending')}
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => createAssignment.mutate({ property })}
                          >
                            <Send className="h-3.5 w-3.5" />
                            {t('actions.requestProperty')}
                          </Button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {t('matchHeadline', {
                        title: property.title,
                        count: customers.length,
                      })}
                    </p>

                    {/* Ranked matching customers */}
                    <ul className="space-y-2">
                      {customers.map(({ customer, score }, idx) => (
                        <li
                          key={customer.id}
                          className={cn(
                            'flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between',
                            idx === 0 && 'border-primary/40 bg-primary/5',
                          )}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-medium">{customer.fullName}</p>
                            <p className="text-xs text-muted-foreground">
                              {customer.assignedAgentName} ·{' '}
                              <span dir="ltr">{customer.phone}</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Badge variant="secondary">
                              {t('score', { score: num(score) })}
                            </Badge>
                            <Button
                              size="sm"
                              onClick={() => handleSelect(property, customer)}
                              disabled={pending}
                            >
                              <ArrowLeftRight className="h-4 w-4" />
                              {t('actions.select')}
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
