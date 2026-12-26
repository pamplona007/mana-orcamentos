import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { contarSabores, pessoasPorPizzaTexto, resumoUnidade, textoFaixaConvidados } from '../utils'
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

/**
 * Plano 4 sem valores: a página fala do plano e das pizzas sugeridas, mas não
 * imprime preço nem total. Contratar o plano 4 exige um orçamento próprio.
 */
export function PageUnidade(props: PageUnidadeProps) {
  const { theme = PDF_THEME } = props
  const styles = PAGE_UNIDADE_STYLES[theme.variant]
  const resumo = resumoUnidade(props.orcamento.convidados, props.totais.unidade)
  const { adultosEquivalentes, pizzas: pizzasSugeridas } = resumo
  const totalSabores = contarSabores(props.config)
  const pessoasPorPizza = pessoasPorPizzaTexto()
  const numero = (valor: number) => new Intl.NumberFormat('pt-BR').format(valor)
  const faixaConvidados = textoFaixaConvidados(resumo)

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
            <Text style={styles.metaLabel}>Pizzas sugeridas</Text>
            <Text style={styles.metaValue}>{pizzasSugeridas} pizzas</Text>
            <Text style={styles.metaCardValue}>
              {numero(adultosEquivalentes)} adultos equiv.
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Duração</Text>
            <Text style={styles.metaValue}>{PLANO_POR_ID.unidade.duracao}</Text>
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
          ingredientes. Quem tem restrição vê antes de pegar. Reposição contínua durante as{' '}
          {PLANO_POR_ID.unidade.duracao} de serviço.
        </Text>
      </View>

      <View style={styles.aviso} wrap={false}>
        <Text style={styles.avisoTitulo}>Quer o plano 4?</Text>
        <Text style={styles.avisoTexto}>
          Para contratar o plano 4, peça um orçamento próprio à equipe da Maná, com o valor para a
          sua data e o seu local.
        </Text>
        <Text style={styles.avisoContato}>{props.config.empresa.whatsapp}</Text>
      </View>
    </Page>
  )
}
