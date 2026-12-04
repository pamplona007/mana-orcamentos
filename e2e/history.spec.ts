import { expect, test } from '@playwright/test'
import {
  CLIENTE,
  abrirEditor,
  ajustarConvidados,
  irParaPreview,
  preencherDadosBasicos,
  salvarOrcamento,
} from './helpers'

test.describe('Histórico do atendente', () => {
  test('aplicar deslocamento e desconto muda o total exibido no Histórico', async ({ page }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)
    await irParaPreview(page)
    await salvarOrcamento(page)

    // Segundo orçamento com o mesmo grupo: trocar o nome invalida o "Salvo"
    // atual, então o próximo save vira um registro novo e os dois convivem.
    await page.getByRole('dialog').getByRole('button', { name: 'Fechar preview' }).click()
    await expect(page.getByRole('heading', { name: 'Cliente e evento' })).toBeVisible()
    await page.getByLabel('Nome do cliente').fill('Ana Souza')

    await page.getByRole('button', { name: /^Deslocamento/ }).click()
    await page.getByLabel('Valor do deslocamento (R$)').fill('150')
    await page.getByLabel('Tipo').selectOption('percentual')
    await page.getByLabel('Percentual').fill('10')

    await page.getByRole('button', { name: 'Abrir preview' }).click()
    await expect(
      page.getByRole('dialog').getByRole('heading', { name: 'Ana Souza', exact: true }).first(),
    ).toBeVisible()
    await salvarOrcamento(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Fechar preview' }).click()

    await page
      .getByRole('group', { name: 'Rodízio em casa' })
      .getByRole('link', { name: 'Histórico', exact: true })
      .click()
    await expect(page.getByRole('heading', { name: '2 orçamentos salvos' })).toBeVisible()

    // Sem deslocamento/desconto: 11 × 58,80 = 646,80, que já é o valor à vista.
    await expect(page.getByText(/R\$\s*646,80/)).toBeVisible()
    // Com +150 de deslocamento e 10% de desconto: 646,80 + 150 − 79,68 = 717,12.
    await expect(page.getByText(/R\$\s*717,12/)).toBeVisible()
  })

  test('salva, busca, duplica, exclui e persiste após recarregar', async ({ page }) => {
    await abrirEditor(page)
    await preencherDadosBasicos(page)
    await ajustarConvidados(page)
    await irParaPreview(page)
    await salvarOrcamento(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Fechar preview' }).click()

    await page
      .getByRole('group', { name: 'Rodízio em casa' })
      .getByRole('link', { name: 'Histórico', exact: true })
      .click()
    await expect(page.getByRole('heading', { name: '1 orçamento salvo' })).toBeVisible()
    await expect(page.getByRole('heading', { name: CLIENTE, exact: true })).toBeVisible()

    const busca = page.getByLabel('Buscar por cliente')
    await busca.fill('Silva')
    await expect(page.getByRole('heading', { name: CLIENTE, exact: true })).toBeVisible()
    await busca.fill('ZZZ')
    await expect(page.getByText(/Nenhum resultado para/)).toBeVisible()
    await busca.fill('')
    await expect(page.getByRole('heading', { name: CLIENTE, exact: true })).toBeVisible()

    await page
      .getByRole('button', { name: `Duplicar orçamento de ${CLIENTE}`, exact: true })
      .click()
    await expect(page.getByRole('heading', { name: '2 orçamentos salvos' })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: `${CLIENTE} (cópia)`, exact: true }),
    ).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page
      .getByRole('button', { name: `Excluir orçamento de ${CLIENTE}`, exact: true })
      .click()
    await expect(page.getByRole('heading', { name: '1 orçamento salvo' })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: `${CLIENTE} (cópia)`, exact: true }),
    ).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: '1 orçamento salvo' })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: `${CLIENTE} (cópia)`, exact: true }),
    ).toBeVisible()
  })
})
