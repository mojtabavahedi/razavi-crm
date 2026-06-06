const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
const LATIN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/** Convert Latin digits in a string to Persian digits. */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)])
}

/** Convert Persian (and Arabic-Indic) digits back to Latin digits. */
export function toLatinDigits(input: string): string {
  let out = input
  PERSIAN_DIGITS.forEach((p, i) => {
    out = out.replace(new RegExp(p, 'g'), LATIN_DIGITS[i])
  })
  // Arabic-Indic range as well.
  return out.replace(/[٠-٩]/g, (d) =>
    String(d.charCodeAt(0) - 0x0660),
  )
}

/** Validate an Iranian national ID (کد ملی): 10 digits with the official
 *  check-digit algorithm. Input may contain Persian/Arabic digits. All-same-
 *  digit codes (e.g. ۰۰۰۰۰۰۰۰۰۰) are rejected. */
export function isValidNationalId(input: string): boolean {
  const code = toLatinDigits(String(input)).trim()
  if (!/^\d{10}$/.test(code)) return false
  // Repeated single digit is structurally valid but never a real code.
  if (/^(\d)\1{9}$/.test(code)) return false
  const check = Number(code[9])
  let sum = 0
  for (let i = 0; i < 9; i += 1) {
    sum += Number(code[i]) * (10 - i)
  }
  const remainder = sum % 11
  return remainder < 2 ? check === remainder : check === 11 - remainder
}
