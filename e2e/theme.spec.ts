import { expect, test } from '@playwright/test'

test.describe('Tema claro/escuro', () => {
  test('alterna o tema e persiste após recarregar', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    const paraClaro = page.getByRole('button', { name: 'Trocar para tema claro' })
    await expect(paraClaro).toBeVisible()

    await paraClaro.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByRole('button', { name: 'Trocar para tema escuro' })).toBeVisible()

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.getByRole('button', { name: 'Trocar para tema escuro' })).toBeVisible()

    await page.getByRole('button', { name: 'Trocar para tema escuro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })
})
