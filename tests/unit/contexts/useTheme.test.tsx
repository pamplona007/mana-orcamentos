import { describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useTheme } from '@/hooks/useTheme'

describe('useTheme', () => {
  it('inicia em dark quando não há preferência salva', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('lê a preferência salva no localStorage', () => {
    window.localStorage.setItem('mana:theme', 'light')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })

  it('ignora valor inválido no localStorage', () => {
    window.localStorage.setItem('mana:theme', 'roxo')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('toggle alterna entre dark e light', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.toggle())
    expect(result.current.theme).toBe('light')

    act(() => result.current.toggle())
    expect(result.current.theme).toBe('dark')
  })

  it('aplica o tema em document.documentElement.dataset.theme', async () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.toggle())

    await waitFor(() => {
      expect(document.documentElement.dataset['theme']).toBe('light')
      expect(document.documentElement.style.colorScheme).toBe('light')
    })
  })

  it('persiste o tema no localStorage', async () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setTheme('light'))

    await waitFor(() => {
      expect(window.localStorage.getItem('mana:theme')).toBe('light')
    })
  })

  it('setTheme aceita o tema explícito', () => {
    const { result } = renderHook(() => useTheme())
    act(() => result.current.setTheme('light'))
    expect(result.current.theme).toBe('light')
    act(() => result.current.setTheme('dark'))
    expect(result.current.theme).toBe('dark')
  })
})
