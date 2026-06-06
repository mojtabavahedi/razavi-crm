import { toPersianDigits } from './persian'

/** Format a number with locale-aware grouping. In `fa` it also converts
 *  the digits to Persian glyphs. */
export function formatNumber(value: number, lang = 'fa'): string {
  const formatted = new Intl.NumberFormat(
    lang === 'fa' ? 'fa-IR' : 'en-US',
  ).format(value)
  return formatted
}

/** Format a price in Toman / currency-less grouped number. */
export function formatPrice(value: number, lang = 'fa'): string {
  const grouped = new Intl.NumberFormat('en-US').format(value)
  return lang === 'fa' ? toPersianDigits(grouped) : grouped
}

/** Format a price as a human-readable currency amount with a magnitude unit,
 *  e.g. `۳ میلیارد تومان` / `3 billion Toman`. Falls back to a grouped number
 *  with the currency suffix for amounts below one million. */
export function formatPriceUnit(value: number, lang = 'fa'): string {
  const fa = lang === 'fa'
  const toman = fa ? 'تومان' : 'Toman'

  let n = value
  let unit = ''
  if (Math.abs(value) >= 1_000_000_000) {
    n = value / 1_000_000_000
    unit = fa ? 'میلیارد' : 'billion'
  } else if (Math.abs(value) >= 1_000_000) {
    n = value / 1_000_000
    unit = fa ? 'میلیون' : 'million'
  }

  const num = new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(n)

  return unit ? `${num} ${unit} ${toman}` : `${num} ${toman}`
}
