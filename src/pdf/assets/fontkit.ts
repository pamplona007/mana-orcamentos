import * as fontkit from 'fontkit'
import { amostraTtfPdf } from './fonts'

type Caixa = {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

type GlifoFontkit = {
  id: number
  _font?: FonteFontkit
  _getCBox?: (this: GlifoFontkit, internal?: boolean) => Caixa
}

type FonteFontkit = {
  loca?: { offsets: number[] }
  getGlyph(id: number): GlifoFontkit
}

type ConstrutorCaixa = new (minX?: number, minY?: number, maxX?: number, maxY?: number) => Caixa

function bytesDaDataUrl(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const texto = atob(base64)
  const bytes = new Uint8Array(texto.length)
  for (let i = 0; i < texto.length; i += 1) bytes[i] = texto.charCodeAt(i)
  return bytes
}

let aplicada = false

/**
 * fontkit 2.0.4 decodifica o cabeçalho Glyf do próximo glifo quando o glifo
 * atual não tem contorno (espaço, NBSP etc.), devolvendo uma caixa alheia.
 * Corrigimos apenas esse caso, sem editar `node_modules`, para que `npm ci`
 * limpo continue gerando PDF. Ver docs/ARQUITETURA.md (débito do fontkit).
 */
export function corrigirFontkit(): void {
  if (aplicada) return
  aplicada = true

  const fonte = fontkit.create(bytesDaDataUrl(amostraTtfPdf)) as FonteFontkit
  const amostra = fonte.getGlyph(0)
  const prototipo = Object.getPrototypeOf(amostra) as GlifoFontkit
  const original = prototipo._getCBox
  if (!original) return

  const caixaOriginal = original.call(amostra)
  const CaixaConstrutor = (caixaOriginal as unknown as { constructor: ConstrutorCaixa }).constructor

  prototipo._getCBox = function (internal?: boolean): Caixa {
    const offsets = this._font?.loca?.offsets
    const inicio = offsets?.[this.id]
    if (inicio !== undefined && inicio === offsets?.[this.id + 1]) {
      return Object.freeze(new CaixaConstrutor(0, 0, 0, 0))
    }
    return original.call(this, internal)
  }
}
