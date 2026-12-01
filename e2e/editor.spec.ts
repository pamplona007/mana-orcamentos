import { expect, test } from '@playwright/test'
import {
  CIDADE,
  CLIENTE,
  abrirEditor,
  ajustarConvidados,
  preencherDadosBasicos,
} from './helpers'

test.describe('Editor do atendente', () => {
  test('abre a app no Editor com as seções do fluxo', async ({ page }) => {
    await abrirEditor(page)

    await expect(page.getByRole('heading', { name: 'Convidados' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Deslocamento' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Desconto' })).toBeVisible()
    await expect(page.getByTestId('total-equivalentes')).toHaveText('25')
  })

  test('preenche cliente, data, cidade e convidados e confere o total de adultos equivalentes', async ({
    page,
  }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)

    await expect(page.getByLabel('Nome do cliente')).toHaveValue(CLIENTE)
    await expect(page.getByLabel('Cidade e bairro')).toHaveValue(CIDADE)
    await expect(page.getByLabel('Data do evento')).toHaveValue('2026-12-20')

    await expect(page.getByText(/1 criança\(s\) 0-4 grátis/)).toBeVisible()
    await expect(page.getByText(/2 criança\(s\) 5-9 como meia/)).toBeVisible()
    await expect(page.getByText(/~7 pizzas se for por unidade/)).toBeVisible()
  })

  test('aplicar deslocamento e desconto reflete no resumo de desconto', async ({ page }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)

    const deslocamento = page.getByRole('button', { name: /^Deslocamento/ })
    await expect(deslocamento).toHaveAttribute('aria-pressed', 'false')
    await deslocamento.click()
    await expect(deslocamento).toHaveAttribute('aria-pressed', 'true')
    await page.getByLabel('Valor do deslocamento (R$)').fill('150')

    await page.getByLabel('Tipo').selectOption('percentual')
    await page.getByLabel('Percentual').fill('10')

    await expect(page.getByText('Desconto aplicado')).toBeVisible()
    await expect(page.getByText('10%', { exact: true })).toBeVisible()
  })
})
