import path from 'node:path'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'

const RAIZ = path.resolve(import.meta.dirname, '../..')

// O bundle inicial não pode depender do chunk do renderer de PDF: o
// `@react-pdf/renderer` só é necessário na rota Preview. Sem esta garantia, o
// Rolldown arrasta o runtime do React para o chunk do PDF e a entrada passa a
// baixá-lo em qualquer page load (regressão apontada na revisão da PAMP-286).
describe('grafo de chunks do build de produção', () => {
  it('a entrada não importa nem pré-carrega o chunk do renderer de PDF', async () => {
    const resultado = await build({
      root: RAIZ,
      logLevel: 'silent',
      build: { write: false },
    })

    const saidas = Array.isArray(resultado) ? resultado : [resultado]
    const chunks = saidas.flatMap((r) =>
      'output' in r ? r.output.filter((a) => a.type === 'chunk') : [],
    )

    const nomes = chunks.map((c) => c.fileName)
    const chunkPdf = nomes.find((nome) => /pdf-renderer-[^/]*\.js$/.test(nome))
    expect(chunkPdf, 'chunk do renderer de PDF não foi gerado').toBeTruthy()

    const entrada = chunks.find((c) => c.isEntry && !c.isDynamicEntry)
    expect(entrada, 'chunk de entrada não encontrado').toBeTruthy()

    const importaPdf = entrada!.imports.some((imp) => /pdf-renderer-[^/]*\.js$/.test(imp))
    expect(importaPdf, `entrada importa ${chunkPdf} estático`).toBe(false)

    const html = saidas
      .flatMap((r) =>
        'output' in r ? r.output.filter((a) => a.type === 'asset' && a.fileName === 'index.html') : [],
      )
      .map((a) => String((a as { source: unknown }).source))
      .join('\n')

    if (html) {
      expect(html).not.toMatch(/modulepreload[^>]*pdf-renderer-/)
    }
  }, 60_000)
})
