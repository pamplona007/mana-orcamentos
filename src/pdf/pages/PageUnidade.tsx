import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { PLANO_POR_ID } from '@/services/planos'
import { itensPorGrupo } from '@/services/ilha'
import {
  GRUPOS_ILHA,
  NOTA_DESLOCAMENTO_ILHA,
  linhasDeslocamentoIlha,
  precoTextoItemIlha,
  regraBebidaLivreTexto,
} from '@/services/ilhaCatalogo'
import { PAGE_UNIDADE_STYLES } from './PageUnidade.styles'
import type { Config } from '@/types/config'

export type PageUnidadeProps = {
  config: Config
  theme?: PdfTheme
}

/**
 * Amostra do orçamento de pizzas individuais: a tabela de preços por item (a
 * mesma da Ilha), sem estimar quantidades nem total. Contratar o plano 4 exige
 * um orçamento próprio, por isso a página não mostra total.
 */
export function PageUnidade({ config, theme = PDF_THEME }: PageUnidadeProps) {
  const styles = PAGE_UNIDADE_STYLES[theme.variant]
  const precos = config.pdf.ilha.itens

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Plano 4 · Por unidade</Text>
        <Text style={styles.title}>Pizzas individuais, com a equipe e os extras</Text>
        <Text style={styles.sub}>
          Mesa fixa de self service. Veja como cada item é cobrado.
        </Text>

        {PLANO_POR_ID.unidade.usoIdeal && (
          <View style={styles.usoIdealBadge}>
            <Text style={styles.usoIdealText}>{PLANO_POR_ID.unidade.usoIdeal}</Text>
          </View>
        )}
      </View>

      <View style={styles.tabela}>
        <Text style={styles.sectionKicker}>Tabela de preços</Text>
        {GRUPOS_ILHA.map((grupo) => (
          <View key={grupo.id} style={styles.grupo}>
            <Text style={styles.grupoTitulo}>{grupo.titulo}</Text>
            {itensPorGrupo(grupo.id).map((item) => (
              <View key={item.id} style={styles.linha}>
                <View style={styles.linhaInfo}>
                  <Text style={styles.itemTitulo}>{item.rotulo}</Text>
                  <Text style={styles.itemDescricao}>{item.descricao}</Text>
                  {item.id === 'bebidaLivre' ? (
                    <Text style={styles.itemDescricao}>{regraBebidaLivreTexto(precos)}</Text>
                  ) : null}
                </View>
                <Text style={styles.preco}>{precoTextoItemIlha(item, precos)}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={styles.grupo}>
          <Text style={styles.grupoTitulo}>Deslocamento no plano 4</Text>
          {linhasDeslocamentoIlha(config.pdf.ilha.deslocamento).map((linha) => (
            <View key={linha.rotulo} style={styles.linha}>
              <Text style={styles.itemTitulo}>{linha.rotulo}</Text>
              <Text style={styles.preco}>{linha.texto}</Text>
            </View>
          ))}
          <Text style={styles.nota}>{NOTA_DESLOCAMENTO_ILHA}</Text>
        </View>

        <Text style={styles.nota}>
          Lanchinhos Maná, Açaí Essencial e Açaí Premium estão disponíveis no orçamento do plano 4.
        </Text>
      </View>

      <View style={styles.aviso} wrap={false}>
        <Text style={styles.avisoTitulo}>Quer o plano 4?</Text>
        <Text style={styles.avisoTexto}>
          Os valores acima são uma referência. Para contratar o plano 4, peça um orçamento próprio à
          equipe da Maná, com o valor para a sua data e o seu local.
        </Text>
        <Text style={styles.avisoContato}>{config.empresa.whatsapp}</Text>
      </View>
    </Page>
  )
}
