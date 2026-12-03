import { readFileSync } from 'node:fs'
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
  await page.getByLabel('WhatsApp', { exact: true }).fill(WHATSAPP)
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

/** Abre o preview do PDF na própria página do editor e espera o diálogo. */
export async function irParaPreview(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Abrir preview' }).click()
  const painel = page.getByRole('dialog')
  await expect(painel).toBeVisible()
  await expect(painel.getByText(CLIENTE).first()).toBeVisible()
}

/**
 * Espera o PDF terminar de gerar (os links de download saem de "Gerando…")
 * e o viewer (pdf.js, via iframe com blob URL) montar. Sem sleeps fixos.
 */
export async function aguardarPdfPronto(page: Page): Promise<void> {
  const painel = page.getByRole('dialog')
  await expect(painel.getByText('Pré-visualização do PDF')).toBeVisible()
  await expect(painel.getByRole('link', { name: 'Baixar PDF', exact: true })).toBeVisible({
    timeout: 45_000,
  })
  await expect(
    painel.getByRole('link', { name: 'PDF preto e branco', exact: true }),
  ).toBeVisible({ timeout: 45_000 })

  const iframe = painel.locator('iframe')
  await expect(iframe).toHaveCount(1)
  await expect
    .poll(async () => (await iframe.getAttribute('src')) ?? '', { timeout: 45_000 })
    .toMatch(/^blob:/)
}

/**
 * Clica em "Salvar" e espera o estado do botão virar "Salvo". Com o preview
 * aberto existem duas cópias da ação (barra da página e rodapé do painel);
 * nesse caso usamos a do painel.
 */
export async function salvarOrcamento(page: Page): Promise<void> {
  const dialogo = page.getByRole('dialog')
  const escopo = (await dialogo.count()) > 0 ? dialogo : page
  const salvar = escopo.getByRole('button', { name: 'Salvar orçamento no histórico' })
  await expect(salvar).toHaveText(/Salvar/)
  await salvar.click()
  await expect(salvar).toHaveText(/Salvo/)
}

/** Liga o deslocamento no Editor (valor padrão de R$ 150). */
export async function ativarDeslocamento(page: Page): Promise<void> {
  const deslocamento = page.getByRole('button', { name: /^Deslocamento/ })
  await deslocamento.click()
  await expect(deslocamento).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Valor do deslocamento (R$)').fill('150')
}

/** Clica no botão de download da barra da página e devolve o caminho do PDF baixado. */
export async function baixarPdfPelaBarra(page: Page, nomeDoBotao: string): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: nomeDoBotao, exact: true }).click(),
  ])
  const caminho = await download.path()
  expect(caminho).not.toBeNull()
  return caminho as string
}

/**
 * Número de páginas do PDF, lido do `/Count` da árvore de páginas, que o
 * gerador grava em texto puro. Evita uma dependência só para contar páginas.
 */
export function contarPaginasPdf(caminho: string): number {
  const conteudo = readFileSync(caminho).toString('latin1')
  const achado = /\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/.exec(conteudo)
  expect(achado, 'árvore de páginas com /Count no PDF').not.toBeNull()
  return Number(achado?.[1])
}
