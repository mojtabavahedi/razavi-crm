import { useTranslation } from 'react-i18next'
import { Badge, type BadgeProps } from '@/shared/components/ui/badge'
import { CONTRACT_STATUS, type ContractStatus } from '@/types/enums'

const VARIANT: Record<ContractStatus, BadgeProps['variant']> = {
  [CONTRACT_STATUS.DRAFT]: 'muted',
  [CONTRACT_STATUS.SIGNED]: 'success',
  [CONTRACT_STATUS.CANCELLED]: 'destructive',
}

export function ContractStatusBadge({ status }: { status: ContractStatus }) {
  const { t } = useTranslation('contracts')
  return <Badge variant={VARIANT[status]}>{t(`status.${status}`)}</Badge>
}
