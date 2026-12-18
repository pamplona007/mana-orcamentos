import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { itensPorGrupo } from '@/services/ilha'
import {
  GRUPOS_ILHA,
  NOTA_DESLOCAMENTO_ILHA,
  linhasDeslocamentoIlha,
  precoTextoItemIlha,
  regraBebidaLivreTexto,
} from '@/services/ilhaCatalogo'
import { PAGE_ILHA_CATALOGO_STYLES } from './PageIlhaCatalogo.styles'
import type { Config } from '@/types/config'

export type PageIlhaCatalogoProps = {
  config: Config
  theme?: PdfTheme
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

      {GRUPOS_ILHA.map((grupo) => (
        <View key={grupo.id} style={styles.group}>
          <Text style={styles.groupTitle}>{grupo.titulo}</Text>
          {itensPorGrupo(grupo.id).map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowInfo}>
                <Text style={styles.itemTitle}>{item.rotulo}</Text>
                <Text style={styles.itemDesc}>{item.descricao}</Text>
                {item.id === 'bebidaLivre' ? (
                  <Text style={styles.itemRule}>{regraBebidaLivreTexto(precos)}</Text>
                ) : null}
              </View>
              <Text style={styles.price}>{precoTextoItemIlha(item, precos)}</Text>
            </View>
          ))}
        </View>
      ))}

      <View style={styles.deslocamento}>
        <Text style={styles.groupTitle}>Deslocamento</Text>
        {linhasDeslocamentoIlha(config.pdf.ilha.deslocamento).map((linha) => (
          <View key={linha.rotulo} style={styles.deslocRow}>
            <Text style={styles.deslocLabel}>{linha.rotulo}</Text>
            <Text style={styles.deslocValue}>{linha.texto}</Text>
          </View>
        ))}
        <Text style={styles.nota}>{NOTA_DESLOCAMENTO_ILHA}</Text>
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

