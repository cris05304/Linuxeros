import { describe, expect, it } from 'vitest'
import { rangoPeriodo } from './tiempo'
import { CONFIG_PUNTOS_DEFAULT, type Miembro, type Problema, type Resuelto } from './tipos'
import { topPeriodo } from './top'

const mx = (fechaHora: string) => new Date(`${fechaHora}:00-06:00`)

// ---- Datos de prueba ----
const ana: Miembro = { id: 'ana', nombre: 'Ana', handle: 'ana_cf', rating: 1500 }
const beto: Miembro = { id: 'beto', nombre: 'Beto', handle: 'beto_cf', rating: 1300 }
const caro: Miembro = { id: 'caro', nombre: 'Caro', handle: 'caro_cf', rating: 1700 }

function problema(id: string, rating: number | null): Problema {
  return { id, contestId: parseInt(id), indice: id.replace(/^\d+/, ''), nombre: id, rating, tags: [], resueltosCf: null }
}
const problemas = new Map(
  [problema('1850D', 1600), problema('1850A', 800), problema('1900B', 1200), problema('1950C', null)].map(
    (p) => [p.id, p],
  ),
)

function ac(miembroId: string, problemaId: string, fechaHora: string, esGym = false): Resuelto {
  return { miembroId, problemaId, resueltoEn: mx(fechaHora), esGym }
}

const semana = rangoPeriodo('semana', mx('2026-12-16T12:00')) // lunes 14 a lunes 21

describe('topPeriodo', () => {
  it('suma los puntos de cada miembro y ordena de mayor a menor', () => {
    const resueltos = [
      ac('ana', '1850D', '2026-12-14T10:00'), // 9
      ac('beto', '1850A', '2026-12-14T11:00'), // 1
      ac('beto', '1900B', '2026-12-15T11:00'), // 5
    ]
    const top = topPeriodo([ana, beto], resueltos, problemas, semana)
    expect(top.map((f) => [f.miembro.id, f.puntos, f.resueltos])).toEqual([
      ['ana', 9, 1],
      ['beto', 6, 2],
    ])
    expect(top.map((f) => f.posicion)).toEqual([1, 2])
  })

  it('ignora los AC fuera del periodo', () => {
    const resueltos = [
      ac('ana', '1850D', '2026-12-13T23:59'), // domingo de la semana pasada
      ac('ana', '1850A', '2026-12-21T00:00'), // lunes de la semana siguiente
    ]
    const [fila] = topPeriodo([ana], resueltos, problemas, semana)
    expect(fila.puntos).toBe(0)
  })

  it('cuenta solo el primer AC de un problema (resolverlo otra vez no suma)', () => {
    const resueltos = [ac('ana', '1850D', '2026-12-14T10:00'), ac('ana', '1850D', '2026-12-15T10:00')]
    const [fila] = topPeriodo([ana], resueltos, problemas, semana)
    expect(fila.puntos).toBe(9)
    expect(fila.resueltos).toBe(1)
  })

  it('un problema resuelto antes del periodo no cuenta aunque se repita dentro', () => {
    const resueltos = [ac('ana', '1850D', '2026-12-01T10:00'), ac('ana', '1850D', '2026-12-15T10:00')]
    const [fila] = topPeriodo([ana], resueltos, problemas, semana)
    expect(fila.puntos).toBe(0)
  })

  it('problema sin rating da 3 puntos', () => {
    const [fila] = topPeriodo([ana], [ac('ana', '1950C', '2026-12-14T10:00')], problemas, semana)
    expect(fila.puntos).toBe(3)
    expect(fila.ratingMaximo).toBeNull()
  })

  it('Gym no cuenta por defecto, pero sí si el coach lo activa', () => {
    const resueltos = [ac('ana', '1850D', '2026-12-14T10:00', true)]
    expect(topPeriodo([ana], resueltos, problemas, semana)[0].puntos).toBe(0)

    const conGym = { ...CONFIG_PUNTOS_DEFAULT, contarGym: true }
    expect(topPeriodo([ana], resueltos, problemas, semana, conGym)[0].puntos).toBe(9)
  })

  it('incluye a los miembros con 0 puntos, compartiendo posición', () => {
    const top = topPeriodo([ana, beto, caro], [ac('caro', '1850A', '2026-12-14T10:00')], problemas, semana)
    expect(top.map((f) => [f.miembro.id, f.posicion])).toEqual([
      ['caro', 1],
      ['ana', 2],
      ['beto', 2],
    ])
  })

  describe('desempates', () => {
    it('1) a igual puntaje, gana quien resolvió más problemas', () => {
      const resueltos = [
        ac('ana', '1850D', '2026-12-14T10:00'), // 9 pts, 1 problema
        ac('beto', '1900B', '2026-12-14T10:00'), // 5
        ac('beto', '1850A', '2026-12-14T11:00'), // 1
        ac('beto', '1950C', '2026-12-14T12:00'), // 3 → 9 pts, 3 problemas
      ]
      const top = topPeriodo([ana, beto], resueltos, problemas, semana)
      expect(top.map((f) => f.miembro.id)).toEqual(['beto', 'ana'])
    })

    it('2) a igual puntaje y problemas, gana el mayor rating máximo', () => {
      const p = new Map(problemas)
      p.set('2000A', problema('2000A', 1400)) // 7
      p.set('2000B', problema('2000B', 1000)) // 3
      p.set('2001A', problema('2001A', 1500)) // 8
      p.set('2001B', problema('2001B', 900)) // 2
      const resueltos = [
        ac('ana', '2000A', '2026-12-14T10:00'),
        ac('ana', '2000B', '2026-12-14T10:00'), // Ana: 10 pts, máx 1400
        ac('beto', '2001A', '2026-12-15T10:00'),
        ac('beto', '2001B', '2026-12-15T10:00'), // Beto: 10 pts, máx 1500
      ]
      const top = topPeriodo([ana, beto], resueltos, p, semana)
      expect(top.map((f) => f.miembro.id)).toEqual(['beto', 'ana'])
    })

    it('3) si todo empata, gana quien llegó primero al puntaje', () => {
      const resueltos = [
        ac('ana', '1850D', '2026-12-15T10:00'),
        ac('beto', '1850D', '2026-12-14T10:00'), // Beto llegó un día antes
      ]
      const top = topPeriodo([ana, beto], resueltos, problemas, semana)
      expect(top.map((f) => [f.miembro.id, f.posicion])).toEqual([
        ['beto', 1],
        ['ana', 2],
      ])
    })
  })
})
