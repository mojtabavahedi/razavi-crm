import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Send, Lock } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Button } from '@/shared/components/ui/button'
import { Badge } from '@/shared/components/ui/badge'
import { useAuth } from '@/shared/hooks/useAuth'
import { formatPriceUnit } from '@/shared/utils/formatters'
import { LISTING_STATUS, isFullAccessRole } from '@/types/enums'
import { useProperties } from '@/features/properties/hooks/useProperties'
import { matchProperties } from '@/features/customers/utils/matchProperties'
import type { Property } from '@/features/properties/types/property.types'
import type { Customer } from '@/features/customers/types/customer.types'

interface FindFileDialogProps {
  /** The customer a suitable file is being found for; null = closed. */
  customer: Customer | null
  /** Choose an already-allocated file → match it and advance. */
  onSelect: (property: Property) => void
  /** Request allocation (تیکت) for a file not yet theirs. */
  onRequestTicket: (property: Property) => void
  onOpenChange: (open: boolean) => void
  /** Files the viewer already has an open assignment request for. */
  pendingPropertyIds: Set<string>
}

/** Opened when a customer is dragged into «فایل مناسب با مشتری»: shows the smart
 *  property suggestions (every file, even ones not allocated to the advisor). An
 *  allocated file can be selected to advance; otherwise the advisor files an
 *  assignment ticket. Closing without choosing reverts the card (#7). */
export function FindFileDialog({
  customer,
  onSelect,
  onRequestTicket,
  onOpenChange,
  pendingPropertyIds,
}: FindFileDialogProps) {
  const { t, i18n } = useTranslation(['pipeline', 'properties'])
  const { user } = useAuth()
  // Every file is visible here (no ownership scope) so the advisor can spot an
  // opportunity and request it.
  const { data } = useProperties({ page: 1, perPage: 200 })
  const properties = data?.data ?? []

  const matches = useMemo(() => {
    if (!customer) return []
    // Only «آزاد» (active) files can be matched (#3).
    const free = properties.filter((p) => p.status === LISTING_STATUS.ACTIVE)
    return matchProperties(free, customer.requirement, 12)
  }, [properties, customer])

  const allocatedToViewer = (p: Property): boolean => {
    if (user && isFullAccessRole(user.role)) return true
    if (p.assignedToAll) return true
    if (!user) return false
    if (p.agentId === user.id) return true
    return (p.assignedAgentIds ?? []).includes(user.id)
  }

  return (
    <Dialog open={Boolean(customer)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>
            {t('findFile.title')} — {customer?.fullName}
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          {t('findFile.description')}
        </p>

        {matches.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t('findFile.empty')}
          </p>
        ) : (
          <ul className="space-y-2">
            {matches.map(({ property: p, score }) => {
              const allocated = allocatedToViewer(p)
              const pending = pendingPropertyIds.has(p.id)
              const amount = p.price || (p.deposit ?? 0) + (p.rent ?? 0)
              return (
                <li
                  key={p.id}
                  className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">
                      {p.code} — {p.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t(`types.${p.propertyType}`, { ns: 'properties' })} ·{' '}
                      {p.region} · {formatPriceUnit(amount, i18n.language)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="secondary">
                      {t('findFile.match', { score })}
                    </Badge>
                    {allocated ? (
                      <Button size="sm" onClick={() => onSelect(p)}>
                        <Check className="h-4 w-4" />
                        {t('findFile.select')}
                      </Button>
                    ) : pending ? (
                      <Badge variant="warning" className="gap-1">
                        <Lock className="h-3 w-3" />
                        {t('findFile.pending')}
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onRequestTicket(p)}
                      >
                        <Send className="h-4 w-4" />
                        {t('findFile.request')}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
