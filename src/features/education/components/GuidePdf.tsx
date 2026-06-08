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
import { toPersianDigits } from '@/shared/utils/persian'

// Persian-capable font so the guide shapes RTL text correctly (same source as
// the contract PDF). Registered once at module load.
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

interface GuideLabels {
  rtl: boolean
  appName: string
  docTitle: string
  roleTitle: string
  intro: string
  stepLabel: string
  steps: string[]
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Vazirmatn',
    fontSize: 11,
    padding: 40,
    color: '#1f2937',
    lineHeight: 1.6,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: '#3b82f6',
    paddingBottom: 8,
    marginBottom: 16,
  },
  appName: { fontSize: 16, fontWeight: 'bold', color: '#3b82f6' },
  docTitle: { fontSize: 12, marginTop: 4 },
  roleTitle: { fontSize: 13, fontWeight: 'bold', marginBottom: 8 },
  intro: { marginBottom: 16, color: '#374151' },
  step: { flexDirection: 'row-reverse', marginBottom: 10 },
  stepBadge: {
    fontWeight: 'bold',
    color: '#3b82f6',
    minWidth: 56,
  },
  stepText: { flex: 1 },
})

function GuideDocument({ labels }: { labels: GuideLabels }) {
  const align = labels.rtl ? ('right' as const) : ('left' as const)
  const stepNumber = (i: number) =>
    labels.rtl ? toPersianDigits(i + 1) : String(i + 1)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View
          style={[
            styles.header,
            { alignItems: labels.rtl ? 'flex-end' : 'flex-start' },
          ]}
        >
          <Text style={styles.appName}>{labels.appName}</Text>
          <Text style={styles.docTitle}>{labels.docTitle}</Text>
        </View>

        <Text style={[styles.roleTitle, { textAlign: align }]}>
          {labels.roleTitle}
        </Text>
        <Text style={[styles.intro, { textAlign: align }]}>{labels.intro}</Text>

        {labels.steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <Text style={[styles.stepBadge, { textAlign: align }]}>
              {labels.stepLabel} {stepNumber(i)}
            </Text>
            <Text style={[styles.stepText, { textAlign: align }]}>{step}</Text>
          </View>
        ))}
      </Page>
    </Document>
  )
}

interface GuidePdfButtonProps {
  roleKey: 'agent' | 'senior' | 'admin' | 'legal'
}

/** "Download PDF guide" button — renders the viewer's role-specific guide
 *  client-side via @react-pdf/renderer and offers it as a download. */
export function GuidePdfButton({ roleKey }: GuidePdfButtonProps) {
  const { t, i18n } = useTranslation(['education', 'common'])
  const rtl = i18n.language === 'fa'

  const labels: GuideLabels = {
    rtl,
    appName: t('app.name', { ns: 'common' }),
    docTitle: t('pdf.docTitle'),
    roleTitle: t(`roleTitle.${roleKey}`),
    intro: t(`intro.${roleKey}`),
    stepLabel: t('pdf.stepLabel'),
    steps: t(`steps.${roleKey}`, { returnObjects: true }) as unknown as string[],
  }

  const fileName = `guide-${roleKey}-${i18n.language}.pdf`

  return (
    <PDFDownloadLink
      document={<GuideDocument labels={labels} />}
      fileName={fileName}
    >
      {({ loading }) => (
        <Button type="button" disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {t('pdf.download')}
        </Button>
      )}
    </PDFDownloadLink>
  )
}

export default GuidePdfButton
