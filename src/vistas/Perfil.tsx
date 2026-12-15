import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { cerrarSesion, useMiembro } from '@/datos/sesion'
import { supabase } from '@/datos/supabase'
import { rangoPorRating } from '@/dominio/rangos'
import { Avatar, Boton, HandleCf, MensajeError, Tarjeta } from '@/componentes/ui'

// Versión básica del hito 2. En el hito 4 se agregan el mapa de temas,
// la racha y los últimos resueltos.
export function Perfil() {
  const miembro = useMiembro()
  const queryClient = useQueryClient()
  const [nombre, setNombre] = useState(miembro.nombre)

  const guardarNombre = useMutation({
    mutationFn: async (nuevo: string) => {
      // RLS + GRANT solo permiten cambiar `nombre` de la propia fila.
      const { error } = await supabase.from('miembros').update({ nombre: nuevo }).eq('id', miembro.id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['miembro'] }),
  })

  const nombreLimpio = nombre.trim()

  return (
    <div className="space-y-4">
      <Tarjeta className="flex items-center gap-4">
        <Avatar url={miembro.avatar_url} nombre={miembro.nombre} className="size-20" />
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold">{miembro.nombre}</h1>
          {miembro.handle && (
            <p><HandleCf handle={miembro.handle} rating={miembro.rating} /></p>
          )}
          <p className="text-sm text-neutral-400">
            {miembro.rating !== null ? `${rangoPorRating(miembro.rating).nombre} · ${miembro.rating}` : 'Sin rating'}
            {miembro.rol === 'COACH' && ' · Coach'}
          </p>
        </div>
      </Tarjeta>

      <Tarjeta className="space-y-3">
        <label htmlFor="nombre" className="text-sm text-neutral-400">Nombre que ve el equipo</label>
        <div className="flex gap-2">
          <input
            id="nombre"
            value={nombre}
            maxLength={60}
            onChange={(e) => setNombre(e.target.value)}
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-neutral-700 bg-neutral-950 px-4 outline-none focus:border-neutral-400"
          />
          <Boton
            variante="secundario"
            disabled={!nombreLimpio || nombreLimpio === miembro.nombre || guardarNombre.isPending}
            onClick={() => guardarNombre.mutate(nombreLimpio)}
          >
            Guardar
          </Boton>
        </div>
        <MensajeError>{guardarNombre.error?.message}</MensajeError>
      </Tarjeta>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          to="/vincular"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-neutral-700 bg-neutral-800 px-5 font-medium hover:bg-neutral-700"
        >
          Cambiar handle
        </Link>
        <Boton variante="peligro" onClick={cerrarSesion}>Cerrar sesión</Boton>
      </div>
    </div>
  )
}
