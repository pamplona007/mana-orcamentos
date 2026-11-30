import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  exportarConfig,
  importarConfig,
  obterConfig,
  salvarConfig,
} from '@/services/config'
import { CONFIG_DEFAULT } from '@/types/config'

const STORAGE_KEY = 'mana-config:v1'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

function lerStorage(): unknown {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw === null ? null : JSON.parse(raw)
}

describe('obterConfig', () => {
  it('devolve o default e grava quando não há nada no storage', () => {
    expect(obterConfig()).toEqual(CONFIG_DEFAULT)
    expect(lerStorage()).toEqual(CONFIG_DEFAULT)
  })

  it('corrige validade.horas não numérico, preserva os irmãos válidos e regrava o storage', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        empresa: { nomeFantasia: 'Pizzaria Teste' },
        validade: { horas: 'abc' },
      }),
    )

    const config = obterConfig()

    expect(config.validade.horas).toBe(CONFIG_DEFAULT.validade.horas)
    expect(Number.isFinite(config.validade.horas)).toBe(true)
    expect(config.empresa.nomeFantasia).toBe('Pizzaria Teste')
    expect(config.empresa.whatsapp).toBe(CONFIG_DEFAULT.empresa.whatsapp)

    // O storage converge para um estado válido (e não guarda mais "abc").
    expect(lerStorage()).toEqual(config)
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toContain('"abc"')
  })

  it('completa uma config parcial com os defaults', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ validade: { horas: 12 } }),
    )

    const config = obterConfig()

    expect(config.validade.horas).toBe(12)
    expect(config.editor).toEqual(CONFIG_DEFAULT.editor)
    expect(config.pdf).toEqual(CONFIG_DEFAULT.pdf)
  })

  it('recupera de JSON inválido no storage e regrava o default', () => {
    window.localStorage.setItem(STORAGE_KEY, '{ isso não é json')

    expect(obterConfig()).toEqual(CONFIG_DEFAULT)
    expect(lerStorage()).toEqual(CONFIG_DEFAULT)
  })

  it('entrega uma validade numérica para Preview/PDF mesmo com storage corrompido', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ validade: { horas: 'abc' } }),
    )

    const { horas } = obterConfig().validade
    const validadeMs = Date.now() + horas * 3_600_000

    expect(Number.isNaN(validadeMs)).toBe(false)
    expect(Number.isFinite(new Date(validadeMs).getTime())).toBe(true)
  })

  it('não regrava o storage quando a config já está válida', () => {
    salvarConfig(CONFIG_DEFAULT)
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    expect(obterConfig()).toEqual(CONFIG_DEFAULT)
    expect(setItem).not.toHaveBeenCalled()
  })
})

function importarOk(json: string) {
  const resultado = importarConfig(json)
  if (!resultado.ok) throw new Error(resultado.erro)
  return resultado.config
}

describe('importarConfig', () => {
  it('sanitiza um JSON parcial antes de gravar', () => {
    const config = importarOk(
      JSON.stringify({ empresa: { nomeFantasia: 'Importada' } }),
    )

    expect(config.empresa.nomeFantasia).toBe('Importada')
    expect(config.validade).toEqual(CONFIG_DEFAULT.validade)
    expect(lerStorage()).toEqual(config)
  })

  it('sanitiza campos corrompidos antes de gravar', () => {
    const config = importarOk(
      JSON.stringify({
        validade: { horas: 'abc' },
        editor: { convidadosPadrao: { adultos: 'muitos' } },
        pdf: { adicionais: { parcelas: 0 } },
      }),
    )

    expect(config.validade.horas).toBe(CONFIG_DEFAULT.validade.horas)
    expect(config.editor.convidadosPadrao).toEqual(
      CONFIG_DEFAULT.editor.convidadosPadrao,
    )
    expect(config.pdf.adicionais.parcelas).toBe(1)
    expect(lerStorage()).toEqual(config)
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toContain('"abc"')
  })
})

describe('exportarConfig', () => {
  it('exporta a config já sanitizada', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ validade: { horas: 'abc' } }),
    )

    const exportado = JSON.parse(exportarConfig())

    expect(exportado.validade.horas).toBe(CONFIG_DEFAULT.validade.horas)
  })
})
