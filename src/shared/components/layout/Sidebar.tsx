import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Building2, X } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { useRoleAccess } from '@/shared/hooks/useRoleAccess'
import { NAV_ITEMS } from './nav'

interface SidebarProps {
  /** Extra classes (used to show/hide the rail per breakpoint). */
  className?: string
  /** Called after a nav item is chosen — lets the mobile drawer close itself. */
  onNavigate?: () => void
  /** Renders an in-drawer close button (mobile only). */
  onClose?: () => void
}

/** App navigation. Sits at the start side (right in RTL, left in LTR)
 *  automatically via logical positioning. Used both as a static rail on large
 *  screens and as the contents of the mobile drawer. */
export function Sidebar({ className, onNavigate, onClose }: SidebarProps) {
  const { t } = useTranslation()
  const { hasRole } = useRoleAccess()

  const items = NAV_ITEMS.filter(
    (item) => !item.minRole || hasRole(item.minRole),
  )

  return (
    <aside
      className={cn(
        'flex h-full w-64 flex-col border-e bg-sidebar text-sidebar-foreground',
        className,
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-accent px-4">
        <Building2 className="h-6 w-6 shrink-0" />
        <span className="text-lg font-bold">{t('app.shortName')}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('actions.close')}
            className="ms-auto rounded-md p-1.5 hover:bg-sidebar-accent lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{t(item.labelKey)}</span>
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}
