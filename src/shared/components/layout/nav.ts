import {
  LayoutDashboard,
  Building2,
  Users,
  Filter,
  FileText,
  BarChart3,
  UserCog,
  GraduationCap,
  Sparkles,
  Activity,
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

// Menu order (requirement #1): داشبورد / ملک‌ها / مشتریان / سیستم تطبیق نیاز /
// فرایند فروش / قراردادها / گزارش‌ها / نظارت بر کاربران / کاربران / آموزش.
export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/properties', labelKey: 'nav.properties', icon: Building2 },
  { to: '/customers', labelKey: 'nav.customers', icon: Users },
  // Needs-matching system — available to every role.
  { to: '/matching', labelKey: 'nav.matching', icon: Sparkles },
  { to: '/pipeline', labelKey: 'nav.pipeline', icon: Filter },
  // «قراردادها» also hosts the «تأیید قراردادها» tab (merged menu).
  { to: '/contracts', labelKey: 'nav.contracts', icon: FileText },
  { to: '/reports', labelKey: 'nav.reports', icon: BarChart3, minRole: ROLE.ADMIN },
  // User-activity monitoring (formerly «نظارت بر حذف‌ها») — supervisor view.
  {
    to: '/user-monitoring',
    labelKey: 'nav.userMonitoring',
    icon: Activity,
    minRole: ROLE.SENIOR,
  },
  { to: '/users', labelKey: 'nav.users', icon: UserCog, minRole: ROLE.SENIOR },
  // Visible to every role; the page renders the guide for the viewer's role.
  { to: '/education', labelKey: 'nav.education', icon: GraduationCap },
]
