import { useTranslation } from 'react-i18next'
import { Loader2, Sparkles } from 'lucide-react'
import { Badge } from '@/shared/components/ui/badge'
import { PropertyCard } from '@/features/properties/components/PropertyCard'
import { useSmartMatches } from '../hooks/useSmartMatches'
import type { CustomerRequirement } from '../types/customer.types'

export function SmartMatches({
  requirement,
}: {
  requirement: CustomerRequirement
}) {
  const { t } = useTranslation('customers')
  const { data: matches, isLoading } = useSmartMatches(requirement)

  if (isLoading) {
    return (
      <div className="flex justify-center py-10 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  if (!matches || matches.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
        {t('match.empty')}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Sparkles className="h-4 w-4 text-primary" />
        {t('match.hint')}
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {matches.map(({ property, score, reasons }) => (
          <div key={property.id} className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="success">{t('match.score', { score })}</Badge>
              {reasons.map((r) => (
                <Badge key={r} variant="outline">
                  {t(`match.reasons.${r}`)}
                </Badge>
              ))}
            </div>
            <PropertyCard property={property} />
          </div>
        ))}
      </div>
    </div>
  )
}
