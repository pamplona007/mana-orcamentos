import { describe, expect, it } from 'vitest'
import { codigoDoErro, mensagemErroAuth } from '@/utils/authErrors'

describe('authErrors', () => {
  it('traduz cada código conhecido do Firebase para pt-BR', () => {
    const casos: Array<[string, RegExp]> = [
      ['auth/invalid-credential', /E-mail ou senha inválidos/],
      ['auth/invalid-login-credentials', /E-mail ou senha inválidos/],
      ['auth/user-not-found', /E-mail ou senha inválidos/],
      ['auth/wrong-password', /E-mail ou senha inválidos/],
      ['auth/email-already-in-use', /já está em uso/],
      ['auth/weak-password', /muito fraca/],
      ['auth/invalid-email', /e-mail válido/],
      ['auth/missing-password', /Informe sua senha/],
      ['auth/too-many-requests', /Muitas tentativas/],
      ['auth/network-request-failed', /Falha de conexão/],
      ['auth/user-disabled', /desativada/],
    ]

    for (const [codigo, esperado] of casos) {
      expect(mensagemErroAuth({ code: codigo })).toMatch(esperado)
    }
  })

  it('usa a mensagem genérica para código desconhecido', () => {
    expect(mensagemErroAuth({ code: 'auth/qualquer-coisa' })).toMatch(
      /Não foi possível concluir/,
    )
  })

  it('usa a mensagem genérica quando o erro não tem código', () => {
    expect(mensagemErroAuth(new Error('boom'))).toMatch(/Não foi possível concluir/)
    expect(mensagemErroAuth(null)).toMatch(/Não foi possível concluir/)
    expect(mensagemErroAuth('texto')).toMatch(/Não foi possível concluir/)
    expect(mensagemErroAuth({ code: 42 })).toMatch(/Não foi possível concluir/)
  })

  it('codigoDoErro só devolve string', () => {
    expect(codigoDoErro({ code: 'auth/weak-password' })).toBe('auth/weak-password')
    expect(codigoDoErro({ code: 1 })).toBeUndefined()
    expect(codigoDoErro(undefined)).toBeUndefined()
    expect(codigoDoErro(42)).toBeUndefined()
  })
})
