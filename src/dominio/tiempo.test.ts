import { describe, expect, it } from 'vitest'
import { enRango, fechaMexico, medianocheMexico, rangoPeriodo } from './tiempo'

// Helper: escribe una hora "de México" (UTC-6) sin pensar en UTC.
const mx = (fechaHora: string) => new Date(`${fechaHora}:00-06:00`)

describe('fechaMexico', () => {
  it('un AC a las 23:30 de México sigue siendo ese día (aunque en UTC ya sea mañana)', () => {
    const ac = mx('2026-12-14T23:30')
    expect(ac.toISOString().slice(0, 10)).toBe('2026-12-15') // en UTC ya es martes
    expect(fechaMexico(ac)).toBe('2026-12-14') // en México sigue siendo lunes
  })

  it('convierte bien un timestamp de Codeforces (segundos UTC)', () => {
    const creationTimeSeconds = 1765780200 // 2025-12-15 06:30 UTC
    expect(fechaMexico(new Date(creationTimeSeconds * 1000))).toBe('2025-12-15')
  })
})

describe('medianocheMexico', () => {
  it('las 00:00 de México son las 06:00 UTC', () => {
    expect(medianocheMexico('2026-12-14').toISOString()).toBe('2026-12-14T06:00:00.000Z')
  })
})

describe('rangoPeriodo', () => {
  it('semana: de lunes 00:00 a lunes 00:00 (hora de México)', () => {
    const miercoles = mx('2026-12-16T15:00')
    const { desde, hasta } = rangoPeriodo('semana', miercoles)
    expect(desde).toEqual(mx('2026-12-14T00:00'))
    expect(hasta).toEqual(mx('2026-12-21T00:00'))
  })

  it('semana: el domingo en la noche todavía es la semana que empezó el lunes', () => {
    const domingo = mx('2026-12-20T23:59')
    expect(rangoPeriodo('semana', domingo).desde).toEqual(mx('2026-12-14T00:00'))
  })

  it('semana: el lunes a las 00:00 ya es semana nueva', () => {
    const lunes = mx('2026-12-21T00:00')
    expect(rangoPeriodo('semana', lunes).desde).toEqual(mx('2026-12-21T00:00'))
  })

  it('mes: de día 1 a día 1 del siguiente, incluso al cambiar de año', () => {
    const { desde, hasta } = rangoPeriodo('mes', mx('2026-12-31T22:00'))
    expect(desde).toEqual(mx('2026-12-01T00:00'))
    expect(hasta).toEqual(mx('2027-01-01T00:00'))
  })

  it('temporada: empieza en la fecha configurada', () => {
    const { desde } = rangoPeriodo('temporada', mx('2026-12-16T15:00'), '2026-11-15')
    expect(desde).toEqual(mx('2026-11-15T00:00'))
  })

  it('temporada sin fecha de inicio es un error', () => {
    expect(() => rangoPeriodo('temporada', new Date())).toThrow()
  })
})

describe('enRango', () => {
  const rango = { desde: mx('2026-12-14T00:00'), hasta: mx('2026-12-21T00:00') }

  it('incluye el inicio y excluye el final', () => {
    expect(enRango(mx('2026-12-14T00:00'), rango)).toBe(true)
    expect(enRango(mx('2026-12-21T00:00'), rango)).toBe(false)
    expect(enRango(mx('2026-12-13T23:59'), rango)).toBe(false)
  })
})
