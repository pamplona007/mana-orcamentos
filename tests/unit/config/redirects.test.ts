import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { Navigate, type RouteObject } from 'react-router-dom'
import { appRoutes } from '@/config/routes'

function raiz(): RouteObject {
  const rota = appRoutes.find((item) => item.path === '/')
  if (!rota) throw new Error('rota raiz ausente')
  return rota
}

function filha(path: string): RouteObject | undefined {
  return raiz().children?.find((item) => item.path === path)
}

function destinoDe(path: string): string {
  const rota = filha(path)
  expect(rota, `rota ${path} ausente`).toBeTruthy()
  const elemento = rota?.element as ReactElement<{ to?: string }>
  expect(elemento.type).toBe(Navigate)
  return elemento.props.to ?? ''
}

describe('redirect das URLs legadas', () => {
  it('a raiz redireciona para o editor do rodízio', () => {
    const indice = raiz().children?.find((item) => item.index)
    const elemento = indice?.element as ReactElement<{ to?: string }>
    expect(elemento.type).toBe(Navigate)
    expect(elemento.props.to).toBe('/rodizio')
  })

  it('/preview e /history redirecionam para as rotas do rodízio', () => {
    expect(destinoDe('preview')).toBe('/rodizio?preview=1')
    expect(destinoDe('history')).toBe('/rodizio/historico')
  })

  it('mantém as rotas canônicas dos dois tipos e a de configurações', () => {
    const caminhos = new Set(raiz().children?.map((item) => item.path))
    for (const rota of [
      'rodizio',
      'rodizio/preview',
      'rodizio/historico',
      'ilha',
      'ilha/preview',
      'ilha/historico',
      'settings',
      'orcamentos',
    ]) {
      expect(caminhos.has(rota), `falta a rota ${rota}`).toBe(true)
    }
  })

  it('as rotas de preview redirecionam para a página única com o preview aberto', () => {
    expect(destinoDe('rodizio/preview')).toBe('/rodizio?preview=1')
    expect(destinoDe('ilha/preview')).toBe('/ilha?preview=1')
  })

  it('/orcamentos/novo continua abrindo o editor do rodízio dentro da área', () => {
    const area = filha('orcamentos')
    expect(area?.children?.map((item) => item.path)).toContain('novo')
  })
})
