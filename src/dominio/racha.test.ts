import { describe, expect, it } from 'vitest'
import { racha, rachaMaxima } from './racha'

const mx = (fechaHora: string) => new Date(`${fechaHora}:00-06:00`)

describe('racha', () => {
  const ahora = mx('2026-12-16T12:00') // miércoles al mediodía

  it('cuenta días seguidos hasta hoy', () => {
    const acs = [mx('2026-12-14T10:00'), mx('2026-12-15T10:00'), mx('2026-12-16T09:00')]
    expect(racha(acs, ahora)).toBe(3)
  })

  it('varios AC el mismo día cuentan como un solo día', () => {
    const acs = [mx('2026-12-16T09:00'), mx('2026-12-16T10:00'), mx('2026-12-16T11:00')]
    expect(racha(acs, ahora)).toBe(1)
  })

  it('sigue viva si hoy aún no hay AC pero ayer sí', () => {
    const acs = [mx('2026-12-14T10:00'), mx('2026-12-15T10:00')]
    expect(racha(acs, ahora)).toBe(2)
  })

  it('se rompe si un día completo no hay AC', () => {
    const acs = [mx('2026-12-13T10:00'), mx('2026-12-14T10:00')] // falta el 15
    expect(racha(acs, ahora)).toBe(0)
  })

  it('usa hora de México: un AC a las 23:30 cuenta para ese día, no para el siguiente', () => {
    // En UTC estos AC caen el 15 y el 16; en México son el 14 y el 15.
    const acs = [mx('2026-12-14T23:30'), mx('2026-12-15T23:30')]
    expect(racha(acs, mx('2026-12-15T23:45'))).toBe(2)
  })

  it('sin AC la racha es 0', () => {
    expect(racha([], ahora)).toBe(0)
  })
})

describe('rachaMaxima', () => {
  it('encuentra el bloque de días seguidos más largo', () => {
    const acs = [
      mx('2026-12-01T10:00'),
      mx('2026-12-02T10:00'),
      mx('2026-12-05T10:00'),
      mx('2026-12-06T10:00'),
      mx('2026-12-07T10:00'),
    ]
    expect(rachaMaxima(acs)).toBe(3)
  })

  it('no importa el orden de las fechas', () => {
    const acs = [mx('2026-12-03T10:00'), mx('2026-12-01T10:00'), mx('2026-12-02T10:00')]
    expect(rachaMaxima(acs)).toBe(3)
  })

  it('sin AC es 0', () => {
    expect(rachaMaxima([])).toBe(0)
  })
})
