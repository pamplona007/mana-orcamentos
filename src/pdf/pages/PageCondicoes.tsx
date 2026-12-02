import { Page, View, Text } from '@react-pdf/renderer'
import { PDF_THEME, type PdfTheme } from '../styles'
import { pdfData, textoCondicaoReserva } from '../utils'
import { PAGE_CONDICOES_STYLES } from './PageCondicoes.styles'
import type { OrcamentoBase, TotaisIlha, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'

export type PageCondicoesProps = {
  orcamento: OrcamentoBase
  totais?: TotaisPorPlano | TotaisIlha
  validadeISO: string
  config: Config
  theme?: PdfTheme
}

export function PageCondicoes({ orcamento, validadeISO, config, theme = PDF_THEME }: PageCondicoesProps) {
  const styles = PAGE_CONDICOES_STYLES[theme.variant]
  const dataEvento = pdfData(orcamento.evento.data)
  const validade = pdfData(validadeISO)
  const condicaoReserva = textoCondicaoReserva(config)

  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>Maná</Text>
        <Text style={styles.pageLabel}>Reserva e condições</Text>
      </View>

      <View style={styles.header}>
        <Text style={styles.kicker}>Para confirmar a data</Text>
        <Text style={styles.title}>Condições gerais</Text>
        <Text style={styles.intro}>
          Tudo certo para o evento? Estes são os próximos passos para deixar a sua data reservada.
        </Text>
      </View>

      <View style={styles.reservation}>
        <Text style={styles.reservationKicker}>Para reservar a data, precisamos de:</Text>
        <Text style={styles.reservationTitle}>Contrato e primeira condição de pagamento</Text>
        <View style={styles.paymentRow}>
          <View style={styles.paymentItem}>
            <Text style={styles.paymentNumber}>01</Text>
            <Text style={styles.paymentText}>
              Dados do contratante para confecção do contrato.
            </Text>
          </View>
          <View style={styles.paymentItem}>
            <Text style={styles.paymentNumber}>02</Text>
            <Text style={styles.paymentText}>
              {condicaoReserva}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detail}>
          <Text style={styles.detailKicker}>Antes do evento</Text>
          <Text style={styles.detailTitle}>Quitação</Text>
          <Text style={styles.detailText}>
            A quitação do serviço deverá ser realizada 1 dia antes da data do evento.
          </Text>
        </View>
        <View style={styles.detail}>
          <Text style={styles.detailKicker}>Durante o evento</Text>
          <Text style={styles.detailTitle}>Horário máximo</Text>
          <Text style={styles.detailText}>
            A finalização do evento acontece até 22h. Após esse horário, o valor poderá sofrer alteração.
          </Text>
        </View>
      </View>

      <View style={styles.confirmation}>
        <Text style={styles.confirmationLabel}>Resumo do orçamento</Text>
        <Text style={styles.confirmationText}>
          Evento em {dataEvento}. Este orçamento é válido até {validade}.
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Maná Pizzas & Eventos</Text>
        <Text style={styles.footerText}>
          WhatsApp: {config.empresa.whatsapp} · Válido com reserva confirmada
        </Text>
      </View>
    </Page>
  )
}
