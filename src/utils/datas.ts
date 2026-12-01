export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

export function formatarMes(iso: string): string {
  const d = new Date(iso)
  return `${MESES[d.getMonth()]} ${d.getFullYear()}`
}

export function formatarData(dataISO: string): string {
  if (!dataISO) return 'A definir'
  const d = new Date(dataISO.includes('T') ? dataISO : `${dataISO}T12:00:00`)
  if (Number.isNaN(d.getTime())) return 'A definir'
  return d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

/** Converte um ISO em `YYYY-MM-DD` no fuso local, para `<input type="date">`. */
export function dataParaInput(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

/** Converte `YYYY-MM-DD` em ISO ao meio-dia local, preservando o dia escolhido. */
export function isoDaData(data: string): string {
  const d = new Date(`${data}T12:00:00`)
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}
