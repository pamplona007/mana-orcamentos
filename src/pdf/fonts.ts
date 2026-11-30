import { Font } from '@react-pdf/renderer'
import { fontesPdf } from './assets/fonts'
import { corrigirFontkit } from './assets/fontkit'

Font.registerHyphenationCallback((word) => [word])

corrigirFontkit()

Font.register({ family: 'Fraunces', fonts: fontesPdf.fraunces })
Font.register({ family: 'Inter', fonts: fontesPdf.inter })
