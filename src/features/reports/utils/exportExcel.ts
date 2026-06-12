/** One titled table inside the workbook. */
export interface ExcelSection {
  title: string
  headers: string[]
  rows: (string | number)[][]
}

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** Build a detailed, multi-section Excel workbook and trigger a download.
 *
 *  Excel opens an HTML document that contains `<table>`s, so we emit one styled
 *  table per section stacked on a single sheet (KPIs, monthly trend, advisor
 *  performance, settlement, per-type / per-region breakdowns…). A UTF-8 BOM +
 *  `dir="rtl"` keep Persian text and right-to-left layout intact. The richer,
 *  many-table output is what makes the export «اکسل مفصل‌تر» (requirement #3). */
export function exportExcel(
  filename: string,
  sheetTitle: string,
  sections: ExcelSection[],
): void {
  const style =
    '<style>' +
    'table{border-collapse:collapse;margin-bottom:18px;font-family:Tahoma,Arial,sans-serif;}' +
    'td,th{border:1px solid #b0b0b0;padding:6px 10px;font-size:12px;text-align:right;}' +
    'th{background:#1f6feb;color:#fff;font-weight:bold;}' +
    '.section-title{background:#0d2440;color:#fff;font-size:14px;font-weight:bold;text-align:right;}' +
    '.doc-title{font-size:18px;font-weight:bold;margin-bottom:12px;}' +
    '</style>'

  const tables = sections
    .map((s) => {
      const span = Math.max(s.headers.length, 1)
      const titleRow = `<tr><td class="section-title" colspan="${span}">${escapeHtml(
        s.title,
      )}</td></tr>`
      const headerRow = `<tr>${s.headers
        .map((h) => `<th>${escapeHtml(h)}</th>`)
        .join('')}</tr>`
      const bodyRows = s.rows
        .map(
          (r) =>
            `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`,
        )
        .join('')
      return `<table>${titleRow}${headerRow}${bodyRows}</table>`
    })
    .join('')

  const html =
    `<html dir="rtl"><head><meta charset="utf-8">${style}</head>` +
    `<body dir="rtl"><div class="doc-title">${escapeHtml(sheetTitle)}</div>${tables}</body></html>`

  const blob = new Blob([`﻿${html}`], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.xls') ? filename : `${filename}.xls`
  link.click()
  URL.revokeObjectURL(url)
}
