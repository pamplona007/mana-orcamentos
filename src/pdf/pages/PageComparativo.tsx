import { Page, View, Text, Image } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { PLANO_POR_ID } from '@/services/planos'
import {
  PLANO_TOTAL_KEY,
  linhaDesconto,
  pdfFormatBRL,
  renderizarSabores,
  textoBonusDeslocamento,
} from '../utils'
import { PAGE_COMPARATIVO_STYLES } from './PageComparativo.styles'
import type { OrcamentoRodizio, TotaisPorPlano, PlanoId } from '@/types/orcamento'
import type { Config } from '@/types/config'

const PLANO_IDS: PlanoId[] = ['premium', 'livre-bebida', 'livre-sem-bebida']

const PLANO_IMAGES: Record<PlanoId, string> = {
  premium: '/images/pizza-premium.jpg',
  'livre-bebida': '/images/pizza-queijo.jpg',
  'livre-sem-bebida': '/images/pizza-queijo.jpg',
  unidade: '/images/pizza-artesao.jpg',
}

export type PageComparativoProps = {
  orcamento: OrcamentoRodizio
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageComparativo(props: PageComparativoProps) {
  const { theme = PDF_THEME } = props
  const styles = PAGE_COMPARATIVO_STYLES[theme.variant]
  const deslocamentoAtivo = props.orcamento.deslocamento?.ativo
  const deslocamento = pdfFormatBRL(props.totais.premium.deslocamento)
  const numParcelas = props.config.pdf.adicionais.parcelas
  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.kicker}>3 planos de serviço · mesma pizza</Text>
        <Text style={styles.title}>Compare e escolha como prefere pagar</Text>
        <Text style={styles.sub}>
          Você não escolhe a pizza. Escolhe como prefere o serviço rodar.
        </Text>
        {deslocamentoAtivo && (
          <Text style={styles.displacementNote}>
            Deslocamento adicional: {deslocamento.cifrao} {deslocamento.inteiro},{deslocamento.centavos} já incluído nos valores abaixo.
          </Text>
        )}
      </View>

      <View style={styles.cards}>
        {PLANO_IDS.map((id) => {
          const plano = PLANO_POR_ID[id]
          const totaisPlano = props.totais[PLANO_TOTAL_KEY[id]]
          const isDestaque = plano.badge === 'RECOMENDADO'
          const cardStyle = isDestaque ? styles.cardDestaque : styles.card
          const totalPix = pdfFormatBRL(totaisPlano.totalAvista)
          const parcela = pdfFormatBRL(totaisPlano.parcela10x)
          const desconto = linhaDesconto(totaisPlano)
          const features = (isDestaque ? plano.inclusos.slice(0, 4) : plano.inclusos).map(
            (item) => renderizarSabores(item, props.config),
          )
          const destaqueItems = plano.destaquesPremium ?? []

          return (
            <View key={plano.id} style={cardStyle}>
              {theme.showImages && (
                <View style={styles.cardImageWrap}>
                  <Image src={PLANO_IMAGES[plano.id]} style={styles.cardImage} />
                  {isDestaque && (
                    <Text style={[styles.cardBadge, styles.cardBadgeSobreImagem]}>
                      {plano.badge}
                    </Text>
                  )}
                </View>
              )}

              <View style={styles.cardBody}>
                {isDestaque && !theme.showImages && (
                  <Text style={styles.cardBadge}>{plano.badge}</Text>
                )}
                <Text style={styles.cardNumber}>Plano {plano.numero}</Text>
                <Text style={styles.cardNome}>{plano.nome}</Text>
                <Text style={styles.cardTagline}>{plano.tagline}</Text>

                {plano.usoIdeal ? (
                  <View style={styles.usoIdealBadge}>
                    <Text style={styles.usoIdealText}>{plano.usoIdeal}</Text>
                  </View>
                ) : (
                  <View style={styles.usoIdealSlot} />
                )}

                <View style={styles.cardPrice}>
                  <Text style={styles.cardCifrao}>{totalPix.cifrao}</Text>
                  <Text style={styles.cardInteiro}>{totalPix.inteiro}</Text>
                  <Text style={styles.cardCentavos}>,{totalPix.centavos}</Text>
                </View>
                <Text style={styles.cardPixLabel}>À vista</Text>
                <Text style={styles.cardParcela}>
                  ou {numParcelas}x de {parcela.cifrao} {parcela.inteiro},{parcela.centavos}
                </Text>
                {desconto && <Text style={styles.cardDiscount}>{desconto}</Text>}

                <View style={styles.cardDivider} />

                {features.map((item) => (
                  <View key={item} style={styles.cardFeature}>
                    <Text style={styles.cardFeatureDot}>•</Text>
                    <Text style={styles.cardFeatureText}>{item}</Text>
                  </View>
                ))}

                {isDestaque && destaqueItems.length > 0 && (
                  <View style={styles.destaqueBox}>
                    <Text style={styles.destaqueKicker}>O que muda no Premium</Text>
                    {destaqueItems.map((d) => (
                      <View key={d.titulo} style={styles.destaqueItem}>
                        <Text style={styles.destaqueTitulo}>{d.titulo}</Text>
                        <Text style={styles.destaqueCorpo}>{d.corpo}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={styles.cardDuration}>{plano.duracao}</Text>
              </View>
            </View>
          )
        })}
      </View>

      <Text style={styles.displacementNote}>{textoBonusDeslocamento(props.config)}</Text>
    </Page>
  )
}
