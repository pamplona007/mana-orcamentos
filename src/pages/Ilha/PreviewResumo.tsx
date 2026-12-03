import { IconCalendarEvent, IconUser } from '@tabler/icons-react'
import { useIlha } from '@/hooks/useIlha'
import { formatarData } from '@/utils/datas'
import styles from './preview.module.scss'

/** Resumo de cliente e evento exibido ao lado do PDF da Ilha no preview. */
export function IlhaPreviewResumo() {
  const { state } = useIlha()

  return (
    <>
      <section className={styles.card}>
        <span className={styles.cardEyebrow}>Cliente</span>
        <h2 className={styles.cardTitle}>
          <IconUser size={20} aria-hidden="true" />
          {state.cliente.nome || '-'}
        </h2>
        <p className={styles.cardMeta}>{state.cliente.whatsapp || '-'}</p>
      </section>

      <section className={styles.card}>
        <span className={styles.cardEyebrow}>Evento</span>
        <h2 className={styles.cardTitle}>
          <IconCalendarEvent size={20} aria-hidden="true" />
          {state.evento.data ? formatarData(state.evento.data) : '-'}
        </h2>
        <p className={styles.cardMeta}>{state.evento.cidadeBairro || '-'}</p>
        {state.evento.observacoes ? (
          <p className={styles.cardNote}>{state.evento.observacoes}</p>
        ) : null}
      </section>
    </>
  )
}
