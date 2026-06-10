import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { RoleRoute } from './RoleRoute'
import { AppLayout } from '@/shared/components/layout/AppLayout'
import { ROLE } from '@/types/enums'

// Lazy-loaded pages — each becomes its own chunk.
const Login = lazy(() => import('@/features/auth'))
const Dashboard = lazy(() => import('@/features/dashboard'))
const Properties = lazy(() => import('@/features/properties'))
const Customers = lazy(() => import('@/features/customers'))
const CustomerProfile = lazy(() => import('@/features/customers/profile'))
const Pipeline = lazy(() => import('@/features/pipeline'))
const Matching = lazy(() => import('@/features/matching'))
const Contracts = lazy(() => import('@/features/contracts'))
const Approvals = lazy(() => import('@/features/approvals'))
const UserMonitoring = lazy(() => import('@/features/userMonitoring'))
const Reports = lazy(() => import('@/features/reports'))
const Users = lazy(() => import('@/features/users'))
const Education = lazy(() => import('@/features/education'))
const Forbidden = lazy(() => import('@/features/errors/ForbiddenPage'))
const NotFound = lazy(() => import('@/features/errors/NotFoundPage'))

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/403', element: <Forbidden /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'properties', element: <Properties /> },
          { path: 'customers', element: <Customers /> },
          { path: 'customers/:id', element: <CustomerProfile /> },
          { path: 'pipeline', element: <Pipeline /> },
          // Needs-matching system — available to every role.
          { path: 'matching', element: <Matching /> },
          { path: 'contracts', element: <Contracts /> },
          { path: 'approvals', element: <Approvals /> },
          // Per-role training guide, available to everyone.
          { path: 'education', element: <Education /> },
          {
            element: <RoleRoute minRole={ROLE.ADMIN} />,
            children: [{ path: 'reports', element: <Reports /> }],
          },
          {
            element: <RoleRoute minRole={ROLE.SENIOR} />,
            children: [
              { path: 'users', element: <Users /> },
              // User-activity monitoring (supervisor view).
              { path: 'user-monitoring', element: <UserMonitoring /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])
