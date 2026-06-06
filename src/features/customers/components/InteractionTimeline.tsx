import { useTranslation } from 'react-i18next'
import {
  Phone,
  MapPin,
  StickyNote,
  Users,
  Loader2,
  type LucideIcon,
} from 'lucide-react'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { INTERACTION_TYPE, type InteractionType } from '@/types/enums'
import { useInteractions } from '../hooks/useInteractions'

const icons: Record<InteractionType, LucideIcon> = {
  [INTERACTION_TYPE.CALL]: Phone,
  [INTERACTION_TYPE.VISIT]: MapPin,
  [INTERACTION_TYPE.NOTE]: StickyNote,
  [INTERACTION_TYPE.MEETING]: Users,
}

export function InteractionTimeline({ customerId }: { customerId: string }) {
  const { t } = useTranslation('customers')
  const { formatDateTime } = useDateFormat()
  const { data: interactions, isLoading } = useInteractions(customerId)

  if (isLoading) {
    return (
      <div className="flex justify-center py-10 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  if (!interactions || interactions.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
        {t('interactions.empty')}
      </div>
    )
  }

  return (
    <ol className="space-y-4">
      {interactions.map((item) => {
        const Icon = icons[item.type]
        return (
          <li key={item.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Icon className="h-4 w-4" />
              </span>
              <span className="mt-1 w-px flex-1 bg-border" aria-hidden />
            </div>
            <div className="flex-1 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {t(`interactionTypes.${item.type}`)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDateTime(item.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-sm text-foreground/90">{item.body}</p>
              {item.propertyTitle && (
                <p className="mt-1 text-xs text-primary">
                  {t('interactions.relatedProperty', {
                    title: item.propertyTitle,
                  })}
                </p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {item.agentName}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
