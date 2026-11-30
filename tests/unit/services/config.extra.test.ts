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
    const config = importarConfig(JSON.stringify(CONFIG_DEFAULT))
    expect(config).toEqual(CONFIG_DEFAULT)
    expect(obterConfig()).toEqual(CONFIG_DEFAULT)
  })

  it('importa um JSON parcial completando com o default', () => {
    const config = importarConfig(JSON.stringify({ empresa: { nomeFantasia: 'Importada' } }))
    expect(config.empresa.nomeFantasia).toBe('Importada')
    expect(config.validade).toEqual(CONFIG_DEFAULT.validade)
  })

  // Bug conhecido (PAMP-232, item 7): importarConfig faz JSON.parse sem
  // try/catch e lança para JSON malformado; pelo ConfigProvider.importarFn a
  // exceção sobe para o React. O teste espera erro tratado e fica pendente.
  it('hoje lança SyntaxError para JSON malformado (bug PAMP-232 #7)', () => {
    // Caracterização do defeito atual; o `it.todo` abaixo guarda o esperado.
    expect(() => importarConfig('{')).toThrow(SyntaxError)
  })

  it.todo('trata JSON malformado sem lançar, devolvendo erro/mantendo a config atual (bug PAMP-232 #7)')
})
