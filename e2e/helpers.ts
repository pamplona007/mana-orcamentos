import { expect, type Page } from '@playwright/test'

export const CLIENTE = 'Maria Silva'
export const WHATSAPP = '(85) 99999-0000'
export const DATA = '2026-12-20'
export const CIDADE = 'Fortaleza, Aldeota'

/** Abre a raiz da app e confirma que o Editor montou. */
export async function abrirEditor(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
}

/** Preenche cliente, data e cidade. */
export async function preencherDadosBasicos(page: Page): Promise<void> {
  await page.getByLabel('Nome do cliente').fill(CLIENTE)
  await page.getByLabel('WhatsApp').fill(WHATSAPP)
  await page.getByLabel('Data do evento').fill(DATA)
  await page.getByLabel('Cidade e bairro').fill(CIDADE)
}

/**
 * Ajusta os convidados para 10 adultos, 2 crianças (5–9) e 1 criança (0–4).
 * O padrão da config é 25 adultos; o total equivalente deve ir para 11.
 */
export async function ajustarConvidados(page: Page): Promise<void> {
  await expect(page.getByTestId('total-equivalentes')).toHaveText('25')
  for (let i = 0; i < 15; i += 1) {
    await page.getByRole('button', { name: 'Diminuir adultos' }).click()
  }
  await page.getByRole('button', { name: 'Aumentar crianças de 5 a 9 anos' }).click()
  await page.getByRole('button', { name: 'Aumentar crianças de 5 a 9 anos' }).click()
  await page.getByRole('button', { name: 'Aumentar crianças de 0 a 4 anos' }).click()
  await expect(page.getByTestId('total-equivalentes')).toHaveText('11')
}

/** Navega para o Preview e espera o resumo do cliente aparecer. */
export async function irParaPreview(page: Page): Promise<void> {
  // No celular a navegação fica num menu; no desktop os links são inline.
  const abrirMenu = page.getByRole('button', { name: 'Abrir menu de navegação' })
  if (await abrirMenu.isVisible()) {
    await abrirMenu.click()
  }
  await page
    .getByRole('group', { name: 'Rodízio em casa' })
    .getByRole('link', { name: 'Preview', exact: true })
    .click()
  await expect(page.getByRole('heading', { name: CLIENTE, exact: true })).toBeVisible()
}

/**
 * Espera o PDF terminar de gerar (os links de download saem de "Gerando…")
 * e o viewer (pdf.js, via iframe com blob URL) montar. Sem sleeps fixos.
 */
export async function aguardarPdfPronto(page: Page): Promise<void> {
  await expect(page.getByText('Pré-visualização do PDF')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Baixar PDF', exact: true })).toBeVisible({
    timeout: 45_000,
  })
  await expect(
    page.getByRole('link', { name: 'PDF preto e branco', exact: true }),
  ).toBeVisible({ timeout: 45_000 })

  const iframe = page.locator('iframe')
  await expect(iframe).toHaveCount(1)
  await expect
    .poll(async () => (await iframe.getAttribute('src')) ?? '', { timeout: 45_000 })
    .toMatch(/^blob:/)
}

/** Clica em "Salvar" e espera o estado do botão virar "Salvo". */
export async function salvarOrcamento(page: Page): Promise<void> {
  const salvar = page.getByRole('button', { name: 'Salvar orçamento no histórico' })
  await expect(salvar).toHaveText(/Salvar/)
  await salvar.click()
  await expect(salvar).toHaveText(/Salvo/)
}
