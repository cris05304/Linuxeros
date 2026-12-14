import { describe, expect, it } from 'vitest'
import { FILTROS_VACIOS, filtrarProblemas, ordenarProblemas, type ContextoResueltos } from './filtros'
import type { Problema } from './tipos'

function p(id: string, rating: number | null, tags: string[], resueltosCf = 0): Problema {
  const contestId = parseInt(id)
  return { id, contestId, indice: id.slice(String(contestId).length), nombre: id, rating, tags, resueltosCf }
}

const catalogo = [
  p('1850A', 800, ['implementation'], 50000),
  p('1850D', 1600, ['dp', 'greedy'], 9000),
  p('1900B', 1200, ['greedy'], 20000),
  p('1950C', null, ['dp'], 100),
  p('1950F', 2000, ['dp', 'graphs'], 1500),
]
const ids = (lista: Problema[]) => lista.map((x) => x.id)

const nadieResolvio: ContextoResueltos = { misResueltos: new Set(), resueltosEquipo: new Set() }

describe('filtrarProblemas', () => {
  it('sin filtros regresa todo', () => {
    expect(filtrarProblemas(catalogo, FILTROS_VACIOS, nadieResolvio)).toHaveLength(5)
  })

  it('con varios tags exige que el problema tenga TODOS', () => {
    const r = filtrarProblemas(catalogo, { ...FILTROS_VACIOS, tags: ['dp', 'greedy'] }, nadieResolvio)
    expect(ids(r)).toEqual(['1850D'])
  })

  it('filtra por rango de rating (incluye los extremos)', () => {
    const r = filtrarProblemas(catalogo, { ...FILTROS_VACIOS, ratingMin: 1200, ratingMax: 1600 }, nadieResolvio)
    expect(ids(r)).toEqual(['1850D', '1900B'])
  })

  it('con rango de rating, los problemas sin rating no aparecen', () => {
    const r = filtrarProblemas(catalogo, { ...FILTROS_VACIOS, tags: ['dp'], ratingMin: 0 }, nadieResolvio)
    expect(ids(r)).not.toContain('1950C')
  })

  // Yo resolví 1850A; alguien más del equipo resolvió 1850D.
  const ctx = { misResueltos: new Set(['1850A']), resueltosEquipo: new Set(['1850A', '1850D']) }

  it('oculta los que ya resolví', () => {
    const r = filtrarProblemas(catalogo, { ...FILTROS_VACIOS, ocultarResueltosPorMi: true }, ctx)
    expect(ids(r)).toEqual(['1850D', '1900B', '1950C', '1950F'])
  })

  it('oculta los que resolvió alguien del equipo (yo incluido)', () => {
    const r = filtrarProblemas(catalogo, { ...FILTROS_VACIOS, ocultarResueltosPorEquipo: true }, ctx)
    expect(ids(r)).toEqual(['1900B', '1950C', '1950F'])
  })
})

describe('ordenarProblemas', () => {
  it('por rating ascendente, sin rating al final', () => {
    expect(ids(ordenarProblemas(catalogo, 'rating'))).toEqual(['1850A', '1900B', '1850D', '1950F', '1950C'])
  })

  it('populares: más resueltos en CF primero', () => {
    expect(ids(ordenarProblemas(catalogo, 'populares'))).toEqual(['1850A', '1900B', '1850D', '1950F', '1950C'])
  })

  it('recientes: contest más nuevo primero y último índice primero', () => {
    expect(ids(ordenarProblemas(catalogo, 'recientes'))).toEqual(['1950F', '1950C', '1900B', '1850D', '1850A'])
  })

  it('no modifica el arreglo original', () => {
    const copia = [...catalogo]
    ordenarProblemas(catalogo, 'recientes')
    expect(catalogo).toEqual(copia)
  })
})
