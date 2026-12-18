import { useState } from 'react'
import { IconPizza } from '@tabler/icons-react'
import { useIlha } from '@/hooks/useIlha'
import { useConfig } from '@/hooks/useConfig'
import { EditorSection } from '@/components/EditorSection'
import { NumberStepper } from '@/components/NumberStepper'
import {
  PACOTES_ILHA,
  REGIOES_ILHA,
  itensPorGrupo,
  precoItemIlha,
  type IlhaItemDef,
} from '@/services/ilha'
import { regraBebidaLivreTexto } from '@/services/ilhaCatalogo'
import { resolverImagemPacote } from '@/services/ilhaImagens'
import { formatBRL } from '@/utils/money'
import type { IlhaPacoteId } from '@/types/orcamento'
import styles from './catalogo.module.scss'

function ItemRow({ item, preco }: { item: IlhaItemDef; preco: number }) {
  const { state, setItemQtd } = useIlha()
  const quantidade = state.ilha.itens[item.id]
  const unidade = item.id === 'bebidaLivre' ? 'convidado' : item.unidade

  return (
    <div className={styles.row}>
      <div className={styles.rowInfo}>
        <span className={styles.rowTitulo}>{item.rotulo}</span>
        <span className={styles.rowDescricao}>{item.descricao}</span>
        <span className={styles.rowPreco}>
          {formatBRL(preco)} / {unidade}
        </span>
      </div>
      <NumberStepper
        value={quantidade}
        onChange={(next) => setItemQtd(item.id, next)}
        ariaLabel={item.rotulo}
        max={999}
      />
    </div>
  )
}

function ItensGrupo({ grupo }: { grupo: 'principais' | 'bebidas' | 'equipe' }) {
  const { config } = useConfig()
  const itens = itensPorGrupo(grupo)
  return (
    <>
      {itens.map((item) => (
        <ItemRow key={item.id} item={item} preco={precoItemIlha(item.id, config.pdf.ilha.itens)} />
      ))}
    </>
  )
}

function PacoteCard({ id }: { id: IlhaPacoteId }) {
  const { state, setPacoteQtd } = useIlha()
  const { config } = useConfig()
  const pacote = PACOTES_ILHA.find((p) => p.id === id)
  const [falhou, setFalhou] = useState(false)
  if (!pacote) return null
  const quantidade = state.ilha.pacotes[id]
  const preco = config.pdf.ilha.pacotes[id]
  const imagem = falhou ? pacote.imagem : resolverImagemPacote(id, config)

  return (
    <article className={styles.pacote}>
      <div className={styles.pacoteImagemWrap}>
        <img
          src={imagem}
          alt={`Pacote ${pacote.rotulo}`}
          className={styles.pacoteImagem}
          onError={() => setFalhou(true)}
        />
      </div>
      <div className={styles.pacoteCorpo}>
        <h3 className={styles.pacoteTitulo}>{pacote.rotulo}</h3>
        <p className={styles.pacoteDescricao}>{pacote.descricao}</p>
        <ul className={styles.pacoteLista}>
          {pacote.composicao.map((linha) => (
            <li key={linha}>{linha}</li>
          ))}
        </ul>
        <div className={styles.pacoteRodape}>
          <span className={styles.pacotePreco}>{formatBRL(preco)}</span>
          <NumberStepper
            value={quantidade}
            onChange={(next) => setPacoteQtd(id, next)}
            ariaLabel={`Quantidade de pacotes ${pacote.rotulo}`}
            max={99}
          />
        </div>
      </div>
    </article>
  )
}

function RegiaoDeslocamento() {
  const { state, setRegiao } = useIlha()
  const { config } = useConfig()
  const valor = (id: typeof state.ilha.regiaoDeslocamento) => {
    if (id === 'fortaleza') return config.pdf.ilha.deslocamento.fortaleza
    if (id === 'eusebio') return config.pdf.ilha.deslocamento.eusebio
    return 0
  }

  return (
    <div className={styles.regiao}>
      <label className={styles.regiaoLabel} htmlFor="ilha-regiao">
        Região de deslocamento
      </label>
      <select
        id="ilha-regiao"
        className={styles.regiaoSelect}
        value={state.ilha.regiaoDeslocamento}
        onChange={(e) => setRegiao(e.target.value as typeof state.ilha.regiaoDeslocamento)}
      >
        {REGIOES_ILHA.map((regiao) => (
          <option key={regiao.id} value={regiao.id}>
            {regiao.rotulo} — {regiao.id === 'nenhuma' ? 'sem custo' : formatBRL(valor(regiao.id))}
          </option>
        ))}
      </select>
      <p className={styles.regiaoAjuda}>
        Cobrado uma vez por evento, cobrindo todo o serviço (itens e pacotes).
      </p>
    </div>
  )
}

export function IlhaCatalogo() {
  const { config } = useConfig()
  return (
    <>
      <EditorSection title="Itens do orçamento" ariaLabel="Itens do orçamento">
        <p className={styles.ajuda}>
          Monte o evento item a item. A quantidade de &quot;bebida livre&quot; é o número de
          convidados. {regraBebidaLivreTexto(config.pdf.ilha.itens)}
        </p>
        <div className={styles.lista}>
          <ItensGrupo grupo="principais" />
        </div>
      </EditorSection>

      <EditorSection title="Bebidas avulsas e equipe" ariaLabel="Bebidas e equipe">
        <div className={styles.lista}>
          <ItensGrupo grupo="bebidas" />
          <ItensGrupo grupo="equipe" />
        </div>
      </EditorSection>

      <EditorSection title="Pacotes extras" ariaLabel="Pacotes extras">
        <p className={styles.ajuda}>
          Preço fechado por pacote. A imagem pode ser trocada em Configurações; o preço vem da configuração.
        </p>
        <div className={styles.pacotes}>
          {PACOTES_ILHA.map((pacote) => (
            <PacoteCard key={pacote.id} id={pacote.id} />
          ))}
        </div>
      </EditorSection>

      <EditorSection title="Deslocamento" ariaLabel="Deslocamento">
        <RegiaoDeslocamento />
      </EditorSection>

      <p className={styles.notaPacotes}>
        <IconPizza size={16} aria-hidden="true" /> Bônus: Maná Rodízio + Maná Açaí Rodízio juntos
        ganham 3 L de creme de Ninho.
      </p>
    </>
  )
}
