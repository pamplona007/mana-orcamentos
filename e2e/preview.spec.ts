import { statSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import {
  CIDADE,
  CLIENTE,
  WHATSAPP,
  abrirEditor,
  aguardarPdfPronto,
  ajustarConvidados,
  irParaPreview,
  preencherDadosBasicos,
} from './helpers'

test.describe('Preview, PDF e WhatsApp', () => {
  test.beforeEach(async ({ page }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)
    await irParaPreview(page)
  })

  test('mostra o resumo do orçamento montado no Editor', async ({ page }) => {
    await expect(page.getByText(CIDADE)).toBeVisible()
    await expect(page.getByText(/20 de dezembro de 2026/)).toBeVisible()
    await expect(page.getByRole('heading', { name: '13 pessoas', exact: true })).toBeVisible()
    await expect(page.getByText(/10 adultos/)).toBeVisible()
    await expect(page.getByText(/2 crianças \(5–9\) meia/)).toBeVisible()
    await expect(page.getByText(/1 crianças \(0–4\) grátis/)).toBeVisible()
  })

  test('renderiza o PDF no viewer (iframe com blob) e libera os downloads', async ({
    page,
  }) => {
    await aguardarPdfPronto(page)

    const src = await page.locator('iframe').getAttribute('src')
    expect(src).toMatch(/^blob:/)
  })

  test('baixa o PDF colorido e o PDF preto e branco', async ({ page }) => {
    await aguardarPdfPronto(page)

    const [colorido] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Baixar PDF', exact: true }).click(),
    ])
    expect(colorido.suggestedFilename()).toBe('orcamento-mana-maria-silva.pdf')
    const caminhoColorido = await colorido.path()
    expect(caminhoColorido).not.toBeNull()
    expect(statSync(caminhoColorido as string).size).toBeGreaterThan(1000)

    const [pretoBranco] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'PDF preto e branco', exact: true }).click(),
    ])
    expect(pretoBranco.suggestedFilename()).toBe('orcamento-mana-maria-silva-pb.pdf')
    const caminhoPretoBranco = await pretoBranco.path()
    expect(caminhoPretoBranco).not.toBeNull()
    expect(statSync(caminhoPretoBranco as string).size).toBeGreaterThan(1000)
  })

  test('link do WhatsApp carrega os dados do orçamento', async ({ page }) => {
    const href = await page
      .getByRole('link', { name: 'Enviar no WhatsApp', exact: true })
      .getAttribute('href')
    expect(href).toBeTruthy()

    const url = new URL(href as string)
    expect(url.origin + url.pathname).toBe('https://wa.me/')

    const telefoneEsperado = `55${WHATSAPP.replace(/\D/g, '')}`
    expect(url.searchParams.get('phone')).toBe(telefoneEsperado)

    const texto = url.searchParams.get('text') ?? ''
    expect(texto).toContain(CLIENTE)
    expect(texto).toContain(CIDADE)
    expect(texto).toContain('20 de dezembro de 2026')
    expect(texto).toContain('parcelado em 10x no cartão')
    expect(texto).toContain('Válido por 48h')
  })
})
