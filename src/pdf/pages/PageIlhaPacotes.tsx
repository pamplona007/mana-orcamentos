import { Page, View, Text, Image } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { PACOTES_ILHA } from '@/services/ilha'
import { resolverImagemPacote } from '@/services/ilhaImagens'
import { formatBRL } from '@/utils/money'
import { PAGE_ILHA_PACOTES_STYLES } from './PageIlhaPacotes.styles'
import type { OrcamentoIlha, TotaisIlha } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageIlhaPacotesProps = {
  orcamento: OrcamentoIlha
  totais: TotaisIlha
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageIlhaPacotes({
  orcamento,
  totais,
  config,
  theme = PDF_THEME,
}: PageIlhaPacotesProps) {
  const styles = PAGE_ILHA_PACOTES_STYLES[theme.variant]

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.kicker}>Pacotes extras · catálogo</Text>
        <Text style={styles.title}>Para completar a festa</Text>
        <Text style={styles.sub}>
          Todos os pacotes disponíveis para contratar. Os marcados como contratados já entram no
          total; os demais ficam como sugestão, sem cobrança.
        </Text>
      </View>

      <View style={styles.list}>
        {PACOTES_ILHA.map((pacote) => {
          const quantidade = orcamento.ilha.pacotes[pacote.id] ?? 0
          const contratado = quantidade > 0
          const valorUnitario = config.pdf.ilha.pacotes[pacote.id]
          const total =
            totais.pacotes.find((linha) => linha.rotulo === pacote.rotulo)?.total ??
            quantidade * valorUnitario
          return (
            <View key={pacote.id} style={styles.cardCatalog}>
              {theme.showImages ? (
                <Image src={resolverImagemPacote(pacote.id, config)} style={styles.imageRow} />
              ) : (
                <View style={styles.imageRowEmpty}>
                  <Text style={styles.imageEmptyText}>Pacote {pacote.rotulo}</Text>
                </View>
              )}
              <View style={styles.cardBodyRow}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardTitle}>{pacote.rotulo}</Text>
                  {contratado ? <Text style={styles.badge}>Contratado</Text> : null}
                </View>
                <Text style={styles.cardDescription}>{pacote.descricao}</Text>
                <Text style={styles.cardComposicao}>{pacote.composicao.join(' · ')}</Text>
                <View style={styles.cardPriceRow}>
                  {contratado ? (
                    <>
                      <Text style={styles.cardQtd}>
                        {quantidade} × {formatBRL(valorUnitario)}
                      </Text>
                      <Text style={styles.cardPrice}>{formatBRL(total)}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.cardQtd}>{formatBRL(valorUnitario)} por pacote</Text>
                      <Text style={styles.cardOffer}>Não incluído no total</Text>
                    </>
                  )}
                </View>
              </View>
            </View>
          )
        })}
      </View>

      <View style={styles.bonus}>
        <Text style={styles.bonusTitle}>Bônus</Text>
        <Text style={styles.bonusText}>
          Contratando Maná Rodízio + Maná Açaí Rodízio juntos, você ganha 3 L de creme de Ninho.
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Maná Pizzas &amp; Eventos</Text>
        <Text style={styles.footerText}>{config.empresa.whatsapp}</Text>
      </View>
    </Page>
  )
}
