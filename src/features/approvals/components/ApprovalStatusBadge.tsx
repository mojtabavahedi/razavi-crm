import { useTranslation } from 'react-i18next'
import { Badge, type BadgeProps } from '@/shared/components/ui/badge'
import { APPROVAL_STATUS, type ApprovalStatus } from '@/types/enums'

const VARIANT: Record<ApprovalStatus, BadgeProps['variant']> = {
  [APPROVAL_STATUS.PENDING_SENIOR]: 'warning',
  [APPROVAL_STATUS.PENDING_ADMIN]: 'warning',
  [APPROVAL_STATUS.APPROVED]: 'success',
  [APPROVAL_STATUS.REJECTED]: 'destructive',
}

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const { t } = useTranslation('approvals')
  return <Badge variant={VARIANT[status]}>{t(`status.${status}`)}</Badge>
}
