/**
 * Serviço de orçamentos em memória para os testes de componente/página.
 *
 * Os testes fazem `vi.mock('@/services/firestoreOrcamentos')` apontando para
 * este singleton, então Histórico, Preview e os hooks do React Query usam a
 * mesma lista — e o teste controla o conteúdo com `semearFake`.
 */
import type { ServicoOrcamentos } from '@/services/firestoreOrcamentos'
import type { OrcamentoSalvo } from '@/services/orcamentos'

type ModoFalha = 'leitura' | 'escrita' | null

let itens: OrcamentoSalvo[] = []
let modoFalha: ModoFalha = null
let salvarSuspenso: Promise<void> | null = null

function ordenar(lista: OrcamentoSalvo[]): OrcamentoSalvo[] {
  return [...lista].sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  )
}

function quebrar(esperado: Exclude<ModoFalha, null>): void {
  if (modoFalha === esperado) throw new Error(`falha simulada de ${esperado}`)
}

export const fakeOrcamentosService: ServicoOrcamentos = {
  async listar() {
    quebrar('leitura')
    return ordenar(itens)
  },
  async obter(_uid, id) {
    quebrar('leitura')
    return itens.find((orcamento) => orcamento.id === id) ?? null
  },
  async salvar(_uid, orcamento) {
    quebrar('escrita')
    if (salvarSuspenso) await salvarSuspenso
    const indice = itens.findIndex((item) => item.id === orcamento.id)
    if (indice >= 0) itens[indice] = orcamento
    else itens.push(orcamento)
    return orcamento
  },
  async remover(_uid, id) {
    quebrar('escrita')
    itens = itens.filter((orcamento) => orcamento.id !== id)
  },
  async duplicar(_uid, id) {
    quebrar('escrita')
    const original = itens.find((orcamento) => orcamento.id === id)
    if (!original) return null
    const copia: OrcamentoSalvo = {
      ...original,
      id: crypto.randomUUID(),
      criadoEm: new Date().toISOString(),
      cliente: { ...original.cliente, nome: `${original.cliente.nome} (cópia)` },
    }
    itens.push(copia)
    return copia
  },
  async migrarLocais() {
    return 0
  },
}

/** Faz as próximas leituras (`leitura`) ou escritas (`escrita`) rejeitarem. */
export function definirFalhaFake(modo: ModoFalha): void {
  modoFalha = modo
}

/**
 * Segura a próxima escrita de "Salvar" até o retorno da função ser chamado —
 * permite observar o estado `isPending` (botão desabilitado) no teste.
 */
export function segurarSalvarFake(): () => void {
  let liberar: () => void = () => {}
  salvarSuspenso = new Promise<void>((resolve) => {
    liberar = resolve
  })
  return () => {
    salvarSuspenso = null
    liberar()
  }
}

export function resetFakeOrcamentos(): void {
  itens = []
  modoFalha = null
  salvarSuspenso = null
}

export function semearFake(orcamento: OrcamentoSalvo): void {
  itens.push(orcamento)
}

export function listarFake(): OrcamentoSalvo[] {
  return ordenar(itens)
}
