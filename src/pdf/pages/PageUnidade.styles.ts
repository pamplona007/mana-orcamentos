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
    tabela: {
      marginBottom: 12,
    },
    sectionKicker: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 8,
    },
    grupo: {
      marginBottom: 8,
    },
    grupoTitulo: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      marginBottom: 3,
    },
    linha: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      paddingVertical: 4,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
    },
    linhaInfo: {
      flexDirection: 'column',
      flex: 1,
      paddingRight: 12,
    },
    itemTitulo: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 600,
      color: theme.text,
    },
    itemDescricao: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMid,
      lineHeight: 1.3,
    },
    preco: {
      fontFamily: 'Fraunces',
      fontSize: 9.5,
      color: theme.text,
      width: 120,
      textAlign: 'right',
      flexShrink: 0,
      fontVariantNumeric: 'tabular-nums',
    },
    nota: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
      marginTop: 6,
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
