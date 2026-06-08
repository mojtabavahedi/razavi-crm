import { useTranslation } from 'react-i18next'
import { Check, X, Inbox } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Button } from '@/shared/components/ui/button'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { useAuth } from '@/shared/hooks/useAuth'
import { canDecideAssignment } from '@/services/assignmentRequests.service'
import { useAssignmentRequests } from '../hooks/useAssignmentRequests'
import { useAssignmentRequestMutation } from '../hooks/useAssignmentRequestMutation'

/** Panel listing open assignment-request tickets addressed to the current user
 *  (senior advisors and full-access roles). Approving allocates the file. */
export function IncomingAssignmentRequests() {
  const { t } = useTranslation(['properties', 'users'])
  const { formatDate } = useDateFormat()
  const { user } = useAuth()
  const { data: requests = [] } = useAssignmentRequests()
  const { decide } = useAssignmentRequestMutation()

  const open = requests.filter(
    (r) => r.status === 'open' && canDecideAssignment(r, user),
  )
  if (open.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Inbox className="h-4 w-4 text-primary" />
          {t('assignRequest.incomingTitle')}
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
                {r.propertyCode} · {r.requesterName}
                <span className="text-muted-foreground">
                  {' '}
                  ({t(`roles.${r.requesterRole}`, { ns: 'users' })})
                </span>
              </p>
              <p className="text-sm text-muted-foreground">{r.propertyTitle}</p>
              {r.note && (
                <p className="text-sm text-muted-foreground">{r.note}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {formatDate(r.createdAt, { month: 'short', day: 'numeric' })}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={decide.isPending}
                onClick={() => decide.mutate({ id: r.id, action: 'reject' })}
              >
                <X className="h-4 w-4" />
                {t('assignRequest.reject')}
              </Button>
              <Button
                size="sm"
                disabled={decide.isPending}
                onClick={() => decide.mutate({ id: r.id, action: 'approve' })}
              >
                <Check className="h-4 w-4" />
                {t('assignRequest.approve')}
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
