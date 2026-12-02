import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { pdfData } from '../utils'
import { formatBRL } from '@/utils/money'
import { PAGE_CAPA_STYLES } from './PageCapa.styles'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageCapaProps = {
  orcamento: OrcamentoRodizio
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageCapa({ orcamento, validadeISO, totais, config, theme = PDF_THEME }: PageCapaProps) {
  const styles = PAGE_CAPA_STYLES[theme.variant]
  const clienteNome = orcamento.cliente.nome || 'Cliente'
  const totalPessoas =
    orcamento.convidados.adultos +
    orcamento.convidados.criancas0a4 +
    orcamento.convidados.criancas5a9
  const criancas =
    orcamento.convidados.criancas0a4 + orcamento.convidados.criancas5a9
  const dataEvento = orcamento.evento.data ? pdfData(orcamento.evento.data) : 'A agendar'
  const validade = pdfData(validadeISO)
  const localEvento = orcamento.evento.cidadeBairro || 'Local a combinar'
  const totalMaisBarato = totais.livreSemBebida.totalAvista
  const totalFmt = formatBRL(totalMaisBarato)
  const precoPorConvidado =
    totalPessoas > 0 ? totalMaisBarato / totalPessoas : 0
  const precoPorConvidadoFmt = formatBRL(precoPorConvidado)

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <Text style={styles.brandName}>Maná</Text>
          <Text style={styles.brandTag}>Pizzas & Eventos</Text>
        </View>
        <Text style={styles.validade}>
          Válido até <Text style={styles.validadeStrong}>{validade}</Text>
        </Text>
      </View>

      <View style={styles.edition}>
        <View style={styles.editionLine} />
        <Text style={styles.editionLabel}>
          Orçamento · Edição {orcamento.criadoEm.slice(0, 7)}
        </Text>
      </View>

      <Text style={styles.title}>
        Proposta <Text style={styles.titleItalic}>para</Text>
      </Text>
      <Text style={styles.cliente}>{clienteNome}</Text>

      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Data</Text>
          <Text style={styles.metaValue}>{dataEvento}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Local</Text>
          <Text style={styles.metaValue}>{localEvento}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Convidados</Text>
          <Text style={styles.metaValue}>
            {totalPessoas} pessoas
            {criancas > 0 && (
              <Text>
                <Text style={styles.metaValueAccent}> · </Text>
                <Text style={styles.metaValueAccent}>{criancas} crianças</Text>
              </Text>
            )}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>A partir de</Text>
          <Text style={styles.metaValueAccent}>{totalFmt}</Text>
          <Text style={styles.metaSubvalue}>{precoPorConvidadoFmt} por convidado</Text>
        </View>
      </View>

      <View style={styles.storyBlock}>
        <View style={styles.storyColWide}>
          <Text style={styles.storyKicker}>{config.pdf.capa.sobreKicker}</Text>
          <Text style={styles.storyTitle}>{config.pdf.capa.sobreTitulo}</Text>
          <Text style={styles.storyBody}>
            {config.pdf.capa.sobreCorpo}
          </Text>
        </View>
        <View style={styles.storyCol}>
          <Text style={styles.storyKicker}>Como funciona</Text>
          <Text style={styles.storyTitle}>3 planos de serviço</Text>
          <Text style={styles.storyBody}>
            A pizza é a mesma nos três. O que muda é o que vem com ela: garçom,
            pizzaiolo exclusivo, bebidas liberadas, ou self service por unidade.
          </Text>
        </View>
      </View>

      <View style={styles.promiseBlock}>
        <Text style={styles.promiseKicker}>O que está incluso em qualquer plano</Text>
        <View style={styles.promiseRow}>
          {config.pdf.capa.promessas.slice(0, 3).map((p, i) => (
            <View key={i} style={styles.promiseItem}>
              <Text style={styles.promiseItemTitle}>{p.titulo}</Text>
              <Text style={styles.promiseItemBody}>
                {p.corpo}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.footerText}>{config.pdf.capa.contatoRodape}</Text>
        </View>
        <Text style={styles.footerPhone}>{config.empresa.telefone}</Text>
      </View>
    </Page>
  )
}
