import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  exportarConfig,
  importarConfig,
  obterConfig,
  restaurarConfig,
  salvarConfig,
} from '@/services/config'
import { CONFIG_DEFAULT } from '@/types/config'
import { makeConfig } from '../../helpers'

const STORAGE_KEY = 'mana-config:v1'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('salvarConfig', () => {
  it('grava a config completa no storage', () => {
    const config = makeConfig({ validade: { horas: 12 } })
    salvarConfig(config)
    expect(obterConfig()).toEqual(config)
  })
})

describe('restaurarConfig', () => {
  it('regrava o default depois de uma config alterada', () => {
    salvarConfig(makeConfig({ empresa: { nomeFantasia: 'Outra' }, validade: { horas: 1 } }))
    restaurarConfig()
    expect(obterConfig()).toEqual(CONFIG_DEFAULT)
  })

  it('não compartilha referência com o CONFIG_DEFAULT', () => {
    restaurarConfig()
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('Maná Pizzas & Eventos')
  })
})

describe('exportarConfig', () => {
  it('devolve JSON indentado e reimportável', () => {
    salvarConfig(makeConfig({ validade: { horas: 24 } }))
    const json = exportarConfig()
    expect(json).toContain('\n  ')
    expect(JSON.parse(json).validade.horas).toBe(24)
  })
})

describe('importarConfig', () => {
  it('importa um JSON completo', () => {
    const resultado = importarConfig(JSON.stringify(CONFIG_DEFAULT))
    expect(resultado.ok).toBe(true)
    if (!resultado.ok) throw new Error(resultado.erro)
    expect(resultado.config).toEqual(CONFIG_DEFAULT)
    expect(obterConfig()).toEqual(CONFIG_DEFAULT)
  })

  it('importa um JSON parcial completando com o default', () => {
    const resultado = importarConfig(JSON.stringify({ empresa: { nomeFantasia: 'Importada' } }))
    expect(resultado.ok).toBe(true)
    if (!resultado.ok) throw new Error(resultado.erro)
    expect(resultado.config.empresa.nomeFantasia).toBe('Importada')
    expect(resultado.config.validade).toEqual(CONFIG_DEFAULT.validade)
  })

  // Regressão (PAMP-262 / PAMP-232 item 7): JSON malformado não pode lançar
  // para o React nem sobrescrever a config atual no storage.
  it('trata JSON malformado sem lançar e mantém a config atual', () => {
    salvarConfig(makeConfig({ validade: { horas: 7 } }))
    const antes = obterConfig()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    const resultado = importarConfig('{')

    expect(resultado.ok).toBe(false)
    expect(obterConfig()).toEqual(antes)
    expect(setItem).not.toHaveBeenCalled()
  })

  it('propaga falha de escrita em vez de mascará-la como JSON inválido', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError')
    })

    expect(() => importarConfig(JSON.stringify(CONFIG_DEFAULT))).toThrow(DOMException)
  })
})
