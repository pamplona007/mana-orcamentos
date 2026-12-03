export const PDF_COLORS = {
  ink: '#0E0B08',
  espresso: '#1A130D',
  coal: '#221913',
  coal2: '#2B2018',
  coal3: '#382A1F',
  cream: '#F5E9D7',
  creamDim: '#C9B89A',
  creamFaint: '#8A7B65',
  rust: '#B5471B',
  rustGlow: '#D85A22',
  wine: '#6B1F2A',
  wineGlow: '#8B2A37',
  ochre: '#D4A24A',
  truffle: '#3D2A1E',
  success: '#6B8E4E',
} as const

export const PRINT_COLORS = {
  page: '#FFFFFF',
  text: '#000000',
  textMid: '#333333',
  textMuted: '#666666',
  border: '#000000',
  accent: '#000000',
  success: '#000000',
  card: '#FFFFFF',
  cardDestaque: '#FFFFFF',
  image: '#FFFFFF',
  badge: '#000000',
  badgeText: '#FFFFFF',
  accentSoft: '#FFFFFF',
} as const

export type PdfVariant = 'color' | 'print'

export type PdfTheme = {
  variant: PdfVariant
  pageBg: string
  text: string
  textMid: string
  textMuted: string
  border: string
  accent: string
  success: string
  cardBg: string
  cardDestaqueBg: string
  imageBg: string
  badgeBg: string
  badgeText: string
  accentSoftBg: string
  showImages: boolean
}

export const PDF_THEME: PdfTheme = {
  variant: 'color',
  pageBg: PDF_COLORS.ink,
  text: PDF_COLORS.cream,
  textMid: PDF_COLORS.creamDim,
  textMuted: PDF_COLORS.creamFaint,
  border: PDF_COLORS.coal3,
  accent: PDF_COLORS.ochre,
  success: PDF_COLORS.success,
  cardBg: PDF_COLORS.coal,
  cardDestaqueBg: PDF_COLORS.wine,
  imageBg: PDF_COLORS.espresso,
  badgeBg: PDF_COLORS.ochre,
  badgeText: PDF_COLORS.ink,
  accentSoftBg: PDF_COLORS.wineGlow,
  showImages: true,
}

export const PRINT_THEME: PdfTheme = {
  variant: 'print',
  pageBg: PRINT_COLORS.page,
  text: PRINT_COLORS.text,
  textMid: PRINT_COLORS.textMid,
  textMuted: PRINT_COLORS.textMuted,
  border: PRINT_COLORS.border,
  accent: PRINT_COLORS.accent,
  success: PRINT_COLORS.success,
  cardBg: PRINT_COLORS.card,
  cardDestaqueBg: PRINT_COLORS.cardDestaque,
  imageBg: PRINT_COLORS.image,
  badgeBg: PRINT_COLORS.badge,
  badgeText: PRINT_COLORS.badgeText,
  accentSoftBg: PRINT_COLORS.accentSoft,
  showImages: false,
}

const USO_IDEAL_FONT_SIZE = 7.5
const USO_IDEAL_LINE_HEIGHT = 1.3
const USO_IDEAL_PADDING_VERTICAL = 3
const USO_IDEAL_BORDER_WIDTH = 0.5

/**
 * Badge de uso ideal: sólido no colorido, contornado no P&B (contraste garantido).
 * `slot` é o espaço vazio com a altura exata do badge de uma linha, para os cards
 * sem uso ideal manterem o conteúdo seguinte alinhado ao dos vizinhos.
 */
export function usoIdealStyles(theme: PdfTheme, outlined: boolean) {
  const borda = outlined ? USO_IDEAL_BORDER_WIDTH : 0
  return {
    badge: {
      alignSelf: 'flex-start' as const,
      ...(outlined
        ? { borderWidth: USO_IDEAL_BORDER_WIDTH, borderColor: theme.border }
        : { backgroundColor: theme.badgeBg }),
      borderRadius: 3,
      paddingHorizontal: 7,
      paddingVertical: USO_IDEAL_PADDING_VERTICAL,
    },
    text: {
      fontFamily: 'Inter',
      fontSize: USO_IDEAL_FONT_SIZE,
      fontWeight: 700 as const,
      color: outlined ? theme.text : theme.badgeText,
      lineHeight: USO_IDEAL_LINE_HEIGHT,
    },
    slot: {
      height:
        USO_IDEAL_FONT_SIZE * USO_IDEAL_LINE_HEIGHT +
        USO_IDEAL_PADDING_VERTICAL * 2 +
        borda * 2,
    },
  }
}
