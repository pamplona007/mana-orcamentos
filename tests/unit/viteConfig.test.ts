import { describe, expect, it } from 'vitest'
import config, { ehPacotePdf, ehPacoteReact } from '../../vite.config'

// O débito #37 existe porque a árvore inteira do `@react-pdf/renderer` caía no
// chunk do Preview. O grupo `pdf-renderer` isola esses pacotes; o grupo
// `react-vendor` mantém o React compartilhado fora do chunk do PDF. Sem a
// prioridade maior do React, o Rolldown arrastaria o runtime para o chunk do
// renderer e a entrada passaria a baixá-lo (regressão da PAMP-286).
describe('code splitting do renderer de PDF (débito #37)', () => {
  it('captura o renderer e suas dependências exclusivas de PDF', () => {
    const modulosPdf = [
      '/repo/node_modules/@react-pdf/renderer/index.js',
      '/repo/node_modules/@react-pdf/layout/lib/index.js',
      '/repo/node_modules/fontkit/dist/main.cjs',
      '/repo/node_modules/yoga-layout/dist/src/index.js',
      '/repo/node_modules/pdfkit/js/pdfkit.js',
      '/repo/node_modules/linebreak/src/linebreaker.js',
    ]

    for (const id of modulosPdf) {
      expect(ehPacotePdf(id), id).toBe(true)
    }
  })

  it('não captura o código da aplicação nem o runtime compartilhado', () => {
    const foraDoPdf = [
      '/repo/src/utils/calculo.ts',
      '/repo/src/pdf/utils.ts',
      '/repo/node_modules/react/index.js',
      '/repo/node_modules/react/jsx-runtime.js',
      '/repo/node_modules/react-dom/client.js',
      '/repo/node_modules/scheduler/index.js',
      '/repo/node_modules/react-router-dom/dist/index.js',
      '/repo/node_modules/@tabler/icons-react/dist/index.mjs',
    ]

    for (const id of foraDoPdf) {
      expect(ehPacotePdf(id), id).toBe(false)
    }
  })

  it('coloca React, React DOM e scheduler no grupo compartilhado', () => {
    for (const id of [
      '/repo/node_modules/react/index.js',
      '/repo/node_modules/react/jsx-runtime.js',
      '/repo/node_modules/react-dom/client.js',
      '/repo/node_modules/scheduler/index.js',
    ]) {
      expect(ehPacoteReact(id), id).toBe(true)
    }
    expect(ehPacoteReact('/repo/node_modules/@react-pdf/renderer/index.js')).toBe(false)
  })

  it('o grupo do React tem prioridade maior que o do PDF', () => {
    const grupos = config.build?.rolldownOptions?.output as {
      codeSplitting?: { groups?: { name: string; priority?: number }[] }
    }
    const lista = grupos.codeSplitting?.groups ?? []
    const react = lista.find((g) => g.name === 'react-vendor')
    const pdf = lista.find((g) => g.name === 'pdf-renderer')

    expect(react).toBeTruthy()
    expect(pdf).toBeTruthy()
    expect(react!.priority ?? 0).toBeGreaterThan(pdf!.priority ?? 0)
  })
})
