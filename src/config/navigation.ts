import type { TablerIcon } from '@tabler/icons-react'
import {
  IconAdjustments,
  IconClipboardList,
  IconEye,
  IconHistory,
  IconPencil,
  IconPlus,
} from '@tabler/icons-react'

/**
 * Registro único de navegação do app. O `AppShell` renderiza a navegação
 * principal a partir daqui e o `AreaShell` lê os `children` de uma área para
 * montar a subnavegação — adicionar um módulo é adicionar um item, não editar
 * os componentes de layout.
 */
export type NavItem = {
  id: string
  label: string
  path: string
  icon: TablerIcon
  order: number
  requiresAuth: boolean
  /** Rota exata (não marca como ativa em filhos). Áreas usam `false`. */
  end?: boolean
  /** Descrição curta exibida no cabeçalho da área. */
  description?: string
  /** Subnavegação de uma área aninhada. */
  children?: readonly NavItem[]
}

export type NavSection = {
  id: string
  /** Rótulo curto do grupo no menu lateral (ex.: o tipo de orçamento). */
  label: string
  /** Eyebrow acima do rótulo (ex.: "Tipo de orçamento", "Módulos"). */
  eyebrow?: string
  order: number
  items: readonly NavItem[]
}

export type NavMatch = {
  section: NavSection
  item: NavItem
}

export const NAVIGATION: readonly NavSection[] = [
  {
    id: 'tipo-rodizio',
    label: 'Rodízio em casa',
    eyebrow: 'Tipo de orçamento',
    order: 10,
    items: [
      {
        id: 'editor',
        label: 'Editor',
        path: '/rodizio',
        icon: IconPencil,
        order: 10,
        requiresAuth: true,
        end: true,
      },
      {
        id: 'preview',
        label: 'Preview',
        path: '/rodizio/preview',
        icon: IconEye,
        order: 20,
        requiresAuth: true,
        end: true,
      },
      {
        id: 'historico',
        label: 'Histórico',
        path: '/rodizio/historico',
        icon: IconHistory,
        order: 30,
        requiresAuth: true,
        end: true,
      },
    ],
  },
  {
    id: 'tipo-ilha',
    label: 'Ilha de pizzas',
    eyebrow: 'Tipo de orçamento',
    order: 20,
    items: [
      {
        id: 'ilha-editor',
        label: 'Editor',
        path: '/ilha',
        icon: IconPencil,
        order: 10,
        requiresAuth: true,
        end: true,
      },
      {
        id: 'ilha-preview',
        label: 'Preview',
        path: '/ilha/preview',
        icon: IconEye,
        order: 20,
        requiresAuth: true,
        end: true,
      },
      {
        id: 'ilha-historico',
        label: 'Histórico',
        path: '/ilha/historico',
        icon: IconHistory,
        order: 30,
        requiresAuth: true,
        end: true,
      },
    ],
  },
  {
    id: 'gestao',
    label: 'Gestão',
    eyebrow: 'Módulos',
    order: 30,
    items: [
      {
        id: 'orcamentos',
        label: 'Orçamentos',
        path: '/orcamentos',
        icon: IconClipboardList,
        order: 10,
        requiresAuth: true,
        description:
          'Todos os orçamentos salvos, com filtro por tipo. Para criar um novo, abra o Editor do tipo na navegação.',
        children: [
          {
            id: 'orcamentos-lista',
            label: 'Lista',
            path: '/orcamentos',
            icon: IconHistory,
            order: 10,
            requiresAuth: true,
            end: true,
          },
          {
            id: 'orcamentos-novo',
            label: 'Novo orçamento',
            path: '/orcamentos/novo',
            icon: IconPlus,
            order: 20,
            requiresAuth: true,
            end: true,
          },
        ],
      },
      {
        id: 'configuracoes',
        label: 'Configurações',
        path: '/settings',
        icon: IconAdjustments,
        order: 20,
        requiresAuth: true,
        end: true,
      },
    ],
  },
]

/** Seções na ordem de exibição (cópia rasa e ordenada). */
export function sectionsOrdenadas(): readonly NavSection[] {
  return [...NAVIGATION].sort((a, b) => a.order - b.order)
}

/** Itens de uma seção na ordem de exibição. */
export function itensOrdenados(section: NavSection): readonly NavItem[] {
  return [...section.items].sort((a, b) => a.order - b.order)
}

/** Busca um item de navegação (inclusive dentro de áreas) pelo id. */
export function encontrarItem(id: string): NavItem | undefined {
  for (const section of NAVIGATION) {
    for (const item of section.items) {
      if (item.id === id) return item
      const filho = item.children?.find((child) => child.id === id)
      if (filho) return filho
    }
  }
  return undefined
}

/** Área aninhada configurada no registro, se existir. */
export function encontrarArea(id: string): NavItem | undefined {
  return NAVIGATION.flatMap((section) => section.items).find(
    (item) => item.id === id && item.children && item.children.length > 0,
  )
}

function pontuarRota(path: string, pathname: string): number {
  if (path === '/') return pathname === '/' ? 1 : -1
  if (pathname === path) return path.length + 1
  if (pathname.startsWith(`${path}/`)) return path.length
  return -1
}

/**
 * Item de navegação correspondente à rota atual, junto da seção a que
 * pertence. Usado no contexto do topo ("Tipo de orçamento · Editor").
 */
export function encontrarItemAtivo(pathname: string): NavMatch | undefined {
  let melhor: { section: NavSection; item: NavItem; pontos: number } | undefined

  for (const section of NAVIGATION) {
    for (const item of section.items) {
      const candidatos = [item, ...(item.children ?? [])]
      for (const candidato of candidatos) {
        const pontos = pontuarRota(candidato.path, pathname)
        if (pontos > 0 && (!melhor || pontos > melhor.pontos)) {
          melhor = { section, item: candidato, pontos }
        }
      }
    }
  }

  return melhor ? { section: melhor.section, item: melhor.item } : undefined
}
