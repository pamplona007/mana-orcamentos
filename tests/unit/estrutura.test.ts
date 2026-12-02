import { describe, expect, it } from 'vitest'

const LIMITE_LINHAS = 250

const arquivos = import.meta.glob('../../src/**/*.{ts,tsx,scss}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const nomes = Object.keys(arquivos).filter((caminho) => !caminho.endsWith('.d.ts'))

describe('estrutura do código', () => {
  // Objetivo do epic PAMP-221: arquivos pequenos com poucas responsabilidades.
  it('nenhum arquivo de src/ passa de 250 linhas', () => {
    const acima = nomes
      .map((caminho) => ({
        arquivo: caminho.replace('../../', ''),
        linhas: (arquivos[caminho]?.match(/\n/g) ?? []).length,
      }))
      .filter(({ linhas }) => linhas > LIMITE_LINHAS)

    expect(acima).toEqual([])
  })

  // Convenção do workspace: index.tsx + styles.module.scss. Componentes de
  // composição sem estilo próprio são isentos, mas a isenção precisa existir.
  it('toda pasta de componente tem styles.module.scss ou está na lista de isenção', () => {
    const isentos = new Set([
      'SettingsAdicionais',
      'SettingsCardapio',
      'SettingsEmpresa',
      'SettingsPadroes',
      'SettingsPrecos',
      'SettingsIlha',
      'SettingsValidade',
      'RequireAuth',
    ])
    const prefixo = '../../src/components/'
    const comIndex = nomes
      .filter((caminho) => caminho.startsWith(prefixo) && caminho.endsWith('/index.tsx'))
      .map((caminho) => caminho.slice(prefixo.length, -'/index.tsx'.length))
    const comEstilo = new Set(
      nomes
        .filter(
          (caminho) =>
            caminho.startsWith(prefixo) && caminho.endsWith('/styles.module.scss'),
        )
        .map((caminho) => caminho.slice(prefixo.length, -'/styles.module.scss'.length)),
    )
    const semEstilo = comIndex.filter((nome) => !comEstilo.has(nome) && !isentos.has(nome))

    expect(semEstilo).toEqual([])
  })

  // Fonte única de formatação de dinheiro: a Capa não deve refazer o formato.
  it('a Capa formata moeda por formatBRL', () => {
    const fonte = arquivos['../../src/pdf/pages/PageCapa.tsx'] ?? ''
    expect(fonte).not.toContain('toLocaleString')
    expect(fonte).toContain('formatBRL')
  })
})
