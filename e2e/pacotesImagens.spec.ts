import { expect, test } from '@playwright/test'
import { aguardarPdfPronto } from './helpers'

// PNG 1×1 transparente: pequeno o suficiente para caber no localStorage da config.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

test.describe('Imagens dos pacotes da Ilha', () => {
  test('envia a imagem em Configurações e ela aparece no editor e no PDF', async ({ page }) => {
    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: 'Imagens dos pacotes' })).toBeVisible()

    const preview = page.getByTestId('imagem-pacote-lanchinhos')
    await expect(preview).not.toHaveAttribute('src', /^data:image/)

    await page.getByLabel('Enviar imagem — Lanchinhos Maná').setInputFiles({
      name: 'lanchinhos.png',
      mimeType: 'image/png',
      buffer: PNG_1X1,
    })

    await expect(preview).toHaveAttribute('src', /^data:image\/png/)
    await expect(page.getByText('Imagem do cliente').first()).toBeVisible()

    // A imagem configurada chega ao editor da Ilha (recarregar a página prova
    // que a referência ficou persistida junto da config).
    await page.goto('/ilha')
    await expect(page.getByAltText('Pacote Lanchinhos Maná')).toHaveAttribute(
      'src',
      /^data:image\/png/,
    )

    await page.getByLabel('Nome do cliente').fill('Festa com imagem')
    await page.getByLabel('Data do evento').fill('2026-12-20')
    await page.getByLabel('Cidade e bairro').fill('Fortaleza, Aldeota')
    await page
      .getByRole('group', { name: 'Ilha de pizzas' })
      .getByRole('link', { name: 'Preview', exact: true })
      .click()
    await expect(page.getByRole('heading', { name: 'Festa com imagem', exact: true })).toBeVisible()

    // O PDF continua gerando com a imagem remota (data URL) no catálogo.
    await aguardarPdfPronto(page)
  })

  test('resetar volta para a arte padrão', async ({ page }) => {
    await page.goto('/settings')
    await page.getByLabel('Enviar imagem — Lanchinhos Maná').setInputFiles({
      name: 'lanchinhos.png',
      mimeType: 'image/png',
      buffer: PNG_1X1,
    })
    const preview = page.getByTestId('imagem-pacote-lanchinhos')
    await expect(preview).toHaveAttribute('src', /^data:image\/png/)

    await page.getByRole('button', { name: 'Usar imagem padrão' }).click()

    await expect(preview).not.toHaveAttribute('src', /^data:image/)
    await expect(page.getByText('Arte padrão').first()).toBeVisible()
  })
})
