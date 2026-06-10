import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { PageHeader } from '@/shared/components/PageHeader'
import { Select } from '@/shared/components/ui/select'
import { Label } from '@/shared/components/ui/label'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { useRoleAccess } from '@/shared/hooks/useRoleAccess'
import { useDataScope } from '@/shared/hooks/useDataScope'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDisplayName } from '@/shared/hooks/useDisplayName'
import { useDateFormat } from '@/shared/hooks/useDateFormat'
import { customersService } from '@/services/customers.service'
import {
  APPROVAL_STATUS,
  INTERACTION_TYPE,
  PIPELINE_STAGE,
  PIPELINE_STAGES,
  ROLE,
  TRANSACTION_TYPE,
  isPendingApproval,
  type PipelineStage,
} from '@/types/enums'
import {
  useCustomers,
  useScopedAgents,
  customerKeys,
} from '@/features/customers/hooks/useCustomers'
import { useCustomerMutation } from '@/features/customers/hooks/useCustomerMutation'
import { dashboardKeys } from '@/features/dashboard/hooks/useDashboardData'
import type { Customer } from '@/features/customers/types/customer.types'
import { useApprovals } from '@/features/approvals/hooks/useApprovals'
import { useApprovalMutation } from '@/features/approvals/hooks/useApprovalMutation'
import { ApprovalDetailDialog } from '@/features/approvals/components/ApprovalDetailDialog'
import type { ContractApproval } from '@/features/approvals/types/approval.types'
import { ContractForm } from '@/features/contracts/components/ContractForm'
import type { ContractFormValues } from '@/features/contracts/schemas/contract.schema'
import type { Contract } from '@/features/contracts/types/contract.types'
import { useProperties } from '@/features/properties/hooks/useProperties'
import type { Property } from '@/features/properties/types/property.types'
import { KanbanColumn } from './components/KanbanColumn'
import { KanbanCard } from './components/KanbanCard'
import { DeleteLeadDialog } from './components/DeleteLeadDialog'
import { VisitDetailsDialog } from './components/VisitDetailsDialog'
import { StageNoteDialog } from './components/StageNoteDialog'

type RoleFilter = '' | typeof ROLE.AGENT | typeof ROLE.SENIOR

/** Board columns — the full funnel except «درخواست باز», which now lives in the
 *  needs-matching system; customers enter the board at «فایل مناسب با مشتری»
 *  once a file is matched to them there (#4). */
const BOARD_STAGES = PIPELINE_STAGES.filter(
  (s) => s !== PIPELINE_STAGE.REGISTERED,
)

export default function PipelinePage() {
  const { t } = useTranslation(['pipeline', 'users'])
  const { hasRole } = useRoleAccess()
  const { agentIds } = useDataScope()
  const { user } = useAuth()
  const viewerName = useDisplayName(user)
  const { formatDate } = useDateFormat()
  const qc = useQueryClient()
  const canFilterByAgent = hasRole(ROLE.SENIOR)

  // Log a stage-move touch-point (visit details / stage note) against the
  // customer, then refresh the lists + dashboard (requirements #11, #12).
  const logInteraction = useMutation({
    mutationFn: (vars: {
      customer: Customer
      type: (typeof INTERACTION_TYPE)[keyof typeof INTERACTION_TYPE]
      body: string
    }) =>
      customersService.addInteraction(vars.customer.id, {
        type: vars.type,
        body: vars.body,
        agentName: vars.customer.assignedAgentName || viewerName,
        propertyId: '',
      }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: customerKeys.all })
      qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
  })

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('')
  const { data, isLoading } = useCustomers({
    perPage: 200,
    agentIds: agentIds ?? undefined,
  })
  const { data: agents = [] } = useScopedAgents()
  // Property bank (all files) to resolve a card's matched file + owner, and to
  // pre-fill the contract form when a deal reaches the قرارداد column (#1, #7).
  const { data: propertyData } = useProperties({ page: 1, perPage: 200 })
  const propertyById = useMemo(() => {
    const map = new Map<string, Property>()
    for (const p of propertyData?.data ?? []) map.set(p.id, p)
    return map
  }, [propertyData])
  const { moveStage } = useCustomerMutation()
  const { create: createApproval } = useApprovalMutation()

  // Senior advisors = those who manage at least one other advisor in scope.
  const seniorIds = useMemo(() => {
    const managed = new Set(agents.map((a) => a.managerId).filter(Boolean))
    return managed as Set<string>
  }, [agents])

  // Approval requests for customers that reached the contract stage — shown as
  // a status badge on the contract-column cards.
  const { data: approvals = [] } = useApprovals({})
  const approvalsByCustomer = useMemo(() => {
    const map = new Map<string, ContractApproval>()
    for (const a of approvals) if (!map.has(a.customerId)) map.set(a.customerId, a)
    return map
  }, [approvals])

  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null)
  const [viewApproval, setViewApproval] = useState<ContractApproval | null>(null)
  // The lead targeted for removal (with a recorded reason).
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  // Draft-contract form opened when a deal reaches the contract stage.
  const [contractFormOpen, setContractFormOpen] = useState(false)
  const [contractPrefill, setContractPrefill] =
    useState<Partial<ContractFormValues>>()
  const [approvalCustomer, setApprovalCustomer] = useState<Customer | null>(null)
  // A pending move into the contract column awaiting the user's confirmation —
  // the move is irreversible (no delete / drag-back), so it must be confirmed.
  const [pendingContract, setPendingContract] = useState<{
    customer: Customer
    prevStage: PipelineStage
  } | null>(null)
  // A move into the «بازدید» column awaiting the required visit date/time form.
  const [visitTarget, setVisitTarget] = useState<Customer | null>(null)
  // A move into any other (non-visit, non-contract) column awaiting an optional
  // stage note before it's committed.
  const [stageNoteTarget, setStageNoteTarget] = useState<{
    customer: Customer
    stage: PipelineStage
  } | null>(null)
  // Stage the contract-stage customer came from, so the card can be sent back
  // if the deal form is dismissed without registering the contract.
  const [contractPrevStage, setContractPrevStage] = useState<PipelineStage | null>(
    null,
  )
  // Set the moment the form successfully creates a contract, so the open-change
  // handler knows the move was confirmed and must not be reverted.
  const contractCreatedRef = useRef(false)

  // Mouse drags start after an 8px move; touch drags require a short press-and-
  // hold (delay) so that a horizontal swipe scrolls the board on mobile instead
  // of grabbing a card. This keeps the funnel horizontally scrollable on phones.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
  )

  const customers = useMemo(() => {
    const all = data?.data ?? []
    if (!roleFilter) return all
    // Filter by the role of the customer's owning advisor.
    return all.filter((c) =>
      roleFilter === ROLE.SENIOR
        ? seniorIds.has(c.assignedAgentId)
        : !seniorIds.has(c.assignedAgentId),
    )
  }, [data, roleFilter, seniorIds])

  const byStage = useMemo(() => {
    const groups = {} as Record<PipelineStage, Customer[]>
    for (const stage of BOARD_STAGES) groups[stage] = []
    for (const c of customers) {
      if (groups[c.stage]) groups[c.stage].push(c)
    }
    // The contract column shows only deals still awaiting approval; once a
    // contract is approved or rejected it drops off the board (it remains in
    // قراردادها). A card with no approval yet stays (it's mid-registration).
    groups[PIPELINE_STAGE.CONTRACT] = groups[PIPELINE_STAGE.CONTRACT].filter(
      (c) => {
        const approval = approvalsByCustomer.get(c.id)
        return !approval || isPendingApproval(approval.status)
      },
    )
    return groups
  }, [customers, approvalsByCustomer])

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCustomer(customers.find((c) => c.id === event.active.id) ?? null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveCustomer(null)
    const { active, over } = event
    if (!over) return
    const customer = customers.find((c) => c.id === active.id)
    if (!customer) return

    const stage = over.id as PipelineStage
    if (customer.stage === stage) return

    // A deal that already reached the contract column is final — it cannot be
    // dragged back to an earlier stage (the contract-column cards are locked,
    // but guard here too in case a drop still fires).
    if (customer.stage === PIPELINE_STAGE.CONTRACT) return

    const STAGE_ORDER = PIPELINE_STAGES.indexOf(stage)
    const CUR_ORDER = PIPELINE_STAGES.indexOf(customer.stage)

    // The funnel only moves forward one step at a time. Backward moves to any
    // earlier (board) stage stay allowed (#3).
    if (STAGE_ORDER > CUR_ORDER + 1) return

    // A customer whose matched file is still only requested (تیکت تخصیص) can't
    // advance past «فایل مناسب» until the senior approves the allocation (#7).
    if (
      customer.matchedPending &&
      customer.stage === PIPELINE_STAGE.MATCHED_FILE &&
      STAGE_ORDER > CUR_ORDER
    ) {
      return
    }

    // Reaching the contract stage is irreversible, so ask the user to confirm
    // before anything moves. The actual move + contract form happen on confirm.
    if (stage === PIPELINE_STAGE.CONTRACT) {
      setPendingContract({ customer, prevStage: customer.stage })
      return
    }

    // Entering the «بازدید» column requires the exact visit date/time first.
    if (stage === PIPELINE_STAGE.VISIT) {
      setVisitTarget(customer)
      return
    }

    // Any other column asks for an optional stage note before committing.
    setStageNoteTarget({ customer, stage })
  }

  // Confirmed move into «بازدید»: record the visit details, then move.
  const confirmVisit = (date: string, time: string) => {
    if (!visitTarget) return
    const customer = visitTarget
    setVisitTarget(null)
    moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.VISIT })
    logInteraction.mutate({
      customer,
      type: INTERACTION_TYPE.VISIT,
      body: t('visitForm.logBody', {
        date: formatDate(date),
        time,
      }),
    })
  }

  // Confirmed move into another column: move + log the (optional) stage note.
  const confirmStageNote = (note: string) => {
    if (!stageNoteTarget) return
    const { customer, stage } = stageNoteTarget
    setStageNoteTarget(null)
    moveStage.mutate({ id: customer.id, stage })
    logInteraction.mutate({
      customer,
      type: INTERACTION_TYPE.NOTE,
      body: t('stageNote.logBody', {
        stage: t(`stages.${stage}`),
        note: note ? `: ${note}` : '',
      }),
    })
  }

  // Confirmed move into the contract column: commit the stage change and open
  // the contract form so the deal can be registered. This applies to everyone,
  // including the system manager — if the form is dismissed without registering
  // the contract, the card returns to its previous column.
  const confirmContractMove = () => {
    if (!pendingContract) return
    const { customer, prevStage } = pendingContract
    setPendingContract(null)

    moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.CONTRACT })

    // A customer that already has an open (non-rejected) approval just settles
    // in the column — no new contract form needed.
    const existing = approvalsByCustomer.get(customer.id)
    if (existing && existing.status !== APPROVAL_STATUS.REJECTED) return

    contractCreatedRef.current = false
    setContractPrevStage(prevStage)
    setApprovalCustomer(customer)

    // Auto-fill the contract from the matched file (مالک + ملک) and the customer
    // (خریدار) — anything left blank (e.g. national IDs) is entered manually (#1).
    const matched = customer.matchedPropertyId
      ? propertyById.get(customer.matchedPropertyId)
      : undefined
    const type =
      matched?.transactionType ??
      customer.requirement.transactionType ??
      TRANSACTION_TYPE.SALE
    setContractPrefill({
      type,
      propertyId: matched?.id,
      buyer: { name: customer.fullName, phone: customer.phone, nationalId: '' },
      seller: matched
        ? {
            name: matched.ownerName ?? '',
            phone: matched.ownerPhone ?? '',
            nationalId: '',
          }
        : undefined,
      agentId: customer.assignedAgentId,
      price: matched?.price,
      deposit: matched?.deposit,
      rent: matched?.rent,
    })
    setContractFormOpen(true)
  }

  const handleContractCreated = (contract: Contract) => {
    contractCreatedRef.current = true
    if (approvalCustomer) {
      createApproval.mutate({
        customer: approvalCustomer,
        contractId: contract.id,
      })
    }
  }

  // Closing the contract form without a successful create sends the card back
  // to the column it was dragged from (requirements: contract data is mandatory).
  const handleContractFormOpenChange = (open: boolean) => {
    setContractFormOpen(open)
    if (open) return
    if (!contractCreatedRef.current && approvalCustomer && contractPrevStage) {
      moveStage.mutate({ id: approvalCustomer.id, stage: contractPrevStage })
    }
    setApprovalCustomer(null)
    setContractPrevStage(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          canFilterByAgent ? (
            <div className="flex items-center gap-2">
              <Label className="whitespace-nowrap text-sm text-muted-foreground">
                {t('filterByAdvisor')}
              </Label>
              <Select
                className="w-48"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              >
                <option value="">{t('allAdvisors')}</option>
                <option value={ROLE.AGENT}>{t('roles.agent', { ns: 'users' })}</option>
                <option value={ROLE.SENIOR}>
                  {t('roles.senior', { ns: 'users' })}
                </option>
              </Select>
            </div>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-2">
            {BOARD_STAGES.map((stage) => (
              <KanbanColumn
                key={stage}
                stage={stage}
                customers={byStage[stage]}
                approvalsByCustomer={
                  stage === PIPELINE_STAGE.CONTRACT
                    ? approvalsByCustomer
                    : undefined
                }
                onViewApproval={setViewApproval}
                propertyById={propertyById}
                onDelete={
                  stage === PIPELINE_STAGE.CONTRACT ? undefined : setDeleteTarget
                }
              />
            ))}
          </div>

          <DragOverlay>
            {activeCustomer ? (
              <div className="w-[260px] rotate-2">
                <KanbanCard customer={activeCustomer} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <ContractForm
        key={approvalCustomer?.id ?? 'pipeline-contract'}
        open={contractFormOpen}
        onOpenChange={handleContractFormOpenChange}
        prefill={contractPrefill}
        onCreated={handleContractCreated}
        forceDraft
      />

      <ApprovalDetailDialog
        approval={viewApproval}
        onOpenChange={(o) => !o && setViewApproval(null)}
      />

      <DeleteLeadDialog
        customer={deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingContract)}
        onOpenChange={(o) => !o && setPendingContract(null)}
        title={t('confirmContract.title')}
        description={t('confirmContract.description')}
        confirmLabel={t('confirmContract.confirm')}
        onConfirm={confirmContractMove}
      />

      <VisitDetailsDialog
        open={Boolean(visitTarget)}
        onOpenChange={(o) => !o && setVisitTarget(null)}
        onSubmit={confirmVisit}
        pending={moveStage.isPending || logInteraction.isPending}
      />

      <StageNoteDialog
        open={Boolean(stageNoteTarget)}
        onOpenChange={(o) => !o && setStageNoteTarget(null)}
        stageLabel={
          stageNoteTarget ? t(`stages.${stageNoteTarget.stage}`) : ''
        }
        onSubmit={confirmStageNote}
        pending={moveStage.isPending || logInteraction.isPending}
      />
    </div>
  )
}
