import { expect, test } from '@playwright/test'

const semEstouro = async (page: import('@playwright/test').Page) => {
  const estouro = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(estouro, 'a página não pode rolar na horizontal').toBeLessThanOrEqual(0)
}

test.describe('Navegação por módulos e áreas', () => {
  test('a área de orçamentos tem subnavegação com item ativo', async ({ page }) => {
    await page.goto('/orcamentos')

    await expect(page.getByRole('heading', { level: 1, name: 'Orçamentos' })).toBeVisible()
    // O título da área é o único h1 da página (o Histórico rebaixa o dele).
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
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

    // A área continua marcada na navegação principal (sidebar).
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
    await expect(page).toHaveURL(/\/rodizio\?preview=1$/)
    await expect(
      page.getByRole('dialog').getByText('Pré-visualização do PDF'),
    ).toBeVisible()
    await expect(
      page
        .getByRole('navigation', { name: 'Navegação principal' })
        .getByRole('link', { name: 'Preview', exact: true }),
    ).toHaveCount(0)
  })
})

test.describe('navegação no desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('sidebar fixa à esquerda, sem botão de menu e sem estouro', async ({ page }) => {
    await page.goto('/')

    await expect(
      page.getByRole('navigation', { name: 'Navegação principal' }),
    ).toBeVisible()
    await expect(
      page.getByRole('complementary', { name: 'Barra lateral de navegação' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Abrir menu de navegação' })).toBeHidden()

    const grupo = page.getByRole('group', { name: 'Rodízio em casa' })
    await expect(grupo.getByRole('link', { name: 'Editor', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await semEstouro(page)
  })
})

test.describe('navegação em larguras intermediárias', () => {
  test.use({ viewport: { width: 900, height: 800 } })

  test('usa o drawer abaixo de 1024 e a sidebar a partir de 1024, sem estouro', async ({
    page,
  }) => {
    for (const width of [900, 1024, 1180]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
      await semEstouro(page)

      const abrir = page.getByRole('button', { name: 'Abrir menu de navegação' })
      if (width < 1024) {
        await expect(abrir).toBeVisible()
        await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeHidden()
      } else {
        await expect(abrir).toBeHidden()
        await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
      }
    }
  })
})

test.describe('navegação no celular', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('drawer abre, fecha com Esc e fecha ao navegar', async ({ page }) => {
    await page.goto('/')

    const abrir = page.getByRole('button', { name: 'Abrir menu de navegação' })
    const nav = page.getByRole('navigation', { name: 'Navegação principal' })

    await expect(abrir).toBeVisible()
    await expect(abrir).toHaveAttribute('aria-expanded', 'false')
    await expect(nav).toBeHidden()

    await abrir.click()
    await expect(abrir).toHaveAttribute('aria-expanded', 'true')
    await expect(nav).toBeVisible()
    await expect(page.getByRole('button', { name: 'Fechar menu de navegação' })).toBeVisible()

    // O foco entra no drawer e o Tab não vaza para o formulário atrás do scrim.
    await expect(
      page.getByRole('link', { name: 'Maná Pizzas & Eventos, início' }),
    ).toBeFocused()
    await expect(page.getByLabel('Nome do cliente')).not.toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('button', { name: 'Trocar para tema claro' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(nav).toBeHidden()
    await expect(abrir).toHaveAttribute('aria-expanded', 'false')
    await expect(abrir).toBeFocused()

    await abrir.click()
    await nav.getByRole('link', { name: 'Orçamentos', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Orçamentos' })).toBeVisible()
    await expect(nav).toBeHidden()
    await expect(abrir).toHaveAttribute('aria-expanded', 'false')
    await semEstouro(page)
  })
})
