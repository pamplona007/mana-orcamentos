import { useEffect, type RefObject } from 'react'

type UseDrawerFocusArgs = {
  aberto: boolean
  sidebarRef: RefObject<HTMLElement | null>
  toggleRef: RefObject<HTMLButtonElement | null>
  fechar: () => void
}

/**
 * Comportamento de foco do drawer: ao abrir, bloqueia o scroll do body, foca o
 * primeiro item (depois do frame, quando o drawer já está visível), contém o
 * Tab dentro da sidebar e devolve o foco ao botão no Esc.
 */
export function useDrawerFocus({
  aberto,
  sidebarRef,
  toggleRef,
  fechar,
}: UseDrawerFocusArgs): void {
  useEffect(() => {
    if (!aberto) return
    const sidebar = sidebarRef.current
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focarPrimeiro = () => {
      sidebar?.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus()
    }
    const frame = window.requestAnimationFrame(focarPrimeiro)

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        fechar()
        // O workspace está `inert` enquanto aberto: o foco só pode voltar
        // depois que o fechamento remove o atributo (frame seguinte).
        window.requestAnimationFrame(() => toggleRef.current?.focus())
        return
      }
      if (evento.key !== 'Tab' || !sidebar) return

      const focaveis = Array.from(
        sidebar.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      )
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (!primeiro || !ultimo) return

      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primeiro.focus()
      }
    }

    window.addEventListener('keydown', aoTeclar)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = overflowAnterior
    }
  }, [aberto, sidebarRef, toggleRef, fechar])
}
