import { describe, expect, it } from 'vitest'
import { buildInitialIlhaState, ilhaReducer } from '@/contexts/ilhaReducer'
import { makeConfig } from '../../helpers'

describe('buildInitialIlhaState — deslocamento', () => {
  it('começa com o deslocamento desligado e o valor padrão da config da Ilha', () => {
    const state = buildInitialIlhaState(
      makeConfig({ pdf: { ilha: { deslocamentoPadrao: { valor: 90 } } } }),
    )

    expect(state.ilha.deslocamento).toEqual({ ativo: false, valor: 90 })
  })
})

describe('ilhaReducer — setDeslocamento', () => {
  it('atualiza só os campos informados, como no rodízio', () => {
    const inicial = buildInitialIlhaState(makeConfig())

    const ativado = ilhaReducer(inicial, {
      type: 'setDeslocamento',
      deslocamento: { ativo: true },
    })
    expect(ativado.ilha.deslocamento).toEqual({ ativo: true, valor: 60 })

    const ajustado = ilhaReducer(ativado, {
      type: 'setDeslocamento',
      deslocamento: { valor: 85 },
    })
    expect(ajustado.ilha.deslocamento).toEqual({ ativo: true, valor: 85 })
  })
})
