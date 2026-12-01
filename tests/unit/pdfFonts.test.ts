import { describe, expect, it } from 'vitest'
import * as fontkit from 'fontkit'
import { amostraTtfPdf, fontesPdf } from '@/pdf/assets/fonts'
import { corrigirFontkit } from '@/pdf/assets/fontkit'
import htmlIndex from '../../index.html?raw'

type Caixa = { minX: number; minY: number; maxX: number; maxY: number }
type Glifo = { cbox: Caixa }
type Fonte = { loca: { offsets: number[] }; getGlyph(id: number): Glifo }

function bytesDaDataUrl(dataUrl: string): Uint8Array {
  const texto = atob(dataUrl.slice(dataUrl.indexOf(',') + 1))
  const bytes = new Uint8Array(texto.length)
  for (let i = 0; i < texto.length; i += 1) bytes[i] = texto.charCodeAt(i)
  return bytes
}

function criarFonte(dataUrl: string): Fonte {
  return fontkit.create(bytesDaDataUrl(dataUrl)) as Fonte
}

function idDeGlifoVazio(fonte: Fonte): number {
  const { offsets } = fonte.loca
  const id = offsets.findIndex((offset, i) => offset === offsets[i + 1])
  if (id < 0) throw new Error('nenhum glifo vazio encontrado na amostra')
  return id
}

describe('fontes do PDF', () => {
  it('carrega os TTF como data URL do bundle, não do public', () => {
    const fontes = [...fontesPdf.fraunces, ...fontesPdf.inter]
    expect(fontes).toHaveLength(8)
    for (const fonte of fontes) {
      expect(fonte.src.startsWith('data:font/ttf;base64,')).toBe(true)
    }
  })

  it('registra as mesmas faces de Fraunces da web, incluindo bold-italic', () => {
    const faces = fontesPdf.fraunces.map((f) => `${f.fontWeight}/${f.fontStyle ?? 'normal'}`)
    expect(faces.sort()).toEqual(['400/italic', '400/normal', '700/italic', '700/normal'])
  })

  it('registra as faces de Inter usadas pela web', () => {
    const faces = fontesPdf.inter.map((f) => `${f.fontWeight}/${f.fontStyle ?? 'normal'}`)
    expect(faces.sort()).toEqual(['400/normal', '500/normal', '600/normal', '700/normal'])
  })

  it('corrige a caixa de glifos sem contorno (workaround do fontkit)', () => {
    const antes = criarFonte(amostraTtfPdf)
    const idVazio = idDeGlifoVazio(antes)
    expect(antes.getGlyph(idVazio).cbox).not.toMatchObject({ maxX: 0, maxY: 0 })

    corrigirFontkit()

    const depois = criarFonte(amostraTtfPdf)
    expect(depois.getGlyph(idVazio).cbox).toMatchObject({ minX: 0, minY: 0, maxX: 0, maxY: 0 })
  })

  it('preserva a caixa dos glifos com contorno (só o glifo vazio é corrigido)', () => {
    corrigirFontkit()
    const fonte = criarFonte(amostraTtfPdf)
    const { offsets } = fonte.loca
    const id = offsets.findIndex(
      (offset, i, todos) => i + 1 < todos.length && offset !== todos[i + 1],
    )
    if (id < 0) throw new Error('nenhum glifo com contorno encontrado na amostra')

    const caixa = fonte.getGlyph(id).cbox
    expect(caixa.maxX).toBeGreaterThan(0)
    expect(caixa.maxY).toBeGreaterThan(0)
  })
})

describe('index.html', () => {
  it('aponta o favicon para um asset existente', () => {
    expect(htmlIndex).not.toContain('/favicon.svg')
    expect(htmlIndex).toContain('href="/logo-mana.png"')
  })
})
