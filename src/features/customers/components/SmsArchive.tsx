import { useTranslation } from 'react-i18next'
import { Loader2, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { SMS_DIRECTION } from '@/types/enums'
import { useSmsMessages } from '../hooks/useInteractions'

export function SmsArchive({ customerId }: { customerId: string }) {
  const { t } = useTranslation('customers')
  const { formatDateTime } = useDateFormat()
  const { data: messages, isLoading } = useSmsMessages(customerId)

  if (isLoading) {
    return (
      <div className="flex justify-center py-10 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  if (!messages || messages.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
        {t('sms.empty')}
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {messages.map((sms) => {
        const outbound = sms.direction === SMS_DIRECTION.OUTBOUND
        return (
          <li
            key={sms.id}
            className={cn(
              'flex',
              outbound ? 'justify-end' : 'justify-start',
            )}
          >
            <div
              className={cn(
                'max-w-[80%] rounded-lg border p-3 text-sm',
                outbound
                  ? 'bg-primary/10 border-primary/20'
                  : 'bg-muted/60',
              )}
            >
              <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                {outbound ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                )}
                <span>
                  {outbound ? t('sms.outbound') : t('sms.inbound')}
                </span>
                <span aria-hidden>·</span>
                <span>{formatDateTime(sms.createdAt)}</span>
              </div>
              <p className="text-foreground/90">{sms.body}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
