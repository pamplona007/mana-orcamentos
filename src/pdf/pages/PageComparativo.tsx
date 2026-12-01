import { Page, View, Text, StyleSheet, Image } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, type PdfTheme } from '../styles'
import { PLANO_POR_ID } from '@/services/planos'
import {
  PLANO_TOTAL_KEY,
  contarSabores,
  linhaDesconto,
  pdfFormatBRL,
  substituirContagemSabores,
  textoBonusDeslocamento,
} from '../utils'
import type { Orcamento, TotaisPorPlano, PlanoId } from '@/types/orcamento'
import type { Config } from '@/types/config'

const PLANO_IDS: PlanoId[] = ['premium', 'livre-bebida', 'livre-sem-bebida']

const PLANO_IMAGES: Record<PlanoId, string> = {
  premium: '/images/pizza-premium.jpg',
  'livre-bebida': '/images/pizza-queijo.jpg',
  'livre-sem-bebida': '/images/pizza-queijo.jpg',
  unidade: '/images/pizza-artesao.jpg',
}

function makeStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 40,
      paddingVertical: 52,
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.text,
    },
    header: {
      marginBottom: 24,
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
      fontSize: 38,
      fontWeight: 500,
      color: theme.text,
      letterSpacing: -0.8,
      lineHeight: 1.05,
      marginBottom: 8,
    },
    sub: {
      fontFamily: 'Fraunces',
      fontSize: 12,
      fontStyle: 'italic',
      color: theme.textMid,
      maxWidth: '85%',
    },
    displacementNote: {
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.accent,
      marginTop: 8,
    },
    cards: {
      flexDirection: 'row',
      gap: 14,
    },
    card: {
      flex: 1,
      ...(outlined
        ? { borderWidth: 0.5, borderColor: theme.border }
        : { backgroundColor: theme.cardBg }),
      borderRadius: 6,
      overflow: 'hidden',
    },
    cardDestaque: {
      flex: 1.4,
      ...(outlined
        ? { borderWidth: 1.5, borderColor: theme.border }
        : { backgroundColor: theme.cardDestaqueBg }),
      borderRadius: 6,
      overflow: 'hidden',
    },
    cardImageWrap: {
      height: 100,
      backgroundColor: theme.imageBg,
      position: 'relative',
    },
    cardImage: {
      width: '100%',
      height: '100%',
    },
    cardBadge: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: theme.badgeBg,
      color: theme.badgeText,
      fontFamily: 'Inter',
      fontSize: 7,
      fontWeight: 700,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      paddingHorizontal: 6,
      paddingVertical: 3,
      borderRadius: 2,
    },
    cardBody: {
      padding: 14,
    },
    cardNumber: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 600,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      marginBottom: 4,
    },
    cardNome: {
      fontFamily: 'Fraunces',
      fontSize: 20,
      fontWeight: 600,
      color: theme.text,
      letterSpacing: -0.3,
      marginBottom: 3,
    },
    cardTagline: {
      fontFamily: 'Fraunces',
      fontSize: 9.5,
      fontStyle: 'italic',
      color: theme.textMid,
      marginBottom: 10,
      lineHeight: 1.3,
    },
    cardPrice: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 4,
      marginBottom: 1,
    },
    cardCifrao: {
      fontFamily: 'Inter',
      fontSize: 10,
      fontWeight: 500,
      color: theme.textMid,
    },
    cardInteiro: {
      fontFamily: 'Fraunces',
      fontSize: 28,
      fontWeight: 500,
      color: theme.text,
      fontVariantNumeric: 'tabular-nums',
      letterSpacing: -0.5,
    },
    cardCentavos: {
      fontFamily: 'Inter',
      fontSize: 12,
      color: theme.textMid,
    },
    cardParcela: {
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.textMid,
      marginBottom: 10,
    },
    cardDiscount: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: outlined ? 700 : 600,
      color: theme.success,
      marginBottom: 10,
    },
    cardPixLabel: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: outlined ? 700 : 600,
      color: theme.success,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
      marginBottom: 2,
    },
    cardDivider: {
      height: 0.5,
      backgroundColor: theme.border,
      marginVertical: 8,
    },
    cardFeature: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 5,
      marginBottom: 4,
    },
    cardFeatureDot: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.accent,
      marginTop: 1,
    },
    cardFeatureText: {
      flex: 1,
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.textMid,
      lineHeight: 1.35,
    },
    cardDuration: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 600,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
      marginTop: 8,
    },
    destaqueBox: {
      ...(outlined
        ? {
            borderWidth: 0.5,
            borderColor: theme.border,
            borderStyle: 'dashed',
          }
        : { backgroundColor: theme.accentSoftBg }),
      borderRadius: 4,
      padding: 10,
      marginTop: 4,
    },
    destaqueKicker: {
      fontFamily: 'Inter',
      fontSize: 7,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      marginBottom: 6,
    },
    destaqueItem: {
      marginBottom: 5,
    },
    destaqueTitulo: {
      fontFamily: 'Fraunces',
      fontSize: 9.5,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 1,
    },
    destaqueCorpo: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMid,
      lineHeight: 1.35,
    },
  })
}

const STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}

export type PageComparativoProps = {
  orcamento: Orcamento
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageComparativo(props: PageComparativoProps) {
  const { theme = PDF_THEME } = props
  const styles = STYLES[theme.variant]
  const deslocamentoAtivo = props.orcamento.deslocamento?.ativo
  const deslocamento = pdfFormatBRL(props.totais.premium.deslocamento)
  const numParcelas = props.config.pdf.adicionais.parcelas
  const pctDesconto = Math.round(props.config.pdf.adicionais.descontoAvista * 100)
  const totalSabores = contarSabores(props.config)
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
            (item) => substituirContagemSabores(item, totalSabores),
          )
          const destaqueItems = plano.destaquesPremium ?? []

          return (
            <View key={plano.id} style={cardStyle}>
              {theme.showImages && (
                <View style={styles.cardImageWrap}>
                  <Image src={PLANO_IMAGES[plano.id]} style={styles.cardImage} />
                  {isDestaque && <Text style={styles.cardBadge}>{plano.badge}</Text>}
                </View>
              )}

              <View style={styles.cardBody}>
                <Text style={styles.cardNumber}>Plano {plano.numero}</Text>
                <Text style={styles.cardNome}>{plano.nome}</Text>
                <Text style={styles.cardTagline}>{plano.tagline}</Text>

                <View style={styles.cardPrice}>
                  <Text style={styles.cardCifrao}>{totalPix.cifrao}</Text>
                  <Text style={styles.cardInteiro}>{totalPix.inteiro}</Text>
                  <Text style={styles.cardCentavos}>,{totalPix.centavos}</Text>
                </View>
                <Text style={styles.cardPixLabel}>À vista, com {pctDesconto}% de desconto</Text>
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
