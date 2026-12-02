import { expect, test } from '@playwright/test'
import { aguardarPdfPronto, salvarOrcamento } from './helpers'

test.describe('Ilha de pizzas', () => {
  test('cria, salva, abre do histórico e gera o PDF', async ({ page }) => {
    await page.goto('/ilha')
    await expect(page.getByRole('heading', { name: 'Itens do orçamento' })).toBeVisible()

    await page.getByLabel('Nome do cliente').fill('Ilha Evento')
    await page.getByLabel('Data do evento').fill('2026-12-20')
    await page.getByLabel('Cidade e bairro').fill('Fortaleza, Aldeota')

    await page.getByRole('button', { name: 'Aumentar Pizza', exact: true }).click()
    await page.getByRole('button', { name: 'Aumentar Pizza', exact: true }).click()
    await page.getByLabel('Região de deslocamento').selectOption('fortaleza')

    // 2 pizzas × R$ 35 + R$ 60 de deslocamento.
    await expect(page.getByTestId('ilha-total')).toHaveText(/130,00/)

    await page
      .getByRole('group', { name: 'Ilha de pizzas' })
      .getByRole('link', { name: 'Preview', exact: true })
      .click()
    await expect(page.getByRole('heading', { name: 'Ilha Evento', exact: true })).toBeVisible()

    await salvarOrcamento(page)
    await aguardarPdfPronto(page)

    await page
      .getByRole('group', { name: 'Ilha de pizzas' })
      .getByRole('link', { name: 'Histórico', exact: true })
      .click()
    await expect(page.getByRole('heading', { name: '1 orçamento salvo' })).toBeVisible()
    await expect(page.getByText('Ilha de pizzas').first()).toBeVisible()

    await page.getByRole('button', { name: 'Abrir orçamento de Ilha Evento' }).click()
    await expect(page.getByRole('heading', { name: 'Ilha Evento', exact: true })).toBeVisible()
  })

  test('as URLs legadas continuam abrindo o conteúdo certo', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/rodizio$/)
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()

    await page.goto('/history')
    await expect(page).toHaveURL(/\/rodizio\/historico$/)
    await expect(page.getByRole('heading', { name: 'Histórico vazio' })).toBeVisible()

    await page.goto('/preview')
    await expect(page).toHaveURL(/\/rodizio\/preview$/)
    await expect(page.getByText('Pré-visualização do PDF')).toBeVisible()

    await page.goto('/orcamentos/novo')
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
  })
})
