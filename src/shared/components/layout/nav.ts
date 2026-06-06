import {
  LayoutDashboard,
  Building2,
  Users,
  Filter,
  FileText,
  BadgeCheck,
  BarChart3,
  UserCog,
  Trash2,
  GraduationCap,
  type LucideIcon,
} from 'lucide-react'
import type { ParseKeys } from 'i18next'
import { ROLE, type Role } from '@/types/enums'

export interface NavItem {
  /** Route path. */
  to: string
  /** i18n key under the `common` namespace. */
  labelKey: ParseKeys
  icon: LucideIcon
  /** Minimum role required to see this item (optional). */
  minRole?: Role
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/properties', labelKey: 'nav.properties', icon: Building2 },
  { to: '/customers', labelKey: 'nav.customers', icon: Users },
  { to: '/pipeline', labelKey: 'nav.pipeline', icon: Filter },
  { to: '/contracts', labelKey: 'nav.contracts', icon: FileText },
  { to: '/approvals', labelKey: 'nav.approvals', icon: BadgeCheck },
  {
    // Every advisor can see this page; ownership scoping limits a plain agent
    // to monitoring only their own removed leads.
    to: '/lead-deletions',
    labelKey: 'nav.leadDeletions',
    icon: Trash2,
  },
  { to: '/reports', labelKey: 'nav.reports', icon: BarChart3, minRole: ROLE.ADMIN },
  { to: '/users', labelKey: 'nav.users', icon: UserCog, minRole: ROLE.SENIOR },
  // Visible to every role; the page renders the guide for the viewer's role.
  { to: '/education', labelKey: 'nav.education', icon: GraduationCap },
]
