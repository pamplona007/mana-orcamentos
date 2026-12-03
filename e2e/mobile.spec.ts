import { expect, test } from '@playwright/test'
import {
  abrirEditor,
  aguardarPdfPronto,
  ajustarConvidados,
  irParaPreview,
  preencherDadosBasicos,
} from './helpers'

test.describe('viewport mobile (390×844)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('fluxo do atendente funciona no celular', async ({ page }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)

    // A barra de ações é icon-only no celular: os textos das labels somem,
    // mas cada controle mantém nome acessível via aria-label.
    const controles = [
      page.getByRole('button', { name: 'Abrir preview' }),
      page.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      page.getByRole('link', { name: 'Enviar no WhatsApp', exact: true }),
      page.getByRole('button', { name: 'Baixar PDF', exact: true }),
      page.getByRole('button', { name: 'PDF preto e branco', exact: true }),
    ]
    for (const controle of controles) {
      await expect(controle).toBeVisible()
    }
    await expect(page.getByText('Enviar no WhatsApp', { exact: true })).toBeHidden()
    await expect(page.getByText('PDF preto e branco', { exact: true })).toBeHidden()

    // Todos na mesma linha (o objetivo é ocupar menos altura no topo).
    const alturas = await Promise.all(
      controles.map(async (controle) => Math.round((await controle.boundingBox())?.y ?? -1)),
    )
    expect(new Set(alturas).size).toBe(1)

    await irParaPreview(page)
    await aguardarPdfPronto(page)

    const painel = page.getByRole('dialog')
    await expect(
      painel.getByRole('link', { name: 'Enviar no WhatsApp', exact: true }),
    ).toBeVisible()
    await expect(
      painel.getByRole('link', { name: 'PDF preto e branco', exact: true }),
    ).toBeVisible()
  })
})
