// Edge Function "vincular-handle"
//
// Recibe { handle, confirmar } del usuario con sesión iniciada:
//   - confirmar = false → consulta Codeforces y regresa avatar/rango/rating
//                         para que el usuario confirme que es su cuenta.
//   - confirmar = true  → además guarda el handle en su fila de `miembros`.
//
// Corre en Deno (no en el navegador), así se cumple la regla de oro:
// el navegador nunca llama a Codeforces.

import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(status: number, cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

interface UsuarioCf {
  handle: string
  rating?: number
  rank?: string
  titlePhoto?: string
}

/** Llama a user.info. Regresa null si el handle no existe. */
async function consultarCodeforces(handle: string): Promise<UsuarioCf | null> {
  const url = `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`
  const resp = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  const datos = await resp.json().catch(() => null)

  if (datos?.status === 'OK') return datos.result[0]
  if (datos?.status === 'FAILED' && /not found/i.test(datos.comment ?? '')) return null
  throw new Error(`Codeforces no respondió bien: ${datos?.comment ?? resp.status}`)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return responder(405, { error: 'Método no permitido' })

  // Cliente con la llave de servicio: puede escribir aunque RLS lo impida
  // al navegador. Por eso hay que validar todo aquí con cuidado.
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  // 1. ¿Quién llama? Lo sacamos del token de sesión, nunca del cuerpo.
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const { data: auth } = await admin.auth.getUser(token)
  if (!auth?.user) return responder(401, { error: 'Inicia sesión primero' })

  const { data: miembro, error: errorMiembro } = await admin
    .from('miembros')
    .select('id, handle')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (errorMiembro) {
    console.error('Error leyendo miembros:', errorMiembro)
    return responder(500, { error: `Error de base de datos: ${errorMiembro.message}` })
  }
  if (!miembro) return responder(403, { error: 'No eres miembro del equipo' })

  // 2. Validar la entrada.
  const cuerpo = await req.json().catch(() => ({}))
  const handle = String(cuerpo.handle ?? '').trim()
  const confirmar = cuerpo.confirmar === true
  if (!/^[A-Za-z0-9_.-]{3,24}$/.test(handle)) {
    return responder(400, { error: 'Ese no parece un handle válido de Codeforces' })
  }

  // 3. Consultar Codeforces.
  let usuarioCf: UsuarioCf | null
  try {
    usuarioCf = await consultarCodeforces(handle)
  } catch (e) {
    await admin.from('sync_log').insert({
      miembro_id: miembro.id, metodo: 'user.info', ok: false, detalle: String(e),
    })
    return responder(502, { error: 'Codeforces no responde. Intenta en unos minutos.' })
  }
  if (!usuarioCf) return responder(404, { error: `No existe el handle "${handle}" en Codeforces` })

  // 4. ¿Ya lo tiene otro miembro? (los handles de CF no distinguen mayúsculas)
  const { data: duenoActual } = await admin
    .from('miembros')
    .select('id')
    .ilike('handle', usuarioCf.handle.replace(/[_%\\]/g, '\\$&'))
    .neq('id', miembro.id)
    .maybeSingle()
  if (duenoActual) return responder(409, { error: 'Ese handle ya lo vinculó otro miembro' })

  const perfil = {
    handle: usuarioCf.handle, // con las mayúsculas oficiales de CF
    rating: usuarioCf.rating ?? null,
    rango: usuarioCf.rank ?? null,
    avatar_url: usuarioCf.titlePhoto ?? null,
  }

  // 5. Guardar (solo si el usuario confirmó).
  if (confirmar) {
    const cambioDeHandle = miembro.handle?.toLowerCase() !== perfil.handle.toLowerCase()
    const { error } = await admin
      .from('miembros')
      .update({
        ...perfil,
        handle_verificado: false,
        // Si cambió de handle, la siguiente sincronización empieza desde cero.
        ...(cambioDeHandle ? { ultimo_submission_id: null, ultimo_sync: null } : {}),
      })
      .eq('id', miembro.id)
    if (error) return responder(500, { error: 'No se pudo guardar el handle' })

    // Los AC del handle anterior ya no son de esta persona.
    if (cambioDeHandle) await admin.from('resueltos').delete().eq('miembro_id', miembro.id)

    await admin.from('sync_log').insert({
      miembro_id: miembro.id, metodo: 'user.info', ok: true, detalle: `vinculado ${perfil.handle}`,
    })
  }

  return responder(200, perfil)
})
