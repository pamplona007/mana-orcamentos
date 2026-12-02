import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { SABORES_DOCES, SABORES_PREMIUM, SABORES_SALGADOS } from '@/services/cardapio'
import { contarSabores } from '../utils'
import { formatBRL } from '@/utils/money'
import { PAGE_CARDAPIO_STYLES } from './PageCardapio.styles'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageCardapioProps = {
  orcamento: OrcamentoRodizio
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageCardapio({ config, theme = PDF_THEME }: PageCardapioProps) {
  const styles = PAGE_CARDAPIO_STYLES[theme.variant]
  const salgadosCustom = config.pdf.cardapio.salgadosCustomizados.filter(Boolean)
  const docesCustom = config.pdf.cardapio.docesCustomizados.filter(Boolean)
  const salgados = salgadosCustom.length > 0 ? salgadosCustom : SABORES_SALGADOS
  const doces = docesCustom.length > 0 ? docesCustom : SABORES_DOCES
  const entrada = config.pdf.adicionais.entrada
  const salgadoExtra = config.pdf.adicionais.salgadoExtra

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.kicker}>O que sai do forno · todos os planos</Text>
          <Text style={styles.title}>
            {contarSabores(config)} sabores no forno, massa maturada 12h
          </Text>
          <Text style={styles.sub}>
            O mesmo cardápio roda em qualquer plano. Você muda o serviço, não a pizza.
          </Text>
        </View>
      </View>

      <View style={styles.columns}>
        <View style={styles.columnWide}>
          <Text style={styles.columnKicker}>Salgados</Text>
          <Text style={styles.columnTitle}>{salgados.length} sabores</Text>
          <Text style={styles.columnLinha}>Os clássicos da casa.</Text>
          <View style={styles.columnDivider} />
          <View style={styles.salgadosList}>
            {salgados.map((nome) => (
              <Text key={nome} style={styles.salgadoItem}>
                <Text style={styles.saborDot}>•</Text>
                {nome}
              </Text>
            ))}
          </View>
        </View>

        <View style={styles.columnNarrow}>
          <Text style={styles.columnKicker}>Doces</Text>
          <Text style={styles.columnTitle}>{doces.length} sabores</Text>
          <Text style={styles.columnLinha}>Pra fechar o rodízio.</Text>
          <View style={styles.columnDivider} />
          {doces.map((nome) => (
            <Text key={nome} style={styles.saborItem}>
              <Text style={styles.saborDot}>•</Text>
              {nome}
            </Text>
          ))}
        </View>
      </View>

      <View style={styles.premiumRow}>
        <View style={styles.premiumTop}>
          <Text style={styles.premiumKicker}>Premium · sabores exclusivos</Text>
          <Text style={styles.premiumTitle}>Escolha 3 sabores preparados com muçarela de búfala</Text>
        </View>
        <View style={styles.premiumList}>
          {SABORES_PREMIUM.map((p) => (
            <Text key={p} style={styles.premiumItem}>{p}</Text>
          ))}
        </View>
      </View>

      <View style={styles.optionalSection}>
        <View style={styles.optionalHeroRow}>
          <Text style={styles.optionalTitle}>Entrada</Text>
          <Text style={styles.optionalHeroPrice}>{formatBRL(entrada)}</Text>
        </View>
        <Text style={styles.optionalDescription}>2 centos de salgados + 2 kg de batata</Text>
        <View style={styles.optionalAfterRow}>
          <Text style={styles.optionalAfterDescription}>Cada cento de salgados adicional: {formatBRL(salgadoExtra)}</Text>
        </View>
      </View>

      <View style={styles.glutenRow}>
        <Text style={styles.glutenLabel}>Sem glúten</Text>
        <Text style={styles.glutenBody}>
          Disponível em todos os planos sob pedido. Informe restrições alimentares ao
          atendente antes do evento.
        </Text>
      </View>
    </Page>
  )
}
