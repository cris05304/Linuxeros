import { describe, expect, it } from 'vitest'
import { puntos } from './puntos'
import { CONFIG_PUNTOS_DEFAULT } from './tipos'

describe('puntos', () => {
  it('sigue los ejemplos de la especificación', () => {
    expect(puntos(800)).toBe(1)
    expect(puntos(1200)).toBe(5)
    expect(puntos(1600)).toBe(9)
    expect(puntos(2000)).toBe(13)
  })

  it('da mínimo 1 punto aunque el rating sea muy bajo', () => {
    expect(puntos(700)).toBe(1)
    expect(puntos(500)).toBe(1)
  })

  it('da 3 puntos a un problema sin rating', () => {
    expect(puntos(null)).toBe(3)
  })

  it('respeta la configuración del coach', () => {
    const config = { ...CONFIG_PUNTOS_DEFAULT, base: 800, divisor: 200, sinRating: 0 }
    expect(puntos(1600, config)).toBe(4)
    expect(puntos(null, config)).toBe(0)
  })
})
