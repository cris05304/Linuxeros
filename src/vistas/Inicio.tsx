import { useMiembro } from '@/datos/sesion'
import { HandleCf, Tarjeta } from '@/componentes/ui'

export function Inicio() {
  const miembro = useMiembro()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Hola, {miembro.nombre.split(' ')[0]}</h1>
      <Tarjeta>
        <p className="text-neutral-400">
          Tu handle {miembro.handle && <HandleCf handle={miembro.handle} rating={miembro.rating} />} ya está
          vinculado. En el hito 3 empieza la sincronización con Codeforces y aquí verás tus números de la
          semana y el feed del equipo.
        </p>
      </Tarjeta>
    </div>
  )
}
