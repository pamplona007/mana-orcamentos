import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { formatBRL } from '@/utils/money'
import { PAGE_ILHA_ITENS_STYLES } from './PageIlhaItens.styles'
import type { TotaisIlha } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageIlhaItensProps = {
  totais: TotaisIlha
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageIlhaItens({
  totais,
  validadeISO,
  config,
  theme = PDF_THEME,
}: PageIlhaItensProps) {
  const styles = PAGE_ILHA_ITENS_STYLES[theme.variant]
  const pctDesconto = Math.round(config.pdf.adicionais.descontoAvista * 100)
  const parcelas = config.pdf.adicionais.parcelas
  const validade = new Date(validadeISO).toLocaleDateString('pt-BR')
  const linhas = [...totais.itens, ...totais.pacotes]

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.kicker}>Ilha de pizzas · tabela de itens</Text>
        <Text style={styles.title}>O que compõe o seu evento</Text>
        <Text style={styles.sub}>
          Cada linha é uma escolha sua. O total é calculado pelo app a partir das quantidades — não
          há valor digitado à mão.
        </Text>
      </View>

      <View style={styles.table}>
        <View style={styles.headRow}>
          <Text style={[styles.th, styles.colItem]}>Item</Text>
          <Text style={[styles.th, styles.colQtd]}>Qtd.</Text>
          <Text style={[styles.th, styles.colUnit]}>Valor indiv.</Text>
          <Text style={[styles.th, styles.colTotal]}>Total</Text>
        </View>
        {linhas.map((item) => (
          <View key={item.rotulo} style={styles.row}>
            <Text style={[styles.td, styles.colItem]}>{item.rotulo}</Text>
            <Text style={[styles.tdMuted, styles.colQtd]}>{item.quantidade}</Text>
            <Text style={[styles.tdMuted, styles.colUnit]}>{formatBRL(item.valorUnitario)}</Text>
            <Text style={[styles.td, styles.colTotal]}>{formatBRL(item.total)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.totals}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValue}>{formatBRL(totais.subtotal)}</Text>
        </View>
        {totais.deslocamento > 0 ? (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Deslocamento</Text>
            <Text style={styles.totalValue}>{formatBRL(totais.deslocamento)}</Text>
          </View>
        ) : null}
        {totais.descontoAplicado > 0 ? (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Desconto</Text>
            <Text style={styles.totalValue}>−{formatBRL(totais.descontoAplicado)}</Text>
          </View>
        ) : null}
        <View style={styles.totalRow}>
          <Text style={styles.totalFinalLabel}>Total</Text>
          <Text style={styles.totalFinalValue}>{formatBRL(totais.total)}</Text>
        </View>
      </View>

      <View style={styles.condBlock}>
        <Text style={styles.condStrong}>
          À vista no Pix: {formatBRL(totais.totalAvista)} ({pctDesconto}% de desconto)
        </Text>
        <Text style={styles.condText}>
          ou {parcelas}x de {formatBRL(totais.parcela10x)} no cartão. Sinal de reserva de 30% no
          Pix; quitação 1 dia antes do evento. Orçamento válido até {validade}.
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Maná Pizzas &amp; Eventos</Text>
        <Text style={styles.footerText}>{config.empresa.whatsapp}</Text>
      </View>
    </Page>
  )
}
