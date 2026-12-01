import { expect, test } from '@playwright/test'

test.describe('Navegação por módulos e áreas', () => {
  test('a área de orçamentos tem subnavegação com item ativo', async ({ page }) => {
    await page.goto('/orcamentos')

    await expect(page.getByRole('heading', { level: 1, name: 'Orçamentos' })).toBeVisible()
    const subnav = page.getByRole('navigation', { name: 'Navegação da área Orçamentos' })
    await expect(subnav).toBeVisible()

    const lista = subnav.getByRole('link', { name: 'Lista', exact: true })
    const novo = subnav.getByRole('link', { name: 'Novo orçamento', exact: true })
    await expect(lista).toHaveAttribute('aria-current', 'page')
    await expect(novo).not.toHaveAttribute('aria-current', 'page')

    await novo.click()
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
    await expect(novo).toHaveAttribute('aria-current', 'page')
    await expect(lista).not.toHaveAttribute('aria-current', 'page')

    // A área continua marcada na navegação principal.
    await expect(
      page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', {
        name: 'Orçamentos',
        exact: true,
      }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('as URLs antigas continuam acessíveis', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()

    await page.goto('/history')
    await expect(page.getByRole('heading', { name: 'Histórico vazio' })).toBeVisible()

    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: 'Ajustes da pizzaria' })).toBeVisible()

    await page.goto('/preview')
    await expect(page.getByText('Pré-visualização do PDF')).toBeVisible()
  })
})

test.describe('navegação no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('abre o menu, navega para uma área e fecha o menu', async ({ page }) => {
    await page.goto('/')

    const abrir = page.getByRole('button', { name: 'Abrir menu de navegação' })
    await expect(abrir).toBeVisible()
    await expect(abrir).toHaveAttribute('aria-expanded', 'false')

    await abrir.click()
    await expect(page.getByRole('button', { name: 'Fechar menu de navegação' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )

    const nav = page.getByRole('navigation', { name: 'Navegação principal' })
    await nav.getByRole('link', { name: 'Orçamentos', exact: true }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Orçamentos' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Abrir menu de navegação' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
