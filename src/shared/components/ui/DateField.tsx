import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { toPersianDigits } from '@/shared/utils/persian'
import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  jalaliMonthLength,
  toGregorian,
  toJalali,
} from '@/shared/utils/jalali'
import { Input } from './input'

export interface DateFieldProps {
  /** Gregorian ISO date (`yyyy-mm-dd`). Empty string when unset. */
  value?: string
  onChange: (iso: string) => void
  /** Inclusive bounds as ISO `yyyy-mm-dd`. */
  min?: string
  max?: string
  className?: string
  invalid?: boolean
  id?: string
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function isoToParts(
  iso?: string,
): { gy: number; gm: number; gd: number } | null {
  if (!iso) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return null
  return { gy: Number(m[1]), gm: Number(m[2]), gd: Number(m[3]) }
}

function partsToIso(gy: number, gm: number, gd: number): string {
  return `${gy}-${pad(gm)}-${pad(gd)}`
}

/** Locale-aware date input. In English it uses the native `<input type="date">`
 *  (already correctly localized by the browser). In Persian it renders a custom
 *  Jalali (Shamsi) calendar — the native control shows a Gregorian English
 *  picker on Safari/iOS regardless of language, so the app provides its own. The
 *  value is always stored as a Gregorian ISO date for backend/schema parity. */
export function DateField(props: DateFieldProps) {
  const { i18n } = useTranslation('common')
  if (i18n.language !== 'fa') {
    const { value, onChange, min, max, className, invalid, id } = props
    return (
      <Input
        id={id}
        type="date"
        dir="ltr"
        value={value ?? ''}
        min={min}
        max={max}
        className={cn(invalid && 'border-destructive', className)}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }
  return <JalaliPicker {...props} />
}

function JalaliPicker({
  value,
  onChange,
  min,
  max,
  className,
  invalid,
  id,
}: DateFieldProps) {
  const { t } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = isoToParts(value)
  const selectedJ = selected
    ? toJalali(selected.gy, selected.gm, selected.gd)
    : null

  const todayJ = useMemo(() => {
    const n = new Date()
    return toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate())
  }, [])

  const [view, setView] = useState(() => ({
    jy: selectedJ?.jy ?? todayJ.jy,
    jm: selectedJ?.jm ?? todayJ.jm,
  }))

  // Jump the calendar to the selected month each time the popover opens.
  useEffect(() => {
    if (open && selectedJ) setView({ jy: selectedJ.jy, jm: selectedJ.jm })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const monthLength = jalaliMonthLength(view.jy, view.jm)
  const first = toGregorian(view.jy, view.jm, 1)
  // Persian week starts on Saturday: map JS getDay (0=Sun..6=Sat) so Sat → 0.
  const firstWeekday =
    (new Date(first.gy, first.gm - 1, first.gd).getDay() + 1) % 7

  const cells: (number | null)[] = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let d = 1; d <= monthLength; d += 1) cells.push(d)

  const prevMonth = () =>
    setView((v) => (v.jm === 1 ? { jy: v.jy - 1, jm: 12 } : { jy: v.jy, jm: v.jm - 1 }))
  const nextMonth = () =>
    setView((v) => (v.jm === 12 ? { jy: v.jy + 1, jm: 1 } : { jy: v.jy, jm: v.jm + 1 }))

  const isoForDay = (d: number) => {
    const g = toGregorian(view.jy, view.jm, d)
    return partsToIso(g.gy, g.gm, g.gd)
  }

  const isDisabled = (d: number) => {
    const iso = isoForDay(d)
    if (min && iso < min) return true
    if (max && iso > max) return true
    return false
  }

  const pick = (d: number) => {
    onChange(isoForDay(d))
    setOpen(false)
  }

  const pickToday = () => {
    const g = toGregorian(todayJ.jy, todayJ.jm, todayJ.jd)
    const iso = partsToIso(g.gy, g.gm, g.gd)
    if ((min && iso < min) || (max && iso > max)) return
    onChange(iso)
    setView({ jy: todayJ.jy, jm: todayJ.jm })
    setOpen(false)
  }

  const display = selectedJ
    ? toPersianDigits(`${selectedJ.jy}/${pad(selectedJ.jm)}/${pad(selectedJ.jd)}`)
    : ''

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        id={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-sm text-start ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          invalid && 'border-destructive',
          className,
        )}
      >
        <span className={cn('truncate', !display && 'text-muted-foreground')}>
          {display || '—'}
        </span>
        <Calendar className="ms-2 h-4 w-4 shrink-0 opacity-50" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-[17.5rem] rounded-md border bg-popover p-3 shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              aria-label={t('date.prevMonth')}
              className="rounded-md p-1 hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium">
              {JALALI_MONTHS[view.jm - 1]} {toPersianDigits(view.jy)}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label={t('date.nextMonth')}
              className="rounded-md p-1 hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {JALALI_WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((d, i) =>
              d === null ? (
                <span key={`b-${i}`} />
              ) : (
                <button
                  key={d}
                  type="button"
                  disabled={isDisabled(d)}
                  onClick={() => pick(d)}
                  className={cn(
                    'flex h-8 items-center justify-center rounded-md text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent',
                    selectedJ &&
                      selectedJ.jy === view.jy &&
                      selectedJ.jm === view.jm &&
                      selectedJ.jd === d &&
                      'bg-primary text-primary-foreground hover:bg-primary',
                    todayJ.jy === view.jy &&
                      todayJ.jm === view.jm &&
                      todayJ.jd === d &&
                      !(
                        selectedJ &&
                        selectedJ.jy === view.jy &&
                        selectedJ.jm === view.jm &&
                        selectedJ.jd === d
                      ) &&
                      'border border-primary text-primary',
                  )}
                >
                  {toPersianDigits(d)}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            onClick={pickToday}
            className="mt-2 w-full rounded-md border py-1.5 text-xs font-medium hover:bg-accent"
          >
            {t('date.today')}
          </button>
        </div>
      )}
    </div>
  )
}
