/** A column definition for CSV export: how to label and extract each field. */
export interface CsvColumn<T> {
  label: string
  value: (row: T) => string | number
}

function escapeCell(value: string | number): string {
  const str = String(value)
  // Quote cells containing a comma, quote, or newline (RFC 4180).
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/** Build a CSV string and trigger a client-side download. A UTF-8 BOM is
 *  prepended so Excel renders Persian text correctly. */
export function exportCsv<T>(
  filename: string,
  columns: CsvColumn<T>[],
  rows: T[],
): void {
  const header = columns.map((c) => escapeCell(c.label)).join(',')
  const body = rows
    .map((row) => columns.map((c) => escapeCell(c.value(row))).join(','))
    .join('\n')
  const csv = `﻿${header}\n${body}`

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
