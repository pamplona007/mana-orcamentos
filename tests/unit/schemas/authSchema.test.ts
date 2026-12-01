import { describe, expect, it } from 'vitest'
import { cadastroSchema, loginSchema } from '@/schemas/authSchema'

const base = { email: 'atendente@mana.test', senha: 'segredo1', confirmacao: '' }

describe('authSchema', () => {
  it('aceita login válido', () => {
    expect(loginSchema.safeParse(base).success).toBe(true)
  })

  it('exige e-mail', () => {
    const resultado = loginSchema.safeParse({ ...base, email: '   ' })
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.message).toMatch(/Informe seu e-mail/)
    }
  })

  it('rejeita e-mail com formato inválido', () => {
    const resultado = loginSchema.safeParse({ ...base, email: 'sem-arroba' })
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.message).toMatch(/e-mail válido/)
    }
  })

  it('exige senha no login', () => {
    expect(loginSchema.safeParse({ ...base, senha: '' }).success).toBe(false)
  })

  it('normaliza o e-mail removendo espaços nas pontas', () => {
    const resultado = loginSchema.safeParse({ ...base, email: '  atendente@mana.test  ' })
    expect(resultado.success).toBe(true)
    if (resultado.success) expect(resultado.data.email).toBe('atendente@mana.test')
  })

  it('aceita cadastro válido', () => {
    const resultado = cadastroSchema.safeParse({ ...base, confirmacao: 'segredo1' })
    expect(resultado.success).toBe(true)
  })

  it('exige senha com ao menos 6 caracteres no cadastro', () => {
    const resultado = cadastroSchema.safeParse({
      ...base,
      senha: '123',
      confirmacao: '123',
    })
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues.some((i) => /ao menos 6/.test(i.message))).toBe(true)
    }
  })

  it('exige confirmação preenchida no cadastro', () => {
    const resultado = cadastroSchema.safeParse({ ...base, confirmacao: '' })
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues.some((i) => /Confirme a senha/.test(i.message))).toBe(true)
    }
  })

  it('rejeita confirmação diferente da senha', () => {
    const resultado = cadastroSchema.safeParse({
      ...base,
      senha: 'segredo1',
      confirmacao: 'outrovalor',
    })
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues.some((i) => /não coincidem/.test(i.message))).toBe(true)
    }
  })
})
