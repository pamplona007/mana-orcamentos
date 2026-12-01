import { StyleSheet } from '@react-pdf/renderer'
import { PDF_THEME, PRINT_THEME, type PdfTheme } from '../styles'

function makeStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  return StyleSheet.create({
    page: {
      backgroundColor: theme.pageBg,
      paddingHorizontal: 48,
      paddingVertical: 52,
      fontFamily: 'Inter',
      color: theme.text,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      borderBottomWidth: 0.5,
      borderBottomColor: theme.border,
      paddingBottom: 12,
      marginBottom: 54,
    },
    brand: {
      fontFamily: 'Fraunces',
      fontSize: 18,
      fontWeight: 700,
      color: theme.text,
    },
    pageLabel: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
    },
    header: {
      marginBottom: 34,
    },
    kicker: {
      fontFamily: 'Inter',
      fontSize: 9,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2.5,
      marginBottom: 12,
    },
    title: {
      fontFamily: 'Fraunces',
      fontSize: 42,
      fontWeight: 500,
      color: theme.text,
      letterSpacing: -0.8,
      lineHeight: 1.05,
      marginBottom: 12,
    },
    intro: {
      fontFamily: 'Fraunces',
      fontSize: 13,
      fontStyle: 'italic',
      color: theme.textMid,
      lineHeight: 1.45,
      maxWidth: '82%',
    },
    reservation: {
      ...(outlined
        ? { borderWidth: 1, borderColor: theme.border }
        : { backgroundColor: theme.cardDestaqueBg }),
      borderRadius: 5,
      padding: 20,
      marginBottom: 28,
    },
    reservationKicker: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 8,
    },
    reservationTitle: {
      fontFamily: 'Fraunces',
      fontSize: 23,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 18,
    },
    paymentRow: {
      flexDirection: 'row',
      gap: 20,
    },
    paymentItem: {
      flex: 1,
      borderTopWidth: 0.5,
      borderTopColor: outlined ? theme.border : theme.accentSoftBg,
      paddingTop: 10,
    },
    paymentNumber: {
      fontFamily: 'Fraunces',
      fontSize: 20,
      color: theme.accent,
      ...(outlined ? { fontWeight: 700 } : {}),
      marginBottom: 4,
    },
    paymentText: {
      fontFamily: 'Inter',
      fontSize: 9.5,
      color: theme.text,
      lineHeight: 1.45,
    },
    details: {
      flexDirection: 'row',
      gap: 14,
      marginBottom: 28,
    },
    detail: {
      flex: 1,
      ...(outlined
        ? { borderWidth: 0.5, borderColor: theme.border }
        : { backgroundColor: theme.cardBg }),
      borderRadius: 4,
      padding: 16,
    },
    detailKicker: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      marginBottom: 8,
    },
    detailTitle: {
      fontFamily: 'Fraunces',
      fontSize: 17,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 6,
    },
    detailText: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.textMid,
      lineHeight: 1.5,
    },
    confirmation: {
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      paddingTop: 16,
    },
    confirmationLabel: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 1.8,
      marginBottom: 7,
    },
    confirmationText: {
      fontFamily: 'Fraunces',
      fontSize: 13,
      fontStyle: 'italic',
      color: theme.textMid,
      lineHeight: 1.45,
    },
    footer: {
      position: 'absolute',
      bottom: 52,
      left: 48,
      right: 48,
      flexDirection: 'row',
      justifyContent: 'space-between',
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      paddingTop: 10,
    },
    footerText: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      color: theme.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1.1,
    },
  })
}

export const PAGE_CONDICOES_STYLES = {
  color: makeStyles(PDF_THEME),
  print: makeStyles(PRINT_THEME),
}
