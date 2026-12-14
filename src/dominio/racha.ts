import { fechaMexico, numeroDeDia } from './tiempo'

/**
 * Racha actual: días seguidos (en hora de México) con al menos un AC.
 *
 * Si hoy todavía no hay AC pero ayer sí, la racha sigue viva: se rompe hasta
 * que termina un día completo sin AC. Así nadie ve "racha 0" a las 9 de la
 * mañana solo porque aún no ha practicado.
 */
export function racha(fechasAc: Date[], ahora: Date): number {
  const dias = diasConAc(fechasAc)
  const hoy = numeroDeDia(fechaMexico(ahora))

  let dia = dias.has(hoy) ? hoy : hoy - 1
  let cuenta = 0
  while (dias.has(dia)) {
    cuenta++
    dia--
  }
  return cuenta
}

/** La racha más larga de toda la historia. */
export function rachaMaxima(fechasAc: Date[]): number {
  const dias = [...diasConAc(fechasAc)].sort((a, b) => a - b)
  let mejor = 0
  let actual = 0
  for (let i = 0; i < dias.length; i++) {
    actual = i > 0 && dias[i] === dias[i - 1] + 1 ? actual + 1 : 1
    mejor = Math.max(mejor, actual)
  }
  return mejor
}

/** Conjunto de días (en México) con al menos un AC. */
function diasConAc(fechasAc: Date[]): Set<number> {
  return new Set(fechasAc.map((f) => numeroDeDia(fechaMexico(f))))
}
