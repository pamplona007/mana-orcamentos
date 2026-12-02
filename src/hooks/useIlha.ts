import { useContext } from 'react'
import { IlhaContext, type IlhaCtx } from '@/contexts/ilhaContext'

export function useIlha(): IlhaCtx {
  const ctx = useContext(IlhaContext)
  if (!ctx) throw new Error('useIlha must be used within IlhaProvider')
  return ctx
}
