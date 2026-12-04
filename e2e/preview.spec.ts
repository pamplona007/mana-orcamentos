import { statSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import {
  CIDADE,
  CLIENTE,
  WHATSAPP,
  abrirEditor,
  aguardarPdfPronto,
  ajustarConvidados,
  ativarDeslocamento,
  baixarPdfPelaBarra,
  contarPaginasPdf,
  irParaPreview,
  preencherDadosBasicos,
} from './helpers'

// capa, cardápio, comparativo (3 planos lado a lado), plano 4 e condições.
const PAGINAS_PDF_RODIZIO = 5

test.describe('Página única, preview, PDF e WhatsApp', () => {
  test.beforeEach(async ({ page }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)
  })

  test('mostra o resumo do orçamento montado no Editor dentro do preview', async ({ page }) => {
    await irParaPreview(page)

    const painel = page.getByRole('dialog')
    await expect(painel.getByText(CIDADE)).toBeVisible()
    await expect(painel.getByText(/20 de dezembro de 2026/)).toBeVisible()
    await expect(painel.getByRole('heading', { name: '13 pessoas', exact: true })).toBeVisible()
    await expect(painel.getByText(/10 adultos/)).toBeVisible()
    await expect(painel.getByText(/2 crianças \(5–9\) meia/)).toBeVisible()
    await expect(painel.getByText(/1 crianças \(0–4\) grátis/)).toBeVisible()

    // O formulário continua montado por trás: nada de navegação.
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
  })

  test('abre e fecha o preview sem sair da página', async ({ page }) => {
    await irParaPreview(page)
    await expect(page.getByRole('button', { name: 'Fechar preview' }).first()).toBeVisible()

    await page.getByRole('dialog').getByRole('button', { name: 'Fechar preview' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Abrir preview' })).toBeVisible()
  })

  test('renderiza o PDF no viewer (iframe com blob) e libera os downloads', async ({
    page,
  }) => {
    await irParaPreview(page)
    await aguardarPdfPronto(page)

    const src = await page.getByRole('dialog').locator('iframe').getAttribute('src')
    expect(src).toMatch(/^blob:/)
  })

  test('baixa o PDF colorido e o preto e branco direto do editor, sem abrir o preview', async ({
    page,
  }) => {
    const [colorido] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Baixar PDF', exact: true }).click(),
    ])
    expect(colorido.suggestedFilename()).toBe('orcamento-mana-maria-silva.pdf')
    const caminhoColorido = await colorido.path()
    expect(caminhoColorido).not.toBeNull()
    expect(statSync(caminhoColorido as string).size).toBeGreaterThan(1000)

    const [pretoBranco] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDF preto e branco', exact: true }).click(),
    ])
    expect(pretoBranco.suggestedFilename()).toBe('orcamento-mana-maria-silva-pb.pdf')
    const caminhoPretoBranco = await pretoBranco.path()
    expect(caminhoPretoBranco).not.toBeNull()
    expect(statSync(caminhoPretoBranco as string).size).toBeGreaterThan(1000)

    // Continuamos na página do editor.
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  // PAMP-327: o comparativo do PDF colorido vazava para uma 4ª página (só o
  // "3 HORAS" do Premium e a nota de deslocamento), com e sem deslocamento.
  for (const comDeslocamento of [false, true]) {
    test(`os dois PDFs têm ${PAGINAS_PDF_RODIZIO} páginas, com o comparativo inteiro na página 3, ${comDeslocamento ? 'com' : 'sem'} deslocamento`, async ({
      page,
    }) => {
      if (comDeslocamento) await ativarDeslocamento(page)

      const colorido = await baixarPdfPelaBarra(page, 'Baixar PDF')
      const pretoBranco = await baixarPdfPelaBarra(page, 'PDF preto e branco')

      expect(contarPaginasPdf(colorido)).toBe(PAGINAS_PDF_RODIZIO)
      expect(contarPaginasPdf(pretoBranco)).toBe(PAGINAS_PDF_RODIZIO)
    })
  }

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
