import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Button } from '@/shared/components/ui/button'
import { useScopedAgents } from '@/features/customers/hooks/useCustomers'
import { usePropertyMutation } from '../hooks/usePropertyMutation'
import type { Property } from '../types/property.types'

interface AssignPropertyDialogProps {
  /** The file to allocate; the dialog is open while this is non-null. */
  property: Property | null
  onOpenChange: (open: boolean) => void
}

/** Allocate a property file (تخصیص فایل) to one or more advisors — or to every
 *  advisor via the «همه» option. The advisor list is already scoped to the
 *  current user: the system manager sees every advisor (senior + agent); a
 *  senior advisor sees their own team. */
export function AssignPropertyDialog({
  property,
  onOpenChange,
}: AssignPropertyDialogProps) {
  const { t } = useTranslation(['properties', 'users', 'common'])
  const { data: agents = [] } = useScopedAgents()
  const { assign } = usePropertyMutation()
  const [agentIds, setAgentIds] = useState<string[]>([])
  const [all, setAll] = useState(false)

  // Senior advisors are those who manage at least one other advisor, so each
  // name can be labelled with its role in the dropdown.
  const seniorIds = useMemo(
    () => new Set(agents.map((a) => a.managerId).filter(Boolean) as string[]),
    [agents],
  )

  const open = property !== null
  // Reset the selection to the file's current allocation whenever it changes.
  const [lastPropertyId, setLastPropertyId] = useState<string | null>(null)
  if (property && property.id !== lastPropertyId) {
    setLastPropertyId(property.id)
    setAll(Boolean(property.assignedToAll))
    setAgentIds(
      property.assignedAgentIds?.length
        ? property.assignedAgentIds
        : property.agentId
          ? [property.agentId]
          : [],
    )
  }

  const toggleAgent = (id: string) => {
    setAgentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const submit = async () => {
    if (!property || (!all && agentIds.length === 0)) return
    try {
      await assign.mutateAsync({ id: property.id, agentIds, all })
      onOpenChange(false)
    } catch {
      // Error toast handled by the mutation; keep the dialog open to retry.
    }
  }

  const canSubmit = all || agentIds.length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('assign.title')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {property && (
            <p className="text-sm text-muted-foreground">
              {property.code} — {property.title}
            </p>
          )}

          <div className="space-y-2">
            <Label>{t('assign.advisor')}</Label>

            <label className="flex items-center gap-2 rounded-md border p-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={all}
                onChange={(e) => setAll(e.target.checked)}
              />
              <span className="font-medium">{t('assign.allOption')}</span>
            </label>

            <div
              className={`max-h-60 space-y-1 overflow-y-auto rounded-md border p-2 ${
                all ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              {agents.map((a) => (
                <label
                  key={a.id}
                  className="flex items-center gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-muted/50"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={agentIds.includes(a.id)}
                    onChange={() => toggleAgent(a.id)}
                  />
                  <span>
                    {a.name} —{' '}
                    {seniorIds.has(a.id)
                      ? t('roles.senior', { ns: 'users' })
                      : t('roles.agent', { ns: 'users' })}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('actions.cancel', { ns: 'common' })}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={!canSubmit || assign.isPending}
          >
            {assign.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('assign.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
