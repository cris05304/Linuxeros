import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { useSesion } from '@/datos/sesion'
import { Layout } from '@/componentes/Layout'
import { MensajeError, PantallaCargando } from '@/componentes/ui'
import { Admin } from '@/vistas/Admin'
import { Inicio } from '@/vistas/Inicio'
import { Login } from '@/vistas/Login'
import { Perfil } from '@/vistas/Perfil'
import { Proximamente } from '@/vistas/Proximamente'
import { SinAcceso } from '@/vistas/SinAcceso'
import { VincularHandle } from '@/vistas/VincularHandle'

/**
 * "Guardia" de rutas: decide a dónde mandar al usuario según su estado.
 *   sin sesión → /login · no invitado → /sin-acceso · sin handle → /vincular
 */
function RequiereMiembro() {
  const estado = useSesion()
  const { pathname } = useLocation()

  if (estado.tipo === 'cargando') return <PantallaCargando />
  if (estado.tipo === 'sin-sesion') return <Navigate to="/login" replace />
  if (estado.tipo === 'sin-acceso') return <Navigate to="/sin-acceso" replace />
  if (estado.tipo === 'error') {
    return (
      <main className="mx-auto max-w-md p-6">
        <MensajeError>No se pudo cargar tu perfil: {estado.mensaje}</MensajeError>
      </main>
    )
  }
  if (!estado.miembro.handle && pathname !== '/vincular') return <Navigate to="/vincular" replace />
  return <Outlet />
}

function SoloCoach() {
  const estado = useSesion()
  if (estado.tipo !== 'miembro' || estado.miembro.rol !== 'COACH') return <Navigate to="/" replace />
  return <Outlet />
}

/** Login y "sin acceso" solo tienen sentido en ese estado; si no, a inicio. */
function SoloSi({ tipo }: { tipo: 'sin-sesion' | 'sin-acceso' }) {
  const estado = useSesion()
  if (estado.tipo === 'cargando') return <PantallaCargando />
  if (estado.tipo !== tipo) return <Navigate to="/" replace />
  return <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route element={<SoloSi tipo="sin-sesion" />}>
        <Route path="/login" element={<Login />} />
      </Route>
      <Route element={<SoloSi tipo="sin-acceso" />}>
        <Route path="/sin-acceso" element={<SinAcceso />} />
      </Route>

      <Route element={<RequiereMiembro />}>
        <Route path="/vincular" element={<VincularHandle />} />
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="/top" element={<Proximamente titulo="Top" hito={4} />} />
          <Route path="/listas" element={<Proximamente titulo="Listas" hito={5} />} />
          <Route path="/problemas" element={<Proximamente titulo="Problemas" hito={5} />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route element={<SoloCoach />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
