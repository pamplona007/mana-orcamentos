import { expect, test } from '@playwright/test'
import { abrirEditor } from './helpers'

const EMAIL = 'atendente@mana.test'
const SENHA = 'segredo1'

test.describe('Autenticação', () => {
  test('sai, protege rota privada e volta ao destino depois do login', async ({ page }) => {
    await abrirEditor(page)
    await expect(page.getByText(EMAIL)).toBeVisible()

    await page.getByRole('button', { name: 'Sair da conta' }).click()
    await expect(page.getByRole('heading', { name: 'Entrar na área administrativa' })).toBeVisible()

    await page.goto('/history')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: 'Entrar na área administrativa' })).toBeVisible()

    await page.getByLabel('E-mail').fill(EMAIL)
    await page.getByLabel('Senha', { exact: true }).fill(SENHA)
    await page.locator('form').getByRole('button', { name: 'Entrar' }).click()

    await expect(page).toHaveURL(/\/rodizio\/historico$/)
    await expect(page.getByRole('heading', { name: 'Histórico vazio' })).toBeVisible()
    await expect(page.getByText(EMAIL)).toBeVisible()
  })

  test('cria conta e entra direto no app', async ({ page }) => {
    await abrirEditor(page)
    await page.getByRole('button', { name: 'Sair da conta' }).click()

    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByRole('heading', { name: 'Criar conta da equipe' })).toBeVisible()

    await page.getByLabel('E-mail').fill('nova@mana.test')
    await page.getByLabel('Senha', { exact: true }).fill(SENHA)
    await page.getByLabel('Confirmar senha').fill(SENHA)
    await page.locator('form').getByRole('button', { name: 'Criar conta' }).click()

    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
    await expect(page.getByText('nova@mana.test')).toBeVisible()
  })

  test('mostra erro em pt-BR quando o e-mail é inválido', async ({ page }) => {
    await abrirEditor(page)
    await page.getByRole('button', { name: 'Sair da conta' }).click()

    await page.getByLabel('E-mail').fill('sem-arroba')
    await page.getByLabel('Senha', { exact: true }).fill(SENHA)
    await page.locator('form').getByRole('button', { name: 'Entrar' }).click()

    await expect(page.getByText('Informe um e-mail válido')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Entrar na área administrativa' })).toBeVisible()
  })
})
