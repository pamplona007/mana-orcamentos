import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = path.resolve(import.meta.dirname, '../..')

const lerConfig = () =>
  JSON.parse(
    fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'),
  ) as {
    framework?: string
    buildCommand?: string
    outputDirectory?: string
    rewrites?: Array<{ source: string; destination: string }>
  }

// A Vercel (preset Vite) não adiciona fallback de SPA por conta própria: sem um
// catch-all em `rewrites`, acessar um path client-side diretamente retorna 404
// em vez de servir o index.html (PAMP-301).
describe('configuração de deploy da Vercel', () => {
  it('o vercel.json é JSON válido', () => {
    expect(() => lerConfig()).not.toThrow()
  })

  it('declara o build do Vite e publica dist/', () => {
    const config = lerConfig()

    expect(config.framework).toBe('vite')
    expect(config.buildCommand).toBe('npm run build')
    expect(config.outputDirectory).toBe('dist')
  })

  it('tem um catch-all que serve o index.html para rotas client-side', () => {
    const config = lerConfig()

    expect(config.rewrites).toBeDefined()
    expect(config.rewrites).toContainEqual({
      source: '/(.*)',
      destination: '/index.html',
    })
  })
})
