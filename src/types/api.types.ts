/** Shared API response/request shapes. */

export interface ApiError {
  message: string
  code?: string
  errors?: Record<string, string[]>
}

export interface Paginated<T> {
  data: T[]
  meta: {
    page: number
    perPage: number
    total: number
    totalPages: number
  }
}

export interface ListParams {
  page?: number
  perPage?: number
  search?: string
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}
