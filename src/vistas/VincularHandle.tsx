import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useMiembro } from '@/datos/sesion'
import { mensajeDeError, supabase } from '@/datos/supabase'
import { rangoPorRating } from '@/dominio/rangos'
import { Avatar, Boton, HandleCf, MensajeError, Tarjeta } from '@/componentes/ui'

interface PerfilCf {
  handle: string
  rating: number | null
  rango: string | null
  avatar_url: string | null
}

/** Llama a la Edge Function `vincular-handle` (ella consulta Codeforces). */
async function vincular(handle: string, confirmar: boolean): Promise<PerfilCf> {
  const { data, error } = await supabase.functions.invoke('vincular-handle', {
    body: { handle, confirmar },
  })
  if (error) throw new Error(await mensajeDeError(error))
  return data
}

export function VincularHandle() {
  const miembro = useMiembro()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [handle, setHandle] = useState(miembro.handle ?? '')

  // Paso 1: buscar y mostrar el perfil para confirmar.
  const buscar = useMutation({ mutationFn: (h: string) => vincular(h, false) })

  // Paso 2: confirmar y guardar.
  const confirmar = useMutation({
    mutationFn: (h: string) => vincular(h, true),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['miembro'] }) // recargar mi fila
      navigate('/')
    },
  })

  function enviar(e: FormEvent) {
    e.preventDefault() // evita que el formulario recargue la página
    confirmar.reset()
    buscar.mutate(handle.trim())
  }

  const perfil = buscar.data

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Vincula tu Codeforces</h1>
        <p className="mt-2 text-neutral-400">
          Con tu handle sincronizamos tus envíos automáticamente. No tienes que capturar nada.
        </p>
      </div>

      <form onSubmit={enviar} className="flex gap-2">
        <label htmlFor="handle" className="sr-only">Handle de Codeforces</label>
        <input
          id="handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="tourist"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="min-h-12 flex-1 rounded-xl border border-neutral-700 bg-neutral-900 px-4 outline-none focus:border-neutral-400"
        />
        <Boton type="submit" disabled={!handle.trim() || buscar.isPending}>
          {buscar.isPending ? 'Buscando…' : 'Buscar'}
        </Boton>
      </form>

      <MensajeError>{buscar.error?.message || confirmar.error?.message}</MensajeError>

      {perfil && (
        <Tarjeta className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar url={perfil.avatar_url} nombre={perfil.handle} className="size-16" />
            <div>
              <p className="text-lg"><HandleCf handle={perfil.handle} rating={perfil.rating} /></p>
              <p className="text-sm text-neutral-400">
                {perfil.rating !== null
                  ? `${rangoPorRating(perfil.rating).nombre} · ${perfil.rating}`
                  : 'Sin rating todavía'}
              </p>
            </div>
          </div>
          <Boton className="w-full" onClick={() => confirmar.mutate(perfil.handle)} disabled={confirmar.isPending}>
            {confirmar.isPending ? 'Guardando…' : 'Sí, soy yo'}
          </Boton>
        </Tarjeta>
      )}

      {miembro.handle && (
        <Boton variante="secundario" onClick={() => navigate(-1)}>Cancelar</Boton>
      )}
    </main>
  )
}
