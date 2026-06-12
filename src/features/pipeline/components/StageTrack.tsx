import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/utils/cn'
import { toPersianDigits } from '@/shared/utils/persian'
import { stageProgress, type PipelineStage } from '@/types/enums'
import { BOARD_STAGES } from '../boardStages'

interface StageTrackProps {
  /** The customer's current funnel stage. */
  stage: PipelineStage
}

/** A compact horizontal funnel indicator for a single customer: one segment per
 *  board stage, filled up to (and including) the current stage, with the active
 *  stage label and progress percent. Replaces the crowded multi-card Kanban —
 *  each customer reads as a single tidy row even when many pursue one file. */
export function StageTrack({ stage }: StageTrackProps) {
  const { t, i18n } = useTranslation('pipeline')
  const currentIndex = BOARD_STAGES.indexOf(stage)
  const progress = stageProgress(stage)
  const progressLabel =
    i18n.language === 'fa' ? `${toPersianDigits(progress)}٪` : `${progress}%`

  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground/80">
          {t(`stages.${stage}`)}
        </span>
        <span className="text-xs text-muted-foreground">{progressLabel}</span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {BOARD_STAGES.map((s, idx) => (
          <span
            key={s}
            title={t(`stages.${s}`)}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              idx <= currentIndex ? 'bg-primary' : 'bg-muted',
            )}
          />
        ))}
      </div>
    </div>
  )
}
