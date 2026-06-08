import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

/** Locale-aware date formatting. Uses the Persian (Jalali) calendar in `fa`
 *  via Intl, and Gregorian in `en`. */
export function useDateFormat() {
  const { i18n } = useTranslation()
  const locale = i18n.language === 'fa' ? 'fa-IR' : 'en-US'

  const formatDate = useCallback(
    (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => {
      const d = date instanceof Date ? date : new Date(date)
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...options,
      }).format(d)
    },
    [locale],
  )

  const formatDateTime = useCallback(
    (date: Date | string | number) =>
      new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date instanceof Date ? date : new Date(date)),
    [locale],
  )

  /** Like `formatDateTime` but precise to the second — used by the activity log
   *  which records the exact تاریخ، ساعت، دقیقه و ثانیه (requirement #12). */
  const formatDateTimeSeconds = useCallback(
    (date: Date | string | number) =>
      new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(date instanceof Date ? date : new Date(date)),
    [locale],
  )

  return { formatDate, formatDateTime, formatDateTimeSeconds }
}
