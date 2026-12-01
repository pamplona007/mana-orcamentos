import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User, UserCredential } from 'firebase/auth'

const firebaseAuth = vi.hoisted(() => ({ authFake: true }))

vi.mock('@/lib/firebase', () => ({
  firebase: { auth: firebaseAuth, app: {}, db: {} },
}))

vi.mock('firebase/auth', () => ({
  browserLocalPersistence: 'persistencia-local',
  onAuthStateChanged: vi.fn(),
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
}))

import {
  CHAVE_AUTH_E2E,
  authService,
  criarServicoAuthE2E,
  criarServicoAuthFirebase,
  usarAuthE2E,
} from '@/services/auth'
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'

const usuario = { uid: 'uid-1', email: 'atendente@mana.test' } as User

function credencial(user: User): UserCredential {
  return { user } as UserCredential
}

beforeEach(() => {
  vi.mocked(onAuthStateChanged).mockReturnValue(() => {})
  vi.mocked(setPersistence).mockResolvedValue(undefined)
  vi.mocked(signInWithEmailAndPassword).mockResolvedValue(credencial(usuario))
  vi.mocked(createUserWithEmailAndPassword).mockResolvedValue(credencial(usuario))
  vi.mocked(signOut).mockResolvedValue(undefined)
})

afterEach(() => {
  window.localStorage.clear()
})

describe('criarServicoAuthFirebase', () => {
  const servico = criarServicoAuthFirebase()

  it('assina onAuthStateChanged e traduz o usuário', () => {
    const observador = vi.fn()
    servico.observarAuth(observador)

    expect(onAuthStateChanged).toHaveBeenCalledWith(firebaseAuth, expect.any(Function))

    const callback = vi.mocked(onAuthStateChanged).mock.calls[0]?.[1] as
      | ((user: User | null) => void)
      | undefined
    callback?.(usuario)
    expect(observador).toHaveBeenLastCalledWith({ uid: 'uid-1', email: 'atendente@mana.test' })

    callback?.(null)
    expect(observador).toHaveBeenLastCalledWith(null)
  })

  it('configura a persistência local', async () => {
    await servico.configurarPersistencia()
    expect(setPersistence).toHaveBeenCalledWith(firebaseAuth, browserLocalPersistence)
  })

  it('entra com e-mail e senha', async () => {
    const resultado = await servico.entrar('atendente@mana.test', 'segredo1')
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      firebaseAuth,
      'atendente@mana.test',
      'segredo1',
    )
    expect(resultado).toEqual({ uid: 'uid-1', email: 'atendente@mana.test' })
  })

  it('cadastra com e-mail e senha', async () => {
    const resultado = await servico.cadastrar('atendente@mana.test', 'segredo1')
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      firebaseAuth,
      'atendente@mana.test',
      'segredo1',
    )
    expect(resultado).toEqual({ uid: 'uid-1', email: 'atendente@mana.test' })
  })

  it('sai da conta', async () => {
    await servico.sair()
    expect(signOut).toHaveBeenCalledWith(firebaseAuth)
  })
})

describe('criarServicoAuthE2E', () => {
  it('começa autenticado por padrão', () => {
    const servico = criarServicoAuthE2E()
    const observador = vi.fn()
    servico.observarAuth(observador)

    expect(observador).toHaveBeenCalledWith({
      uid: 'e2e-atendente',
      email: 'atendente@mana.test',
    })
  })

  it('entra, notifica ouvintes e persiste o e-mail', async () => {
    const servico = criarServicoAuthE2E()
    const observador = vi.fn()
    servico.observarAuth(observador)

    const usuarioLogado = await servico.entrar('novo@mana.test', 'segredo1')

    expect(usuarioLogado).toEqual({ uid: 'e2e-novo@mana.test', email: 'novo@mana.test' })
    expect(window.localStorage.getItem(CHAVE_AUTH_E2E)).toBe('novo@mana.test')
    expect(observador).toHaveBeenLastCalledWith({
      uid: 'e2e-novo@mana.test',
      email: 'novo@mana.test',
    })
  })

  it('cadastra como um login', async () => {
    const servico = criarServicoAuthE2E()
    const usuarioLogado = await servico.cadastrar('cadastro@mana.test', 'segredo1')
    expect(usuarioLogado.email).toBe('cadastro@mana.test')
  })

  it('sai e passa a reportar sessão nula', async () => {
    const servico = criarServicoAuthE2E()
    const observador = vi.fn()
    servico.observarAuth(observador)

    await servico.sair()

    expect(observador).toHaveBeenLastCalledWith(null)
    expect(window.localStorage.getItem(CHAVE_AUTH_E2E)).toBe('')
  })

  it('para de notificar depois do unsubscribe', async () => {
    const servico = criarServicoAuthE2E()
    const observador = vi.fn()
    const cancelar = servico.observarAuth(observador)
    observador.mockClear()

    cancelar()
    await servico.entrar('outro@mana.test', 'segredo1')

    expect(observador).not.toHaveBeenCalled()
  })

  it('configurarPersistencia resolve imediatamente', async () => {
    await expect(criarServicoAuthE2E().configurarPersistencia()).resolves.toBeUndefined()
  })
})

describe('seleção do serviço', () => {
  it('liga o E2E só com DEV e a flag', () => {
    expect(usarAuthE2E({ DEV: true, VITE_AUTH_E2E: 'true' })).toBe(true)
    expect(usarAuthE2E({ DEV: true, VITE_AUTH_E2E: 'false' })).toBe(false)
    expect(usarAuthE2E({ DEV: false, VITE_AUTH_E2E: 'true' })).toBe(false)
    expect(usarAuthE2E({ DEV: true, PROD: true, VITE_AUTH_E2E: 'true' })).toBe(false)
    expect(usarAuthE2E({})).toBe(false)
  })

  it('exporta o serviço Firebase fora do modo E2E', () => {
    expect(authService).toBeDefined()
    expect(typeof authService.entrar).toBe('function')
  })
})
