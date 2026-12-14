// Rangos de Codeforces y su color (el único color "fuerte" de la UI).

export interface RangoCf {
  nombre: string
  /** Clase de Tailwind para el color del texto. */
  claseTexto: string
}

// Ordenados de mayor a menor rating mínimo.
const RANGOS: { min: number; rango: RangoCf }[] = [
  { min: 3000, rango: { nombre: 'Legendary Grandmaster', claseTexto: 'text-red-500' } },
  { min: 2600, rango: { nombre: 'International Grandmaster', claseTexto: 'text-red-500' } },
  { min: 2400, rango: { nombre: 'Grandmaster', claseTexto: 'text-red-500' } },
  { min: 2300, rango: { nombre: 'International Master', claseTexto: 'text-orange-400' } },
  { min: 2100, rango: { nombre: 'Master', claseTexto: 'text-orange-400' } },
  { min: 1900, rango: { nombre: 'Candidate Master', claseTexto: 'text-purple-400' } },
  { min: 1600, rango: { nombre: 'Expert', claseTexto: 'text-blue-400' } },
  { min: 1400, rango: { nombre: 'Specialist', claseTexto: 'text-cyan-400' } },
  { min: 1200, rango: { nombre: 'Pupil', claseTexto: 'text-green-500' } },
  { min: -Infinity, rango: { nombre: 'Newbie', claseTexto: 'text-gray-400' } },
]

const SIN_RANGO: RangoCf = { nombre: 'Unrated', claseTexto: 'text-neutral-100' }

export function rangoPorRating(rating: number | null): RangoCf {
  if (rating === null) return SIN_RANGO
  return RANGOS.find((r) => rating >= r.min)!.rango
}
