import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'
import { useAuth } from '@/shared/hooks/useAuth'
import { toPersianDigits } from '@/shared/utils/persian'
import { ROLE } from '@/types/enums'

// The PDF renderer is heavy, so the download button loads on demand.
const GuidePdfButton = lazy(() => import('./components/GuidePdf'))

type RoleKey = 'agent' | 'senior' | 'admin' | 'legal'

const ROLE_KEYS: Record<string, RoleKey> = {
  [ROLE.ADMIN]: 'admin',
  [ROLE.LEGAL]: 'legal',
  [ROLE.SENIOR]: 'senior',
  [ROLE.AGENT]: 'agent',
}

export default function EducationPage() {
  const { t, i18n } = useTranslation('education')
  const { user } = useAuth()
  // Show the guide matching the signed-in user's role (advisor by default).
  const roleKey: RoleKey = (user && ROLE_KEYS[user.role]) ?? 'agent'

  const steps = t(`steps.${roleKey}`, {
    returnObjects: true,
  }) as unknown as string[]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Suspense
            fallback={
              <Button type="button" disabled>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('pdf.download')}
              </Button>
            }
          >
            <GuidePdfButton roleKey={roleKey} />
          </Suspense>
        }
      />

      <Card>
        <CardContent className="space-y-2 p-5">
          <p className="text-sm text-muted-foreground">
            {t('guideForRole', { role: t(`roleTitle.${roleKey}`) })}
          </p>
          <p className="text-base leading-relaxed">{t(`intro.${roleKey}`)}</p>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">
          {t('stepsTitle')}
        </h2>
        <ol className="space-y-3">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {i18n.language === 'fa' ? toPersianDigits(i + 1) : i + 1}
              </span>
              <p className="pt-0.5 text-sm leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
