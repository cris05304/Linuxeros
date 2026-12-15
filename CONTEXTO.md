# Contexto del proyecto — para retomar después

> Dale este archivo **y** `ESPECIFICACION_ICPC.md` a la IA al inicio de cada sesión.
> Última actualización: 14 de diciembre de 2026.

---

## 1. Dónde vamos

| Hito | Estado |
|---|---|
| 0 — Arranque | ✅ Hecho (Vite + React + TS + Tailwind, GitHub, Vercel, proyecto Supabase) |
| 1 — Dominio | ✅ Hecho (45 tests en Vitest) |
| 2 — Login + perfil | 🟡 Funciona en local. **Falta publicarlo** (ver sección 2) |
| 3 — Sincronización con Codeforces | ⏭️ Siguiente |
| 4 — Top + perfil | Pendiente |
| 5 — Listas | Pendiente |
| 6 — Tiempo real + PWA | Pendiente |

---

## 2. Pendientes inmediatos (en este orden)

1. **Agregar variables de entorno en Vercel** → Settings → Environment Variables:
   - `VITE_SUPABASE_URL` = `https://dtsswsewgvfzetrwfuxw.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = la misma que está en `.env.local`
2. **`git push`** (hay commits locales sin subir). Vercel publica solo.
3. **Probar el login en** https://chadluxeros.vercel.app (también desde el celular).
4. **Invitar a un compañero** desde Admin y que entre, para probar con alguien que no es coach.
5. **Volver a desplegar la función `vincular-handle`** en Supabase: la del repo tiene un mejor manejo de errores que la publicada. Se puede hacer junto con el hito 3.

### Pospuesto
- **Login con Google.** Botón oculto con `GOOGLE_ACTIVO = false` en `src/vistas/Login.tsx`. Requiere crear credenciales OAuth en Google Cloud Console y activarlas en Supabase → Auth → Providers.

---

## 3. Servicios y enlaces

| Servicio | Enlace | Para qué |
|---|---|---|
| App en línea | https://chadluxeros.vercel.app | Lo que ve el equipo |
| App local | http://localhost:5173 (con `npm run dev`) | Desarrollar |
| GitHub | https://github.com/cris05304/Linuxeros | Código |
| Supabase | https://supabase.com/dashboard/project/dtsswsewgvfzetrwfuxw | Base de datos, login, funciones |
| SQL Editor | https://supabase.com/dashboard/project/dtsswsewgvfzetrwfuxw/sql/new | Correr migraciones |
| Edge Functions | https://supabase.com/dashboard/project/dtsswsewgvfzetrwfuxw/functions | Subir funciones |

**Secretos:** la *secret key / service_role* de Supabase, la contraseña de la base de datos y el *Client Secret* de GitHub **nunca** se comparten ni se suben a git. La *publishable key* sí es pública y vive en `.env.local`, que git ignora.

---

## 4. Cómo trabajamos (decisiones tomadas)

- **Commits solo con Chris como autor.** Sin líneas `Co-Authored-By` de la IA.
- **Supabase se maneja desde la página web, no con la terminal.** El CLI de Supabase no funcionó bien en esta máquina. Para cambios en la base de datos:
  1. Escribir un archivo nuevo en `supabase/migrations/AAAAMMDDHHMMSS_nombre.sql`.
  2. Copiarlo y pegarlo en el **SQL Editor** → **Run**.
- **Edge Functions:** en el dashboard, Edge Functions → *Deploy a new function* → *Via Editor* → pegar el `index.ts` → nombre exacto de la carpeta.
- **⚠️ Los proyectos nuevos de Supabase no dan permisos automáticos** sobre tablas nuevas. Cada migración que cree tablas debe incluir `GRANT` explícitos para `authenticated` (lo que el navegador puede hacer) y `service_role` (Edge Functions). La migración `20261214190000_permisos_service_role.sql` ya deja permisos por defecto para `service_role` en tablas futuras.
- `gh` (la herramienta de GitHub) está instalada en `~/.local/bin` y con sesión iniciada, así que `git push` funciona sin contraseña.
- **Un hito a la vez**, y en cada uno: funciona → tests → commit → push → desplegado.

---

## 5. Lo que ya existe

### Base de datos (Supabase)
- Migraciones aplicadas: `20261214180000_esquema_inicial.sql` y `20261214190000_permisos_service_role.sql`.
- Tablas: `miembros`, `invitaciones`, `problemas`, `resueltos`, `listas`, `lista_problemas`, `config` (una fila), `sync_log`.
- Funciones SQL: `es_miembro()`, `es_coach()`, `reclamar_invitacion()` (crea al miembro si su correo está invitado) y `cambiar_rol()` (solo el coach).
- RLS activado en todo:
  - Desde el navegador **solo** se puede cambiar el propio `nombre`.
  - Handle, rating y resueltos solo los escribe una Edge Function.
  - Listas, config e invitaciones solo las escribe el coach.
- Ya hay un coach (Chris) invitado y con su handle vinculado.

### Edge Function
- `vincular-handle`: recibe `{ handle, confirmar }`. Consulta `user.info` de Codeforces; si `confirmar` es true, guarda el handle, el rating, el rango y el avatar. El navegador **nunca** llama a Codeforces.

### Login
- Con GitHub (OAuth App en GitHub; callback `https://dtsswsewgvfzetrwfuxw.supabase.co/auth/v1/callback`).
- En Supabase → Auth → URL Configuration: Site URL de Vercel; Redirect URLs `http://localhost:5173` y `https://chadluxeros.vercel.app`.

### Código (`src/`)
| Carpeta | Contenido |
|---|---|
| `dominio/` | `puntos`, `tiempo` (hora de México, periodos), `top`, `racha`, `filtros`, `rangos`, cada uno con `.test.ts` |
| `datos/` | `supabase.ts` (cliente + tipo `FilaMiembro`), `sesion.tsx` (estado de sesión: cargando / sin-sesion / sin-acceso / miembro) |
| `componentes/` | `ui.tsx` (Tarjeta, Boton, Skeleton, Avatar, HandleCf…), `Layout.tsx` (nav inferior en celular / lateral en compu) |
| `vistas/` | Login, SinAcceso, VincularHandle, Inicio, Perfil (básico), Admin (invitaciones + miembros), Proximamente |
| `App.tsx` | Rutas y "guardias": sin sesión → /login, no invitado → /sin-acceso, sin handle → /vincular |

### Decisiones de reglas (del hito 1)
- **Racha:** si hoy no hay AC pero ayer sí, sigue viva. Se rompe al terminar un día completo sin AC (hora de México).
- **Varios tags:** el problema debe tener **todos** los seleccionados.
- **Con rango de rating:** los problemas sin rating no aparecen.
- **Top:** aparecen todos los miembros, aunque tengan 0. Los empates totales comparten posición.

---

## 6. Siguiente: Hito 3 — Sincronización

Según la especificación (sección 2.3):
- Edge Function `sync-codeforces`: `user.status` incremental por lote de miembros, **esperando 2.1 s entre llamadas** a Codeforces.
- Carga del catálogo con `problemset.problems` (1 vez al día) en la tabla `problemas`.
- Insertar los primeros AC en `resueltos` y actualizar `ultimo_submission_id` / `ultimo_sync`.
- Candado (tabla `sync_estado`) para que nunca corran dos syncs a la vez.
- `pg_cron` cada 10 min + botón "Sincronizar ahora" (enfriamiento de 60 s).
- Registrar errores en `sync_log`.
- Pantalla de estado del sync en Admin.

### Tareas para Chris (aprendizaje)
Agregar estos tests en `src/dominio/`:
- `puntos.test.ts`: ¿cuántos puntos da un problema de rating 3500?
- `racha.test.ts`: un AC el domingo a las 23:59 y otro el lunes a las 00:01 (hora de México) → racha de 2.
- `top.test.ts`: un AC de alguien que ya no está en la lista de miembros no aparece en el Top.

---

## 7. Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run dev` | App local en http://localhost:5173 |
| `npm test` | Tests en modo vigilancia (`q` para salir) |
| `npm run build` | Revisa tipos y compila para producción |
| `npm run lint` | Busca errores comunes |
| `git status` | Qué cambió y no está en un commit |
| `git log --oneline` | Historial de commits |
| `git push` | Subir commits a GitHub (y Vercel publica) |

**Diseño a futuro:** las capturas de `Ejemplo diseno/` (ignoradas por git) son la inspiración visual: fondo casi negro, tarjetas gris oscuro, heatmap verde de días activos, calendario de racha y podio para el top 3. Se aplica en los hitos 4–6.
