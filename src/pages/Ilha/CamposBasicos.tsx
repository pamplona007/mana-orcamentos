import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useIlha } from '@/hooks/useIlha'
import { EditorField } from '@/components/EditorField'
import { EditorSection } from '@/components/EditorSection'
import {
  clienteSchema,
  descontoSchema,
  eventoSchema,
  TIPOS_DESCONTO,
} from '@/schemas/editorSchema'
import { dataParaInput, isoDaData } from '@/utils/datas'
import { formatBRL } from '@/utils/money'
import type { Cliente, Desconto, Evento } from '@/types/orcamento'
import styles from './campos.module.scss'

export function IlhaCamposBasicos() {
  const { state, setCliente, setEvento, setCriadoEm, setDesconto } = useIlha()

  const clienteForm = useForm<Cliente>({
    resolver: zodResolver(clienteSchema),
    values: state.cliente,
    mode: 'onChange',
  })
  const eventoForm = useForm<Evento>({
    resolver: zodResolver(eventoSchema),
    values: state.evento,
    mode: 'onChange',
  })
  const descontoForm = useForm<Desconto>({
    resolver: zodResolver(descontoSchema),
    values: state.desconto,
    mode: 'onChange',
  })

  const updateCliente = (patch: Partial<Cliente>) => {
    const parsed = clienteSchema.safeParse({ ...state.cliente, ...patch })
    if (parsed.success) setCliente(parsed.data)
  }
  const updateEvento = (patch: Partial<Evento>) => {
    const parsed = eventoSchema.safeParse({ ...state.evento, ...patch })
    if (parsed.success) setEvento(parsed.data)
  }
  const updateDesconto = (patch: Partial<Desconto>) => {
    const parsed = descontoSchema.safeParse({ ...state.desconto, ...patch })
    if (parsed.success) setDesconto(parsed.data)
  }

  const desconto = state.desconto

  return (
    <>
      <EditorSection title="Cliente e evento" ariaLabel="Dados do cliente">
        <div className={styles.grid}>
          <Controller
            control={clienteForm.control}
            name="nome"
            render={({ field, fieldState }) => (
              <EditorField id="ilha-cliente-nome" label="Nome do cliente" error={fieldState.error?.message}>
                <input
                  id="ilha-cliente-nome"
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value)
                    updateCliente({ nome: e.target.value })
                  }}
                  placeholder="Ex: Maria Silva"
                />
              </EditorField>
            )}
          />
          <Controller
            control={clienteForm.control}
            name="whatsapp"
            render={({ field, fieldState }) => (
              <EditorField id="ilha-cliente-whats" label="WhatsApp" error={fieldState.error?.message}>
                <input
                  id="ilha-cliente-whats"
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value)
                    updateCliente({ whatsapp: e.target.value })
                  }}
                  placeholder="(85) 9 9999-9999"
                />
              </EditorField>
            )}
          />
          <Controller
            control={eventoForm.control}
            name="data"
            render={({ field, fieldState }) => (
              <EditorField id="ilha-evento-data" label="Data do evento" error={fieldState.error?.message}>
                <input
                  id="ilha-evento-data"
                  name={field.name}
                  type="date"
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value)
                    updateEvento({ data: e.target.value })
                  }}
                />
              </EditorField>
            )}
          />
          <Controller
            control={eventoForm.control}
            name="cidadeBairro"
            render={({ field, fieldState }) => (
              <EditorField id="ilha-evento-local" label="Cidade e bairro" error={fieldState.error?.message}>
                <input
                  id="ilha-evento-local"
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value)
                    updateEvento({ cidadeBairro: e.target.value })
                  }}
                  placeholder="Ex: Fortaleza, Aldeota"
                />
              </EditorField>
            )}
          />
          <EditorField id="ilha-orcamento-data" label="Data do orçamento">
            <input
              id="ilha-orcamento-data"
              name="criadoEm"
              type="date"
              value={dataParaInput(state.criadoEm)}
              onChange={(e) => {
                if (e.target.value) setCriadoEm(isoDaData(e.target.value))
              }}
              title="Data-base da validade. Altere para renovar o orçamento."
            />
          </EditorField>
          <Controller
            control={eventoForm.control}
            name="observacoes"
            render={({ field, fieldState }) => (
              <EditorField id="ilha-evento-obs" label="Observações" full error={fieldState.error?.message}>
                <textarea
                  id="ilha-evento-obs"
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    field.onChange(e.target.value)
                    updateEvento({ observacoes: e.target.value })
                  }}
                  placeholder="Ex: 2 vegetarianos, restrição a lactose"
                  rows={3}
                />
              </EditorField>
            )}
          />
        </div>
      </EditorSection>

      <EditorSection title="Desconto" ariaLabel="Desconto">
        <div className={styles.grid}>
          <Controller
            control={descontoForm.control}
            name="tipo"
            render={({ field, fieldState }) => (
              <EditorField id="ilha-desconto-tipo" label="Tipo" error={fieldState.error?.message}>
                <select
                  id="ilha-desconto-tipo"
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(e) => {
                    const next = e.target.value as Desconto['tipo']
                    field.onChange(next)
                    updateDesconto({ tipo: next })
                  }}
                >
                  <option value={TIPOS_DESCONTO[0]}>Sem desconto</option>
                  <option value={TIPOS_DESCONTO[1]}>Percentual (%)</option>
                  <option value={TIPOS_DESCONTO[2]}>Valor absoluto (R$)</option>
                </select>
              </EditorField>
            )}
          />
          {desconto.tipo !== 'nenhum' && (
            <Controller
              control={descontoForm.control}
              name="valor"
              render={({ field, fieldState }) => (
                <EditorField
                  id="ilha-desconto-valor"
                  label={desconto.tipo === 'percentual' ? 'Percentual' : 'Valor em R$'}
                  error={fieldState.error?.message}
                >
                  <input
                    id="ilha-desconto-valor"
                    name={field.name}
                    type="number"
                    min={0}
                    step={desconto.tipo === 'percentual' ? 0.5 : 1}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(e) => {
                      const valor = Number(e.target.value)
                      field.onChange(valor)
                      updateDesconto({ valor })
                    }}
                  />
                </EditorField>
              )}
            />
          )}
        </div>
        {desconto.tipo !== 'nenhum' && desconto.valor > 0 && (
          <p className={styles.descontoResumo}>
            Desconto aplicado:{' '}
            <strong>
              {desconto.tipo === 'percentual' ? `${desconto.valor}%` : formatBRL(desconto.valor)}
            </strong>
          </p>
        )}
      </EditorSection>
    </>
  )
}
