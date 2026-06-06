import { useTranslation } from 'react-i18next'
import { Badge, type BadgeProps } from '@/shared/components/ui/badge'
import { PIPELINE_STAGE, type PipelineStage } from '@/types/enums'

const stageVariant: Record<PipelineStage, BadgeProps['variant']> = {
  [PIPELINE_STAGE.CONTACT]: 'muted',
  [PIPELINE_STAGE.VISIT]: 'warning',
  [PIPELINE_STAGE.NEGOTIATE]: 'default',
  [PIPELINE_STAGE.CONTRACT]: 'success',
}

/** Pipeline-stage badge with a consistent colour per stage. */
export function StageBadge({ stage }: { stage: PipelineStage }) {
  const { t } = useTranslation('customers')
  return <Badge variant={stageVariant[stage]}>{t(`stages.${stage}`)}</Badge>
}
