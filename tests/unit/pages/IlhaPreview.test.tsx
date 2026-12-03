import { createElement, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/services/firestoreOrcamentos', async () => {
  const { fakeOrcamentosService } = await import('../../helpers/fakeOrcamentos')
  return { orcamentosService: fakeOrcamentosService }
})

const baixarPdfIlha = vi.fn<(documento: unknown, opcoes: unknown) => Promise<void>>()
baixarPdfIlha.mockResolvedValue(undefined)
vi.mock('@/pdf/baixarPdf', () => ({
  baixarPdfRodizio: vi.fn(() => Promise.resolve()),
  baixarPdfIlha,
}))

import { Ilha } from '@/pages/Ilha'
import { renderWithProviders } from '../../helpers'
import { resetFakeOrcamentos } from '../../helpers/fakeOrcamentos'

vi.mock('@react-pdf/renderer', () => ({
  PDFViewer: ({ children }: { children?: ReactNode }) =>
    createElement('div', { 'data-testid': 'pdf-viewer' }, children),
  PDFDownloadLink: ({
    children,
    fileName,
  }: {
    children: (state: { loading: boolean }) => ReactNode
    fileName: string
  }) =>
    createElement(
      'a',
      { href: `blob:${fileName}`, download: fileName },
      children({ loading: false }),
    ),
}))

vi.mock('@/pdf/OrcamentoIlhaPDF', () => ({
  OrcamentoIlhaPDF: () => createElement('div', { 'data-testid': 'documento-ilha' }),
}))
vi.mock('@/pdf/OrcamentoIlhaPDFPrint', () => ({
  OrcamentoIlhaPDFPrint: () => createElement('div', { 'data-testid': 'documento-ilha-pb' }),
}))
vi.mock('@/pdf/OrcamentoPDF', () => ({
  OrcamentoPDF: () => createElement('div', { 'data-testid': 'documento-colorido' }),
}))
vi.mock('@/pdf/OrcamentoPDFPrint', () => ({
  OrcamentoPDFPrint: () => createElement('div', { 'data-testid': 'documento-pb' }),
}))

function montar() {
  return renderWithProviders(<Ilha />)
}

beforeEach(() => {
  resetFakeOrcamentos()
  baixarPdfIlha.mockClear()
})

describe('Ilha — página única', () => {
  it('mostra as ações na própria página do editor', async () => {
    montar()

    expect(await screen.findByRole('button', { name: 'Abrir preview' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Enviar no WhatsApp/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'PDF preto e branco' })).toBeInTheDocument()
  })

  it('bloqueia os PDFs sem nome, data e local', async () => {
    montar()

    const colorido = await screen.findByRole('button', { name: 'Baixar PDF' })
    expect(colorido).toBeDisabled()
    expect(screen.getByRole('button', { name: 'PDF preto e branco' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Preencha nome do cliente, data do evento e local para gerar o PDF.',
    )
  })

  it('abre o preview do PDF da Ilha sem navegar', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(await screen.findByRole('button', { name: 'Abrir preview' }))

    const painel = await screen.findByRole('dialog')
    expect(within(painel).getByTestId('pdf-viewer')).toBeInTheDocument()
    expect(within(painel).getByTestId('documento-ilha')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Itens do orçamento' })).toBeInTheDocument()

    await user.click(within(painel).getByRole('button', { name: 'Fechar preview' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('baixa o PDF da Ilha sem sair do editor', async () => {
    const user = userEvent.setup()
    montar()

    await user.type(await screen.findByLabelText('Nome do cliente'), 'Ilha Evento')
    await user.type(screen.getByLabelText('Data do evento'), '2026-12-20')
    await user.type(screen.getByLabelText('Cidade e bairro'), 'Fortaleza, Aldeota')

    await user.click(screen.getByRole('button', { name: 'Baixar PDF' }))

    await waitFor(() => expect(baixarPdfIlha).toHaveBeenCalledTimes(1))
    const chamada = baixarPdfIlha.mock.calls[0]
    expect(chamada?.[0]).toMatchObject({ tipo: 'ilha' })
    expect(chamada?.[1]).toEqual({
      pretoBranco: false,
      fileName: 'orcamento-ilha-ilha-evento.pdf',
    })
  })
})
