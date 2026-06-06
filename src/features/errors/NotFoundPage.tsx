import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/components/ui/button'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-5xl font-bold">404</h1>
      <p className="text-muted-foreground">صفحه پیدا نشد / Page not found</p>
      <Button asChild variant="outline">
        <Link to="/">{t('actions.back')}</Link>
      </Button>
    </div>
  )
}
