export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/** Simulate network latency so loading states are visible in mock mode. */
export function mockDelay<T>(value: T, ms = 350): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}
