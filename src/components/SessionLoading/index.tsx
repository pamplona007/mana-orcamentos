import styles from './styles.module.scss'

/** Estado de carregamento da sessão, compartilhado pelo guard e pelo login. */
export function SessionLoading() {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <p className={styles.loadingText}>Carregando sua sessão…</p>
    </div>
  )
}
