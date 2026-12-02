import { useContext } from 'react'
import { IconLogout } from '@tabler/icons-react'
import { AuthContext } from '@/contexts/authContext'
import styles from './styles.module.scss'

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
    <div className={styles.account}>
      <span className={styles.accountEmail} title={user.email ?? undefined}>
        {user.email}
      </span>
      <button
        type="button"
        onClick={() => void sair()}
        className={styles.signOut}
        aria-label="Sair da conta"
      >
        <IconLogout size={16} aria-hidden="true" />
        <span>Sair</span>
      </button>
    </div>
  )
}
