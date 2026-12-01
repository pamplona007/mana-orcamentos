import { useContext } from 'react'
import { AreaAtivaContext } from '@/contexts/areaContext'

/** Indica se a página atual está dentro de uma área aninhada. */
export function useAreaAtiva(): boolean {
  return useContext(AreaAtivaContext)
}
