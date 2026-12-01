import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { IconReceipt } from '@tabler/icons-react'
import { useConfig } from '@/hooks/useConfig'
import { precosSchema } from '@/schemas/configSchema'
import type { ConfigPdfPrecos } from '@/types/config'
import { SettingsSection } from '@/components/SettingsSection'
import { SettingsGrid } from '@/components/SettingsGrid'
import { PriceField } from '@/components/PriceField'

type PlanoKey = keyof ConfigPdfPrecos

const CAMPOS: { plano: PlanoKey; label: string }[] = [
  { plano: 'premium', label: 'Premium' },
  { plano: 'livreBebida', label: 'Rodízio livre' },
  { plano: 'livreSemBebida', label: 'Sem bebida' },
  { plano: 'unidade', label: 'Por unidade' },
]

export function SettingsPrecos() {
  const { config, setPdf } = useConfig()
  const { control } = useForm<ConfigPdfPrecos>({
    resolver: zodResolver(precosSchema),
    values: config.pdf.precos,
    mode: 'onChange',
  })

  const update = (plano: PlanoKey, valor: number) => {
    const next: ConfigPdfPrecos = {
      ...config.pdf.precos,
      [plano]: { parcelado: valor },
    }
    const parsed = precosSchema.safeParse(next)
    if (parsed.success) setPdf({ precos: parsed.data })
  }

  return (
    <SettingsSection
      icon={<IconReceipt size={18} aria-hidden="true" />}
      title="Preços dos planos"
      helper={
        <>
          Valor de tabela por pessoa (ou por pizza no plano por unidade). O valor à vista é
          este preço com o desconto Pix global, definido em Adicionais e pagamento.
        </>
      }
    >
      <SettingsGrid>
        {CAMPOS.map((campo) => (
          <Controller
            key={campo.plano}
            control={control}
            name={`${campo.plano}.parcelado`}
            render={({ field, fieldState }) => (
              <PriceField
                label={campo.label}
                value={field.value}
                onChange={(valor) => {
                  field.onChange(valor)
                  update(campo.plano, valor)
                }}
                error={fieldState.error?.message}
              />
            )}
          />
        ))}
      </SettingsGrid>
    </SettingsSection>
  )
}
