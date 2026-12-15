import { Tarjeta } from '@/componentes/ui'

/** Pantalla provisional para las secciones que llegan en hitos posteriores. */
export function Proximamente({ titulo, hito }: { titulo: string; hito: number }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <Tarjeta>
        <p className="text-neutral-400">Esta sección llega en el hito {hito}.</p>
      </Tarjeta>
    </div>
  )
}
