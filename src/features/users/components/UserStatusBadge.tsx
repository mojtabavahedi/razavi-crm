import { useTranslation } from 'react-i18next'
import { Badge } from '@/shared/components/ui/badge'
import { USER_STATUS, type UserStatus } from '@/types/enums'

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const { t } = useTranslation('users')
  return (
    <Badge variant={status === USER_STATUS.ACTIVE ? 'success' : 'muted'}>
      {t(`statuses.${status}`)}
    </Badge>
  )
}
