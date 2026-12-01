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
    await irParaPreview(page)
    await aguardarPdfPronto(page)

    await expect(page.getByRole('link', { name: 'Enviar no WhatsApp', exact: true })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'PDF preto e branco', exact: true }),
    ).toBeVisible()
  })
})
