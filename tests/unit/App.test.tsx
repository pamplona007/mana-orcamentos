import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { App } from '@/App'

describe('App', () => {
  it('monta os providers e as rotas e abre o Editor na rota raiz', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Cliente e evento' })).toBeInTheDocument()
  })
})
