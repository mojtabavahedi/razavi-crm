/** One titled table inside the workbook. */
export interface ExcelSection {
  title: string
  headers: string[]
  rows: (string | number)[][]
}

/** Quote a cell when it contains a comma, quote or newline (RFC 4180). */
function escapeCell(value: string | number): string {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/** Build a detailed, multi-section report file and trigger a download.
 *
 *  Emits a UTF-8 (BOM-prefixed) CSV — the same format as the per-table exports,
 *  so it opens cleanly in Excel, Google Sheets and LibreOffice (the earlier
 *  HTML-based `.xls` tripped Excel's "format and extension don't match" guard).
 *  The many stacked sections (KPIs, monthly trend, advisor performance,
 *  settlement, per-type / per-region breakdowns) are what make it «مفصل». */
export function exportExcel(
  filename: string,
  sheetTitle: string,
  sections: ExcelSection[],
): void {
  const lines: string[] = [escapeCell(sheetTitle), '']

  for (const section of sections) {
    lines.push(escapeCell(section.title))
    lines.push(section.headers.map(escapeCell).join(','))
    for (const row of section.rows) {
      lines.push(row.map(escapeCell).join(','))
    }
    lines.push('') // blank separator between sections
  }

  // CRLF line endings — most compatible with Excel on Windows.
  const csv = `﻿${lines.join('\r\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
