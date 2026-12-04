import { StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, usoIdealStyles, type PdfTheme } from '../styles'

function makeStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  const usoIdeal = usoIdealStyles(theme, outlined)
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
      marginBottom: 20,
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
      height: 72,
      backgroundColor: theme.imageBg,
      position: 'relative',
    },
    cardImage: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
    },
    cardBadge: {
      alignSelf: 'flex-start',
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
      marginBottom: 8,
    },
    cardBadgeSobreImagem: { position: 'absolute', top: 10, right: 10, marginBottom: 0 },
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
    usoIdealBadge: { ...usoIdeal.badge, marginBottom: 10 },
    usoIdealText: usoIdeal.text,
    usoIdealSlot: { ...usoIdeal.slot, marginBottom: 10 },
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
      padding: 8,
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
      marginBottom: 3,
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

export const PAGE_COMPARATIVO_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}
