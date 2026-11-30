import { Page, View, Text, StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, type PdfTheme } from '../styles'
import { pdfData } from '../utils'
import type { Orcamento, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'

function makeStyles(theme: PdfTheme) {
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 48,
      paddingVertical: 52,
      fontFamily: 'Inter',
      fontSize: 10,
      color: theme.text,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      borderBottomWidth: 0.5,
      borderBottomColor: theme.border,
      paddingBottom: 12,
      marginBottom: 36,
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 8,
    },
    brandName: {
      fontFamily: 'Fraunces',
      fontSize: 22,
      fontWeight: 700,
      color: theme.text,
      letterSpacing: -0.3,
    },
    brandTag: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: 600,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
    },
    validade: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    validadeStrong: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.text,
    },
    edition: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 24,
    },
    editionLine: {
      width: 28,
      height: 0.5,
      backgroundColor: theme.accent,
    },
    editionLabel: {
      fontFamily: 'Inter',
      fontSize: 8.5,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2.5,
    },
    title: {
      fontFamily: 'Fraunces',
      fontSize: 68,
      fontWeight: 400,
      color: theme.text,
      letterSpacing: -1.6,
      lineHeight: 1.0,
      marginBottom: 8,
    },
    titleItalic: {
      fontStyle: 'italic',
      color: theme.textMid,
    },
    cliente: {
      fontFamily: 'Fraunces',
      fontSize: 26,
      fontStyle: 'italic',
      fontWeight: 400,
      color: theme.accent,
      marginBottom: 48,
      letterSpacing: -0.3,
    },
    meta: {
      flexDirection: 'row',
      gap: 28,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      borderBottomWidth: 0.5,
      borderBottomColor: theme.border,
      paddingTop: 18,
      paddingBottom: 18,
    },
    metaItem: {
      flexDirection: 'column',
      flex: 1,
    },
    metaLabel: {
      fontFamily: 'Inter',
      fontSize: 7,
      fontWeight: 600,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      marginBottom: 5,
    },
    metaValue: {
      fontFamily: 'Fraunces',
      fontSize: 13,
      color: theme.text,
    },
    metaValueAccent: {
      color: theme.accent,
    },
    metaSubvalue: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMuted,
      marginTop: 1,
    },
    storyBlock: {
      marginTop: 36,
      flexDirection: 'row',
      gap: 28,
    },
    storyCol: {
      flex: 1,
    },
    storyColWide: {
      flex: 1.4,
    },
    storyKicker: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 8,
    },
    storyTitle: {
      fontFamily: 'Fraunces',
      fontSize: 15,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 6,
    },
    storyBody: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.textMid,
      lineHeight: 1.5,
    },
    promiseBlock: {
      position: 'absolute',
      bottom: 96,
      left: 48,
      right: 48,
    },
    promiseKicker: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 12,
    },
    promiseRow: {
      flexDirection: 'row',
      gap: 18,
    },
    promiseItem: {
      flexDirection: 'column',
      flex: 1,
    },
    promiseItemTitle: {
      fontFamily: 'Fraunces',
      fontSize: 13,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 3,
    },
    promiseItemBody: {
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.textMid,
      lineHeight: 1.45,
    },
    footer: {
      position: 'absolute',
      bottom: 36,
      left: 48,
      right: 48,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
    },
    footerText: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    footerPhone: {
      fontFamily: 'Fraunces',
      fontSize: 12,
      color: theme.text,
      fontVariantNumeric: 'tabular-nums',
    },
  })
}

const STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}

export type PageCapaProps = {
  orcamento: Orcamento
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageCapa({ orcamento, validadeISO, totais, config, theme = PDF_THEME }: PageCapaProps) {
  const styles = STYLES[theme.variant]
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
  const totalFmt = totalMaisBarato.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  })
  const precoPorConvidado =
    totalPessoas > 0 ? totalMaisBarato / totalPessoas : 0
  const precoPorConvidadoFmt = precoPorConvidado.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  })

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
