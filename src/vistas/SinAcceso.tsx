import { cerrarSesion, useSesion } from '@/datos/sesion'
import { Boton, Tarjeta } from '@/componentes/ui'

export function SinAcceso() {
  const estado = useSesion()
  const email = estado.tipo === 'sin-acceso' ? estado.sesion.user.email : undefined

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <Tarjeta className="space-y-4 p-8">
        <h1 className="text-xl font-semibold">Pide acceso a tu coach</h1>
        <p className="text-neutral-400">
          La cuenta <span className="text-neutral-100">{email}</span> todavía no está invitada al equipo.
          Pásale este correo a tu coach y vuelve a entrar cuando te agregue.
        </p>
        <Boton variante="secundario" className="w-full" onClick={cerrarSesion}>
          Entrar con otra cuenta
        </Boton>
      </Tarjeta>
    </main>
  )
}
