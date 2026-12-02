import { useRef, useState } from 'react'
import {
  IconLoader2,
  IconPhoto,
  IconRotateClockwise,
  IconUpload,
} from '@tabler/icons-react'
import { useAuth } from '@/hooks/useAuth'
import { useConfig } from '@/hooks/useConfig'
import { PACOTES_ILHA, type IlhaPacoteDef } from '@/services/ilha'
import { imagemPacotePadrao, resolverImagemPacote } from '@/services/ilhaImagens'
import { mensagemErroImagem, pacotesImagensService } from '@/services/pacotesImagens'
import { SettingsSection } from '@/components/SettingsSection'
import styles from './styles.module.scss'

type Status = 'idle' | 'enviando' | 'removendo'

function PacoteImagemCard({ pacote }: { pacote: IlhaPacoteDef }) {
  const { user } = useAuth()
  const { config, setPdf } = useConfig()
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [erro, setErro] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)

  const configurada = config.pdf.ilha.imagens[pacote.id]
  const padrao = imagemPacotePadrao(pacote.id)
  const exibida = falhou ? padrao : resolverImagemPacote(pacote.id, config)
  const ocupado = status !== 'idle'

  const atualizarImagem = (url: string | undefined) => {
    const imagens = { ...config.pdf.ilha.imagens }
    if (url) imagens[pacote.id] = url
    else delete imagens[pacote.id]
    setPdf({ ilha: { ...config.pdf.ilha, imagens } })
    setFalhou(false)
  }

  const garantirUsuario = (): string | null => {
    if (user) return user.uid
    setErro('Entre na sua conta para alterar as imagens dos pacotes.')
    return null
  }

  const enviar = async (arquivo: File | undefined) => {
    if (!arquivo) return
    const uid = garantirUsuario()
    if (!uid) return
    setErro(null)
    setStatus('enviando')
    try {
      const url = await pacotesImagensService.enviar(uid, pacote.id, arquivo)
      atualizarImagem(url)
    } catch (causa) {
      setErro(mensagemErroImagem(causa))
    } finally {
      setStatus('idle')
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const remover = async () => {
    const uid = garantirUsuario()
    if (!uid) return
    setErro(null)
    setStatus('removendo')
    try {
      await pacotesImagensService.remover(uid, pacote.id)
    } catch {
      // Resetar para a arte padrão é uma ação local: mesmo que o objeto não
      // possa ser apagado agora, a config volta ao fallback.
      setErro(
        'Imagem padrão restaurada, mas não foi possível apagar a imagem anterior do Storage.',
      )
    } finally {
      atualizarImagem(undefined)
      setStatus('idle')
    }
  }

  return (
    <article className={styles.card}>
      <div className={styles.previewWrap}>
        <img
          src={exibida}
          alt={`Imagem do pacote ${pacote.rotulo}`}
          className={styles.preview}
          data-testid={`imagem-pacote-${pacote.id}`}
          onError={() => setFalhou(true)}
        />
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h3 className={styles.title}>{pacote.rotulo}</h3>
          <span className={configurada ? styles.badge : styles.badgeMuted}>
            {configurada ? 'Imagem do cliente' : 'Arte padrão'}
          </span>
        </div>
        <p className={styles.hint}>
          {configurada
            ? 'Imagem enviada por você. O preço continua sendo desenhado pelo app a partir da configuração.'
            : 'Usando a arte temporária do app. Envie uma imagem para substituir — o preço nunca vem da arte.'}
        </p>

        <div className={styles.actions}>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={styles.fileInput}
            aria-label={`Enviar imagem — ${pacote.rotulo}`}
            disabled={ocupado}
            onChange={(evento) => void enviar(evento.target.files?.[0])}
          />
          <button
            type="button"
            className={styles.uploadButton}
            onClick={() => inputRef.current?.click()}
            disabled={ocupado}
          >
            {status === 'enviando' ? (
              <IconLoader2 size={16} className={styles.spin} aria-hidden="true" />
            ) : (
              <IconUpload size={16} aria-hidden="true" />
            )}
            {status === 'enviando' ? 'Enviando…' : 'Enviar imagem'}
          </button>

          {configurada ? (
            <button
              type="button"
              className={styles.resetButton}
              onClick={() => void remover()}
              disabled={ocupado}
            >
              {status === 'removendo' ? (
                <IconLoader2 size={16} className={styles.spin} aria-hidden="true" />
              ) : (
                <IconRotateClockwise size={16} aria-hidden="true" />
              )}
              {status === 'removendo' ? 'Restaurando…' : 'Usar imagem padrão'}
            </button>
          ) : null}
        </div>

        {erro ? (
          <p className={styles.error} role="alert">
            {erro}
          </p>
        ) : null}
      </div>
    </article>
  )
}

export function SettingsPacotesImagens() {
  return (
    <SettingsSection
      icon={<IconPhoto size={18} aria-hidden="true" />}
      title="Imagens dos pacotes"
      helper="Envie a imagem de cada pacote extra da Ilha de pizzas. Ela aparece no editor e no PDF; sem imagem enviada, o app usa a arte temporária. O preço é sempre renderizado da configuração."
    >
      <div className={styles.list}>
        {PACOTES_ILHA.map((pacote) => (
          <PacoteImagemCard key={pacote.id} pacote={pacote} />
        ))}
      </div>
    </SettingsSection>
  )
}
