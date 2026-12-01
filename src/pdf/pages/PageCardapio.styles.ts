import { StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, type PdfTheme } from '../styles'
import { makeCardapioDetalheStyles } from './PageCardapio.detalhe.styles'

function makeStyles(theme: PdfTheme) {
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 48,
      paddingVertical: 48,
      fontFamily: 'Inter',
      fontSize: 10,
      color: theme.text,
    },
    header: {
      flexDirection: 'row',
      gap: 28,
      marginBottom: 18,
      alignItems: 'center',
    },
    headerText: {
      flex: 1.2,
    },
    headerImage: {
      flex: 1,
      height: 130,
      borderRadius: 4,
    },
    kicker: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2.5,
      marginBottom: 8,
    },
    title: {
      fontFamily: 'Fraunces',
      fontSize: 32,
      fontWeight: 500,
      color: theme.text,
      letterSpacing: -0.6,
      lineHeight: 1.05,
      marginBottom: 8,
    },
    sub: {
      fontFamily: 'Fraunces',
      fontSize: 11.5,
      fontStyle: 'italic',
      color: theme.textMid,
      lineHeight: 1.4,
    },
    columns: {
      flexDirection: 'row',
      gap: 12,
    },
    column: {
      flex: 1,
    },
    columnWide: {
      flex: 1.7,
    },
    columnNarrow: {
      flex: 1,
    },
    salgadosList: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 4,
    },
    salgadoItem: {
      width: '48%',
      fontFamily: 'Fraunces',
      fontSize: 10,
      color: theme.text,
      marginBottom: 4,
      paddingLeft: 8,
    },
    saborItem: {
      fontFamily: 'Fraunces',
      fontSize: 10.5,
      color: theme.text,
      marginBottom: 4,
      paddingLeft: 8,
    },
    columnKicker: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 2,
    },
    columnTitle: {
      fontFamily: 'Fraunces',
      fontSize: 18,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 2,
    },
    columnLinha: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMuted,
      marginBottom: 10,
    },
    columnDivider: {
      height: 0.5,
      backgroundColor: theme.border,
      marginBottom: 8,
    },
    sabor: {
      fontFamily: 'Fraunces',
      fontSize: 10.5,
      color: theme.text,
      marginBottom: 4,
      paddingLeft: 8,
    },
    saborDot: {
      color: theme.accent,
      marginRight: 4,
    },
    ...makeCardapioDetalheStyles(theme),
  })
}

export const PAGE_CARDAPIO_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}
