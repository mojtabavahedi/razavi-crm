import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import faCommon from '@/locales/fa/common.json'
import faAuth from '@/locales/fa/auth.json'
import faDashboard from '@/locales/fa/dashboard.json'
import faProperties from '@/locales/fa/properties.json'
import faCustomers from '@/locales/fa/customers.json'
import faPipeline from '@/locales/fa/pipeline.json'
import faMatching from '@/locales/fa/matching.json'
import faContracts from '@/locales/fa/contracts.json'
import faReports from '@/locales/fa/reports.json'
import faUsers from '@/locales/fa/users.json'
import faApprovals from '@/locales/fa/approvals.json'
import faLeadDeletions from '@/locales/fa/leadDeletions.json'
import faEducation from '@/locales/fa/education.json'

import enCommon from '@/locales/en/common.json'
import enAuth from '@/locales/en/auth.json'
import enDashboard from '@/locales/en/dashboard.json'
import enProperties from '@/locales/en/properties.json'
import enCustomers from '@/locales/en/customers.json'
import enPipeline from '@/locales/en/pipeline.json'
import enMatching from '@/locales/en/matching.json'
import enContracts from '@/locales/en/contracts.json'
import enReports from '@/locales/en/reports.json'
import enUsers from '@/locales/en/users.json'
import enApprovals from '@/locales/en/approvals.json'
import enLeadDeletions from '@/locales/en/leadDeletions.json'
import enEducation from '@/locales/en/education.json'

export const SUPPORTED_LANGUAGES = ['fa', 'en'] as const
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number]
export const DEFAULT_LANGUAGE: AppLanguage = 'fa'

export const NAMESPACES = [
  'common',
  'auth',
  'dashboard',
  'properties',
  'customers',
  'pipeline',
  'matching',
  'contracts',
  'reports',
  'users',
  'approvals',
  'leadDeletions',
  'education',
] as const

const resources = {
  fa: {
    common: faCommon,
    auth: faAuth,
    dashboard: faDashboard,
    properties: faProperties,
    customers: faCustomers,
    pipeline: faPipeline,
    matching: faMatching,
    contracts: faContracts,
    reports: faReports,
    users: faUsers,
    approvals: faApprovals,
    leadDeletions: faLeadDeletions,
    education: faEducation,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    dashboard: enDashboard,
    properties: enProperties,
    customers: enCustomers,
    pipeline: enPipeline,
    matching: enMatching,
    contracts: enContracts,
    reports: enReports,
    users: enUsers,
    approvals: enApprovals,
    leadDeletions: enLeadDeletions,
    education: enEducation,
  },
} as const

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,
    defaultNS: 'common',
    ns: NAMESPACES,
    detection: {
      order: ['localStorage', 'htmlTag', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'razavi_crm_lang',
    },
    interpolation: { escapeValue: false },
  })

export default i18n
