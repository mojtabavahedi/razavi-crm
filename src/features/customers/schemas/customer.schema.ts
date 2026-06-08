import { z } from 'zod'
import type { TFunction } from 'i18next'
import {
  CUSTOMER_SOURCE,
  PIPELINE_STAGE,
  PROPERTY_TYPE,
  TRANSACTION_TYPE,
  type CustomerSource,
  type PipelineStage,
  type PropertyType,
  type TransactionType,
} from '@/types/enums'

const sources = Object.values(CUSTOMER_SOURCE) as [
  CustomerSource,
  ...CustomerSource[],
]
const stages = Object.values(PIPELINE_STAGE) as [PipelineStage, ...PipelineStage[]]
const propertyTypes = Object.values(PROPERTY_TYPE) as [
  PropertyType,
  ...PropertyType[],
]
const transactionTypes = Object.values(TRANSACTION_TYPE) as [
  TransactionType,
  ...TransactionType[],
]

/** Localized customer schema. Pass a `common`-namespace `t` so validation
 *  messages follow the active language (same pattern as `createPropertySchema`). */
export function createCustomerSchema(t: TFunction<'common'>) {
  const required = { message: t('validation.required') }
  const positive = { message: t('validation.positive') }
  // Blank inputs are normalized to `undefined` at the register layer
  // (`numberField` in the form), so these optionals never see an empty string.
  const amount = z.coerce.number(positive).nonnegative(positive).optional()
  const optionalInt = z.coerce.number().int().min(0).optional()

  return z
    .object({
      fullName: z
        .string()
        .min(3, { message: t('validation.minLength', { count: 3 }) }),
      // Iranian mobile: 09xxxxxxxxx (digits only after normalization).
      phone: z
        .string()
        .min(1, required)
        .regex(/^0?9\d{9}$/, { message: t('validation.phone') }),
      email: z
        .union([z.string().email({ message: t('validation.email') }), z.literal('')])
        .optional(),
      source: z.enum(sources, required),
      stage: z.enum(stages),
      // Optional: an advisor's new customer auto-belongs to them; an admin/legal
      // can leave it unassigned (بدون مشاور) for later allocation. Fields are
      // required only up to «مرحله» (requirement #9).
      assignedAgentId: z.string().optional(),
      // Comprehensive history (سابقه جامع) — all optional.
      pastDealsCount: optionalInt,
      referrerName: z.string().optional(),
      residence: z.string().optional(),
      job: z.string().optional(),
      requirement: z.object({
        transactionType: z.enum(transactionTypes).optional(),
        propertyType: z.enum(propertyTypes).optional(),
        regions: z.array(z.string()),
        minRooms: optionalInt,
        minArea: amount,
        maxArea: amount,
        budgetMin: amount,
        budgetMax: amount,
        note: z.string().optional(),
      }),
    })
    .superRefine((val, ctx) => {
      const r = val.requirement
      if (r.minArea != null && r.maxArea != null && r.minArea > r.maxArea) {
        ctx.addIssue({
          path: ['requirement', 'maxArea'],
          code: z.ZodIssueCode.custom,
          message: t('validation.rangeOrder'),
        })
      }
      if (r.budgetMin != null && r.budgetMax != null && r.budgetMin > r.budgetMax) {
        ctx.addIssue({
          path: ['requirement', 'budgetMax'],
          code: z.ZodIssueCode.custom,
          message: t('validation.rangeOrder'),
        })
      }
    })
}

export type CustomerFormValues = z.input<ReturnType<typeof createCustomerSchema>>
export type CustomerPayload = z.output<ReturnType<typeof createCustomerSchema>>
