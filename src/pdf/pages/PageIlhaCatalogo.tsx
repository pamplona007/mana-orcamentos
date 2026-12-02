import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { formatBRL } from '@/utils/money'
import {
  itensPorGrupo,
  precoItemIlha,
  type GrupoIlha,
  type IlhaItemDef,
} from '@/services/ilha'
import { PAGE_ILHA_CATALOGO_STYLES } from './PageIlhaCatalogo.styles'
import type { Config } from '@/types/config'

export type PageIlhaCatalogoProps = {
  config: Config
  theme?: PdfTheme
}

const GRUPOS: { id: GrupoIlha; titulo: string }[] = [
  { id: 'principais', titulo: 'Itens principais' },
  { id: 'bebidas', titulo: 'Bebidas avulsas' },
  { id: 'equipe', titulo: 'Equipe' },
]

function precoTexto(item: IlhaItemDef, config: Config): string {
  const precos = config.pdf.ilha.itens
  const valor = precoItemIlha(item.id, precos)
  return `${formatBRL(valor)} / ${item.unidade}`
}

/**
 * Catálogo de tudo o que o cliente pode contratar no tipo Ilha de pizzas. É a
 * página que mostra a oferta completa (itens, faixas e deslocamento) para o
 * cliente escolher a partir de um único PDF — os contratados ficam nas páginas
 * de tabela/pacotes.
 */
export function PageIlhaCatalogo({ config, theme = PDF_THEME }: PageIlhaCatalogoProps) {
  const styles = PAGE_ILHA_CATALOGO_STYLES[theme.variant]
  const precos = config.pdf.ilha.itens

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.kicker}>Catálogo · Ilha de pizzas</Text>
        <Text style={styles.title}>Tudo o que dá para contratar</Text>
        <Text style={styles.sub}>
          Monte o evento do seu jeito. Estes são os itens, as faixas de atendimento e o
          deslocamento disponíveis — os valores são uma referência e podem ser ajustados no
          fechamento.
        </Text>
      </View>

      {GRUPOS.map((grupo) => (
        <View key={grupo.id} style={styles.group}>
          <Text style={styles.groupTitle}>{grupo.titulo}</Text>
          {itensPorGrupo(grupo.id).map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowInfo}>
                <Text style={styles.itemTitle}>{item.rotulo}</Text>
                <Text style={styles.itemDesc}>{item.descricao}</Text>
                {item.id === 'bebidaLivre' ? (
                  <Text style={styles.itemRule}>
                    Mínimo de {precos.bebidaLivreMinimoConvidados} convidados · mínimo de{' '}
                    {formatBRL(precos.bebidaLivreMinimo)}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.price}>{precoTexto(item, config)}</Text>
            </View>
          ))}
        </View>
      ))}

      <View style={styles.deslocamento}>
        <Text style={styles.groupTitle}>Deslocamento</Text>
        <View style={styles.deslocRow}>
          <Text style={styles.deslocLabel}>Fortaleza / Messejana</Text>
          <Text style={styles.deslocValue}>
            {formatBRL(config.pdf.ilha.deslocamento.fortaleza)}
          </Text>
        </View>
        <View style={styles.deslocRow}>
          <Text style={styles.deslocLabel}>Eusébio / Caucaia</Text>
          <Text style={styles.deslocValue}>
            {formatBRL(config.pdf.ilha.deslocamento.eusebio)}
          </Text>
        </View>
        <Text style={styles.nota}>Cobrado uma vez por evento, cobrindo todo o serviço.</Text>
      </View>

      <Text style={styles.nota}>
        Pacotes extras (Lanchinhos Maná, Açaí Essencial e Açaí Premium) na página seguinte. Itens
        fora do catálogo podem ser combinados com a equipe.
      </Text>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Maná Pizzas &amp; Eventos</Text>
        <Text style={styles.footerText}>{config.empresa.whatsapp}</Text>
      </View>
    </Page>
  )
}

