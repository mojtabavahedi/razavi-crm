import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'

export default function ForbiddenPage() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
      <ShieldAlert className="h-12 w-12 text-destructive" />
      <h1 className="text-4xl font-bold">403</h1>
      <p className="text-muted-foreground">دسترسی غیرمجاز / Access denied</p>
      <Button asChild variant="outline">
        <Link to="/">{t('actions.back')}</Link>
      </Button>
    </div>
  )
}
