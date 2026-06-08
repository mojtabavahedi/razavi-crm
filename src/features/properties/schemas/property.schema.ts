import { z } from 'zod'
import type { TFunction } from 'i18next'
import {
  DOCUMENT_STATUS,
  LISTING_STATUS,
  PROPERTY_TYPE,
  TRANSACTION_TYPE,
  type DocumentStatus,
  type ListingStatus,
  type PropertyType,
  type TransactionType,
} from '@/types/enums'

const propertyTypes = Object.values(PROPERTY_TYPE) as [
  PropertyType,
  ...PropertyType[],
]
const documentStatuses = Object.values(DOCUMENT_STATUS) as [
  DocumentStatus,
  ...DocumentStatus[],
]
const transactionTypes = Object.values(TRANSACTION_TYPE) as [
  TransactionType,
  ...TransactionType[],
]
const listingStatuses = Object.values(LISTING_STATUS) as [
  ListingStatus,
  ...ListingStatus[],
]

/** Localized property schema. Pass a `common`-namespace `t` so validation
 *  messages follow the active language. */
export function createPropertySchema(t: TFunction<'common'>) {
  const required = { message: t('validation.required') }
  const positive = { message: t('validation.positive') }

  /** Optional non-negative currency amount. Fields not shown for the selected
   *  transaction type stay `undefined`; the sale-vs-rent requirements are
   *  enforced in superRefine. */
  const amount = z.coerce.number(positive).nonnegative(positive).optional()

  return z
    .object({
      title: z
        .string()
        .min(3, { message: t('validation.minLength', { count: 3 }) }),
      description: z.string().optional(),
      /** Cover photo — a data URL (uploaded file) or an external image URL. */
      imageUrl: z.string().optional(),
      /** Owner (مالک) contact — optional; revealed only after allocation. */
      ownerName: z.string().optional(),
      ownerPhone: z.string().optional(),
      price: amount,
      deposit: amount,
      rent: amount,
      area: z.coerce.number(positive).positive(positive),
      rooms: z.coerce.number().int().min(0),
      propertyType: z.enum(propertyTypes, required),
      documentStatus: z.enum(documentStatuses, required),
      transactionType: z.enum(transactionTypes, required),
      status: z.enum(listingStatuses),
      region: z.string().min(1, required),
      address: z
        .string()
        .min(3, { message: t('validation.minLength', { count: 3 }) }),
      location: z.object({ lat: z.number(), lng: z.number() }).optional(),
    })
    .superRefine((val, ctx) => {
      if (val.transactionType === TRANSACTION_TYPE.SALE) {
        if (!val.price || val.price <= 0) {
          ctx.addIssue({
            path: ['price'],
            code: z.ZodIssueCode.custom,
            message: t('validation.positive'),
          })
        }
      } else if (val.transactionType === TRANSACTION_TYPE.FULL_MORTGAGE) {
        // رهن کامل: the whole consideration is the deposit.
        if (!val.deposit || val.deposit <= 0) {
          ctx.addIssue({
            path: ['deposit'],
            code: z.ZodIssueCode.custom,
            message: t('validation.positive'),
          })
        }
      } else if (val.transactionType === TRANSACTION_TYPE.RENT) {
        const noDeposit = !val.deposit || val.deposit <= 0
        const noRent = !val.rent || val.rent <= 0
        if (noDeposit && noRent) {
          ctx.addIssue({
            path: ['deposit'],
            code: z.ZodIssueCode.custom,
            message: t('validation.required'),
          })
        }
      }
    })
}

export type PropertyFormValues = z.input<ReturnType<typeof createPropertySchema>>
export type PropertyPayload = z.output<ReturnType<typeof createPropertySchema>>
