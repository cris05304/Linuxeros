import { createClient, FunctionsHttpError } from '@supabase/supabase-js'

// Las variables VITE_* se leen de `.env.local` (en tu compu) o de las
// variables de entorno de Vercel (en producción). Ver `.env.example`.
const url = import.meta.env.VITE_SUPABASE_URL
const llavePublica = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !llavePublica) {
  throw new Error('Faltan VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY (copia .env.example a .env.local)')
}

// La llave "publishable" es pública a propósito: va en el navegador.
// Lo que protege los datos son las reglas RLS de la base de datos.
export const supabase = createClient(url, llavePublica)

/** Fila de la tabla `miembros` tal como la usa la app. */
export interface FilaMiembro {
  id: string
  nombre: string
  handle: string | null
  handle_verificado: boolean
  rol: 'MIEMBRO' | 'COACH'
  rating: number | null
  rango: string | null
  avatar_url: string | null
  ultimo_sync: string | null
}

/** Saca el mensaje de error que regresa una Edge Function. */
export async function mensajeDeError(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const cuerpo = await error.context.json().catch(() => null)
    if (cuerpo?.error) return cuerpo.error
  }
  if (error instanceof Error) return error.message
  return 'Algo salió mal'
}
