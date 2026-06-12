import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Bell, BadgeCheck, FilePen, FolderInput } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { toPersianDigits } from '@/shared/utils/persian'
import {
  useNotifications,
  type NotificationType,
} from '@/shared/hooks/useNotifications'

const typeIcon: Record<NotificationType, typeof Bell> = {
  approval: BadgeCheck,
  edit: FilePen,
  assignment: FolderInput,
}

/** Header notification bell: shows the count of requests + tickets awaiting the
 *  user's action and, on click, lists them. Selecting an item opens the page
 *  where it can be handled. */
export function NotificationBell() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { items, count } = useNotifications()
  const countLabel =
    i18n.language === 'fa' ? toPersianDigits(count) : String(count)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('notifications.open')}
          className="relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -end-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground">
              {countLabel}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t('notifications.title')}</span>
          {count > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              {countLabel}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
            {t('notifications.empty')}
          </div>
        ) : (
          items.map((item) => {
            const Icon = typeIcon[item.type]
            return (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => navigate(item.to)}
                className="flex items-start gap-2"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {t(`notifications.types.${item.type}`)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.title}
                    {item.subtitle ? ` · ${item.subtitle}` : ''}
                  </p>
                </div>
              </DropdownMenuItem>
            )
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
