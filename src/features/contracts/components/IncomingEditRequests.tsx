import { useTranslation } from 'react-i18next'
import { Pencil, Check, Inbox } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useAuth } from '@/shared/hooks/useAuth'
import { ROLE } from '@/types/enums'
import { useEditRequests } from '../hooks/useEditRequests'
import { useEditRequestMutation } from '../hooks/useEditRequestMutation'

interface IncomingEditRequestsProps {
  /** Open the matching contract's edit form (if it's in the current list). */
  onEditContract: (contractId: string) => void
}

/** Panel listing open edit-request tickets addressed to the current user
 *  (senior advisors and the system manager). */
export function IncomingEditRequests({
  onEditContract,
}: IncomingEditRequestsProps) {
  const { t } = useTranslation(['contracts', 'users'])
  const { formatDate } = useDateFormat()
  const { user } = useAuth()
  const { data: requests = [] } = useEditRequests()
  const { resolve } = useEditRequestMutation()

  // Only recipients (senior/admin) see the incoming queue.
  const isRecipient = user?.role === ROLE.SENIOR || user?.role === ROLE.ADMIN
  const open = requests.filter((r) => r.status === 'open')
  if (!isRecipient || open.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Inbox className="h-4 w-4 text-primary" />
          {t('editRequest.incomingTitle')}
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
            {open.length}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {open.map((r) => (
          <div
            key={r.id}
            className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {r.contractNumber} · {r.requesterName}
                <span className="text-muted-foreground">
                  {' '}
                  ({t(`roles.${r.requesterRole}`, { ns: 'users' })})
                </span>
              </p>
              <p className="text-sm text-muted-foreground">{r.details}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(r.createdAt, { month: 'short', day: 'numeric' })}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEditContract(r.contractId)}
              >
                <Pencil className="h-4 w-4" />
                {t('actions.edit', { ns: 'common' })}
              </Button>
              <Button
                size="sm"
                disabled={resolve.isPending}
                onClick={() => resolve.mutate(r.id)}
              >
                <Check className="h-4 w-4" />
                {t('editRequest.resolve')}
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
