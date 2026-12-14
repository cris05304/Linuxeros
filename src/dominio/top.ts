import { puntos } from './puntos'
import { enRango, type Rango } from './tiempo'
import { CONFIG_PUNTOS_DEFAULT, type ConfigPuntos, type Miembro, type Problema, type Resuelto } from './tipos'

export interface FilaTop {
  posicion: number
  miembro: Miembro
  puntos: number
  resueltos: number
  ratingMaximo: number | null // mayor rating resuelto en el periodo
  /** Cuándo llegó a su puntaje final (su último AC que contó). */
  alcanzoPuntajeEn: Date | null
}

/**
 * Calcula el Top de un periodo (sección 1.4).
 *
 * Reglas:
 * - Solo cuentan los primeros AC (`resueltoEn`) que caen dentro del rango.
 * - Gym no cuenta salvo que `config.contarGym` sea true.
 * - Todos los miembros aparecen, aunque tengan 0 puntos.
 * - Desempates: más puntos → más problemas → mayor rating máximo
 *   → quien llegó primero al puntaje → nombre (para que el orden sea estable).
 */
export function topPeriodo(
  miembros: Miembro[],
  resueltos: Resuelto[],
  problemas: Map<string, Problema>,
  rango: Rango,
  config: ConfigPuntos = CONFIG_PUNTOS_DEFAULT,
): FilaTop[] {
  // Primero: el primer AC de cada (miembro, problema). En la base de datos ya
  // viene así, pero lo garantizamos aquí también por si llegan repetidos.
  const primerAc = new Map<string, Resuelto>()
  for (const r of resueltos) {
    const clave = `${r.miembroId}|${r.problemaId}`
    const anterior = primerAc.get(clave)
    if (!anterior || r.resueltoEn < anterior.resueltoEn) primerAc.set(clave, r)
  }

  const filas = new Map<string, FilaTop>()
  for (const m of miembros) {
    filas.set(m.id, {
      posicion: 0,
      miembro: m,
      puntos: 0,
      resueltos: 0,
      ratingMaximo: null,
      alcanzoPuntajeEn: null,
    })
  }

  for (const r of primerAc.values()) {
    const fila = filas.get(r.miembroId)
    if (!fila) continue // ya no es miembro del equipo
    if (r.esGym && !config.contarGym) continue
    if (!enRango(r.resueltoEn, rango)) continue

    const rating = problemas.get(r.problemaId)?.rating ?? null
    fila.puntos += puntos(rating, config)
    fila.resueltos += 1
    if (rating !== null && (fila.ratingMaximo === null || rating > fila.ratingMaximo)) {
      fila.ratingMaximo = rating
    }
    if (fila.alcanzoPuntajeEn === null || r.resueltoEn > fila.alcanzoPuntajeEn) {
      fila.alcanzoPuntajeEn = r.resueltoEn
    }
  }

  const ordenadas = [...filas.values()].sort(compararFilas)

  // Posiciones: quien empata en TODO (puntos, problemas, rating, tiempo)
  // comparte posición; en la práctica solo pasa entre quienes tienen 0.
  ordenadas.forEach((fila, i) => {
    const anterior = ordenadas[i - 1]
    fila.posicion = anterior && empatan(anterior, fila) ? anterior.posicion : i + 1
  })
  return ordenadas
}

function compararFilas(a: FilaTop, b: FilaTop): number {
  if (a.puntos !== b.puntos) return b.puntos - a.puntos
  if (a.resueltos !== b.resueltos) return b.resueltos - a.resueltos
  const ratingA = a.ratingMaximo ?? -1
  const ratingB = b.ratingMaximo ?? -1
  if (ratingA !== ratingB) return ratingB - ratingA
  const tiempoA = a.alcanzoPuntajeEn?.getTime() ?? Infinity
  const tiempoB = b.alcanzoPuntajeEn?.getTime() ?? Infinity
  if (tiempoA !== tiempoB) return tiempoA - tiempoB
  return a.miembro.nombre.localeCompare(b.miembro.nombre, 'es')
}

function empatan(a: FilaTop, b: FilaTop): boolean {
  return (
    a.puntos === b.puntos &&
    a.resueltos === b.resueltos &&
    a.ratingMaximo === b.ratingMaximo &&
    a.alcanzoPuntajeEn?.getTime() === b.alcanzoPuntajeEn?.getTime()
  )
}
