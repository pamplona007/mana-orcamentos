import { StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, usoIdealStyles, type PdfTheme } from '../styles'

function makeStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  const usoIdeal = usoIdealStyles(theme, outlined)
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 48,
      paddingVertical: 40,
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.text,
    },
    hero: {
      marginBottom: 12,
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
      fontSize: 24,
      fontWeight: 500,
      color: theme.text,
      letterSpacing: -0.6,
      lineHeight: 1.05,
      marginBottom: 8,
    },
    sub: {
      fontFamily: 'Fraunces',
      fontSize: 12,
      fontStyle: 'italic',
      color: theme.textMid,
      marginBottom: 10,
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
      gap: outlined ? 24 : 36,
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
    metaCardValue: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
    },
    storyBlock: {
      marginTop: 16,
      marginBottom: 16,
      flexGrow: 1,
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

    sectionKicker: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 12,
    },
    aviso: {
      ...(outlined
        ? { borderWidth: 1, borderColor: theme.border }
        : { backgroundColor: theme.cardBg }),
      padding: 14,
      borderRadius: 4,
    },
    avisoTitulo: {
      fontFamily: 'Fraunces',
      fontSize: 15,
      color: theme.text,
      marginBottom: 6,
    },
    avisoTexto: {
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.textMid,
      lineHeight: 1.4,
      marginBottom: 6,
    },
    avisoContato: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
    },
  })
}

export const PAGE_UNIDADE_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}
