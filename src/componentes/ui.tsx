// Piezas básicas de UI. Cuando instalemos shadcn/ui se pueden reemplazar.
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { rangoPorRating } from '@/dominio/rangos'

export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-neutral-800 bg-neutral-900 p-5 ${className}`}>
      {children}
    </div>
  )
}

type Variante = 'primario' | 'secundario' | 'peligro'

const estilos: Record<Variante, string> = {
  primario: 'bg-neutral-100 text-neutral-950 hover:bg-white',
  secundario: 'border border-neutral-700 bg-neutral-800 text-neutral-100 hover:bg-neutral-700',
  peligro: 'border border-red-900 bg-red-950 text-red-300 hover:bg-red-900',
}

export function Boton({
  variante = 'primario',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      // min-h-12 = 48 px: zona táctil mínima de la especificación.
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${estilos[variante]} ${className}`}
      {...props}
    />
  )
}

/** Bloque gris animado que ocupa el lugar del contenido mientras carga. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-neutral-800 ${className}`} />
}

export function PantallaCargando() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-12 w-full" />
    </main>
  )
}

/** Handle de Codeforces con el color de su rango. */
export function HandleCf({ handle, rating }: { handle: string; rating: number | null }) {
  return <span className={`font-semibold ${rangoPorRating(rating).claseTexto}`}>{handle}</span>
}

export function Avatar({ url, nombre, className = 'size-12' }: { url: string | null; nombre: string; className?: string }) {
  if (url) return <img src={url} alt="" className={`${className} rounded-full object-cover`} />
  return (
    <div className={`${className} flex items-center justify-center rounded-full bg-neutral-800 font-semibold text-neutral-300`}>
      {nombre.slice(0, 2).toUpperCase()}
    </div>
  )
}

export function MensajeError({ children }: { children: ReactNode }) {
  if (!children) return null
  return <p role="alert" className="rounded-xl border border-red-900 bg-red-950/50 p-3 text-sm text-red-300">{children}</p>
}
