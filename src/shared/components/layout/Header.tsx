import { useTranslation } from 'react-i18next'
import { Menu } from 'lucide-react'
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher'
import { ThemeToggle } from '@/shared/components/ThemeToggle'
import { NotificationBell } from '@/shared/components/NotificationBell'
import { UserMenu } from '@/shared/components/UserMenu'

interface HeaderProps {
  /** Opens the mobile navigation drawer (only shown below `lg`). */
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { t } = useTranslation()

  return (
    <header className="flex h-16 items-center justify-between border-b bg-background px-3 sm:px-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={t('nav.openMenu')}
          className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <LanguageSwitcher />
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  )
}
