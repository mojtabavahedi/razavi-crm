import 'i18next'

import type common from '@/locales/fa/common.json'
import type auth from '@/locales/fa/auth.json'
import type dashboard from '@/locales/fa/dashboard.json'
import type properties from '@/locales/fa/properties.json'
import type customers from '@/locales/fa/customers.json'
import type pipeline from '@/locales/fa/pipeline.json'
import type matching from '@/locales/fa/matching.json'
import type contracts from '@/locales/fa/contracts.json'
import type reports from '@/locales/fa/reports.json'
import type users from '@/locales/fa/users.json'
import type approvals from '@/locales/fa/approvals.json'
import type leadDeletions from '@/locales/fa/leadDeletions.json'
import type education from '@/locales/fa/education.json'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: {
      common: typeof common
      auth: typeof auth
      dashboard: typeof dashboard
      properties: typeof properties
      customers: typeof customers
      pipeline: typeof pipeline
      matching: typeof matching
      contracts: typeof contracts
      reports: typeof reports
      users: typeof users
      approvals: typeof approvals
      leadDeletions: typeof leadDeletions
      education: typeof education
    }
  }
}
