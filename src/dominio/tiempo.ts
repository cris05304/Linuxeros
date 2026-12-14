// Fechas en hora de México.
//
// Codeforces da los tiempos en UTC (segundos). Pero "hoy", "esta semana" y las
// rachas se cuentan en hora de México: un AC a las 23:30 de México del lunes
// ya es martes en UTC, y debe contar como lunes.
//
// Usamos Intl (incluido en JavaScript) con la zona 'America/Mexico_City' en vez
// de restar 6 horas a mano: así, si la zona horaria cambia, el código sigue bien.

export const ZONA_MEXICO = 'America/Mexico_City'

const MS_POR_DIA = 24 * 60 * 60 * 1000

const formatoFecha = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_MEXICO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const formatoOffset = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA_MEXICO,
  timeZoneName: 'longOffset',
})

/** Día calendario en México como texto 'YYYY-MM-DD'. */
export function fechaMexico(fecha: Date): string {
  return formatoFecha.format(fecha) // 'en-CA' formatea como YYYY-MM-DD
}

/** Convierte 'YYYY-MM-DD' en un número de día (días desde 1970-01-01). */
export function numeroDeDia(fechaTexto: string): number {
  const [y, m, d] = fechaTexto.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / MS_POR_DIA
}

/** Inverso de numeroDeDia. */
export function textoDeDia(numero: number): string {
  return new Date(numero * MS_POR_DIA).toISOString().slice(0, 10)
}

/** Minutos de diferencia entre México y UTC en ese instante (ej. -360). */
function offsetMexicoMinutos(instante: Date): number {
  const nombre = formatoOffset
    .formatToParts(instante)
    .find((p) => p.type === 'timeZoneName')?.value // 'GMT-06:00'
  const m = nombre?.match(/GMT([+-])(\d{2}):(\d{2})/)
  if (!m) return 0 // 'GMT' a secas = UTC
  const signo = m[1] === '-' ? -1 : 1
  return signo * (Number(m[2]) * 60 + Number(m[3]))
}

/** El instante exacto en que empieza el día 'YYYY-MM-DD' en México (00:00). */
export function medianocheMexico(fechaTexto: string): Date {
  const comoSiFueraUtc = numeroDeDia(fechaTexto) * MS_POR_DIA
  const offset = offsetMexicoMinutos(new Date(comoSiFueraUtc))
  return new Date(comoSiFueraUtc - offset * 60 * 1000)
}

export type Periodo = 'semana' | 'mes' | 'temporada'

/** Intervalo de tiempo: `desde` incluido, `hasta` excluido. */
export interface Rango {
  desde: Date
  hasta: Date
}

/**
 * Rango de fechas de un periodo del Top, en hora de México.
 * - semana: desde el lunes 00:00 hasta el siguiente lunes 00:00
 * - mes: desde el día 1 00:00 hasta el día 1 del mes siguiente
 * - temporada: desde `inicioTemporada` ('YYYY-MM-DD') sin fin
 */
export function rangoPeriodo(
  periodo: Periodo,
  ahora: Date,
  inicioTemporada?: string,
): Rango {
  const hoy = fechaMexico(ahora)

  if (periodo === 'semana') {
    const dia = numeroDeDia(hoy)
    // 1970-01-01 fue jueves; con esto el lunes queda como 0 y el domingo como 6.
    const diasDesdeLunes = (((dia + 3) % 7) + 7) % 7
    const lunes = dia - diasDesdeLunes
    return {
      desde: medianocheMexico(textoDeDia(lunes)),
      hasta: medianocheMexico(textoDeDia(lunes + 7)),
    }
  }

  if (periodo === 'mes') {
    const [y, m] = hoy.split('-').map(Number)
    const siguiente = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
    return {
      desde: medianocheMexico(`${y}-${String(m).padStart(2, '0')}-01`),
      hasta: medianocheMexico(siguiente),
    }
  }

  if (!inicioTemporada) {
    throw new Error('Falta la fecha de inicio de temporada')
  }
  return {
    desde: medianocheMexico(inicioTemporada),
    hasta: new Date(8.64e15), // la fecha más lejana posible en JavaScript
  }
}

/** ¿El instante cae dentro del rango? */
export function enRango(fecha: Date, rango: Rango): boolean {
  return fecha >= rango.desde && fecha < rango.hasta
}
