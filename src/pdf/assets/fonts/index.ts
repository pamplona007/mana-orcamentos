import fraunces400Normal from './fraunces-latin-400-normal.ttf?inline'
import fraunces400Italic from './fraunces-latin-400-italic.ttf?inline'
import fraunces700Normal from './fraunces-latin-700-normal.ttf?inline'
import fraunces700Italic from './fraunces-latin-700-italic.ttf?inline'
import inter400Normal from './inter-latin-400-normal.ttf?inline'
import inter500Normal from './inter-latin-500-normal.ttf?inline'
import inter600Normal from './inter-latin-600-normal.ttf?inline'
import inter700Normal from './inter-latin-700-normal.ttf?inline'

export type FontePdf = {
  src: string
  fontWeight: number
  fontStyle?: 'normal' | 'italic'
}

const fraunces: FontePdf[] = [
  { src: fraunces400Normal, fontWeight: 400 },
  { src: fraunces400Italic, fontWeight: 400, fontStyle: 'italic' },
  { src: fraunces700Normal, fontWeight: 700 },
  { src: fraunces700Italic, fontWeight: 700, fontStyle: 'italic' },
]

const inter: FontePdf[] = [
  { src: inter400Normal, fontWeight: 400 },
  { src: inter500Normal, fontWeight: 500 },
  { src: inter600Normal, fontWeight: 600 },
  { src: inter700Normal, fontWeight: 700 },
]

export const fontesPdf = { fraunces, inter }

export const amostraTtfPdf = fraunces400Normal
