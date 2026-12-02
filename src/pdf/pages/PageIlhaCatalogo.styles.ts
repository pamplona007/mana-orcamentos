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
      marginBottom: 20,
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
      maxWidth: 400,
    },
    group: {
      marginTop: 14,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      paddingTop: 8,
    },
    groupTitle: {
      fontFamily: 'Inter',
      fontSize: 7,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 1.6,
      marginBottom: 4,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 18,
      paddingVertical: 4,
      borderBottomWidth: 0.5,
      borderBottomColor: theme.border,
    },
    rowInfo: {
      flex: 1,
    },
    itemTitle: {
      fontFamily: 'Inter',
      fontSize: 9.5,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 1,
    },
    itemDesc: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMuted,
      lineHeight: 1.4,
    },
    itemRule: {
      fontFamily: 'Inter',
      fontSize: 7,
      color: theme.textMuted,
      marginTop: 1,
    },
    price: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 600,
      color: theme.text,
      textAlign: 'right',
      minWidth: 110,
    },
    priceUnit: {
      fontFamily: 'Inter',
      fontSize: 7,
      fontWeight: 400,
      color: theme.textMuted,
    },
    deslocamento: {
      marginTop: 16,
      paddingTop: 8,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
    },
    deslocRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 2,
    },
    deslocLabel: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
    },
    deslocValue: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.text,
    },
    nota: {
      fontFamily: 'Inter',
      fontSize: 7,
      color: theme.textMuted,
      marginTop: 4,
      lineHeight: 1.4,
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

export const PAGE_ILHA_CATALOGO_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
} as const
