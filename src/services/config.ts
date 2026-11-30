import { sanitizarConfig } from '@/schemas/configSchema'
import { CONFIG_DEFAULT, type Config } from '@/types/config'

const STORAGE_KEY = 'mana-config:v1'

function readRaw(): unknown {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeRaw(config: Config): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function obterConfig(): Config {
  const raw = readRaw()
  const config = sanitizarConfig(raw)
  if (JSON.stringify(raw) !== JSON.stringify(config)) {
    writeRaw(config)
  }
  return config
}

export function salvarConfig(config: Config): void {
  writeRaw(config)
}

export function restaurarConfig(): void {
  writeRaw(structuredClone(CONFIG_DEFAULT))
}

export function exportarConfig(): string {
  return JSON.stringify(obterConfig(), null, 2)
}

export type ResultadoImportacaoConfig =
  | { ok: true; config: Config }
  | { ok: false; erro: string }

export function importarConfig(json: string): ResultadoImportacaoConfig {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return { ok: false, erro: 'Arquivo de configuração inválido: JSON malformado.' }
  }
  const config = sanitizarConfig(parsed)
  writeRaw(config)
  return { ok: true, config }
}
