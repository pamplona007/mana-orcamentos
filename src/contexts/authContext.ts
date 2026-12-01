import { createContext } from 'react'
import type { AuthUser } from '@/types/auth'

export type AuthCtx = {
  user: AuthUser | null
  loading: boolean
  signIn: (email: string, senha: string) => Promise<void>
  signUp: (email: string, senha: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthCtx | null>(null)
