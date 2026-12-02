import { createContext } from 'react'

/**
 * Verdadeiro enquanto a página é renderizada dentro de uma área aninhada
 * (`AreaShell`). As páginas usam isso para não repetir um `<h1>` quando o
 * cabeçalho da área já é o título principal.
 */
export const AreaAtivaContext = createContext(false)
