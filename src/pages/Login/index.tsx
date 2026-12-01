import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLocation, useNavigate } from 'react-router-dom'
import { IconArrowRight, IconLoader2, IconLock, IconMail } from '@tabler/icons-react'
import { useAuth } from '@/hooks/useAuth'
import { LoginBrandPanel } from '@/components/LoginBrandPanel'
import { SessionLoading } from '@/components/SessionLoading'
import { cadastroSchema, loginSchema, type AuthFormValues, type AuthModo } from '@/schemas/authSchema'
import { mensagemErroAuth } from '@/utils/authErrors'
import styles from './styles.module.scss'

function lerDestino(state: unknown): string {
  if (typeof state !== 'object' || state === null) return '/'
  const { from } = state as { from?: unknown }
  if (typeof from !== 'string') return '/'
  if (!from.startsWith('/') || from.startsWith('//')) return '/'
  return from
}

export function Login() {
  const { user, loading, signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [modo, setModo] = useState<AuthModo>('entrar')
  const [erro, setErro] = useState<string | null>(null)

  const destino = lerDestino(location.state)

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(modo === 'cadastrar' ? cadastroSchema : loginSchema),
    defaultValues: { email: '', senha: '', confirmacao: '' },
  })

  useEffect(() => {
    if (!loading && user) navigate(destino, { replace: true })
  }, [loading, user, destino, navigate])

  const trocarModo = (novo: AuthModo) => {
    if (novo === modo) return
    setModo(novo)
    setErro(null)
    clearErrors()
  }

  const aoEnviar = handleSubmit(async (dados) => {
    setErro(null)
    try {
      if (modo === 'entrar') {
        await signIn(dados.email, dados.senha)
      } else {
        await signUp(dados.email, dados.senha)
      }
    } catch (falha) {
      setErro(mensagemErroAuth(falha))
    }
  })

  if (loading) return <SessionLoading />

  const cadastrando = modo === 'cadastrar'

  return (
    <main className={styles.page}>
      <LoginBrandPanel />

      <section className={styles.formPanel}>
        <div className={styles.card}>
          {cadastrando && <p className={styles.cardEyebrow}>Primeiro acesso</p>}
          <h1 className={styles.title}>
            {cadastrando ? 'Criar conta da equipe' : 'Entrar na área administrativa'}
          </h1>
          <p className={styles.subtitle}>
            {cadastrando
              ? 'Cadastre um e-mail e uma senha para acessar a área administrativa.'
              : 'Use o e-mail e a senha da sua conta da equipe.'}
          </p>

          <div className={styles.modoToggle} role="group" aria-label="Modo de acesso">
            <button
              type="button"
              className={cadastrando ? styles.modo : `${styles.modo} ${styles.modoAtivo}`}
              aria-pressed={!cadastrando}
              onClick={() => trocarModo('entrar')}
            >
              Entrar
            </button>
            <button
              type="button"
              className={cadastrando ? `${styles.modo} ${styles.modoAtivo}` : styles.modo}
              aria-pressed={cadastrando}
              onClick={() => trocarModo('cadastrar')}
            >
              Criar conta
            </button>
          </div>

          <form
            className={styles.form}
            aria-label="Acesso à conta"
            onSubmit={(event) => void aoEnviar(event)}
            noValidate
          >
            <div className={styles.field}>
              <label className={styles.label} htmlFor="auth-email">
                E-mail
              </label>
              <div className={styles.inputWrap}>
                <IconMail size={18} aria-hidden="true" className={styles.inputIcon} />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@manapizzas.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'auth-email-erro' : undefined}
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <span id="auth-email-erro" className={styles.fieldError} role="alert">
                  {errors.email.message}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="auth-senha">
                Senha
              </label>
              <div className={styles.inputWrap}>
                <IconLock size={18} aria-hidden="true" className={styles.inputIcon} />
                <input
                  id="auth-senha"
                  type="password"
                  autoComplete={cadastrando ? 'new-password' : 'current-password'}
                  placeholder="••••••"
                  aria-invalid={Boolean(errors.senha)}
                  aria-describedby={errors.senha ? 'auth-senha-erro' : undefined}
                  {...register('senha')}
                />
              </div>
              {errors.senha && (
                <span id="auth-senha-erro" className={styles.fieldError} role="alert">
                  {errors.senha.message}
                </span>
              )}
            </div>

            {cadastrando && (
              <div className={styles.field}>
                <label className={styles.label} htmlFor="auth-confirmacao">
                  Confirmar senha
                </label>
                <div className={styles.inputWrap}>
                  <IconLock size={18} aria-hidden="true" className={styles.inputIcon} />
                  <input
                    id="auth-confirmacao"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••"
                    aria-invalid={Boolean(errors.confirmacao)}
                    aria-describedby={errors.confirmacao ? 'auth-confirmacao-erro' : undefined}
                    {...register('confirmacao')}
                  />
                </div>
                {errors.confirmacao && (
                  <span id="auth-confirmacao-erro" className={styles.fieldError} role="alert">
                    {errors.confirmacao.message}
                  </span>
                )}
              </div>
            )}

            {erro && (
              <p className={styles.alert} role="alert">
                {erro}
              </p>
            )}

            <button
              type="submit"
              className={styles.submit}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <IconLoader2 size={18} aria-hidden="true" className={styles.spin} />
                  {cadastrando ? 'Criando conta…' : 'Entrando…'}
                </>
              ) : (
                <>
                  {cadastrando ? 'Criar conta' : 'Entrar'}
                  <IconArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className={styles.footnote}>Acesso restrito à equipe da Maná Pizzas &amp; Eventos.</p>
        </div>
      </section>
    </main>
  )
}
