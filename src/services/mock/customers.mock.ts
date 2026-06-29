import {
  CUSTOMER_SOURCE,
  INTERACTION_TYPE,
  PIPELINE_STAGE,
  PROPERTY_TYPE,
  SMS_DIRECTION,
  TRANSACTION_TYPE,
} from '@/types/enums'
import type {
  Agent,
  Customer,
  CustomerHistory,
  Interaction,
  SmsMessage,
} from '@/features/customers/types/customer.types'

/** Advisors (مشاوران) used for assignment and the pipeline advisor filter.
 *  نگار حسینی (a-3) is the senior advisor; the rest report to her. */
export const mockAgents: Agent[] = [
  { id: 'a-3', name: 'نگار حسینی' },
  // سارا کریمی has a value cap: she only sees files up to ۱۵ میلیارد تومان.
  { id: 'a-1', name: 'سارا کریمی', managerId: 'a-3', maxFileValue: 15_000_000_000 },
  { id: 'a-2', name: 'مهدی عباسی', managerId: 'a-3' },
  { id: 'a-4', name: 'علی موسوی', managerId: 'a-3' },
]

/** Agent ids managed by a senior advisor (team), from the org chart above. */
export function teamAgentIds(seniorId: string): string[] {
  return mockAgents
    .filter((a) => a.managerId === seniorId)
    .map((a) => a.id)
}

/** The senior advisor managing a given advisor, if any (org chart lookup). */
export function managerOf(agentId: string): string | undefined {
  return mockAgents.find((a) => a.id === agentId)?.managerId
}

/** Ids of senior advisors — those who manage at least one other advisor. */
export function seniorAgentIds(): Set<string> {
  return new Set(
    mockAgents.map((a) => a.managerId).filter(Boolean) as string[],
  )
}

/** True when the advisor is a senior advisor (مشاور ارشد), i.e. manages a team. */
export function isSeniorAgent(agentId: string): boolean {
  return seniorAgentIds().has(agentId)
}

/** Seed customers. Module-level so create/update/stage changes persist across a
 *  dev session (same approach as `mockProperties`). */
export const mockCustomers: Customer[] = [
  {
    id: 'c-2001',
    fullName: 'محمد رضایی',
    phone: '09151234567',
    email: 'rezaei@example.com',
    source: CUSTOMER_SOURCE.REFERRAL,
    stage: PIPELINE_STAGE.CONTACT_CUSTOMER,
    assignedAgentId: 'a-1',
    assignedAgentName: 'سارا کریمی',
    matchedPropertyId: 'p-1010',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['احمدآباد', 'سجاد'],
      minRooms: 3,
      minArea: 110,
      maxArea: 160,
      budgetMin: 7_000_000_000,
      budgetMax: 10_000_000_000,
      note: 'ترجیحاً طبقه بالا و نورگیر',
    },
    createdAt: '2026-05-21T09:00:00Z',
    lastContactAt: '2026-05-30T12:00:00Z',
  },
  {
    id: 'c-2002',
    fullName: 'فاطمه احمدی',
    phone: '09339876543',
    source: CUSTOMER_SOURCE.WEBSITE,
    stage: PIPELINE_STAGE.VISIT,
    assignedAgentId: 'a-3',
    assignedAgentName: 'نگار حسینی',
    matchedPropertyId: 'p-1011',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.VILLA,
      regions: ['وکیل‌آباد', 'شاندیز'],
      minRooms: 4,
      minArea: 250,
      budgetMin: 25_000_000_000,
      budgetMax: 35_000_000_000,
    },
    createdAt: '2026-05-23T11:30:00Z',
    lastContactAt: '2026-06-01T10:15:00Z',
  },
  {
    id: 'c-2003',
    fullName: 'حسین موسوی',
    phone: '09121112233',
    email: 'mousavi@example.com',
    source: CUSTOMER_SOURCE.CAMPAIGN,
    stage: PIPELINE_STAGE.NEGOTIATE,
    assignedAgentId: 'a-1',
    assignedAgentName: 'سارا کریمی',
    matchedPropertyId: 'p-1014',
    requirement: {
      transactionType: TRANSACTION_TYPE.RENT,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['احمدآباد'],
      minRooms: 2,
      minArea: 90,
      budgetMax: 700_000_000,
    },
    createdAt: '2026-05-24T14:00:00Z',
    lastContactAt: '2026-06-02T16:40:00Z',
  },
  {
    id: 'c-2004',
    fullName: 'زهرا کاظمی',
    phone: '09154445566',
    source: CUSTOMER_SOURCE.WALK_IN,
    stage: PIPELINE_STAGE.CONTRACT,
    assignedAgentId: 'a-2',
    assignedAgentName: 'مهدی عباسی',
    matchedPropertyId: 'p-1006',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.COMMERCIAL,
      regions: ['سجاد'],
      budgetMin: 12_000_000_000,
      budgetMax: 18_000_000_000,
    },
    createdAt: '2026-05-18T08:45:00Z',
    lastContactAt: '2026-06-02T09:00:00Z',
  },
  {
    id: 'c-2005',
    fullName: 'امیر تهرانی',
    phone: '09365557788',
    email: 'tehrani@example.com',
    source: CUSTOMER_SOURCE.SOCIAL,
    stage: PIPELINE_STAGE.REGISTERED,
    assignedAgentId: 'a-4',
    assignedAgentName: 'علی موسوی',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.OFFICE,
      regions: ['هاشمیه'],
      minArea: 70,
      budgetMin: 5_000_000_000,
      budgetMax: 8_000_000_000,
    },
    createdAt: '2026-05-29T13:20:00Z',
  },
  {
    id: 'c-2006',
    fullName: 'مریم نوری',
    phone: '09158889900',
    source: CUSTOMER_SOURCE.REFERRAL,
    stage: PIPELINE_STAGE.VISIT,
    assignedAgentId: 'a-3',
    assignedAgentName: 'نگار حسینی',
    matchedPropertyId: 'p-1012',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['قاسم‌آباد', 'فردوسی'],
      minRooms: 2,
      minArea: 80,
      maxArea: 120,
      budgetMin: 3_500_000_000,
      budgetMax: 6_000_000_000,
    },
    createdAt: '2026-05-31T10:00:00Z',
    lastContactAt: '2026-06-02T11:00:00Z',
  },
  // ── More customers (#5). Several share a matched file to demonstrate the
  // property-grouped sales process where one ملک is pursued by چند مشتری. ──
  {
    id: 'c-2007',
    fullName: 'بهنام شریعتی',
    phone: '09151239001',
    email: 'shariati@example.com',
    source: CUSTOMER_SOURCE.WEBSITE,
    stage: PIPELINE_STAGE.MATCHED_FILE,
    assignedAgentId: 'a-1',
    assignedAgentName: 'سارا کریمی',
    matchedPropertyId: 'p-1010',
    matchedPending: true,
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['احمدآباد'],
      minRooms: 3,
      minArea: 120,
      maxArea: 150,
      budgetMin: 8_000_000_000,
      budgetMax: 9_500_000_000,
    },
    createdAt: '2026-06-06T10:00:00Z',
    lastContactAt: '2026-06-09T09:00:00Z',
  },
  {
    id: 'c-2008',
    fullName: 'سمیه رضوانی',
    phone: '09151239002',
    source: CUSTOMER_SOURCE.REFERRAL,
    stage: PIPELINE_STAGE.CONTACT_OWNER,
    assignedAgentId: 'a-2',
    assignedAgentName: 'مهدی عباسی',
    matchedPropertyId: 'p-1010',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['احمدآباد'],
      minRooms: 3,
      minArea: 110,
      budgetMin: 8_000_000_000,
      budgetMax: 10_000_000_000,
    },
    createdAt: '2026-06-06T12:30:00Z',
    lastContactAt: '2026-06-10T11:30:00Z',
  },
  {
    id: 'c-2009',
    fullName: 'کیوان مهرابی',
    phone: '09151239003',
    email: 'mehrabi@example.com',
    source: CUSTOMER_SOURCE.CAMPAIGN,
    stage: PIPELINE_STAGE.NEGOTIATE,
    assignedAgentId: 'a-3',
    assignedAgentName: 'نگار حسینی',
    matchedPropertyId: 'p-1011',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.VILLA,
      regions: ['شاندیز'],
      minRooms: 4,
      minArea: 300,
      budgetMin: 24_000_000_000,
      budgetMax: 30_000_000_000,
    },
    createdAt: '2026-06-04T09:00:00Z',
    lastContactAt: '2026-06-11T15:00:00Z',
  },
  {
    id: 'c-2010',
    fullName: 'لیلا فروغی',
    phone: '09151239004',
    source: CUSTOMER_SOURCE.WALK_IN,
    stage: PIPELINE_STAGE.MATCHED_FILE,
    assignedAgentId: 'a-1',
    assignedAgentName: 'سارا کریمی',
    matchedPropertyId: 'p-1012',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['قاسم‌آباد'],
      minRooms: 2,
      minArea: 90,
      maxArea: 110,
      budgetMin: 4_000_000_000,
      budgetMax: 5_000_000_000,
    },
    createdAt: '2026-06-07T10:00:00Z',
    lastContactAt: '2026-06-10T10:00:00Z',
  },
  {
    id: 'c-2011',
    fullName: 'یاسر کرمانی',
    phone: '09151239005',
    email: 'kermani@example.com',
    source: CUSTOMER_SOURCE.SOCIAL,
    stage: PIPELINE_STAGE.CONTACT_CUSTOMER,
    assignedAgentId: 'a-4',
    assignedAgentName: 'علی موسوی',
    matchedPropertyId: 'p-1012',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['قاسم‌آباد'],
      minRooms: 2,
      minArea: 95,
      budgetMin: 4_000_000_000,
      budgetMax: 5_500_000_000,
    },
    createdAt: '2026-06-07T13:30:00Z',
    lastContactAt: '2026-06-11T09:30:00Z',
  },
  {
    id: 'c-2012',
    fullName: 'شرکت پارس تجارت',
    phone: '09151239006',
    source: CUSTOMER_SOURCE.REFERRAL,
    stage: PIPELINE_STAGE.NEGOTIATE,
    assignedAgentId: 'a-2',
    assignedAgentName: 'مهدی عباسی',
    matchedPropertyId: 'p-1013',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.COMMERCIAL,
      regions: ['سجاد'],
      minArea: 50,
      budgetMin: 18_000_000_000,
      budgetMax: 22_000_000_000,
    },
    createdAt: '2026-06-05T11:00:00Z',
    lastContactAt: '2026-06-11T16:00:00Z',
  },
  {
    id: 'c-2013',
    fullName: 'مینا اسدی',
    phone: '09151239007',
    source: CUSTOMER_SOURCE.WEBSITE,
    stage: PIPELINE_STAGE.VISIT,
    assignedAgentId: 'a-4',
    assignedAgentName: 'علی موسوی',
    matchedPropertyId: 'p-1015',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['فردوسی'],
      minRooms: 3,
      minArea: 130,
      budgetMin: 12_000_000_000,
      budgetMax: 14_000_000_000,
    },
    createdAt: '2026-06-06T15:00:00Z',
    lastContactAt: '2026-06-10T12:00:00Z',
  },
  {
    id: 'c-2014',
    fullName: 'رامین جلالی',
    phone: '09151239008',
    email: 'jalali@example.com',
    source: CUSTOMER_SOURCE.CAMPAIGN,
    stage: PIPELINE_STAGE.REGISTERED,
    assignedAgentId: 'a-1',
    assignedAgentName: 'سارا کریمی',
    requirement: {
      transactionType: TRANSACTION_TYPE.SALE,
      propertyType: PROPERTY_TYPE.APARTMENT,
      regions: ['قاسم‌آباد', 'احمدآباد'],
      minRooms: 2,
      minArea: 85,
      budgetMin: 4_000_000_000,
      budgetMax: 6_000_000_000,
    },
    createdAt: '2026-06-09T09:00:00Z',
  },
]

/** Interactions keyed by customer id. */
/** Agency-wide customer history keyed by phone (مشتریان قدیمی). When a customer
 *  with one of these phones is registered, the form auto-fills their job /
 *  residence / past-deal info. Includes a couple of seed customers' phones so
 *  re-registering them demonstrates the auto-fill. */
export const mockCustomerHistory: CustomerHistory[] = [
  {
    phone: '09151234567', // محمد رضایی (c-2001) — a returning customer
    job: 'پزشک',
    residence: 'مشهد، بلوار سجاد',
    pastDealsCount: 2,
    deals: [
      {
        id: 'pd-1',
        date: '2024-08-12',
        transactionType: TRANSACTION_TYPE.SALE,
        propertyTitle: 'آپارتمان ۹۵ متری وکیل‌آباد',
        value: 6_200_000_000,
      },
      {
        id: 'pd-2',
        date: '2025-11-03',
        transactionType: TRANSACTION_TYPE.RENT,
        propertyTitle: 'مغازه ۳۰ متری بلوار سجاد',
        value: 900_000_000,
      },
    ],
  },
  {
    phone: '09127778899',
    job: 'مهندس عمران',
    residence: 'مشهد، هاشمیه',
    pastDealsCount: 1,
    deals: [
      {
        id: 'pd-3',
        date: '2025-02-20',
        transactionType: TRANSACTION_TYPE.SALE,
        propertyTitle: 'ویلا ۲۲۰ متری شاندیز',
        value: 18_500_000_000,
      },
    ],
  },
]

export const mockInteractions: Interaction[] = [
  {
    id: 'i-1',
    customerId: 'c-2001',
    type: INTERACTION_TYPE.CALL,
    body: 'تماس اولیه، نیاز مشتری بررسی شد و چند گزینه معرفی گردید.',
    agentName: 'سارا کریمی',
    createdAt: '2026-05-21T09:10:00Z',
  },
  {
    id: 'i-2',
    customerId: 'c-2001',
    type: INTERACTION_TYPE.CALL,
    body: 'پیگیری، مشتری مایل به بازدید آپارتمان احمدآباد است.',
    agentName: 'سارا کریمی',
    createdAt: '2026-05-30T12:00:00Z',
  },
  {
    id: 'i-3',
    customerId: 'c-2002',
    type: INTERACTION_TYPE.VISIT,
    body: 'بازدید از ویلا دوبلکس، مشتری از باغ راضی بود.',
    agentName: 'نگار حسینی',
    propertyId: 'p-1002',
    propertyTitle: 'ویلا دوبلکس وکیل‌آباد',
    createdAt: '2026-06-01T10:15:00Z',
  },
  {
    id: 'i-4',
    customerId: 'c-2003',
    type: INTERACTION_TYPE.NOTE,
    body: 'مشتری روی مبلغ رهن حساس است؛ سقف بودجه ۷۰۰ میلیون.',
    agentName: 'سارا کریمی',
    createdAt: '2026-05-25T15:00:00Z',
  },
  {
    id: 'i-5',
    customerId: 'c-2003',
    type: INTERACTION_TYPE.MEETING,
    body: 'جلسه مذاکره قیمت، نزدیک به توافق.',
    agentName: 'سارا کریمی',
    createdAt: '2026-06-02T16:40:00Z',
  },
]

/** Archived SMS keyed by customer id. */
export const mockSmsMessages: SmsMessage[] = [
  {
    id: 's-1',
    customerId: 'c-2001',
    direction: SMS_DIRECTION.OUTBOUND,
    body: 'سلام آقای رضایی، فایل آپارتمان احمدآباد برای شما ارسال شد. سامانه املاک',
    createdAt: '2026-05-21T09:20:00Z',
  },
  {
    id: 's-2',
    customerId: 'c-2001',
    direction: SMS_DIRECTION.INBOUND,
    body: 'ممنون، برای بازدید هماهنگ می‌کنم.',
    createdAt: '2026-05-21T10:05:00Z',
  },
  {
    id: 's-3',
    customerId: 'c-2002',
    direction: SMS_DIRECTION.OUTBOUND,
    body: 'بازدید ویلا فردا ساعت ۱۰ صبح هماهنگ شد.',
    createdAt: '2026-05-31T18:00:00Z',
  },
  {
    id: 's-4',
    customerId: 'c-2003',
    direction: SMS_DIRECTION.OUTBOUND,
    body: 'پیشنهاد نهایی رهن و اجاره خدمت شما ارسال گردید.',
    createdAt: '2026-06-02T17:00:00Z',
  },
]
