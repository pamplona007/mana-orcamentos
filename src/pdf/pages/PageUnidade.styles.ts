import { StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, usoIdealStyles, type PdfTheme } from '../styles'

function makeStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  const usoIdeal = usoIdealStyles(theme, outlined)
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
      marginBottom: 16,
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
      marginBottom: 14,
      maxWidth: '85%',
      lineHeight: 1.4,
    },
    usoIdealBadge: {
      ...usoIdeal.badge,
      marginBottom: 8,
    },
    usoIdealText: usoIdeal.text,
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
      marginTop: 16,
      marginBottom: 16,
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

export const PAGE_UNIDADE_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}
