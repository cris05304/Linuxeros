import type { Session } from '@supabase/supabase-js'
import { useQuery } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, type FilaMiembro } from './supabase'

type EstadoSesion =
  | { tipo: 'cargando' }
  | { tipo: 'sin-sesion' }
  | { tipo: 'sin-acceso'; sesion: Session } // entró pero no está invitado
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'miembro'; sesion: Session; miembro: FilaMiembro }

const ContextoSesion = createContext<EstadoSesion>({ tipo: 'cargando' })

export function ProveedorSesion({ children }: { children: ReactNode }) {
  // undefined = todavía no sabemos; null = no hay sesión.
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    // Se entera de login, logout y renovación del token.
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva))
    return () => data.subscription.unsubscribe() // limpiar al desmontar
  }, [])

  const usuarioId = sesion?.user.id
  const consultaMiembro = useQuery({
    queryKey: ['miembro', usuarioId],
    enabled: !!usuarioId,
    queryFn: async () => {
      // Crea la fila en `miembros` si el correo está invitado (ver migración).
      const { data, error } = await supabase.rpc('reclamar_invitacion')
      if (error) throw error
      const fila = data as FilaMiembro | null
      return fila?.id ? fila : null
    },
  })

  let estado: EstadoSesion
  if (sesion === undefined) estado = { tipo: 'cargando' }
  else if (sesion === null) estado = { tipo: 'sin-sesion' }
  else if (consultaMiembro.isPending) estado = { tipo: 'cargando' }
  else if (consultaMiembro.isError) estado = { tipo: 'error', mensaje: consultaMiembro.error.message }
  else if (!consultaMiembro.data) estado = { tipo: 'sin-acceso', sesion }
  else estado = { tipo: 'miembro', sesion, miembro: consultaMiembro.data }

  return <ContextoSesion.Provider value={estado}>{children}</ContextoSesion.Provider>
}

export function useSesion() {
  return useContext(ContextoSesion)
}

/** Para pantallas que solo se ven con sesión de miembro (ver RequiereMiembro). */
export function useMiembro(): FilaMiembro {
  const estado = useSesion()
  if (estado.tipo !== 'miembro') throw new Error('useMiembro fuera de RequiereMiembro')
  return estado.miembro
}

export function cerrarSesion() {
  return supabase.auth.signOut()
}
