import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useOrcamento } from '@/hooks/useOrcamento'
import { useConfig } from '@/hooks/useConfig'
import { AddonToggle } from '@/components/AddonToggle'
import { EditorField } from '@/components/EditorField'
import { deslocamentoSchema } from '@/schemas/editorSchema'
import { OPCIONAIS, descricaoDeslocamento } from '@/services/planos'
import { formatBRL } from '@/utils/money'
import type { Deslocamento } from '@/types/orcamento'
import styles from './styles.module.scss'

export function EditorDeslocamento() {
  const { state, setDeslocamento } = useOrcamento()
  const { config } = useConfig()
  const valorPadrao = config.editor.deslocamentoPadrao.valor
  const valorPadraoLabel = `~${formatBRL(valorPadrao)}`
  const { control } = useForm<Deslocamento>({
    resolver: zodResolver(deslocamentoSchema),
    values: state.deslocamento,
    mode: 'onChange',
  })
  const ativo = state.deslocamento.ativo

  const update = (patch: Partial<Deslocamento>) => {
    const parsed = deslocamentoSchema.safeParse({ ...state.deslocamento, ...patch })
    if (parsed.success) setDeslocamento(parsed.data)
  }

  return (
    <div className={styles.block}>
      <Controller
        control={control}
        name="ativo"
        render={({ field }) => (
          <AddonToggle
            label={OPCIONAIS.deslocamento.label}
            descricao={descricaoDeslocamento(config.pdf.adicionais.limiteKmDeslocamento)}
            valor={valorPadraoLabel}
            checked={field.value}
            onChange={(next) => {
              field.onChange(next)
              // Ao ligar, sugere o padrão atual: o rascunho pode ter vindo de uma config anterior.
              update(next ? { ativo: true, valor: valorPadrao } : { ativo: false })
            }}
          />
        )}
      />
      {ativo && (
        <Controller
          control={control}
          name="valor"
          render={({ field, fieldState }) => (
            <EditorField
              id="deslocamento-valor"
              label="Valor do deslocamento (R$)"
              error={fieldState.error?.message}
            >
              <input
                id="deslocamento-valor"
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
