import { StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, type PdfTheme } from '../styles'

function makeStyles(theme: PdfTheme) {
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 48,
      paddingVertical: 52,
      fontFamily: 'Inter',
      fontSize: 9.5,
      color: theme.text,
    },
    header: {
      marginBottom: 24,
    },
    kicker: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 8,
    },
    title: {
      fontFamily: 'Fraunces',
      fontSize: 30,
      fontWeight: 400,
      color: theme.text,
      letterSpacing: -0.6,
      lineHeight: 1.05,
      marginBottom: 8,
    },
    sub: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.textMid,
      lineHeight: 1.5,
      maxWidth: 380,
    },
    table: {
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
    },
    headRow: {
      flexDirection: 'row',
      borderBottomWidth: 0.5,
      borderBottomColor: theme.border,
      paddingVertical: 8,
    },
    row: {
      flexDirection: 'row',
      borderBottomWidth: 0.5,
      borderBottomColor: theme.border,
      paddingVertical: 7,
      alignItems: 'center',
    },
    colItem: { flex: 1 },
    colQtd: { width: 54, textAlign: 'right' },
    colUnit: { width: 96, textAlign: 'right' },
    colTotal: { width: 96, textAlign: 'right' },
    th: {
      fontFamily: 'Inter',
      fontSize: 7,
      fontWeight: 700,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    td: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.text,
    },
    tdMuted: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.textMid,
    },
    tdDetail: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMuted,
      lineHeight: 1.4,
      marginTop: 2,
    },
    totals: {
      marginTop: 18,
      alignItems: 'flex-end',
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: 250,
      paddingVertical: 3,
    },
    totalLabel: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.textMid,
    },
    totalValue: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.text,
    },
    totalFinalLabel: {
      fontFamily: 'Fraunces',
      fontSize: 13,
      fontWeight: 600,
      color: theme.text,
    },
    totalFinalValue: {
      fontFamily: 'Fraunces',
      fontSize: 15,
      fontWeight: 600,
      color: theme.accent,
    },
    condBlock: {
      marginTop: 20,
      padding: 14,
      borderWidth: 0.5,
      borderColor: theme.border,
    },
    condStrong: {
      fontFamily: 'Inter',
      fontSize: 10,
      fontWeight: 700,
      color: theme.text,
      marginBottom: 4,
    },
    condText: {
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.textMid,
      lineHeight: 1.5,
    },
    footer: {
      position: 'absolute',
      bottom: 36,
      left: 48,
      right: 48,
      flexDirection: 'row',
      justifyContent: 'space-between',
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      paddingTop: 8,
    },
    footerText: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
  })
}

export const PAGE_ILHA_ITENS_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
} as const
