import { IconPizza } from '@tabler/icons-react'
import { useConfig } from '@/hooks/useConfig'
import { ilhaConfigSchema } from '@/schemas/configSchema'
import type { ConfigPdfIlha } from '@/types/config'
import { SettingsSection } from '@/components/SettingsSection'
import { SettingsGrid } from '@/components/SettingsGrid'
import { PriceField } from '@/components/PriceField'

type ItemKey = keyof ConfigPdfIlha['itens']
type RegiaoKey = keyof ConfigPdfIlha['deslocamento']
type PacoteKey = keyof ConfigPdfIlha['pacotes']

const CAMPOS_ITENS: { key: ItemKey; label: string; step?: number }[] = [
  { key: 'pizza', label: 'Pizza (und)' },
  { key: 'bebidaLivreMinimo', label: 'Bebida livre — valor até o limite de convidados (R$)' },
  { key: 'bebidaLivreMinimoConvidados', label: 'Bebida livre — convidados incluídos no valor', step: 1 },
  { key: 'bebidaLivrePorConvidado', label: 'Bebida livre — cada convidado a mais (R$)' },
  { key: 'entrada', label: 'Entrada de salgados e batata (R$)' },
  { key: 'barraca50', label: 'Barraca de açaí até 50 (R$)' },
  { key: 'barraca80', label: 'Barraca de açaí até 80 (R$)' },
  { key: 'barraca120', label: 'Barraca de açaí até 120 (R$)' },
  { key: 'refrigerante', label: 'Refrigerante 2 L (R$)' },
  { key: 'suco', label: 'Suco natural 2 L (R$)' },
  { key: 'pizzaiolo', label: 'Pizzaiolo (R$)' },
  { key: 'ajudante', label: 'Ajudante (R$)' },
  { key: 'garcom', label: 'Garçom (R$)' },
]

const CAMPOS_REGIOES: { key: RegiaoKey; label: string }[] = [
  { key: 'fortaleza', label: 'Deslocamento Fortaleza / Messejana (R$)' },
  { key: 'eusebio', label: 'Deslocamento Eusébio / Caucaia (R$)' },
]

const CAMPOS_PACOTES: { key: PacoteKey; label: string }[] = [
  { key: 'lanchinhos', label: 'Pacote Lanchinhos Maná (R$)' },
  { key: 'acaiEssencial', label: 'Pacote Açaí Essencial (R$)' },
  { key: 'acaiPremium', label: 'Pacote Açaí Premium (R$)' },
]

export function SettingsIlha() {
  const { config, setPdf } = useConfig()
  const ilha = config.pdf.ilha

  const salvar = (next: ConfigPdfIlha) => {
    const parsed = ilhaConfigSchema.safeParse(next)
    if (parsed.success) setPdf({ ilha: parsed.data })
  }

  const updateItem = (key: ItemKey, valor: number) =>
    salvar({ ...ilha, itens: { ...ilha.itens, [key]: valor } })
  const updateRegiao = (key: RegiaoKey, valor: number) =>
    salvar({ ...ilha, deslocamento: { ...ilha.deslocamento, [key]: valor } })
  const updatePacote = (key: PacoteKey, valor: number) =>
    salvar({ ...ilha, pacotes: { ...ilha.pacotes, [key]: valor } })
  const updateDeslocamentoPadrao = (valor: number) =>
    salvar({ ...ilha, deslocamentoPadrao: { valor } })

  return (
    <>
      <SettingsSection
        icon={<IconPizza size={18} aria-hidden="true" />}
        title="Ilha de pizzas — itens"
        helper={
          <>
            Preços do orçamento por item (tipo &quot;Ilha de pizzas&quot;). O total é sempre
            recalculado: quantidade × valor unitário + deslocamento − desconto manual negociado.
            A bebida livre é a exceção: o valor até o limite de convidados, mais o valor de cada
            convidado a mais. O rodízio em casa não usa estes valores.
          </>
        }
      >
        <SettingsGrid>
          {CAMPOS_ITENS.map((campo) => (
            <PriceField
              key={campo.key}
              label={campo.label}
              value={ilha.itens[campo.key]}
              step={campo.step}
              onChange={(valor) => updateItem(campo.key, valor)}
            />
          ))}
        </SettingsGrid>
      </SettingsSection>

      <SettingsSection
        icon={<IconPizza size={18} aria-hidden="true" />}
        title="Ilha de pizzas — deslocamento e pacotes"
        helper="Valor sugerido ao ativar o deslocamento de um orçamento. As regiões abaixo são a referência do catálogo no PDF. Os pacotes extras têm preço fechado."
      >
        <SettingsGrid>
          <PriceField
            label="Valor padrão do deslocamento (R$)"
            value={ilha.deslocamentoPadrao.valor}
            onChange={updateDeslocamentoPadrao}
          />
          {CAMPOS_REGIOES.map((campo) => (
            <PriceField
              key={campo.key}
              label={campo.label}
              value={ilha.deslocamento[campo.key]}
              onChange={(valor) => updateRegiao(campo.key, valor)}
            />
          ))}
          {CAMPOS_PACOTES.map((campo) => (
            <PriceField
              key={campo.key}
              label={campo.label}
              value={ilha.pacotes[campo.key]}
              onChange={(valor) => updatePacote(campo.key, valor)}
            />
          ))}
        </SettingsGrid>
      </SettingsSection>
    </>
  )
}
