import { useTranslation } from 'react-i18next'
import type { User } from '@/types/auth.types'

/** Display name for a user: their real name, or the translated role label as a
 *  fallback (e.g. mock/seed accounts without a name). Reacts to language. */
export function useDisplayName(user: User | null): string {
  const { t } = useTranslation('users')
  if (!user) return ''
  if (user.fullName.trim()) return user.fullName
  return t(`roles.${user.role}`)
}
