import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { authService } from '@/services/auth'
import type { AuthUser } from '@/types/auth'
import { AuthContext, type AuthCtx } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const cancelarRef = useRef<(() => void) | undefined>(undefined)

  useEffect(() => {
    let ativo = true

    const iniciar = async () => {
      try {
        await authService.configurarPersistencia()
      } catch {
        // Sem persistência explícita o SDK usa o default; a sessão ainda pode
        // ser restaurada, então seguimos para a assinatura de estado.
      }

      if (!ativo) return

      try {
        cancelarRef.current = authService.observarAuth((usuario) => {
          if (!ativo) return
          setUser(usuario)
          setLoading(false)
        })
      } catch {
        // Firebase indisponível (ex.: variáveis ausentes): o app não pode ficar
        // preso no estado de carregamento. Trata como "sem sessão".
        if (ativo) {
          setUser(null)
          setLoading(false)
        }
      }
    }

    void iniciar()

    return () => {
      ativo = false
      cancelarRef.current?.()
      cancelarRef.current = undefined
    }
  }, [])

  const signIn = useCallback(async (email: string, senha: string) => {
    const usuario = await authService.entrar(email, senha)
    setUser(usuario)
    setLoading(false)
  }, [])

  const signUp = useCallback(async (email: string, senha: string) => {
    const usuario = await authService.cadastrar(email, senha)
    setUser(usuario)
    setLoading(false)
  }, [])

  const signOut = useCallback(async () => {
    await authService.sair()
    setUser(null)
    setLoading(false)
  }, [])

  const value = useMemo<AuthCtx>(
    () => ({ user, loading, signIn, signUp, signOut }),
    [user, loading, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
