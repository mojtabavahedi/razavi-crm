import { z } from 'zod'
import type { TFunction } from 'i18next'
import { INTERACTION_TYPE, type InteractionType } from '@/types/enums'

const types = Object.values(INTERACTION_TYPE) as [
  InteractionType,
  ...InteractionType[],
]

/** Localized schema for logging a call / visit / note on a customer. */
export function createInteractionSchema(t: TFunction<'common'>) {
  return z.object({
    type: z.enum(types),
    body: z
      .string()
      .min(3, { message: t('validation.minLength', { count: 3 }) }),
    // Only meaningful for a visit; an empty string means "no property".
    propertyId: z.string().optional(),
  })
}

export type InteractionFormValues = z.input<
  ReturnType<typeof createInteractionSchema>
>
export type InteractionPayload = z.output<
  ReturnType<typeof createInteractionSchema>
>
