// Tipos del dominio. Son la "forma" de los datos con los que trabaja la app,
// independientes de Supabase o de React.

/** Problema del catálogo de Codeforces. */
export interface Problema {
  id: string // contestId + indice, ej. '1850D'
  contestId: number
  indice: string // 'A', 'B', 'D1'...
  nombre: string
  rating: number | null // algunos problemas no tienen rating
  tags: string[]
  resueltosCf: number | null // cuánta gente lo resolvió en CF
}

export interface Miembro {
  id: string
  nombre: string
  handle: string | null
  rating: number | null
}

/** Primer AC de un miembro en un problema (tabla `resueltos`). */
export interface Resuelto {
  miembroId: string
  problemaId: string
  resueltoEn: Date // fecha del PRIMER envío OK
  esGym: boolean
}

/** Valores configurables de la fórmula de puntos (tabla `config`). */
export interface ConfigPuntos {
  base: number // 700
  divisor: number // 100
  sinRating: number // 3
  contarGym: boolean // false
}

export const CONFIG_PUNTOS_DEFAULT: ConfigPuntos = {
  base: 700,
  divisor: 100,
  sinRating: 3,
  contarGym: false,
}
