import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, Inbox } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import { DealGroupCard } from './components/DealGroupCard'
import { DeleteLeadDialog } from './components/DeleteLeadDialog'
import { VisitDetailsDialog } from './components/VisitDetailsDialog'
import { StageNoteDialog } from './components/StageNoteDialog'
import { BOARD_STAGES, nextStage } from './boardStages'

type RoleFilter = '' | typeof ROLE.AGENT | typeof ROLE.SENIOR

/** A property file and the customers competing for it (#4). */
interface DealGroup {
  key: string
  property?: Property
  customers: Customer[]
}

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
  // a status badge on the contract-stage rows.
  const { data: approvals = [] } = useApprovals({})
  const approvalsByCustomer = useMemo(() => {
    const map = new Map<string, ContractApproval>()
    for (const a of approvals) if (!map.has(a.customerId)) map.set(a.customerId, a)
    return map
  }, [approvals])

  const [viewApproval, setViewApproval] = useState<ContractApproval | null>(null)
  // The lead targeted for removal (with a recorded reason).
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  // Draft-contract form opened when a deal reaches the contract stage.
  const [contractFormOpen, setContractFormOpen] = useState(false)
  const [contractPrefill, setContractPrefill] =
    useState<Partial<ContractFormValues>>()
  const [approvalCustomer, setApprovalCustomer] = useState<Customer | null>(null)
  // A pending advance into the contract stage awaiting the user's confirmation —
  // the move is irreversible, so it must be confirmed first.
  const [pendingContract, setPendingContract] = useState<{
    customer: Customer
    prevStage: PipelineStage
  } | null>(null)
  // An advance into the «بازدید» stage awaiting the required visit date/time form.
  const [visitTarget, setVisitTarget] = useState<Customer | null>(null)
  // An advance into any other (non-visit, non-contract) stage awaiting an
  // optional stage note before it's committed.
  const [stageNoteTarget, setStageNoteTarget] = useState<{
    customer: Customer
    stage: PipelineStage
  } | null>(null)
  // Stage the contract-stage customer came from, so the row can be sent back if
  // the deal form is dismissed without registering the contract.
  const [contractPrevStage, setContractPrevStage] = useState<PipelineStage | null>(
    null,
  )
  // Set the moment the form successfully creates a contract, so the open-change
  // handler knows the move was confirmed and must not be reverted.
  const contractCreatedRef = useRef(false)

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

  // Only customers that live on the board (the funnel except «درخواست باز»). A
  // contract-stage customer drops off once its approval is finalized — it then
  // lives in قراردادها (a row with no approval yet stays: mid-registration).
  const boardCustomers = useMemo(
    () =>
      customers.filter((c) => {
        if (!BOARD_STAGES.includes(c.stage)) return false
        if (c.stage === PIPELINE_STAGE.CONTRACT) {
          const approval = approvalsByCustomer.get(c.id)
          return !approval || isPendingApproval(approval.status)
        }
        return true
      }),
    [customers, approvalsByCustomer],
  )

  // Group the board customers by the file they're pursuing (#4). Files with the
  // most competing customers come first; customers without a file go last.
  const groups = useMemo<DealGroup[]>(() => {
    const byProperty = new Map<string, Customer[]>()
    const noFile: Customer[] = []
    for (const c of boardCustomers) {
      if (c.matchedPropertyId) {
        const arr = byProperty.get(c.matchedPropertyId) ?? []
        arr.push(c)
        byProperty.set(c.matchedPropertyId, arr)
      } else {
        noFile.push(c)
      }
    }
    const result: DealGroup[] = [...byProperty.entries()]
      .map(([pid, list]) => ({
        key: pid,
        property: propertyById.get(pid),
        // Within a file, show the furthest-along customers first.
        customers: list.sort(
          (a, b) =>
            BOARD_STAGES.indexOf(b.stage) - BOARD_STAGES.indexOf(a.stage),
        ),
      }))
      .sort(
        (a, b) =>
          b.customers.length - a.customers.length ||
          (a.property?.code ?? '').localeCompare(b.property?.code ?? ''),
      )
    if (noFile.length) result.push({ key: '__none__', customers: noFile })
    return result
  }, [boardCustomers, propertyById])

  // Advance a customer one stage forward (button replaces drag — #2). Routes
  // through the same confirmation flows as before so all the logic is preserved.
  const advanceCustomer = (customer: Customer) => {
    if (customer.stage === PIPELINE_STAGE.CONTRACT) return
    const upcoming = nextStage(customer.stage)
    if (!upcoming) return
    // A matched file that's still only requested can't advance past «فایل مناسب».
    if (
      customer.matchedPending &&
      customer.stage === PIPELINE_STAGE.MATCHED_FILE
    ) {
      return
    }
    if (upcoming === PIPELINE_STAGE.CONTRACT) {
      setPendingContract({ customer, prevStage: customer.stage })
      return
    }
    if (upcoming === PIPELINE_STAGE.VISIT) {
      setVisitTarget(customer)
      return
    }
    setStageNoteTarget({ customer, stage: upcoming })
  }

  // Confirmed advance into «بازدید»: record the visit details, then move.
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

  // Confirmed advance into another stage: move + log the (optional) stage note.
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

  // Confirmed advance into the contract stage: commit the stage change and open
  // the contract form so the deal can be registered. If the form is dismissed
  // without registering the contract, the row returns to its previous stage.
  const confirmContractMove = () => {
    if (!pendingContract) return
    const { customer, prevStage } = pendingContract
    setPendingContract(null)

    moveStage.mutate({ id: customer.id, stage: PIPELINE_STAGE.CONTRACT })

    // A customer that already has an open (non-rejected) approval just settles
    // in the stage — no new contract form needed.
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

  // Closing the contract form without a successful create sends the row back to
  // the stage it was advanced from (contract data is mandatory).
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
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-muted-foreground">
          <Inbox className="h-8 w-8" />
          <p className="text-sm">{t('emptyBoard')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <DealGroupCard
              key={group.key}
              property={group.property}
              customers={group.customers}
              approvalsByCustomer={approvalsByCustomer}
              onViewApproval={setViewApproval}
              onAdvance={advanceCustomer}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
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
