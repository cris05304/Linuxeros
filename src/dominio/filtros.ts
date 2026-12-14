import type { Problema } from './tipos'

// Explorador de problemas por tema (sección 1.5a): las listas automáticas no se
// guardan, se calculan con estos filtros sobre el catálogo.

export interface FiltrosProblemas {
  /** El problema debe tener TODOS estos tags (igual que en Codeforces). */
  tags: string[]
  ratingMin: number | null
  ratingMax: number | null
  ocultarResueltosPorMi: boolean
  ocultarResueltosPorEquipo: boolean
}

export const FILTROS_VACIOS: FiltrosProblemas = {
  tags: [],
  ratingMin: null,
  ratingMax: null,
  ocultarResueltosPorMi: false,
  ocultarResueltosPorEquipo: false,
}

export interface ContextoResueltos {
  misResueltos: Set<string> // ids de problema
  resueltosEquipo: Set<string> // resueltos por al menos un miembro (yo incluido)
}

export type OrdenProblemas = 'rating' | 'populares' | 'recientes'

export function filtrarProblemas(
  problemas: Problema[],
  filtros: FiltrosProblemas,
  contexto: ContextoResueltos,
): Problema[] {
  const hayRango = filtros.ratingMin !== null || filtros.ratingMax !== null

  return problemas.filter((p) => {
    if (!filtros.tags.every((t) => p.tags.includes(t))) return false

    if (hayRango) {
      // Si se pide un rango de rating, los problemas sin rating no entran.
      if (p.rating === null) return false
      if (filtros.ratingMin !== null && p.rating < filtros.ratingMin) return false
      if (filtros.ratingMax !== null && p.rating > filtros.ratingMax) return false
    }

    if (filtros.ocultarResueltosPorMi && contexto.misResueltos.has(p.id)) return false
    if (filtros.ocultarResueltosPorEquipo && contexto.resueltosEquipo.has(p.id)) return false
    return true
  })
}

/** Devuelve una copia ordenada (no modifica el arreglo original). */
export function ordenarProblemas(problemas: Problema[], orden: OrdenProblemas): Problema[] {
  const copia = [...problemas]
  if (orden === 'rating') {
    // Rating ascendente; los que no tienen rating van al final.
    copia.sort(
      (a, b) =>
        (a.rating ?? Infinity) - (b.rating ?? Infinity) || compararRecientes(b, a),
    )
  } else if (orden === 'populares') {
    copia.sort((a, b) => (b.resueltosCf ?? 0) - (a.resueltosCf ?? 0) || compararRecientes(a, b))
  } else {
    copia.sort(compararRecientes)
  }
  return copia
}

/** Más reciente primero: contest más nuevo, y dentro del contest el último índice. */
function compararRecientes(a: Problema, b: Problema): number {
  if (a.contestId !== b.contestId) return b.contestId - a.contestId
  return b.indice.localeCompare(a.indice, 'en', { numeric: true })
}
