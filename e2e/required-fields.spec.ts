import { expect, test } from '@playwright/test'
import { abrirEditor } from './helpers'

// Decisão PAMP-282 #15: sem nome, data e local o PDF não é baixável, mas o
// preview continua acessível e "Salvar"/"WhatsApp" seguem liberados.
test.describe('Campos obrigatórios para o download do PDF', () => {
  test('bloqueia os dois PDFs e mostra o aviso quando o orçamento está vazio', async ({
    page,
  }) => {
    await abrirEditor(page)

    const colorido = page.getByRole('button', { name: 'Baixar PDF', exact: true })
    const pretoBranco = page.getByRole('button', { name: 'PDF preto e branco', exact: true })

    await expect(colorido).toBeDisabled()
    await expect(pretoBranco).toBeDisabled()
    await expect(
      page.getByRole('status').filter({
        hasText: 'Preencha nome do cliente, data do evento e local para gerar o PDF.',
      }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Enviar no WhatsApp', exact: true })).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Salvar orçamento no histórico' }),
    ).toBeEnabled()

    // O preview abre mesmo sem os campos; dentro dele os downloads seguem
    // bloqueados com o mesmo aviso.
    await page.getByRole('button', { name: 'Abrir preview' }).click()
    const painel = page.getByRole('dialog')
    await expect(painel).toBeVisible()
    await expect(painel.getByRole('button', { name: 'Baixar PDF', exact: true })).toBeDisabled()
    await expect(
      painel.getByRole('status').filter({
        hasText: 'Preencha nome do cliente, data do evento e local para gerar o PDF.',
      }),
    ).toBeVisible()
  })
})
