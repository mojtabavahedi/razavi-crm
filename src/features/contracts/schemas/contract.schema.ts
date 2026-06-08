import { z } from 'zod'
import type { TFunction } from 'i18next'
import {
  CONTRACT_STATUS,
  TRANSACTION_TYPE,
  type ContractStatus,
  type TransactionType,
} from '@/types/enums'
import { isValidNationalId, toLatinDigits } from '@/shared/utils/persian'

const transactionTypes = Object.values(TRANSACTION_TYPE) as [
  TransactionType,
  ...TransactionType[],
]
const contractStatuses = Object.values(CONTRACT_STATUS) as [
  ContractStatus,
  ...ContractStatus[],
]

/** Options for the contract schema factory. */
export interface ContractSchemaOptions {
  /** Sales-funnel (قیف فروش) form: additionally requires a توضیحات note. The
   *  core data (property, both parties incl. national ID, and the full financial
   *  picture) is ALWAYS required — a contract is never filed incomplete, even as
   *  a پیش‌نویس / draft. */
  strict?: boolean
}

/** Localized contract schema. Pass a `common`-namespace `t` so validation
 *  messages follow the active language (same factory pattern as
 *  `createPropertySchema`). Every contract must be fully completed before it can
 *  be saved (no empty property/party/amount fields, even in draft); `strict`
 *  (the sales-funnel form) additionally requires a note. */
export function createContractSchema(
  t: TFunction<'common'>,
  { strict = false }: ContractSchemaOptions = {},
) {
  const required = { message: t('validation.required') }
  const positive = { message: t('validation.positive') }
  // Blank inputs are normalized to `undefined` at the register layer
  // (`numberField` in the form), so these optionals never see an empty string.
  const amount = z.coerce.number(positive).nonnegative(positive).optional()

  // National ID — always required and validated (standard 10-digit Iranian code
  // with the official check digit); Persian digits are normalized first. A
  // contract must never reach draft with a missing party identity.
  const nationalId = z
    .string()
    .min(1, required)
    .transform((v) => toLatinDigits(String(v)).trim())
    .refine((v) => v !== '', required)
    .refine((v) => isValidNationalId(v), {
      message: t('validation.nationalId'),
    })

  const party = z.object({
    name: z.string().min(3, { message: t('validation.minLength', { count: 3 }) }),
    nationalId,
    phone: z
      .string()
      .min(1, required)
      .regex(/^0?9\d{9}$/, { message: t('validation.phone') }),
  })

  return z
    .object({
      // `number` is auto-generated sequentially by the service, not entered.
      type: z.enum(transactionTypes, required),
      status: z.enum(contractStatuses),
      propertyId: z.string().min(1, required),
      seller: party,
      buyer: party,
      agentId: z.string().min(1, required),
      price: amount,
      deposit: amount,
      rent: amount,
      // Stored as fractions (0–1); the form exposes them as percent inputs.
      commissionRate: z.coerce.number().min(0).max(1),
      agentSharePercent: z.coerce.number().min(0).max(1),
      signedAt: z.string().min(1, required),
      // Required in strict mode (sales funnel), optional otherwise.
      note: strict
        ? z.string().min(1, required)
        : z.string().optional(),
    })
    .superRefine((val, ctx) => {
      if (val.type === TRANSACTION_TYPE.SALE) {
        if (!val.price || val.price <= 0) {
          ctx.addIssue({
            path: ['price'],
            code: z.ZodIssueCode.custom,
            message: t('validation.positive'),
          })
        }
      } else {
        // Rent-like deals always need a deposit.
        if (!val.deposit || val.deposit <= 0) {
          ctx.addIssue({
            path: ['deposit'],
            code: z.ZodIssueCode.custom,
            message: t('validation.positive'),
          })
        }
        // A plain rent deal also needs a monthly rent; full mortgage (رهن کامل)
        // has no monthly rent — the whole consideration is the deposit.
        if (
          val.type === TRANSACTION_TYPE.RENT &&
          (!val.rent || val.rent <= 0)
        ) {
          ctx.addIssue({
            path: ['rent'],
            code: z.ZodIssueCode.custom,
            message: t('validation.positive'),
          })
        }
      }
    })
}

export type ContractFormValues = z.input<ReturnType<typeof createContractSchema>>
export type ContractPayload = z.output<ReturnType<typeof createContractSchema>>
