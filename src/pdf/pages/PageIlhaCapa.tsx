import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { pdfData } from '../utils'
import { formatBRL } from '@/utils/money'
import { PAGE_CAPA_STYLES } from './PageCapa.styles'
import type { OrcamentoIlha, TotaisIlha } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageIlhaCapaProps = {
  orcamento: OrcamentoIlha
  totais: TotaisIlha
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageIlhaCapa({
  orcamento,
  totais,
  validadeISO,
  config,
  theme = PDF_THEME,
}: PageIlhaCapaProps) {
  const styles = PAGE_CAPA_STYLES[theme.variant]
  const clienteNome = orcamento.cliente.nome || 'Cliente'
  const dataEvento = orcamento.evento.data ? pdfData(orcamento.evento.data) : 'A agendar'
  const validade = pdfData(validadeISO)
  const localEvento = orcamento.evento.cidadeBairro || 'Local a combinar'
  const totalAvista = totais.totalAvista
  const totalItens = totais.itens.length

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <Text style={styles.brandName}>Maná</Text>
          <Text style={styles.brandTag}>Pizzas &amp; Eventos</Text>
        </View>
        <Text style={styles.validade}>
          Válido até <Text style={styles.validadeStrong}>{validade}</Text>
        </Text>
      </View>

      <View style={styles.edition}>
        <View style={styles.editionLine} />
        <Text style={styles.editionLabel}>
          Ilha de pizzas · Edição {orcamento.criadoEm.slice(0, 7)}
        </Text>
      </View>

      <Text style={styles.title}>
        Proposta <Text style={styles.titleItalic}>para</Text>
      </Text>
      <Text style={styles.cliente}>{clienteNome}</Text>

      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Data</Text>
          <Text style={styles.metaValue}>{dataEvento}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Local</Text>
          <Text style={styles.metaValue}>{localEvento}</Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>Itens</Text>
          <Text style={styles.metaValue}>
            {totalItens} {totalItens === 1 ? 'linha' : 'linhas'}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>A partir de</Text>
          <Text style={styles.metaValueAccent}>{formatBRL(totalAvista)}</Text>
          <Text style={styles.metaSubvalue}>à vista no Pix</Text>
        </View>
      </View>

      <View style={styles.storyBlock}>
        <View style={styles.storyColWide}>
          <Text style={styles.storyKicker}>{config.pdf.capa.sobreKicker}</Text>
          <Text style={styles.storyTitle}>{config.pdf.capa.sobreTitulo}</Text>
          <Text style={styles.storyBody}>{config.pdf.capa.sobreCorpo}</Text>
        </View>
        <View style={styles.storyCol}>
          <Text style={styles.storyKicker}>Como funciona</Text>
          <Text style={styles.storyTitle}>Ilha de pizzas, item a item</Text>
          <Text style={styles.storyBody}>
            Você monta o evento item a item: pizzas, entrada, bebidas, equipe e os pacotes extras.
            O total é sempre calculado a partir das quantidades escolhidas.
          </Text>
        </View>
      </View>

      <View style={styles.promiseBlock}>
        <Text style={styles.promiseKicker}>O que está incluso no serviço</Text>
        <View style={styles.promiseRow}>
          {config.pdf.capa.promessas.slice(0, 3).map((p, i) => (
            <View key={i} style={styles.promiseItem}>
              <Text style={styles.promiseItemTitle}>{p.titulo}</Text>
              <Text style={styles.promiseItemBody}>{p.corpo}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.footerText}>{config.pdf.capa.contatoRodape}</Text>
        </View>
        <Text style={styles.footerPhone}>{config.empresa.telefone}</Text>
      </View>
    </Page>
  )
}
