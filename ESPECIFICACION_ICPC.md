# Especificación — App de Práctica ICPC (PWA)

> Proyecto de práctica para el equipo de ICPC **y** de aprendizaje del stack que después se usará en el sistema de taquería (React + TypeScript + Tailwind + Supabase + PWA).
> Las marcas **[validar]** son supuestos razonables para confirmar con el equipo; no bloquean la construcción.
> Fecha de redacción: diciembre 2026.

---

## 0. Objetivo y alcance

**Objetivo del producto:** que el equipo vea en un solo lugar quién está practicando, qué temas le faltan a cada quien y qué problemas resolver, todo sincronizado con Codeforces sin capturar nada a mano.

**Objetivo de aprendizaje (igual de importante):** dominar el stack antes de construir la taquería. Cada hito indica qué habilidad entrena.

**Límite de tiempo del prototipo:** **2 semanas**. Las ideas nuevas van al *Backlog* (sección 9), no al prototipo.

| Dentro del prototipo (MVP) | Fuera (backlog) |
|---|---|
| Login con Google/GitHub y vinculación de handle de Codeforces | Otros jueces (AtCoder, vJudge, CSES, OmegaUp) |
| Sincronización automática de envíos con Codeforces | Notificaciones push |
| Top del equipo (semana / mes / temporada) | Recomendador automático de problemas |
| Listas por tema (automáticas por tag + rating) | Estadísticas avanzadas / gráficas de progreso |
| Listas curadas por el coach | Comentarios / editoriales internas |
| Marcado automático de resueltos ✅ | Múltiples equipos / multi-universidad |
| Feed de actividad en **tiempo real** | Modo contest virtual completo (ver hito 7, opcional) |
| PWA instalable (Android e iOS) | App nativa (Capacitor) |

---

## 1. Decisiones de producto

### 1.1 Usuarios y roles
- **Miembro:** ve todo, vincula su handle, marca favoritos/notas propias.
- **Coach (admin):** además crea/edita listas curadas, invita o quita miembros, ajusta la configuración.
- **Acceso cerrado:** solo entran correos/cuentas invitados por el coach (lista blanca). **[validar]**
- Tamaño esperado: 3–20 personas. **[validar]**

### 1.2 Vinculación con Codeforces
- Cada miembro escribe su **handle**. Se verifica con `user.info` que exista.
- Verificación de propiedad (opcional, **[validar]** si hace falta): el sistema pide enviar un *Compilation Error* a un problema concreto en los próximos 10 min; si aparece en `user.status`, el handle queda verificado. En un equipo de confianza se puede omitir.

### 1.3 ¿Qué cuenta como "resuelto"?
- Un problema se identifica por `contestId + index` (ej. `1850D`).
- **Resuelto** = existe al menos un envío con `verdict = "OK"` de ese usuario para ese problema.
- **Fecha de resuelto** = `creationTimeSeconds` del **primer** envío `OK`.
- Envíos en Gym (`contestId ≥ 100000`) se guardan pero **no** cuentan para el top por defecto. **[validar]**
- Cuenta cualquier tipo de participación (contest, virtual, práctica). **[validar]**

### 1.4 Puntuación para el Top
Cada problema resuelto **dentro del periodo** da puntos según su dificultad (`rating` de Codeforces):

```
puntos(rating) = max(1, (rating - 700) / 100)      // 800→1, 1200→5, 1600→9, 2000→13
puntos(sin rating) = 3                              // configurable
```

- Solo cuenta la **primera vez** que se resuelve un problema (resolverlo otra vez no suma).
- Periodos: **Semana** (lunes 00:00 hora de México), **Mes**, **Temporada** (fecha de inicio configurable).
- Desempates: más problemas → mayor rating máximo resuelto → quien llegó primero al puntaje.
- Columnas del top: posición, nombre, handle con color de rango CF, puntos, # resueltos, rating actual CF, racha de días.
- Fórmula y valores **configurables** desde Ajustes (el coach puede preferir otra). **[validar]**

### 1.5 Listas de problemas
**a) Automáticas por tema** (no se guardan, se calculan):
- Filtros: uno o varios **tags** de Codeforces (`dp`, `graphs`, `greedy`, `math`, `data structures`, `binary search`, …), **rango de rating** (ej. 1200–1600), ocultar resueltos por mí / por el equipo.
- Orden: rating ascendente (default), más resueltos en CF, más recientes.

**b) Curadas por el coach** (se guardan):
- Título, descripción, tema, problemas en orden, nota opcional por problema ("pista: piensa en prefijos").
- Ejemplos: "Semana 1 — Prefix sums", "Grafos para regional", "Upsolving Contest #5".

**En cualquier lista** cada problema muestra: código, nombre, rating, tags, ✅ si lo resolví, y **avatares de quién del equipo ya lo resolvió**. Tocar el problema abre Codeforces en otra pestaña.

**Progreso:** cada lista curada muestra barra "Resueltos 7/15" para mí y un mini‑tablero por miembro.

### 1.6 Feed de actividad (tiempo real)
- Cuando la sincronización detecta un problema nuevo resuelto, aparece en el feed de todos **sin recargar**: `Ana resolvió 1850D · 1600 · +9 pts · hace 1 min`.
- Animación sutil al entrar. Sonido opcional (apagado por defecto).
- *Este es el equivalente al "la orden aparece en la caja" de la taquería.*

### 1.7 Frecuencia de sincronización
- Automática: cada **10 min** para todos los miembros. **[validar]**
- Botón **"Sincronizar ahora"** en mi perfil, con enfriamiento de 60 s por usuario.
- Catálogo de problemas (`problemset.problems`): una vez al día.

---

## 2. Integración con Codeforces

### 2.1 Reglas de la API
- Base: `https://codeforces.com/api/{metodo}`. Respuesta: `{ status: "OK" | "FAILED", comment?, result }`.
- **Límite oficial: 1 petición cada 2 segundos.** Si se excede: `FAILED` con "Call limit exceeded".
- Solo datos públicos → no se necesita API key para este proyecto.
- Codeforces se pone lento o cae en días de contest → **la app nunca depende de que CF responda en el momento**.

### 2.2 Métodos a usar

| Método | Para qué | Frecuencia |
|---|---|---|
| `user.info?handles=a;b;c` | Validar handles, rating actual, rango, avatar | Al vincular + 1 vez/hora (todos en una sola llamada) |
| `user.status?handle=X&from=1&count=N` | Envíos del usuario (ordenados del más nuevo al más viejo) | Cada 10 min por usuario (incremental) |
| `problemset.problems` | Catálogo completo: nombre, rating, tags + estadísticas | 1 vez al día |
| `user.rating?handle=X` | Historial de rating (para gráficas, backlog) | 1 vez al día |
| `contest.list?gym=false` | Próximos contests (widget "Próximos") | Cada 6 h |

### 2.3 Arquitectura de sincronización
**Regla de oro: el navegador nunca llama a Codeforces. Solo lee de Supabase.**

```
pg_cron (cada 10 min)
   └─► Edge Function "sync-codeforces"
          ├─ toma los miembros con sync más antigua (lote de ~10)
          ├─ por cada uno: user.status incremental  (espera 2.1 s entre llamadas)
          ├─ inserta envíos nuevos y primeros OK en "resueltos"
          └─ actualiza ultimo_sync / ultimo_submission_id
                 │
                 ▼
        Supabase Postgres ──(Realtime)──► app de todos los miembros
```

**Sincronización incremental (`user.status`):**
1. Primera vez: pedir todo el historial en páginas de 1000 (`from=1,1001,2001…`) hasta que regrese vacío.
2. Siguientes: pedir `count=100`; procesar hasta encontrar un `id` ≤ `ultimo_submission_id` guardado; si los 100 son nuevos, pedir la siguiente página.
3. Guardar `ultimo_submission_id` al final.

**Cola y límites:**
- Un solo proceso de sync a la vez (candado en la tabla `sync_estado`) para no exceder 1 llamada / 2 s.
- Las Edge Functions tienen tiempo máximo de ejecución → procesar por **lotes** pequeños y dejar el resto para la siguiente corrida.
- Reintentos con espera creciente si CF responde `FAILED` o no responde. Registrar errores en `sync_log`.

---

## 3. Pantallas

App **móvil primero** (vertical), que también se vea bien en computadora. Navegación inferior en celular / lateral en compu:
**Inicio · Top · Listas · Problemas · Perfil** (+ **Admin** para el coach).

1. **Bienvenida / Login** — botones "Entrar con Google" / "Entrar con GitHub". Si el correo no está invitado: mensaje "Pide acceso a tu coach".
2. **Vincular handle** (primer ingreso) — input de handle → muestra avatar, rango y rating para confirmar → primera sincronización con indicador de progreso.
3. **Inicio**
   - Mis números de la semana (puntos, resueltos, posición, racha).
   - Feed de actividad del equipo en tiempo real.
   - Próximos contests de Codeforces (con hora de México).
   - Lista curada "activa" de la semana con mi progreso.
4. **Top** — pestañas Semana / Mes / Temporada; mi fila resaltada; tocar a alguien abre su perfil.
5. **Listas** — tarjetas de listas curadas con progreso; botón del coach "+ Nueva lista".
6. **Detalle de lista** — problemas con ✅, rating, tags, avatares de quién lo resolvió; vista "tablero" (miembros × problemas).
7. **Problemas (explorador por tema)** — chips de tags, slider de rating, toggles "ocultar resueltos por mí / por el equipo"; resultados paginados.
8. **Perfil** (mío o de otro miembro)
   - Rating actual y rango con color, total resueltos, racha.
   - **Mapa de temas:** resueltos por tag (barras) → muestra los temas débiles.
   - Últimos resueltos. Botón "Sincronizar ahora" (solo en el mío).
9. **Admin (coach)** — invitar/quitar miembros, crear/editar listas curadas (buscar problema por código o nombre, reordenar, nota), configurar puntuación, fecha de temporada, estado de la sincronización (último sync por miembro, errores).
10. **Instalar app** — instrucciones para Android (botón "Instalar") e iOS (Compartir → Agregar a inicio).

### Principios de UI/UX para este proyecto
- Botones/zonas táctiles de **mínimo 44–48 px**.
- Colores de rango de Codeforces (gris, verde, cian, azul, morado, naranja, rojo) como único lenguaje de color "fuerte"; el resto neutro.
- Modo oscuro desde el inicio (el equipo practica de noche).
- Estados vacíos útiles ("Aún no resuelves nada esta semana — mira la lista de la semana →").
- Estados de carga con *skeletons*, nunca pantallas en blanco.
- Probar con 2 miembros reales al terminar el hito 3 (ver sección 7).

---

## 4. Modelo de datos (Supabase / Postgres)

```sql
-- Perfil del miembro (1 a 1 con auth.users)
create table miembros (
  id uuid primary key references auth.users,
  nombre text not null,
  handle text unique,                 -- handle de Codeforces
  handle_verificado boolean default false,
  rol text not null default 'MIEMBRO' check (rol in ('MIEMBRO','COACH')),
  rating int, rango text, avatar_url text,
  ultimo_submission_id bigint,         -- para sync incremental
  ultimo_sync timestamptz,
  creado_en timestamptz default now()
);

create table invitaciones (            -- lista blanca de correos
  email text primary key,
  rol text not null default 'MIEMBRO',
  creada_por uuid references miembros
);

create table problemas (               -- catálogo de Codeforces
  id text primary key,                 -- '1850D'
  contest_id int not null, indice text not null,
  nombre text not null,
  rating int,                          -- puede ser null
  tags text[] not null default '{}',
  resueltos_cf int,                    -- solvedCount de ProblemStatistics
  actualizado_en timestamptz default now()
);
create index on problemas using gin (tags);
create index on problemas (rating);

create table resueltos (               -- primer AC por miembro y problema
  miembro_id uuid references miembros on delete cascade,
  problema_id text references problemas,
  resuelto_en timestamptz not null,    -- fecha del primer OK
  submission_id bigint not null,
  es_gym boolean default false,
  primary key (miembro_id, problema_id)
);
create index on resueltos (resuelto_en);

create table listas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null, descripcion text, tema text,
  activa boolean default false,        -- "lista de la semana"
  creada_por uuid references miembros,
  creada_en timestamptz default now()
);

create table lista_problemas (
  lista_id uuid references listas on delete cascade,
  problema_id text references problemas,
  orden int not null, nota text,
  primary key (lista_id, problema_id)
);

create table config (                  -- una sola fila
  id int primary key default 1 check (id = 1),
  nombre_equipo text default 'Equipo ICPC',
  inicio_temporada date,
  puntos_base int default 700, puntos_divisor int default 100,
  puntos_sin_rating int default 3,
  contar_gym boolean default false
);

create table sync_log (
  id bigserial primary key, en timestamptz default now(),
  miembro_id uuid, metodo text, ok boolean, detalle text
);
```

**Notas:**
- El **Top no se guarda**: es una vista/función SQL (`top_periodo(desde, hasta)`) que suma puntos desde `resueltos` + `problemas` + `config`. Igual que el corte de la taquería.
- El **feed** se alimenta de Realtime sobre inserciones en `resueltos`.
- No se guardan todos los envíos (WA, TLE…) en el MVP; solo los primeros AC. Si después se quiere "intentos", se agrega tabla `envios`.

### Seguridad (RLS)
- Todas las tablas con **RLS activado**.
- Lectura: cualquier miembro autenticado y registrado en `miembros`.
- Escritura en `miembros`: cada quien solo su fila (nombre, handle); `rol` solo lo cambia un COACH.
- `listas`, `lista_problemas`, `config`, `invitaciones`: escritura solo COACH.
- `problemas`, `resueltos`, `sync_log`: escritura **solo** desde la Edge Function (service role), nunca desde el navegador.

---

## 5. Stack técnico

| Pieza | Elección | Por qué / qué aprendes |
|---|---|---|
| Lenguaje | **TypeScript** | Tipos estáticos, mismo lenguaje en frontend y Edge Functions |
| App | **React + Vite** | Mismo stack que la taquería |
| Estilos | **Tailwind CSS** + componentes **shadcn/ui** | UI decente desde el día 1 |
| Ruteo | **React Router** | Navegación entre pantallas |
| Datos del servidor | **TanStack Query** | Caché, recarga y estados de carga sin escribirlos a mano |
| Estado local | **Zustand** (solo si hace falta) | Igual que la taquería |
| Backend | **Supabase**: Postgres, Auth (Google/GitHub), Realtime, Edge Functions, pg_cron | Todo lo que la taquería va a necesitar |
| Gráficas | **Recharts** | Mapa de temas en el perfil |
| PWA | **vite-plugin-pwa** | Instalable en Android e iOS |
| Tests | **Vitest** (lógica) · **Playwright** con WebKit + Chromium (flujos) | Probar comportamiento de Safari sin iPhone |
| Hosting | **Vercel** | HTTPS y URL de preview por rama |
| Control de versiones | **Git + GitHub** | Commit por hito |

### Estructura de carpetas
```
icpc-app/
  src/
    dominio/        # tipos, puntuación, rachas, filtros de listas — funciones puras con tests
    datos/          # cliente Supabase, consultas, suscripciones Realtime
    componentes/    # TarjetaProblema, FilaTop, ChipTag, AvatarRango, FeedItem…
    vistas/         # Inicio, Top, Listas, DetalleLista, Problemas, Perfil, Admin, Login
    App.tsx, main.tsx
  supabase/
    migrations/     # SQL de tablas, vistas, RLS
    functions/
      sync-codeforces/   # Edge Function de sincronización
  tests/            # Playwright
```

---

## 6. Prototipo — plan de construcción

Cada hito termina con: **funciona, está probado, commit en git, desplegado en Vercel.**

| # | Hito | Entregable | Aprendes (para la taquería) | Estimado |
|---|---|---|---|---|
| 0 | **Arranque** | Proyecto Vite + React + TS + Tailwind, repo en GitHub, deploy "Hola mundo" en Vercel, proyecto Supabase creado | Herramientas, git, deploy | ½ día |
| 1 | **Dominio** | `dominio/`: tipos, `puntos(rating)`, `topPeriodo()`, `racha()`, filtros de listas — **con tests en Vitest** | TS puro, tests (tu zona fuerte) | 1 día |
| 2 | **Login + perfil** | Auth Google/GitHub, invitaciones, vincular handle con `user.info`, tablas + RLS | Auth, RLS, formularios | 1–2 días |
| 3 | **Sincronización** | Edge Function `sync-codeforces` incremental + catálogo de problemas + pg_cron + `sync_log` | Backend, procesos programados, APIs externas, límites | 2 días |
| 4 | **Top + perfil** | Vista Top con periodos, perfil con mapa de temas | Consultas SQL, TanStack Query, gráficas | 1–2 días |
| 5 | **Listas** | Explorador por tags/rating, listas curadas, editor del coach, tablero de progreso | Formularios complejos, filtros, paginación | 2 días |
| 6 | **Tiempo real + PWA** | Feed en vivo vía Realtime, instalable, probado en Android **y** iPhone reales | **Realtime** (el "momento wow" de la taquería), PWA en iOS | 1–2 días |
| 7 | *(Opcional)* **Contest virtual en vivo** | Sala con N problemas y cronómetro; durante el contest, sync de participantes cada ~30 s; marcador que se actualiza solo | Realtime intensivo, temporizadores | 2 días |

**Total MVP (hitos 0–6): ~10–12 días.** El hito 7 solo si sobra tiempo o como primer elemento del backlog.

### Criterios de "prototipo listo"
- [ ] Todo el equipo entró, vinculó su handle y aparece en el Top
- [ ] Un AC nuevo en Codeforces aparece en el feed de los demás en ≤ 10 min sin recargar
- [ ] El Top de la semana cuadra a mano con los AC reales de 2 miembros
- [ ] Se puede crear una lista curada y ver el progreso de todos
- [ ] Instalada como app en al menos 1 Android y 1 iPhone
- [ ] Ninguna tabla escribible desde el navegador sin RLS (revisado)
- [ ] La app sigue funcionando (con datos guardados) aunque Codeforces esté caído

---

## 7. Validación con el equipo

**Después del hito 4**, dar la app a 2 compañeros sin explicarles nada y observar:
- ¿Encuentran cómo vincular su handle?
- ¿Entienden cómo se calcula el Top?
- ¿Qué buscan primero al abrir la app?

**Preguntas para el equipo / coach:**
1. ¿Cuántos miembros son y quién será coach/admin?
2. ¿Cuentan los problemas de Gym? ¿Y los resueltos antes de entrar al equipo?
3. ¿La fórmula de puntos les parece justa, o prefieren contar solo problemas?
4. ¿Cuándo inicia la "temporada" (ej. después del regional)?
5. ¿Qué temas quieren priorizar en las listas?
6. ¿Practican otros jueces que valga la pena agregar después (AtCoder, CSES, vJudge, OmegaUp)?
7. ¿Les interesa el contest virtual en vivo?

---

## 8. Cómo trabajar con IA en este proyecto

- **Dar este archivo como contexto** al inicio de cada sesión.
- **Pedir un hito a la vez**, nunca "haz toda la app".
- **Tú escribes/revisas los tests de `dominio/`** con casos concretos (ej. "rating 1600 → 9 puntos", "racha se rompe si un día no hay AC en hora de México").
- **Pedir explicaciones**, no solo código: "¿por qué este `useEffect`?", "¿qué hace esta política RLS?".
- **Revisar con lupa** (donde la IA se equivoca más):
  - Políticas **RLS** demasiado abiertas "para que funcione".
  - Exceder el **límite de 1 llamada / 2 s** de Codeforces.
  - **Zonas horarias**: los timestamps de CF son UTC en segundos; los periodos y rachas van en hora de México.
  - Suscripciones **Realtime** que no se cierran o no se reconectan al volver a la app (iOS).
  - Agregar librerías innecesarias.
- **Commit después de cada paso que funcione**, para poder regresar si la IA rompe algo.
- Al terminar cada pantalla: captura → pedir crítica de UI con principios de *Refactoring UI* → aplicar.

---

## 9. Backlog (ideas para después del prototipo)

- **Upsolving automático:** problemas de contests en los que participé y no resolví.
- **Recomendador:** "tu tema más débil es `dp` → 5 problemas de rating tu_rating+100".
- Gráfica de rating en el tiempo (`user.rating`) comparando miembros.
- Notificaciones push (contest en 1 h, nueva lista de la semana).
- Otros jueces: AtCoder (API no oficial), CSES, OmegaUp.
- Notas/editoriales internas por problema y "pistas" escalonadas.
- Plantillas de código (*snippets*) compartidas del equipo.
- Modo equipo ICPC: simulacros de 3 personas / 1 computadora con un solo marcador.
- Exportar progreso para reportes del coach.

---

## 10. Puente hacia la taquería

| Aquí (ICPC) | Allá (Taquería) |
|---|---|
| Feed en tiempo real de AC | Orden del mesero aparece en caja |
| Top calculado con SQL, no guardado | Corte de turno calculado, no guardado |
| Roles miembro / coach + RLS | Mesero / caja + PIN de encargado |
| Edge Function + pg_cron | Procesos de servidor (respaldos, reportes) |
| Explorador con filtros y chips | Catálogo de productos por categoría |
| PWA probada en iPhone y Android | Misma PWA en celular del mesero y tableta |
| `dominio/` con tests | Cálculo de importes, kilos y corte con tests |

Al terminar este prototipo, el stack ya no es nuevo: la taquería se construye enfocándose solo en el negocio.
