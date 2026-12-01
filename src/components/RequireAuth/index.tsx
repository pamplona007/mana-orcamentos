import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { SessionLoading } from '@/components/SessionLoading'

type RequireAuthProps = {
  children: ReactNode
}

/**
 * Guard de rotas privadas. Enquanto o Firebase resolve a sessão, mostra um
 * estado de carregamento; sem usuário, redireciona para `/login` guardando o
 * destino em `state.from` para voltar depois do login.
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <SessionLoading />

  if (!user) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/login" replace state={{ from }} />
  }

  return <>{children}</>
}
