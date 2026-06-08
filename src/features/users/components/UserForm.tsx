import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Select } from '@/shared/components/ui/select'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import { ROLE, USER_STATUS, type Role } from '@/types/enums'
import { toLatinDigits } from '@/shared/utils/persian'
import { formatPriceUnit } from '@/shared/utils/formatters'
import {
  createUserSchema,
  type UserFormValues,
  type UserPayload,
} from '../schemas/user.schema'
import { useUserMutation } from '../hooks/useUserMutation'
import type { ManagedUser } from '../types/user.types'

interface UserFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When provided, the form edits this user; otherwise it creates. */
  user?: ManagedUser
  /** Restrict the role select to a single role (senior can only add agents). */
  lockedRole?: Role
  /** managerId assigned to newly created users (the senior's own id). */
  managerId?: string
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function UserForm({
  open,
  onOpenChange,
  user,
  lockedRole,
  managerId,
}: UserFormProps) {
  const { t, i18n } = useTranslation('users')
  const { t: tCommon } = useTranslation('common')
  const { create, update } = useUserMutation()
  const isEdit = Boolean(user)
  // A senior can only assign the "agent" role; admins choose from all roles.
  const roleOptions = lockedRole ? [lockedRole] : Object.values(ROLE)

  const schema = useMemo(() => createUserSchema(tCommon), [tCommon])

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<UserFormValues, unknown, UserPayload>({
    resolver: zodResolver(schema),
    defaultValues: user
      ? {
          fullName: user.fullName,
          email: user.email,
          phone: user.phone ?? '',
          role: user.role,
          status: user.status,
          maxFileValue: user.maxFileValue,
        }
      : { role: lockedRole ?? ROLE.AGENT, status: USER_STATUS.ACTIVE },
  })

  // The visibility cap (سقف ارزش فایل) only applies to a regular advisor.
  const selectedRole = watch('role')
  const numberField = {
    setValueAs: (v: unknown) =>
      v === '' || v == null ? undefined : Number(toLatinDigits(String(v))),
  }
  // Live "۳ میلیارد تومان" hint under the cap field — works for Persian and
  // English digits alike (#18).
  const capHint = (raw: unknown): string => {
    const n = Number(toLatinDigits(String(raw ?? '')))
    return Number.isFinite(n) && n > 0 ? formatPriceUnit(n, i18n.language) : ''
  }
  const capValue = watch('maxFileValue')

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (isEdit && user) {
        await update.mutateAsync({ id: user.id, payload: values })
      } else {
        await create.mutateAsync({ payload: values, managerId })
      }
      onOpenChange(false)
    } catch {
      // Error toast is raised by the mutation; keep the dialog open to retry.
    }
  })

  const pending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('form.editTitle') : t('form.createTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('fields.fullName')} error={errors.fullName?.message}>
            <Input {...register('fullName')} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('fields.email')} error={errors.email?.message}>
              <Input type="email" dir="ltr" className="text-start" {...register('email')} />
            </Field>

            <Field label={t('fields.phone')} error={errors.phone?.message}>
              <Input
                type="tel"
                inputMode="tel"
                dir="ltr"
                className="text-start"
                {...register('phone', {
                  setValueAs: (v) => toLatinDigits(String(v ?? '')).trim(),
                })}
              />
            </Field>

            <Field label={t('fields.role')} error={errors.role?.message}>
              <Select {...register('role')} disabled={Boolean(lockedRole)}>
                {!lockedRole && <option value="">—</option>}
                {roleOptions.map((r) => (
                  <option key={r} value={r}>
                    {t(`roles.${r}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={t('fields.status')} error={errors.status?.message}>
              <Select {...register('status')}>
                {Object.values(USER_STATUS).map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {selectedRole === ROLE.AGENT && (
            <Field
              label={t('fields.maxFileValue')}
              error={errors.maxFileValue?.message}
            >
              <Input
                inputMode="numeric"
                {...register('maxFileValue', numberField)}
              />
              {capHint(capValue) && (
                <p className="text-xs font-medium text-muted-foreground">
                  {capHint(capValue)}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {t('fields.maxFileValueHint')}
              </p>
            </Field>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('actions.cancel', { ns: 'common' })}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? t('form.submitEdit') : t('form.submitCreate')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
