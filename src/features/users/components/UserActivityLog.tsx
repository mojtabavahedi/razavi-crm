import { useTranslation } from 'react-i18next'
import {
  LogIn,
  Plus,
  Pencil,
  Trash2,
  FileSignature,
  Loader2,
  type LucideIcon,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { ACTIVITY_ACTION, type ActivityAction } from '@/types/enums'
import { useUserActivity } from '../hooks/useUsers'
import type { ManagedUser } from '../types/user.types'

const ICONS: Record<ActivityAction, LucideIcon> = {
  [ACTIVITY_ACTION.LOGIN]: LogIn,
  [ACTIVITY_ACTION.CREATE]: Plus,
  [ACTIVITY_ACTION.UPDATE]: Pencil,
  [ACTIVITY_ACTION.DELETE]: Trash2,
  [ACTIVITY_ACTION.CONTRACT]: FileSignature,
}

interface UserActivityLogProps {
  user: ManagedUser | null
  onOpenChange: (open: boolean) => void
}

/** Dialog showing a single user's recent activity log (نمایش log فعالیت‌ها). */
export function UserActivityLog({ user, onOpenChange }: UserActivityLogProps) {
  const { t } = useTranslation('users')
  const { formatDateTimeSeconds } = useDateFormat()
  const { data: entries = [], isLoading } = useUserActivity(user?.id)

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('activity.title')} — {user?.fullName}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-10 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {t('activity.empty')}
          </p>
        ) : (
          <ul className="space-y-3">
            {entries.map((entry) => {
              const Icon = ICONS[entry.action]
              return (
                <li key={entry.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm">
                      {entry.entity
                        ? `${t(`activity.actions.${entry.action}`)} ${t(
                            `activity.entities.${entry.entity}`,
                          )}`
                        : t(`activity.actions.${entry.action}`)}
                      {entry.target && (
                        <span className="font-medium"> — {entry.target}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTimeSeconds(entry.createdAt)}
                    </p>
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
