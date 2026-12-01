import { z } from 'zod'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const emailField = z
  .string()
  .trim()
  .min(1, 'Informe seu e-mail')
  .regex(EMAIL_REGEX, 'Informe um e-mail válido')

/**
 * Login: a senha é apenas obrigatória — a força/validade é decidida pelo
 * Firebase, e a tela mostra o erro real traduzido.
 *
 * `confirmacao` existe nos dois schemas para o formulário único manter o mesmo
 * tipo nos modos entrar/criar conta. No login ela é ignorada.
 */
export const loginSchema = z.object({
  email: emailField,
  senha: z.string().min(1, 'Informe sua senha'),
  confirmacao: z.string(),
})

/** Cadastro: senha mínima do Firebase e confirmação obrigatória. */
export const cadastroSchema = z
  .object({
    email: emailField,
    senha: z.string().min(6, 'A senha precisa ter ao menos 6 caracteres'),
    confirmacao: z.string().min(1, 'Confirme a senha'),
  })
  .refine((dados) => dados.senha === dados.confirmacao, {
    path: ['confirmacao'],
    message: 'As senhas não coincidem',
  })

export type AuthFormValues = z.infer<typeof cadastroSchema>

export type AuthModo = 'entrar' | 'cadastrar'
