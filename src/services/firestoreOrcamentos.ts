import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore'
import { firebase } from '@/lib/firebase'
import {
  normalizarOrcamentoSalvo,
  listarOrcamentos as listarLocais,
  type OrcamentoSalvo,
} from '@/services/orcamentos'

/**
 * Operações que as telas consomem. O `uid` faz parte da assinatura para que
 * todo acesso seja escopado ao usuário autenticado — a regra do Firestore
 * (`users/{uid}/**`) confirma isso no servidor.
 */
export type ServicoOrcamentos = {
  listar: (uid: string) => Promise<OrcamentoSalvo[]>
  obter: (uid: string, id: string) => Promise<OrcamentoSalvo | null>
  salvar: (uid: string, orcamento: OrcamentoSalvo) => Promise<OrcamentoSalvo>
  remover: (uid: string, id: string) => Promise<void>
  duplicar: (uid: string, id: string) => Promise<OrcamentoSalvo | null>
  /** Importa os orçamentos do localStorage legado uma vez por navegador. */
  migrarLocais: (uid: string) => Promise<number>
}

/** Marca no navegador de que os orçamentos locais já foram reivindicados. */
export const CHAVE_MIGRADO = 'mana-orcamentos:migrado'

function ordenarPorCriadoEm(lista: OrcamentoSalvo[]): OrcamentoSalvo[] {
  return [...lista].sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  )
}

function colecao(uid: string) {
  return collection(firebase.db, 'users', uid, 'orcamentos')
}

function docDe(uid: string, id: string) {
  return doc(firebase.db, 'users', uid, 'orcamentos', id)
}

function paraSalvo(id: string, dados: Record<string, unknown>): OrcamentoSalvo | null {
  const candidato = { ...dados, id }
  return normalizarOrcamentoSalvo(candidato)
}

export function criarServicoOrcamentosFirestore(): ServicoOrcamentos {
  const migrarLocais = async (uid: string): Promise<number> => {
    if (typeof window === 'undefined') return 0
    // Reivindicado por qualquer usuário deste navegador: não reimporta, para
    // não vazar os orçamentos antigos de uma pessoa para outra no mesmo PC.
    if (window.localStorage.getItem(CHAVE_MIGRADO)) return 0

    const locais = listarLocais()
    if (locais.length === 0) return 0

    // O id do documento é o próprio id do orçamento: reexecutar (StrictMode,
    // segundo login) faz upsert idempotente, nunca duplica.
    await Promise.all(locais.map((orcamento) => setDoc(docDe(uid, orcamento.id), orcamento)))
    window.localStorage.setItem(CHAVE_MIGRADO, uid)
    return locais.length
  }

  return {
    async listar(uid) {
      const snapshot = await getDocs(colecao(uid))
      const validos = snapshot.docs
        .map((item) => paraSalvo(item.id, item.data()))
        .filter((orcamento): orcamento is OrcamentoSalvo => orcamento !== null)
      return ordenarPorCriadoEm(validos)
    },

    async obter(uid, id) {
      const snapshot = await getDoc(docDe(uid, id))
      return snapshot.exists() ? paraSalvo(snapshot.id, snapshot.data()) : null
    },

    async salvar(uid, orcamento) {
      await setDoc(docDe(uid, orcamento.id), orcamento)
      return orcamento
    },

    async remover(uid, id) {
      await deleteDoc(docDe(uid, id))
    },

    async duplicar(uid, id) {
      const snapshot = await getDoc(docDe(uid, id))
      if (!snapshot.exists()) return null

      const original = paraSalvo(snapshot.id, snapshot.data())
      if (!original) return null
      const copia: OrcamentoSalvo = {
        ...original,
        id: crypto.randomUUID(),
        criadoEm: new Date().toISOString(),
        cliente: { ...original.cliente, nome: `${original.cliente.nome} (cópia)` },
      }
      await setDoc(docDe(uid, copia.id), copia)
      return copia
    },

    migrarLocais,
  }
}

const CHAVE_E2E = 'mana-orcamentos:e2e'

function chaveE2E(uid: string): string {
  return `${CHAVE_E2E}:${uid}`
}

function lerE2E(uid: string): OrcamentoSalvo[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(chaveE2E(uid))
    const parsed: unknown = raw === null ? [] : JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const normalizado = normalizarOrcamentoSalvo(item)
      return normalizado ? [normalizado] : []
    })
  } catch {
    return []
  }
}

function gravarE2E(uid: string, lista: OrcamentoSalvo[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(chaveE2E(uid), JSON.stringify(lista))
}

/**
 * Implementação em memória usada **só** pelo Playwright: o E2E não fala com um
 * Firestore real. Mesmo contrato do serviço Firestore, guardado no localStorage
 * e escopado por `uid` para sobreviver ao reload da página.
 */
export function criarServicoOrcamentosE2E(): ServicoOrcamentos {
  return {
    async listar(uid) {
      return ordenarPorCriadoEm(lerE2E(uid))
    },
    async obter(uid, id) {
      return lerE2E(uid).find((orcamento) => orcamento.id === id) ?? null
    },
    async salvar(uid, orcamento) {
      const lista = lerE2E(uid)
      const indice = lista.findIndex((item) => item.id === orcamento.id)
      if (indice >= 0) lista[indice] = orcamento
      else lista.push(orcamento)
      gravarE2E(uid, lista)
      return orcamento
    },
    async remover(uid, id) {
      gravarE2E(uid, lerE2E(uid).filter((orcamento) => orcamento.id !== id))
    },
    async duplicar(uid, id) {
      const original = lerE2E(uid).find((orcamento) => orcamento.id === id)
      if (!original) return null
      const copia: OrcamentoSalvo = {
        ...original,
        id: crypto.randomUUID(),
        criadoEm: new Date().toISOString(),
        cliente: { ...original.cliente, nome: `${original.cliente.nome} (cópia)` },
      }
      gravarE2E(uid, [...lerE2E(uid), copia])
      return copia
    },
    // O E2E não migra: a própria implementação local já é o armazenamento.
    migrarLocais() {
      return Promise.resolve(0)
    },
  }
}

type EnvOrcamentos = {
  DEV?: boolean
  PROD?: boolean
  VITE_FIRESTORE_E2E?: string
}

export function usarFirestoreE2E(env: EnvOrcamentos = import.meta.env): boolean {
  return !env.PROD && Boolean(env.DEV) && env.VITE_FIRESTORE_E2E === 'true'
}

export const orcamentosService: ServicoOrcamentos = usarFirestoreE2E()
  ? criarServicoOrcamentosE2E()
  : criarServicoOrcamentosFirestore()
