import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { AuthUser } from '@/types/auth'

const estado = vi.hoisted(() => ({
  usuario: null as AuthUser | null,
}))

vi.mock('@/services/auth', () => ({
  authService: {
    observarAuth: (observador: (usuario: AuthUser | null) => void) => {
      observador(estado.usuario)
      return () => {}
    },
    configurarPersistencia: () => Promise.resolve(),
    entrar: vi.fn(),
    cadastrar: vi.fn(),
    sair: vi.fn(),
  },
}))

import { App } from '@/App'

describe('App', () => {
  it('expõe o Editor na rota raiz quando há sessão', async () => {
    estado.usuario = { uid: 'uid-1', email: 'atendente@mana.test' }
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Cliente e evento' })).toBeInTheDocument()
  })

  it('mostra a tela de login quando não há sessão', async () => {
    estado.usuario = null
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Entrar na área administrativa' })).toBeInTheDocument()
  })
})
