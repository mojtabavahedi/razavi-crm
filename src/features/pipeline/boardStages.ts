import { PIPELINE_STAGE, PIPELINE_STAGES, type PipelineStage } from '@/types/enums'

/** Board columns/steps — the full funnel except «درخواست باز», which lives in
 *  the needs-matching system; customers enter the board at «فایل مناسب با مشتری»
 *  once a file is matched to them there (#4). */
export const BOARD_STAGES: PipelineStage[] = PIPELINE_STAGES.filter(
  (s) => s !== PIPELINE_STAGE.REGISTERED,
)

/** The next funnel stage after `stage`, or undefined if it's the last one. */
export function nextStage(stage: PipelineStage): PipelineStage | undefined {
  const idx = PIPELINE_STAGES.indexOf(stage)
  if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return undefined
  return PIPELINE_STAGES[idx + 1]
}
