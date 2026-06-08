import { z } from 'zod'
import type { TFunction } from 'i18next'
import {
  ROLE,
  USER_STATUS,
  type Role,
  type UserStatus,
} from '@/types/enums'

const roles = Object.values(ROLE) as [Role, ...Role[]]
const statuses = Object.values(USER_STATUS) as [UserStatus, ...UserStatus[]]

/** Localized managed-user schema. Pass a `common`-namespace `t` so validation
 *  messages follow the active language (same factory pattern as the others). */
export function createUserSchema(t: TFunction<'common'>) {
  const required = { message: t('validation.required') }

  return z.object({
    fullName: z
      .string()
      .min(3, { message: t('validation.minLength', { count: 3 }) }),
    email: z.string().email({ message: t('validation.email') }),
    // Standard Iranian mobile: exactly 11 digits, 09xxxxxxxxx.
    phone: z
      .union([
        z.string().regex(/^09\d{9}$/, { message: t('validation.phone') }),
        z.literal(''),
      ])
      .optional(),
    role: z.enum(roles, required),
    status: z.enum(statuses),
    // Visibility cap (سقف ارزش فایل) for a regular advisor; blank → undefined.
    maxFileValue: z.coerce
      .number({ message: t('validation.positive') })
      .nonnegative({ message: t('validation.positive') })
      .optional(),
  })
}

export type UserFormValues = z.input<ReturnType<typeof createUserSchema>>
export type UserPayload = z.output<ReturnType<typeof createUserSchema>>
