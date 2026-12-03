import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import {
  contarSabores,
  linhaDesconto,
  pdfFormatBRL,
  pessoasPorPizzaTexto,
  resumoUnidade,
  textoCalculoUnidade,
} from '../utils'
import { PLANO_POR_ID } from '@/services/planos'
import { PAGE_UNIDADE_STYLES } from './PageUnidade.styles'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageUnidadeProps = {
  orcamento: OrcamentoRodizio
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageUnidade(props: PageUnidadeProps) {
  const { theme = PDF_THEME } = props
  const styles = PAGE_UNIDADE_STYLES[theme.variant]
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
  const faixaConvidados =
    convidadosBrutos === adultosEquivalentes
      ? `${convidadosBrutos} convidados`
      : `${convidadosBrutos} convidados (${numero(adultosEquivalentes)} adultos equivalentes)`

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

        {PLANO_POR_ID.unidade.usoIdeal && (
          <View style={styles.usoIdealBadge}>
            <Text style={styles.usoIdealText}>{PLANO_POR_ID.unidade.usoIdeal}</Text>
          </View>
        )}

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
          garante fartura sem desperdício. Para {faixaConvidados}, sugerimos{' '}
          <Text style={styles.paragraphBold}>{pizzasSugeridas} pizzas</Text>, mas você paga só o
          que sair do forno.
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
        <Text style={styles.calloutBody}>{textoCalculoUnidade(resumo, props.config)}</Text>
      </View>
    </Page>
  )
}
