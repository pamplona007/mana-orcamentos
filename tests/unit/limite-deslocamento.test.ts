import { describe, expect, it } from 'vitest'

const fontes = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

describe('limite de deslocamento', () => {
  it('não tem "25 km" literal em src/ (a única origem é a config)', () => {
    const comLiteral = Object.entries(fontes)
      .filter(([, conteudo]) => /\b25 km\b/.test(conteudo))
      .map(([arquivo]) => arquivo)

    expect(comLiteral).toEqual([])
  })
})
