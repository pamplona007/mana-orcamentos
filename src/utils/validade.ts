const HORA_MS = 60 * 60 * 1000

export function dataValidade(criadoEm: string, horas: number): string {
  return new Date(new Date(criadoEm).getTime() + horas * HORA_MS).toISOString()
}
