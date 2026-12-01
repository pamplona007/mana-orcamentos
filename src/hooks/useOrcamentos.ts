import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import { orcamentosService } from '@/services/firestoreOrcamentos'
import type { OrcamentoSalvo } from '@/services/orcamentos'

export const orcamentosQueryKey = (uid: string | null) =>
  ['orcamentos', uid ?? 'anonimo'] as const

export function useOrcamentos() {
  const { user } = useAuth()
  const uid = user?.uid

  return useQuery({
    queryKey: orcamentosQueryKey(uid ?? null),
    queryFn: () => (uid ? orcamentosService.listar(uid) : Promise.resolve([])),
    enabled: Boolean(uid),
  })
}

function useInvalidarOrcamentos() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return () => {
    if (!user) return
    void queryClient.invalidateQueries({ queryKey: orcamentosQueryKey(user.uid) })
  }
}

export function useSalvarOrcamento() {
  const { user } = useAuth()
  const invalidar = useInvalidarOrcamentos()

  return useMutation({
    mutationFn: (orcamento: OrcamentoSalvo) => {
      if (!user) throw new Error('É preciso estar autenticado para salvar orçamentos.')
      return orcamentosService.salvar(user.uid, orcamento)
    },
    onSuccess: invalidar,
  })
}

export function useRemoverOrcamento() {
  const { user } = useAuth()
  const invalidar = useInvalidarOrcamentos()

  return useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error('É preciso estar autenticado para excluir orçamentos.')
      return orcamentosService.remover(user.uid, id)
    },
    onSuccess: invalidar,
  })
}

export function useDuplicarOrcamento() {
  const { user } = useAuth()
  const invalidar = useInvalidarOrcamentos()

  return useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error('É preciso estar autenticado para duplicar orçamentos.')
      return orcamentosService.duplicar(user.uid, id)
    },
    onSuccess: invalidar,
  })
}
