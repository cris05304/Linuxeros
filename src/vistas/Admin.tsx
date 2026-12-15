import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useMiembro } from '@/datos/sesion'
import { supabase, type FilaMiembro } from '@/datos/supabase'
import { Avatar, Boton, HandleCf, MensajeError, Skeleton, Tarjeta } from '@/componentes/ui'

interface Invitacion {
  email: string
  rol: 'MIEMBRO' | 'COACH'
}

// Hito 2: invitaciones y miembros. Listas curadas, puntuación y estado del
// sync se agregan en los hitos 3–5.
export function Admin() {
  const yo = useMiembro()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [rol, setRol] = useState<Invitacion['rol']>('MIEMBRO')

  const invitaciones = useQuery({
    queryKey: ['invitaciones'],
    queryFn: async () => {
      const { data, error } = await supabase.from('invitaciones').select('email, rol').order('email')
      if (error) throw error
      return data as Invitacion[]
    },
  })

  const miembros = useQuery({
    queryKey: ['miembros'],
    queryFn: async () => {
      const { data, error } = await supabase.from('miembros').select('*').order('nombre')
      if (error) throw error
      return data as FilaMiembro[]
    },
  })

  const invitar = useMutation({
    mutationFn: async (inv: Invitacion) => {
      const { error } = await supabase.from('invitaciones').insert({ ...inv, creada_por: yo.id })
      if (error) throw new Error(error.code === '23505' ? 'Ese correo ya está invitado' : error.message)
    },
    onSuccess: () => {
      setEmail('')
      queryClient.invalidateQueries({ queryKey: ['invitaciones'] })
    },
  })

  const quitarInvitacion = useMutation({
    mutationFn: async (correo: string) => {
      const { error } = await supabase.from('invitaciones').delete().eq('email', correo)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invitaciones'] }),
  })

  const quitarMiembro = useMutation({
    mutationFn: async (m: FilaMiembro) => {
      const { error } = await supabase.from('miembros').delete().eq('id', m.id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['miembros'] }),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    invitar.mutate({ email: email.trim().toLowerCase(), rol })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Admin</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Invitar</h2>
        <Tarjeta>
          <form onSubmit={enviar} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="email" className="sr-only">Correo</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-neutral-700 bg-neutral-950 px-4 outline-none focus:border-neutral-400"
            />
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value as Invitacion['rol'])}
              aria-label="Rol"
              className="min-h-12 rounded-xl border border-neutral-700 bg-neutral-950 px-3"
            >
              <option value="MIEMBRO">Miembro</option>
              <option value="COACH">Coach</option>
            </select>
            <Boton type="submit" disabled={invitar.isPending}>Invitar</Boton>
          </form>
          <p className="mt-3 text-xs text-neutral-500">
            Debe ser el correo de su cuenta de GitHub o Google. Al entrar por primera vez quedará como miembro.
          </p>
          <div className="mt-3"><MensajeError>{invitar.error?.message}</MensajeError></div>
        </Tarjeta>

        {invitaciones.isPending ? (
          <Skeleton className="h-16" />
        ) : (
          <ul className="divide-y divide-neutral-800 rounded-2xl border border-neutral-800 bg-neutral-900">
            {invitaciones.data?.map((inv) => (
              <li key={inv.email} className="flex items-center justify-between gap-3 p-3 pl-5">
                <span className="min-w-0 truncate">
                  {inv.email} {inv.rol === 'COACH' && <span className="text-xs text-neutral-500">· coach</span>}
                </span>
                <Boton variante="secundario" className="min-h-10 px-3 text-sm" onClick={() => quitarInvitacion.mutate(inv.email)}>
                  Quitar
                </Boton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Miembros</h2>
        {miembros.isPending ? (
          <Skeleton className="h-32" />
        ) : (
          <ul className="divide-y divide-neutral-800 rounded-2xl border border-neutral-800 bg-neutral-900">
            {miembros.data?.map((m) => (
              <li key={m.id} className="flex items-center gap-3 p-3 pl-4">
                <Avatar url={m.avatar_url} nombre={m.nombre} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{m.nombre} {m.rol === 'COACH' && <span className="text-xs text-neutral-500">· coach</span>}</p>
                  <p className="text-sm">
                    {m.handle ? <HandleCf handle={m.handle} rating={m.rating} /> : <span className="text-neutral-500">sin handle</span>}
                  </p>
                </div>
                {m.id !== yo.id && (
                  <Boton
                    variante="peligro"
                    className="min-h-10 px-3 text-sm"
                    onClick={() => {
                      if (confirm(`¿Quitar a ${m.nombre} del equipo? También borra sus resueltos.`)) quitarMiembro.mutate(m)
                    }}
                  >
                    Quitar
                  </Boton>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-neutral-500">
          Para que alguien quitado no vuelva a entrar, quita también su invitación.
        </p>
        <MensajeError>{quitarMiembro.error?.message || quitarInvitacion.error?.message}</MensajeError>
      </section>
    </div>
  )
}
