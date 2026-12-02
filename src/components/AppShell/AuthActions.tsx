import { useContext } from 'react'
import { IconLogout } from '@tabler/icons-react'
import { AuthContext } from '@/contexts/authContext'
import nav from './nav.module.scss'

/**
 * Usuário logado + sair. Lê o contexto direto (sem o hook que lança) para o
 * AppShell continuar renderizável isolado em testes. O rascunho é limpo pelo
 * `OrcamentoProvider` quando o `user` vira nulo — inclusive em logout externo.
 */
export function AuthActions() {
  const auth = useContext(AuthContext)

  if (!auth?.user) return null

  const { user, signOut } = auth

  const sair = async () => {
    try {
      await signOut()
    } catch {
      // Falha ao encerrar a sessão: mantém o usuário logado e o rascunho.
    }
  }

  return (
    <div className={nav.account}>
      <span className={nav.accountEmail} title={user.email ?? undefined}>
        {user.email}
      </span>
      <button
        type="button"
        onClick={() => void sair()}
        className={nav.signOut}
        aria-label="Sair da conta"
      >
        <IconLogout size={16} aria-hidden="true" />
        <span>Sair</span>
      </button>
    </div>
  )
}
