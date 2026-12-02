import { IlhaCamposBasicos } from './CamposBasicos'
import { IlhaCatalogo } from './Catalogo'
import { IlhaResumo } from './Resumo'
import styles from './styles.module.scss'

/**
 * Editor do tipo "Ilha de pizzas": montagem item a item com pacotes extras e
 * deslocamento por região. O resumo ao lado recalcula a cada mudança — o total
 * nunca é digitado.
 */
export function Ilha() {
  return (
    <div className={styles.editor}>
      <div className={styles.main}>
        <IlhaCamposBasicos />
        <IlhaCatalogo />
      </div>
      <aside className={styles.aside}>
        <IlhaResumo />
      </aside>
    </div>
  )
}
