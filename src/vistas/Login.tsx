import { useState } from 'react'
import { supabase } from '@/datos/supabase'
import { Boton, MensajeError, Tarjeta } from '@/componentes/ui'

type Proveedor = 'github' | 'google'

// Cambiar a true cuando se configure Google en Supabase (pendiente).
const GOOGLE_ACTIVO = false

export function Login() {
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState<Proveedor | null>(null)

  async function entrar(proveedor: Proveedor) {
    setError('')
    setCargando(proveedor)
    // Manda al usuario a GitHub/Google; al terminar regresa a esta misma app.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: proveedor,
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setError(error.message)
      setCargando(null)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <Tarjeta className="space-y-6 p-8">
        <div>
          <h1 className="text-2xl font-semibold">Linuxeros ICPC</h1>
          <p className="mt-2 text-neutral-400">
            Practica con el equipo: top semanal, listas por tema y tus resueltos de Codeforces.
          </p>
        </div>

        <div className="space-y-3">
          <Boton className="w-full" onClick={() => entrar('github')} disabled={cargando !== null}>
            {cargando === 'github' ? 'Abriendo GitHub…' : 'Entrar con GitHub'}
          </Boton>
          {GOOGLE_ACTIVO && (
            <Boton variante="secundario" className="w-full" onClick={() => entrar('google')} disabled={cargando !== null}>
              {cargando === 'google' ? 'Abriendo Google…' : 'Entrar con Google'}
            </Boton>
          )}
        </div>

        <MensajeError>{error}</MensajeError>
        <p className="text-xs text-neutral-500">Solo entran cuentas invitadas por el coach.</p>
      </Tarjeta>
    </main>
  )
}
