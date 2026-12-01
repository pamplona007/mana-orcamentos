import styles from './styles.module.scss'

export function LoginBrandPanel() {
  return (
    <section className={styles.brandPanel} aria-label="Maná Pizzas e Eventos">
      <div className={styles.brandTop}>
        <img src="/logo-mana.png" alt="" width={72} height={48} className={styles.logo} />
        <div>
          <p className={styles.brandName}>Maná Pizzas</p>
          <p className={styles.brandTagline}>Rodízio em casa</p>
        </div>
      </div>

      <div className={styles.brandBody}>
        <p className={styles.kicker}>Área administrativa</p>
        <p className={styles.brandText}>Entre com a sua conta da equipe para continuar.</p>
      </div>
    </section>
  )
}
