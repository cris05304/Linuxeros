import { CONFIG_PUNTOS_DEFAULT, type ConfigPuntos } from './tipos'

/**
 * Puntos que da un problema según su rating (sección 1.4 de la especificación):
 *   puntos(rating)     = max(1, (rating - 700) / 100)   // 800→1, 1200→5, 1600→9
 *   puntos(sin rating) = 3
 */
export function puntos(
  rating: number | null,
  config: ConfigPuntos = CONFIG_PUNTOS_DEFAULT,
): number {
  if (rating === null) return config.sinRating
  // Math.floor por si algún día se configura un divisor que no da entero.
  return Math.max(1, Math.floor((rating - config.base) / config.divisor))
}
