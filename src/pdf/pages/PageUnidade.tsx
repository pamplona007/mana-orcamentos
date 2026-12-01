import { Page, View, Text, StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, type PdfTheme } from '../styles'
import {
  contarSabores,
  linhaDesconto,
  pdfFormatBRL,
  pessoasPorPizzaTexto,
  resumoUnidade,
} from '../utils'
import type { Orcamento, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'

function makeStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 48,
      paddingVertical: 56,
      fontFamily: 'Inter',
      fontSize: 10,
      color: theme.text,
    },
    hero: {
      marginBottom: 28,
    },
    kicker: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2.5,
      marginBottom: 10,
    },
    title: {
      fontFamily: 'Fraunces',
      fontSize: 36,
      fontWeight: 500,
      color: theme.text,
      letterSpacing: -0.8,
      lineHeight: 1.05,
      marginBottom: 16,
    },
    sub: {
      fontFamily: 'Fraunces',
      fontSize: 14,
      fontStyle: 'italic',
      color: theme.textMid,
      marginBottom: 22,
      maxWidth: '85%',
      lineHeight: 1.4,
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 36,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      paddingTop: 16,
    },
    metaItem: {
      flexDirection: 'column',
    },
    metaLabel: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: 600,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      marginBottom: 4,
    },
    metaValue: {
      fontFamily: 'Fraunces',
      fontSize: 14,
      color: theme.text,
    },
    metaPixValue: {
      fontFamily: 'Fraunces',
      fontSize: 14,
      color: theme.success,
      ...(outlined ? { fontWeight: 700 } : {}),
      marginBottom: 2,
    },
    metaCardValue: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
    },
    storyBlock: {
      marginTop: 20,
      marginBottom: 20,
    },
    sectionKicker: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 12,
    },
    paragraph: {
      fontFamily: 'Fraunces',
      fontSize: 12,
      color: theme.textMid,
      lineHeight: 1.55,
      marginBottom: 12,
    },
    paragraphBold: {
      fontWeight: 700,
      color: theme.text,
    },
    callout: {
      ...(outlined
        ? { borderWidth: 1, borderColor: theme.border }
        : { backgroundColor: theme.cardBg }),
      padding: 22,
      borderRadius: 4,
    },
    calloutKicker: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 10,
    },
    calloutPrice: {
      fontFamily: 'Fraunces',
      fontSize: 38,
      fontWeight: 500,
      color: theme.text,
      fontVariantNumeric: 'tabular-nums',
      letterSpacing: -0.6,
      marginBottom: 4,
    },
    calloutPriceLabel: {
      fontFamily: 'Inter',
      fontSize: 9.5,
      color: theme.textMid,
      marginBottom: 14,
    },
    calloutDiscount: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: outlined ? 700 : 600,
      color: theme.success,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
      marginBottom: 4,
    },
    calloutBody: {
      fontFamily: 'Inter',
      fontSize: 9.5,
      color: theme.textMid,
      lineHeight: 1.5,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      paddingTop: 12,
    },
  })
}

const STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}

export type PageUnidadeProps = {
  orcamento: Orcamento
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageUnidade(props: PageUnidadeProps) {
  const { theme = PDF_THEME } = props
  const styles = STYLES[theme.variant]
  const total = props.totais.unidade
  const numParcelas = props.config.pdf.adicionais.parcelas
  const resumo = resumoUnidade(
    props.orcamento.convidados,
    total,
    props.config.pdf.adicionais.descontoAvista,
  )
  const convidadosBrutos = resumo.convidadosBrutos
  const adultosEquivalentes = resumo.adultosEquivalentes
  const pizzasSugeridas = resumo.pizzas
  const fmt = pdfFormatBRL(total.totalAvista)
  const pctDesconto = Math.round(props.config.pdf.adicionais.descontoAvista * 100)
  const fmtPizza = pdfFormatBRL(resumo.precoPizzaPix)
  const fmtPizzaCard = pdfFormatBRL(resumo.precoPizzaCartao)
  const fmtParcela = pdfFormatBRL(total.parcela10x)
  const totalSabores = contarSabores(props.config)
  const desconto = linhaDesconto(total)
  const pessoasPorPizza = pessoasPorPizzaTexto()
  const numero = (valor: number) => new Intl.NumberFormat('pt-BR').format(valor)

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.hero}>

        <Text style={styles.kicker}>Plano 4 · Por unidade</Text>
        <Text style={styles.title}>
          Você controla a quantidade, a gente mantém o forno aceso
        </Text>
        <Text style={styles.sub}>
          Mesa fixa de self service, ideal pra listas abertas,
          eventos com outras comidas ou quando você quer pagar só pelo que sai do forno.
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Preço por pizza</Text>
              <Text style={styles.metaPixValue}>
                Pix: {fmtPizza.cifrao} {fmtPizza.inteiro},{fmtPizza.centavos}
              </Text>
              <Text style={styles.metaCardValue}>
                Cartão: {fmtPizzaCard.cifrao} {fmtPizzaCard.inteiro},{fmtPizzaCard.centavos}
              </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Pizzas sugeridas</Text>
            <Text style={styles.metaValue}>{pizzasSugeridas} pizzas</Text>
            <Text style={styles.metaCardValue}>
              {numero(adultosEquivalentes)} adultos equiv.
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Duração</Text>
            <Text style={styles.metaValue}>3 horas</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Equipe</Text>
            <Text style={styles.metaValue}>1 pizzaiolo + garçons</Text>
          </View>
        </View>
      </View>

      <View style={styles.storyBlock}>
        <Text style={styles.sectionKicker}>Como funciona</Text>
        <Text style={styles.paragraph}>
          A gente monta uma mesa de self service na sua casa ou evento, mantém o forno aceso e
          repõe os sabores conforme a galera consome. Você e seus convidados se servem à vontade,
          sem fila, sem pressa.
        </Text>
        <Text style={styles.paragraph}>
          Cobramos por pizza que sai do forno, não por convidado. A regra é simples:
          <Text style={styles.paragraphBold}> uma pizza a cada {pessoasPorPizza} pessoas </Text>
          garante fartura sem desperdício. Para {convidadosBrutos} convidados
          (<Text style={styles.paragraphBold}>{numero(adultosEquivalentes)} adultos equivalentes</Text>),
          sugerimos <Text style={styles.paragraphBold}>{pizzasSugeridas} pizzas</Text>, mas você
          paga só o que sair do forno.
        </Text>
        <Text style={styles.paragraph}>
          Os {totalSabores} sabores do cardápio (veja na página anterior) ficam expostos com nome e
          ingredientes. Quem tem restrição vê antes de pegar. Reposição contínua durante
          as 3 horas de serviço.
        </Text>
      </View>

      <View style={styles.callout}>
        <Text style={styles.calloutKicker}>
          Total estimado · {numero(adultosEquivalentes)} adultos equivalentes · {pizzasSugeridas} pizzas
        </Text>
        <Text style={styles.calloutPrice}>
          {fmt.cifrao} {fmt.inteiro},{fmt.centavos}
        </Text>
        <Text style={styles.calloutDiscount}>À vista no Pix, com {pctDesconto}% de desconto</Text>
        {desconto && <Text style={styles.calloutDiscount}>{desconto}</Text>}
        <Text style={styles.calloutPriceLabel}>
          ou {numParcelas}x de {fmtParcela.cifrao} {fmtParcela.inteiro},{fmtParcela.centavos} no cartão
        </Text>
        <Text style={styles.calloutBody}>
          Calculado com {pizzasSugeridas} pizzas × {fmtPizza.cifrao} {fmtPizza.inteiro},
          {fmtPizza.centavos}. Adicionais opcionais não estão incluídos neste total.
        </Text>
      </View>
    </Page>
  )
}
