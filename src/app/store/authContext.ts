import { createContext } from 'react'
import type { AuthContextValue } from '@/types/auth.types'

/** Auth context — the single piece of global state held in React Context. */
export const AuthContext = createContext<AuthContextValue | null>(null)
