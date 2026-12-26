import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { IconPizza } from '@tabler/icons-react'
import { useIlha } from '@/hooks/useIlha'
import { useConfig } from '@/hooks/useConfig'
import { AddonToggle } from '@/components/AddonToggle'
import { EditorField } from '@/components/EditorField'
import { EditorSection } from '@/components/EditorSection'
import { NumberStepper } from '@/components/NumberStepper'
import { deslocamentoSchema } from '@/schemas/editorSchema'
import { PACOTES_ILHA, itensPorGrupo, type IlhaItemDef } from '@/services/ilha'
import {
  NOTA_DESLOCAMENTO_ILHA,
  precoTextoItemIlha,
  regraBebidaLivreTexto,
} from '@/services/ilhaCatalogo'
import { resolverImagemPacote } from '@/services/ilhaImagens'
import { formatBRL } from '@/utils/money'
import type { Deslocamento, IlhaPacoteId } from '@/types/orcamento'
import styles from './catalogo.module.scss'

function ItemRow({ item, precoTexto }: { item: IlhaItemDef; precoTexto: string }) {
  const { state, setItemQtd } = useIlha()
  const quantidade = state.ilha.itens[item.id]

  return (
    <div className={styles.row}>
      <div className={styles.rowInfo}>
        <span className={styles.rowTitulo}>{item.rotulo}</span>
        <span className={styles.rowDescricao}>{item.descricao}</span>
        <span className={styles.rowPreco}>{precoTexto}</span>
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
        <ItemRow
          key={item.id}
          item={item}
          precoTexto={precoTextoItemIlha(item, config.pdf.ilha.itens)}
        />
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

function DeslocamentoIlha() {
  const { state, setDeslocamento } = useIlha()
  const { config } = useConfig()
  const deslocamento = state.ilha.deslocamento
  const { control } = useForm<Deslocamento>({
    resolver: zodResolver(deslocamentoSchema),
    values: deslocamento,
    mode: 'onChange',
  })

  const update = (patch: Partial<Deslocamento>) => {
    const parsed = deslocamentoSchema.safeParse({ ...deslocamento, ...patch })
    if (parsed.success) setDeslocamento(parsed.data)
  }

  return (
    <div className={styles.deslocamento}>
      <Controller
        control={control}
        name="ativo"
        render={({ field }) => (
          <AddonToggle
            label="Deslocamento"
            descricao={NOTA_DESLOCAMENTO_ILHA}
            valor={`~${formatBRL(config.pdf.ilha.deslocamentoPadrao.valor)}`}
            checked={field.value}
            onChange={(next) => {
              field.onChange(next)
              update(
                next
                  ? { ativo: true, valor: config.pdf.ilha.deslocamentoPadrao.valor }
                  : { ativo: false },
              )
            }}
          />
        )}
      />
      {deslocamento.ativo && (
        <Controller
          control={control}
          name="valor"
          render={({ field, fieldState }) => (
            <EditorField
              id="ilha-deslocamento-valor"
              label="Valor do deslocamento (R$)"
              error={fieldState.error?.message}
            >
              <input
                id="ilha-deslocamento-valor"
                name={field.name}
                type="number"
                min={0}
                step={1}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(e) => {
                  const valor = Number(e.target.value)
                  field.onChange(valor)
                  update({ valor })
                }}
              />
            </EditorField>
          )}
        />
      )}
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
        <DeslocamentoIlha />
      </EditorSection>

      <p className={styles.notaPacotes}>
        <IconPizza size={16} aria-hidden="true" /> Bônus: Maná Rodízio + Maná Açaí Rodízio juntos
        ganham 3 L de creme de Ninho.
      </p>
    </>
  )
}
