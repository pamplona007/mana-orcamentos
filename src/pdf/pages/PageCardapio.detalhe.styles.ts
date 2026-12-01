import { StyleSheet } from '@react-pdf/renderer'
import type { PdfTheme } from '../styles'

export function makeCardapioDetalheStyles(theme: PdfTheme) {
  const outlined = theme.variant === 'print'
  return StyleSheet.create({
    premiumRow: {
      ...(outlined
        ? { borderWidth: 0.5, borderColor: theme.border }
        : { backgroundColor: theme.cardDestaqueBg }),
      borderRadius: 4,
      padding: 14,
      marginTop: 16,
    },
    premiumTop: {
      marginBottom: 10,
    },
    premiumKicker: {
      fontFamily: 'Inter',
      fontSize: 8,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 2,
      marginBottom: 4,
    },
    premiumTitle: {
      fontFamily: 'Fraunces',
      fontSize: 14,
      fontWeight: 600,
      color: theme.text,
      marginBottom: 2,
    },
    premiumLimit: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
    },
    premiumList: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    premiumItem: {
      fontFamily: 'Fraunces',
      fontSize: 9,
      color: theme.text,
      paddingHorizontal: 8,
      paddingVertical: 4,
      ...(outlined ? {} : { backgroundColor: theme.accentSoftBg }),
      borderRadius: 2,
      flexBasis: '48%',
    },
    premiumNote: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
      marginTop: 8,
      lineHeight: 1.45,
    },
    glutenRow: {
      marginTop: 10,
      paddingTop: 8,
      paddingBottom: 8,
      borderTopWidth: 0.5,
      borderTopColor: theme.border,
      gap: 4,
      flexDirection: 'column',
      alignItems: 'flex-start',
    },
    glutenLabel: {
      fontFamily: 'Inter',
      fontSize: 7.5,
      fontWeight: 700,
      color: theme.accent,
      textTransform: 'uppercase',
      letterSpacing: 1.5,
      minWidth: 70,
    },
    glutenBody: {
      flex: 1,
      fontFamily: 'Inter',
      fontSize: 8.5,
      color: theme.textMid,
      lineHeight: 1.45,
    },
    optionalSection: {
      ...(outlined
        ? { borderWidth: 0.5, borderColor: theme.border }
        : { backgroundColor: theme.cardBg }),
      borderRadius: 4,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginTop: 18,
    },
    optionalTitle: {
      fontFamily: 'Fraunces',
      fontSize: 20,
      fontWeight: 600,
      color: theme.text,
    },
    optionalHeroRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
    },
    optionalDescription: {
      fontFamily: 'Inter',
      fontSize: 9,
      color: theme.textMid,
      marginBottom: 6,
    },
    optionalHeroPrice: {
      fontFamily: 'Fraunces',
      fontSize: 20,
      fontWeight: 600,
      color: theme.success,
      textAlign: 'right',
    },
    optionalAfterRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
    },
    optionalAfterDescription: {
      fontFamily: 'Inter',
      fontSize: 8,
      color: theme.textMid,
    },
    optionalAfterPrice: {
      fontFamily: 'Fraunces',
      fontSize: 16,
      fontWeight: 600,
      color: theme.text,
    },
  })
}
