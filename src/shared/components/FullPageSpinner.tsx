import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Centered loading indicator for route-level suspense / auth bootstrapping. */
export function FullPageSpinner() {
  const { t } = useTranslation()
  return (
    <div className="flex h-screen w-full items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="text-sm">{t('states.loading')}</span>
      </div>
    </div>
  )
}
