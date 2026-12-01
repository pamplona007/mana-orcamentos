import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as sairDoFirebase,
  type User,
} from 'firebase/auth'
import { firebase } from '@/lib/firebase'
import type { AuthUser } from '@/types/auth'

export type ObservadorAuth = (user: AuthUser | null) => void

export type ServicoAuth = {
  observarAuth: (observador: ObservadorAuth) => () => void
  configurarPersistencia: () => Promise<void>
  entrar: (email: string, senha: string) => Promise<AuthUser>
  cadastrar: (email: string, senha: string) => Promise<AuthUser>
  sair: () => Promise<void>
}

function paraUsuario(user: User): AuthUser {
  return { uid: user.uid, email: user.email }
}

/**
 * Persistência escolhida: `browserLocalPersistence`. O atendente usa o app no
 * balcão, no celular ou no desktop, e reabre o navegador durante o expediente —
 * a sessão precisa sobreviver ao fechamento da aba. Em um aparelho
 * compartilhado o logout no AppShell encerra a sessão explicitamente.
 */
export function criarServicoAuthFirebase(): ServicoAuth {
  return {
    observarAuth(observador) {
      return onAuthStateChanged(firebase.auth, (user) =>
        observador(user ? paraUsuario(user) : null),
      )
    },
    configurarPersistencia() {
      return setPersistence(firebase.auth, browserLocalPersistence)
    },
    async entrar(email, senha) {
      const credencial = await signInWithEmailAndPassword(firebase.auth, email, senha)
      return paraUsuario(credencial.user)
    },
    async cadastrar(email, senha) {
      const credencial = await createUserWithEmailAndPassword(firebase.auth, email, senha)
      return paraUsuario(credencial.user)
    },
    sair() {
      return sairDoFirebase(firebase.auth)
    },
  }
}

export const CHAVE_AUTH_E2E = 'mana-auth-e2e'

const USUARIO_E2E_PADRAO: AuthUser = {
  uid: 'e2e-atendente',
  email: 'atendente@mana.test',
}

function lerUsuarioE2E(): AuthUser | null {
  if (typeof window === 'undefined') return null
  const valor = window.localStorage.getItem(CHAVE_AUTH_E2E)
  // Sem marcação: o E2E já começa autenticado, como o app em uso.
  if (valor === null) return USUARIO_E2E_PADRAO
  // String vazia é o estado "deslogado".
  if (valor.trim() === '') return null
  return { uid: `e2e-${valor}`, email: valor }
}

/**
 * Serviço de autenticação em memória usado **somente** pelo E2E. O Playwright
 * roda sem projeto Firebase real: a flag `VITE_AUTH_E2E` (injetada pelo
 * `playwright.config.ts`) troca o SDK por este stub. Em produção a flag nunca
 * é definida e `import.meta.env.PROD` desliga o modo de teste.
 */
export function criarServicoAuthE2E(): ServicoAuth {
  const ouvintes = new Set<ObservadorAuth>()

  const notificar = () => {
    const usuario = lerUsuarioE2E()
    for (const ouvinte of ouvintes) ouvinte(usuario)
  }

  const definirEmail = (email: string): AuthUser => {
    window.localStorage.setItem(CHAVE_AUTH_E2E, email)
    notificar()
    return { uid: `e2e-${email}`, email }
  }

  return {
    observarAuth(observador) {
      ouvintes.add(observador)
      observador(lerUsuarioE2E())
      return () => {
        ouvintes.delete(observador)
      }
    },
    configurarPersistencia() {
      return Promise.resolve()
    },
    entrar(email) {
      return Promise.resolve(definirEmail(email))
    },
    cadastrar(email) {
      return Promise.resolve(definirEmail(email))
    },
    sair() {
      window.localStorage.setItem(CHAVE_AUTH_E2E, '')
      notificar()
      return Promise.resolve()
    },
  }
}

type EnvAuth = {
  DEV?: boolean
  PROD?: boolean
  VITE_AUTH_E2E?: string
}

export function usarAuthE2E(env: EnvAuth = import.meta.env): boolean {
  return !env.PROD && Boolean(env.DEV) && env.VITE_AUTH_E2E === 'true'
}

export const authService: ServicoAuth = usarAuthE2E()
  ? criarServicoAuthE2E()
  : criarServicoAuthFirebase()
