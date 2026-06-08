import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  PDFDownloadLink,
} from '@react-pdf/renderer'
import { useTranslation } from 'react-i18next'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { TRANSACTION_TYPE } from '@/types/enums'
import { formatPrice } from '@/shared/utils/formatters'
import { computeCommission } from '../utils/commission'
import type { Contract } from '../types/contract.types'

/** Percent label for a 0–1 fraction in the active locale (digits + sign).
 *  Guards against missing/NaN rates so the PDF never fails to render. */
function formatPercent(fraction: number | undefined, lang: string): string {
  const safe = Number.isFinite(fraction) ? (fraction as number) : 0
  const pct = Number((safe * 100).toFixed(2))
  const num = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(pct)
  return lang === 'fa' ? `${num}٪` : `${num}%`
}

/** Format a contract date in the active calendar, tolerating an invalid or
 *  missing value (returns the raw string rather than throwing — `Intl` throws
 *  RangeError on an invalid date, which previously broke the PDF export for
 *  some contracts). */
function formatContractDate(value: string, rtl: boolean): string {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value ?? ''
  return new Intl.DateTimeFormat(rtl ? 'fa-IR' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parsed)
}

// Persian-capable font so the official PDF shapes RTL text correctly. Registered
// once at module load from a CDN (Vazirmatn).
Font.register({
  family: 'Vazirmatn',
  fonts: [
    {
      src: 'https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/ttf/Vazirmatn-Regular.ttf',
      fontWeight: 'normal',
    },
    {
      src: 'https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/ttf/Vazirmatn-Bold.ttf',
      fontWeight: 'bold',
    },
  ],
})

/** Pre-translated labels passed into the document — the PDF renderer runs
 *  outside the React i18n tree, so we resolve strings up front. */
interface PdfLabels {
  rtl: boolean
  lang: string
  appName: string
  docTitle: string
  detailsTitle: string
  number: string
  date: string
  dealType: string
  /** Resolved transaction-type name (فروش / اجاره). */
  dealTypeValue: string
  status: string
  /** Resolved contract-status name (پیش‌نویس / منعقدشده / فسخ‌شده). */
  statusValue: string
  property: string
  /** Label for the property file number (شماره فایل ملک). */
  fileNumber: string
  agent: string
  financialTitle: string
  sellerTitle: string
  buyerTitle: string
  name: string
  nationalId: string
  phone: string
  price: string
  deposit: string
  rent: string
  commissionTitle: string
  commissionRate: string
  agentShareRate: string
  sellerShare: string
  buyerShare: string
  subtotal: string
  vat: string
  total: string
  agentShare: string
  note: string
  toman: string
  signatures: string
  sellerSign: string
  buyerSign: string
  agentSign: string
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Vazirmatn',
    fontSize: 10,
    padding: 36,
    color: '#1f2937',
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: '#3b82f6',
    paddingBottom: 8,
    marginBottom: 16,
  },
  appName: { fontSize: 16, fontWeight: 'bold', color: '#3b82f6' },
  docTitle: { fontSize: 12, marginTop: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  section: { marginBottom: 14 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
    backgroundColor: '#f1f5f9',
    padding: 4,
  },
  // Data rows are reversed (value column on the start side, label column on the
  // end side) per the requested swap of the PDF's left/right columns.
  row: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  label: { color: '#6b7280' },
  value: { fontWeight: 'bold' },
  totalRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  signatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 40,
  },
  signBox: { width: '30%', textAlign: 'center', fontSize: 9, color: '#6b7280' },
  signLine: {
    borderTopWidth: 1,
    borderTopColor: '#9ca3af',
    marginTop: 28,
    paddingTop: 4,
  },
})

function ContractDocument({
  contract,
  labels,
}: {
  contract: Contract
  labels: PdfLabels
}) {
  const isRent = contract.type !== TRANSACTION_TYPE.SALE
  const commission = computeCommission(contract)
  const align = labels.rtl ? ('right' as const) : ('left' as const)
  const money = (n: number) =>
    `${formatPrice(Number.isFinite(n) ? n : 0, labels.rtl ? 'fa' : 'en')} ${labels.toman}`
  const date = formatContractDate(contract.signedAt, labels.rtl)

  const party = (title: string, p: Contract['seller']) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { textAlign: align }]}>{title}</Text>
      <View style={styles.row}>
        <Text style={styles.label}>{labels.name}</Text>
        <Text style={styles.value}>{p.name}</Text>
      </View>
      {p.nationalId ? (
        <View style={styles.row}>
          <Text style={styles.label}>{labels.nationalId}</Text>
          <Text style={styles.value}>{p.nationalId}</Text>
        </View>
      ) : null}
      <View style={styles.row}>
        <Text style={styles.label}>{labels.phone}</Text>
        <Text style={styles.value}>{p.phone}</Text>
      </View>
    </View>
  )

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={[styles.header, { alignItems: labels.rtl ? 'flex-end' : 'flex-start' }]}>
          <Text style={styles.appName}>{labels.appName}</Text>
          <Text style={styles.docTitle}>{labels.docTitle}</Text>
        </View>

        {/* اطلاعات قرارداد — mirrors the form's "Contract Details" section. */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>
            {labels.detailsTitle}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.number}</Text>
            <Text style={styles.value}>{contract.number}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.date}</Text>
            <Text style={styles.value}>{date}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.dealType}</Text>
            <Text style={styles.value}>{labels.dealTypeValue}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.status}</Text>
            <Text style={styles.value}>{labels.statusValue}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.property}</Text>
            <Text style={styles.value}>{contract.propertyTitle}</Text>
          </View>
          {contract.propertyCode ? (
            <View style={styles.row}>
              <Text style={styles.label}>{labels.fileNumber}</Text>
              <Text style={styles.value}>{contract.propertyCode}</Text>
            </View>
          ) : null}
          <View style={styles.row}>
            <Text style={styles.label}>{labels.agent}</Text>
            <Text style={styles.value}>{contract.agentName}</Text>
          </View>
        </View>

        {party(labels.sellerTitle, contract.seller)}
        {party(labels.buyerTitle, contract.buyer)}

        {/* اطلاعات مالی — the deal amounts, exactly as entered in the form. */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>
            {labels.financialTitle}
          </Text>
          {isRent ? (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>{labels.deposit}</Text>
                <Text style={styles.value}>{money(contract.deposit ?? 0)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>{labels.rent}</Text>
                <Text style={styles.value}>{money(contract.rent ?? 0)}</Text>
              </View>
            </>
          ) : (
            <View style={styles.row}>
              <Text style={styles.label}>{labels.price}</Text>
              <Text style={styles.value}>{money(contract.price ?? 0)}</Text>
            </View>
          )}
          <View style={styles.row}>
            <Text style={styles.label}>{labels.commissionRate}</Text>
            <Text style={styles.value}>
              {formatPercent(contract.commissionRate, labels.lang)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.agentShareRate}</Text>
            <Text style={styles.value}>
              {formatPercent(contract.agentSharePercent, labels.lang)}
            </Text>
          </View>
        </View>

        {/* محاسبه پورسانت — same breakdown the form's CommissionSummary shows. */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>
            {labels.commissionTitle}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.sellerShare}</Text>
            <Text style={styles.value}>{money(commission.sellerShare)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.buyerShare}</Text>
            <Text style={styles.value}>{money(commission.buyerShare)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.subtotal}</Text>
            <Text style={styles.value}>{money(commission.subtotal)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.vat}</Text>
            <Text style={styles.value}>{money(commission.vat)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.label}>{labels.total}</Text>
            <Text style={styles.value}>{money(commission.total)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{labels.agentShare}</Text>
            <Text style={styles.value}>{money(commission.agentShare)}</Text>
          </View>
        </View>

        {/* توضیحات — only when a note was entered. */}
        {contract.note ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { textAlign: align }]}>
              {labels.note}
            </Text>
            <Text style={{ textAlign: align, lineHeight: 1.6 }}>
              {contract.note}
            </Text>
          </View>
        ) : null}

        <View style={styles.signatures}>
          <View style={styles.signBox}>
            <Text>{labels.sellerSign}</Text>
            <Text style={styles.signLine}> </Text>
          </View>
          <View style={styles.signBox}>
            <Text>{labels.buyerSign}</Text>
            <Text style={styles.signLine}> </Text>
          </View>
          <View style={styles.signBox}>
            <Text>{labels.agentSign}</Text>
            <Text style={styles.signLine}> </Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}

interface ContractPdfButtonProps {
  contract: Contract
}

/** "Export official PDF" button. Generates the document client-side via
 *  @react-pdf/renderer and offers it as a download. */
export function ContractPdfButton({ contract }: ContractPdfButtonProps) {
  const { t, i18n } = useTranslation(['contracts', 'common', 'properties'])
  const rtl = i18n.language === 'fa'

  const labels: PdfLabels = {
    rtl,
    lang: i18n.language,
    appName: t('app.name', { ns: 'common' }),
    docTitle: t('pdf.docTitle'),
    detailsTitle: t('form.basicSection'),
    number: t('fields.number'),
    date: t('fields.date'),
    dealType: t('fields.type'),
    dealTypeValue: t(`transactionType.${contract.type}`, { ns: 'properties' }),
    status: t('fields.status'),
    statusValue: t(`status.${contract.status}`),
    property: t('fields.property'),
    fileNumber: t('fields.fileNumber'),
    agent: t('fields.agent'),
    financialTitle: t('form.financialSection'),
    sellerTitle: t('parties.seller'),
    buyerTitle: t('parties.buyer'),
    name: t('parties.name'),
    nationalId: t('parties.nationalId'),
    phone: t('parties.phone'),
    price: t('fields.price'),
    deposit: t('fields.deposit'),
    rent: t('fields.rent'),
    commissionRate: t('fields.commissionRate'),
    agentShareRate: t('fields.agentShare'),
    commissionTitle: t('commission.title'),
    sellerShare: t('commission.sellerShare'),
    buyerShare: t('commission.buyerShare'),
    subtotal: t('commission.subtotal'),
    vat: t('commission.vat'),
    total: t('commission.total'),
    agentShare: t('commission.agentShare'),
    note: t('fields.note'),
    toman: t('toman'),
    signatures: t('pdf.signatures'),
    sellerSign: t('pdf.sellerSign'),
    buyerSign: t('pdf.buyerSign'),
    agentSign: t('pdf.agentSign'),
  }

  return (
    <PDFDownloadLink
      document={<ContractDocument contract={contract} labels={labels} />}
      fileName={`contract-${contract.number}.pdf`}
    >
      {({ loading }) => (
        <Button variant="outline" size="sm" type="button" disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {t('pdf.export')}
        </Button>
      )}
    </PDFDownloadLink>
  )
}

export default ContractPdfButton
