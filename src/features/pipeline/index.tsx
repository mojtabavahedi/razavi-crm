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
  LISTING_STATUS,
  PIPELINE_STAGE,
  PIPELINE_STAGES,
  ROLE,
  TRANSACTION_TYPE,
  isFullAccessRole,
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
import { isRequirementComplete } from '@/features/customers/utils/matchProperties'
import { useApprovals } from '@/features/approvals/hooks/useApprovals'
import { useApprovalMutation } from '@/features/approvals/hooks/useApprovalMutation'
import { ApprovalDetailDialog } from '@/features/approvals/components/ApprovalDetailDialog'
import type { ContractApproval } from '@/features/approvals/types/approval.types'
import { ContractForm } from '@/features/contracts/components/ContractForm'
import type { ContractFormValues } from '@/features/contracts/schemas/contract.schema'
import type { Contract } from '@/features/contracts/types/contract.types'
import { useAssignmentRequests } from '@/features/properties/hooks/useAssignmentRequests'
import { useAssignmentRequestMutation } from '@/features/properties/hooks/useAssignmentRequestMutation'
import { useProperties } from '@/features/properties/hooks/useProperties'
import type { Property } from '@/features/properties/types/property.types'
import { KanbanColumn } from './components/KanbanColumn'
import { KanbanCard } from './components/KanbanCard'
import {
  OpenRequestColumn,
  FILE_DROP_PREFIX,
} from './components/OpenRequestColumn'
import { DeleteLeadDialog } from './components/DeleteLeadDialog'
import { VisitDetailsDialog } from './components/VisitDetailsDialog'
import { StageNoteDialog } from './components/StageNoteDialog'
import { FindFileDialog } from './components/FindFileDialog'

type RoleFilter = '' | typeof ROLE.AGENT | typeof ROLE.SENIOR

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
  // Property bank (all files) to resolve a card's matched file + owner (#7).
  const { data: propertyData } = useProperties({ page: 1, perPage: 200 })
  const propertyById = useMemo(() => {
    const map = new Map<string, Property>()
    for (const p of propertyData?.data ?? []) map.set(p.id, p)
    return map
  }, [propertyData])
  const { moveStage } = useCustomerMutation()
  const { create: createApproval } = useApprovalMutation()
  const { create: createAssignment } = useAssignmentRequestMutation()
  // Files the viewer already has an open assignment request for (so the
  // find-file dialog can disable re-requesting them).
  const { data: myAssignmentRequests = [] } = useAssignmentRequests()
  const pendingPropertyIds = useMemo(() => {
    const set = new Set<string>()
    for (const r of myAssignmentRequests) {
      if (r.status === 'open') set.add(r.propertyId)
    }
    return set
  }, [myAssignmentRequests])

  // Link a matched file to a customer (#7), then refresh the board.
  const matchMutation = useMutation({
    mutationFn: (vars: {
      customerId: string
      propertyId: string | undefined
      pending: boolean
    }) =>
      customersService.setMatchedProperty(
        vars.customerId,
        vars.propertyId,
        vars.pending,
      ),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: customerKeys.all })
      qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
  })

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
  // A move into «فایل مناسب با مشتری» awaiting the find-file dialog.
  const [matchTarget, setMatchTarget] = useState<Customer | null>(null)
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
    for (const stage of PIPELINE_STAGES) groups[stage] = []
    for (const c of customers) groups[c.stage]?.push(c)
    // «درخواست باز» (registered) hides customers whose requirement isn't complete
    // yet — a half-filled request shouldn't appear in the funnel (#6a).
    groups[PIPELINE_STAGE.REGISTERED] = groups[
      PIPELINE_STAGE.REGISTERED
    ].filter((c) => isRequirementComplete(c.requirement))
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

  const isPlainAgent = user?.role === ROLE.AGENT
  // A plain advisor's own value cap (سقف ارزش فایل) limits what they see, mirroring
  // the «ملک‌ها» page.
  const agentCap = useMemo(
    () =>
      isPlainAgent
        ? agents.find((a) => a.id === user?.id)?.maxFileValue
        : undefined,
    [isPlainAgent, agents, user?.id],
  )

  // «ملک آزاد» sub-column: active files (وضعیت آزاد) the viewer can see in their
  // «ملک‌ها» section, not already matched to a customer (#1). Senior/admin are
  // scoped to their files/team; an agent sees all active files (capped).
  const freeFiles = useMemo(() => {
    const matched = new Set(
      customers.map((c) => c.matchedPropertyId).filter(Boolean) as string[],
    )
    const fullAccess = !!user && isFullAccessRole(user.role)
    return (propertyData?.data ?? []).filter((p) => {
      if (p.status !== LISTING_STATUS.ACTIVE || matched.has(p.id)) return false
      // Value cap for a plain agent.
      if (agentCap != null) {
        const value = p.price || (p.deposit ?? 0) + (p.rent ?? 0)
        if (value > agentCap) return false
      }
      // Visibility: full access + agents see all; a senior is scoped to their
      // own + team files.
      if (fullAccess || isPlainAgent) return true
      if (p.assignedToAll) return true
      const owners = new Set<string>()
      if (p.agentId) owners.add(p.agentId)
      for (const id of p.assignedAgentIds ?? []) owners.add(id)
      return (agentIds ?? []).some((id) => owners.has(id))
    })
  }, [propertyData, customers, user, isPlainAgent, agentCap, agentIds])

  // Is a file allocated to the viewer (own scope / full access)? Senior counts
  // their whole team's files as theirs (#8).
  const allocatedToViewer = (p: Property): boolean => {
    if (user && isFullAccessRole(user.role)) return true
    if (p.assignedToAll) return true
    const owners = new Set<string>()
    if (p.agentId) owners.add(p.agentId)
    for (const id of p.assignedAgentIds ?? []) owners.add(id)
    return (agentIds ?? []).some((id) => owners.has(id))
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCustomer(customers.find((c) => c.id === event.active.id) ?? null)
  }

  // Dropping a raw customer onto a free file matches them and jumps to «تماس با
  // مالک» when the file is theirs, or files an assignment ticket otherwise (#5).
  const handleDropOnFile = (customer: Customer, property: Property) => {
    const allocated =
      (user && isFullAccessRole(user.role)) ||
      property.assignedToAll ||
      property.agentId === user?.id ||
      (property.assignedAgentIds ?? []).includes(user?.id ?? '')
    if (allocated) {
      matchMutation.mutate({
        customerId: customer.id,
        propertyId: property.id,
        pending: false,
      })
      // Moving to «تماس با مالک» always opens the stage-note form first (#10).
      setStageNoteTarget({ customer, stage: PIPELINE_STAGE.CONTACT_OWNER })
    } else {
      createAssignment.mutate({ property })
      matchMutation.mutate({
        customerId: customer.id,
        propertyId: property.id,
        pending: true,
      })
      moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.MATCHED_FILE })
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveCustomer(null)
    const { active, over } = event
    if (!over) return
    const overId = over.id as string
    const customer = customers.find((c) => c.id === active.id)
    if (!customer) return

    // Dropped onto a free-file card in «درخواست باز» (#5).
    if (overId.startsWith(FILE_DROP_PREFIX)) {
      if (customer.stage !== PIPELINE_STAGE.REGISTERED) return
      const property = propertyById.get(overId.slice(FILE_DROP_PREFIX.length))
      if (property) handleDropOnFile(customer, property)
      return
    }

    const stage = overId as PipelineStage
    if (customer.stage === stage) return

    // A deal that already reached the contract column is final — it cannot be
    // dragged back to an earlier stage (the contract-column cards are locked,
    // but guard here too in case a drop still fires).
    if (customer.stage === PIPELINE_STAGE.CONTRACT) return

    const STAGE_ORDER = PIPELINE_STAGES.indexOf(stage)
    const CUR_ORDER = PIPELINE_STAGES.indexOf(customer.stage)

    // The funnel only moves forward one step at a time — a raw customer can't
    // jump straight to «تماس با مالک» without first matching a file. Backward
    // moves to any earlier stage stay allowed (#3).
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

    // Returning to «درخواست باز» from any later stage frees the matched file and
    // strips its info from the card immediately (#2/#4).
    if (stage === PIPELINE_STAGE.REGISTERED && customer.matchedPropertyId) {
      matchMutation.mutate({
        customerId: customer.id,
        propertyId: undefined,
        pending: false,
      })
      moveStage.mutate({ id: customer.id, stage })
      return
    }

    // Reaching the contract stage is irreversible, so ask the user to confirm
    // before anything moves. The actual move + contract form happen on confirm.
    if (stage === PIPELINE_STAGE.CONTRACT) {
      setPendingContract({ customer, prevStage: customer.stage })
      return
    }

    // Entering «فایل مناسب با مشتری» from «درخواست باز» opens the file finder;
    // nothing moves until a file is selected/requested (#7).
    if (
      stage === PIPELINE_STAGE.MATCHED_FILE &&
      customer.stage === PIPELINE_STAGE.REGISTERED
    ) {
      setMatchTarget(customer)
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

  // The advisor picked an already-allocated file → match it and advance.
  const handleSelectFile = (property: Property) => {
    if (!matchTarget) return
    const customer = matchTarget
    setMatchTarget(null)
    matchMutation.mutate({
      customerId: customer.id,
      propertyId: property.id,
      pending: false,
    })
    moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.MATCHED_FILE })
  }

  // The advisor requested allocation → park the customer on the file as pending.
  const handleRequestFile = (property: Property) => {
    if (!matchTarget) return
    const customer = matchTarget
    setMatchTarget(null)
    createAssignment.mutate({ property })
    matchMutation.mutate({
      customerId: customer.id,
      propertyId: property.id,
      pending: true,
    })
    moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.MATCHED_FILE })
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
    setContractPrefill({
      type: customer.requirement.transactionType ?? TRANSACTION_TYPE.SALE,
      buyer: { name: customer.fullName, phone: customer.phone, nationalId: '' },
      agentId: customer.assignedAgentId,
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
            {PIPELINE_STAGES.map((stage) =>
              stage === PIPELINE_STAGE.REGISTERED ? (
                <OpenRequestColumn
                  key={stage}
                  customers={byStage[stage]}
                  freeFiles={freeFiles}
                  onDelete={setDeleteTarget}
                  isAllocated={allocatedToViewer}
                  onRequestFile={(p) => createAssignment.mutate({ property: p })}
                  pendingPropertyIds={pendingPropertyIds}
                />
              ) : (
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
                    stage === PIPELINE_STAGE.CONTRACT
                      ? undefined
                      : setDeleteTarget
                  }
                />
              ),
            )}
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

      <FindFileDialog
        customer={matchTarget}
        onSelect={handleSelectFile}
        onRequestTicket={handleRequestFile}
        onOpenChange={(o) => !o && setMatchTarget(null)}
        pendingPropertyIds={pendingPropertyIds}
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
