import { NavLink, Outlet } from 'react-router'
import { useMiembro } from '@/datos/sesion'

const secciones = [
  { a: '/', texto: 'Inicio' },
  { a: '/top', texto: 'Top' },
  { a: '/listas', texto: 'Listas' },
  { a: '/problemas', texto: 'Problemas' },
  { a: '/perfil', texto: 'Perfil' },
]

/**
 * Marco de la app: navegación inferior en celular y lateral en computadora
 * (sección 3). <Outlet /> es donde React Router dibuja la pantalla actual.
 */
export function Layout() {
  const miembro = useMiembro()
  const enlaces = miembro.rol === 'COACH' ? [...secciones, { a: '/admin', texto: 'Admin' }] : secciones

  const estiloEnlace = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-12 flex-1 items-center justify-center rounded-xl px-3 text-sm font-medium transition-colors md:flex-none md:justify-start md:text-base ${
      isActive ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:text-neutral-100'
    }`

  return (
    <div className="md:flex">
      <nav className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t border-neutral-800 bg-neutral-950/95 p-2 backdrop-blur md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:border-t-0 md:border-r md:p-4">
        <p className="mb-4 hidden px-3 text-lg font-semibold md:block">Linuxeros ICPC</p>
        {enlaces.map((e) => (
          <NavLink key={e.a} to={e.a} end={e.a === '/'} className={estiloEnlace}>
            {e.texto}
          </NavLink>
        ))}
      </nav>

      {/* pb-24: deja espacio para que la barra inferior no tape el contenido */}
      <main className="mx-auto w-full max-w-3xl p-4 pb-24 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}
