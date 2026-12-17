import { describe, expect, it } from 'vitest'
import {
  condicaoComTotalAvista,
  condicaoPagamento,
  linkWhatsApp,
  mensagemWhatsApp,
} from '@/utils/whatsapp'
import { formatBRL } from '@/utils/money'

const template =
  'Oi{nome},\n\nSegue o orçamento da {empresa} para o evento{deData}{emCidade}.\nCondição: {condicao}.\nVálido por {validadeHoras}h.'

describe('mensagemWhatsApp', () => {
  it('interpola todos os placeholders preenchidos', () => {
    const texto = mensagemWhatsApp({
      template,
      nome: 'Maria',
      empresa: 'Maná',
      data: '15/11/2026',
      cidade: 'Fortaleza',
      condicao: 'a vista',
      validadeHoras: 48,
    })

    expect(texto).toContain('Oi, Maria,')
    expect(texto).toContain('da Maná')
    expect(texto).toContain('evento de 15/11/2026 (Fortaleza)')
    expect(texto).toContain('Condição: a vista.')
    expect(texto).toContain('Válido por 48h')
  })

  it('omite nome, data e cidade quando vazios', () => {
    const texto = mensagemWhatsApp({ template })
    expect(texto).toContain('Oi,')
    expect(texto).not.toContain('(undefined)')
    expect(texto).toContain('evento.')
    expect(texto).toContain('Condição: .')
    expect(texto).toContain('Válido por h')
  })

  it('aceita validade como string (config não numérica)', () => {
    const texto = mensagemWhatsApp({ template, validadeHoras: '48' })
    expect(texto).toContain('Válido por 48h')
  })

  it('trata $ e padrões especiais como texto literal', () => {
    const texto = mensagemWhatsApp({ template, nome: '$& $1 $$' })
    expect(texto).toContain('Oi, $& $1 $$,')
  })

  it('preserva o template quando não possui placeholders', () => {
    expect(mensagemWhatsApp({ template: 'Texto fixo' })).toBe('Texto fixo')
  })
})

describe('condicaoPagamento', () => {
  // PAMP-305: o texto não anuncia mais o percentual do desconto Pix.
  it('mostra somente "à vista no Pix", sem percentual de desconto', () => {
    expect(condicaoPagamento('pix', 10)).toBe('à vista no Pix')
    expect(condicaoPagamento('pix', 10)).toBe('à vista no Pix')
    expect(condicaoPagamento('pix', 10)).not.toMatch(/% de desconto/)
  })

  it('deriva o número de parcelas do cartão da config', () => {
    expect(condicaoPagamento('parcelado', 6)).toBe('parcelado em 6x no cartão')
  })
})

describe('condicaoComTotalAvista', () => {
  // PAMP-334: o total que segue a condição é o à vista. Sem o rótulo, o cliente
  // lê o valor como o total parcelado, que o atendente informa à parte.
  it('rotula o total como à vista, junto da condição', () => {
    const texto = condicaoComTotalAvista('parcelado em 10x no cartão', 760)
    expect(texto).toBe(
      `parcelado em 10x no cartão · total à vista a partir de ${formatBRL(760)}`,
    )
  })

  it('no Pix sai como "à vista no Pix · total à vista a partir de R$ X"', () => {
    const texto = condicaoComTotalAvista(condicaoPagamento('pix', 10), 760)
    expect(texto).toBe(`à vista no Pix · total à vista a partir de ${formatBRL(760)}`)
  })
})

describe('linkWhatsApp', () => {
  it('codifica o texto e usa wa.me sem telefone quando não informado', () => {
    const url = linkWhatsApp('Olá, tudo bem?', '')
    expect(url.startsWith('https://wa.me/?')).toBe(true)
    const params = new URL(url).searchParams
    expect(params.get('text')).toBe('Olá, tudo bem?')
    expect(params.has('phone')).toBe(false)
  })

  it('normaliza o telefone (remove máscara) e prefixa 55', () => {
    const url = linkWhatsApp('oi', '(85) 99999-9999')
    expect(new URL(url).searchParams.get('phone')).toBe('5585999999999')
  })

  it('ignora telefone com apenas máscara', () => {
    const url = linkWhatsApp('oi', '() -')
    expect(new URL(url).searchParams.has('phone')).toBe(false)
  })
})
