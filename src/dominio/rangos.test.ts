import { describe, expect, it } from 'vitest'
import { rangoPorRating } from './rangos'

describe('rangoPorRating', () => {
  it('asigna el rango correcto en los límites', () => {
    expect(rangoPorRating(1199).nombre).toBe('Newbie')
    expect(rangoPorRating(1200).nombre).toBe('Pupil')
    expect(rangoPorRating(1400).nombre).toBe('Specialist')
    expect(rangoPorRating(1600).nombre).toBe('Expert')
    expect(rangoPorRating(1900).nombre).toBe('Candidate Master')
    expect(rangoPorRating(2100).nombre).toBe('Master')
    expect(rangoPorRating(2400).nombre).toBe('Grandmaster')
    expect(rangoPorRating(3000).nombre).toBe('Legendary Grandmaster')
  })

  it('sin rating es Unrated', () => {
    expect(rangoPorRating(null).nombre).toBe('Unrated')
  })
})
