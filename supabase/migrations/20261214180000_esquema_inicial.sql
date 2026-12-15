-- =============================================================================
-- Esquema inicial (sección 4 de la especificación)
--
-- Regla de seguridad general (RLS):
--   * Leer: solo usuarios que están en `miembros`.
--   * Escribir: cada quien su nombre; el coach lo administrativo; y lo que viene
--     de Codeforces (handle, rating, problemas, resueltos) SOLO desde Edge
--     Functions con la llave de servicio, nunca desde el navegador.
-- =============================================================================

-- ---------------------------------------------------------------- tablas ----

create table public.miembros (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  handle text unique,                       -- handle de Codeforces
  handle_verificado boolean not null default false,
  rol text not null default 'MIEMBRO' check (rol in ('MIEMBRO', 'COACH')),
  rating int,
  rango text,
  avatar_url text,
  ultimo_submission_id bigint,              -- para sync incremental (hito 3)
  ultimo_sync timestamptz,
  creado_en timestamptz not null default now()
);

create table public.invitaciones (           -- lista blanca de correos
  email text primary key check (email = lower(email)),
  rol text not null default 'MIEMBRO' check (rol in ('MIEMBRO', 'COACH')),
  creada_por uuid references public.miembros on delete set null,
  creada_en timestamptz not null default now()
);

create table public.problemas (              -- catálogo de Codeforces
  id text primary key,                       -- '1850D'
  contest_id int not null,
  indice text not null,
  nombre text not null,
  rating int,
  tags text[] not null default '{}',
  resueltos_cf int,
  actualizado_en timestamptz not null default now()
);
create index on public.problemas using gin (tags);
create index on public.problemas (rating);

create table public.resueltos (              -- primer AC por miembro y problema
  miembro_id uuid not null references public.miembros on delete cascade,
  problema_id text not null references public.problemas,
  resuelto_en timestamptz not null,
  submission_id bigint not null,
  es_gym boolean not null default false,
  primary key (miembro_id, problema_id)
);
create index on public.resueltos (resuelto_en);

create table public.listas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descripcion text,
  tema text,
  activa boolean not null default false,     -- "lista de la semana"
  creada_por uuid references public.miembros on delete set null,
  creada_en timestamptz not null default now()
);

create table public.lista_problemas (
  lista_id uuid not null references public.listas on delete cascade,
  problema_id text not null references public.problemas,
  orden int not null,
  nota text,
  primary key (lista_id, problema_id)
);

create table public.config (                 -- una sola fila
  id int primary key default 1 check (id = 1),
  nombre_equipo text not null default 'Linuxeros ICPC',
  inicio_temporada date,
  puntos_base int not null default 700,
  puntos_divisor int not null default 100 check (puntos_divisor > 0),
  puntos_sin_rating int not null default 3,
  contar_gym boolean not null default false
);
insert into public.config (id) values (1);

create table public.sync_log (
  id bigserial primary key,
  en timestamptz not null default now(),
  miembro_id uuid references public.miembros on delete set null,
  metodo text,
  ok boolean,
  detalle text
);

-- ------------------------------------------------- funciones de ayuda ----
-- `security definer` = la función corre con permisos de su dueño, así puede
-- leer `miembros` sin chocar con las propias reglas RLS (evita recursión).

create function public.es_miembro() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.miembros where id = auth.uid()) $$;

create function public.es_coach() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.miembros where id = auth.uid() and rol = 'COACH') $$;

-- Al entrar, la app llama a esta función: si el correo del usuario está
-- invitado, crea su fila en `miembros`. Si no, regresa null ("pide acceso").
create function public.reclamar_invitacion() returns public.miembros
language plpgsql security definer set search_path = ''
as $$
declare
  usuario auth.users;
  inv public.invitaciones;
  resultado public.miembros;
begin
  select * into resultado from public.miembros where id = auth.uid();
  if found then
    return resultado;
  end if;

  select * into usuario from auth.users where id = auth.uid();
  if not found then
    return null;
  end if;

  select * into inv from public.invitaciones where email = lower(usuario.email);
  if not found then
    return null;
  end if;

  insert into public.miembros (id, nombre, rol)
  values (
    usuario.id,
    left(coalesce(
      nullif(usuario.raw_user_meta_data ->> 'full_name', ''),
      nullif(usuario.raw_user_meta_data ->> 'name', ''),
      split_part(usuario.email, '@', 1)
    ), 60),
    inv.rol
  )
  returning * into resultado;
  return resultado;
end;
$$;

-- Solo el coach cambia roles (y no puede quitarse a sí mismo el de coach,
-- para que el equipo nunca se quede sin administrador).
create function public.cambiar_rol(miembro uuid, nuevo_rol text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_coach() then
    raise exception 'Solo el coach puede cambiar roles';
  end if;
  if miembro = auth.uid() and nuevo_rol <> 'COACH' then
    raise exception 'No puedes quitarte el rol de coach a ti mismo';
  end if;
  update public.miembros set rol = nuevo_rol where id = miembro;
end;
$$;

-- Las funciones se pueden ejecutar por defecto por cualquiera; las limitamos
-- a usuarios con sesión iniciada.
revoke execute on function public.es_miembro, public.es_coach,
  public.reclamar_invitacion, public.cambiar_rol from public, anon;
grant execute on function public.es_miembro, public.es_coach,
  public.reclamar_invitacion, public.cambiar_rol to authenticated;

-- ---------------------------------------------------------------- RLS ----

alter table public.miembros        enable row level security;
alter table public.invitaciones    enable row level security;
alter table public.problemas       enable row level security;
alter table public.resueltos       enable row level security;
alter table public.listas          enable row level security;
alter table public.lista_problemas enable row level security;
alter table public.config          enable row level security;
alter table public.sync_log        enable row level security;

-- miembros: todos los miembros se ven entre sí.
create policy "miembros: leer" on public.miembros
  for select to authenticated using (public.es_miembro());

-- miembros: cada quien edita SU fila, y solo la columna `nombre`
-- (el permiso por columna está abajo, en la sección de GRANT).
create policy "miembros: editar la propia" on public.miembros
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- miembros: el coach puede quitar a alguien (menos a sí mismo).
create policy "miembros: coach elimina" on public.miembros
  for delete to authenticated using (public.es_coach() and id <> auth.uid());

-- invitaciones: solo el coach.
create policy "invitaciones: coach todo" on public.invitaciones
  for all to authenticated using (public.es_coach()) with check (public.es_coach());

-- catálogo y resueltos: leer sí; escribir solo la Edge Function (sin política).
create policy "problemas: leer" on public.problemas
  for select to authenticated using (public.es_miembro());
create policy "resueltos: leer" on public.resueltos
  for select to authenticated using (public.es_miembro());

-- listas, lista_problemas, config: leer miembros; escribir coach.
create policy "listas: leer" on public.listas
  for select to authenticated using (public.es_miembro());
create policy "listas: coach escribe" on public.listas
  for all to authenticated using (public.es_coach()) with check (public.es_coach());

create policy "lista_problemas: leer" on public.lista_problemas
  for select to authenticated using (public.es_miembro());
create policy "lista_problemas: coach escribe" on public.lista_problemas
  for all to authenticated using (public.es_coach()) with check (public.es_coach());

create policy "config: leer" on public.config
  for select to authenticated using (public.es_miembro());
create policy "config: coach edita" on public.config
  for update to authenticated using (public.es_coach()) with check (public.es_coach());

-- sync_log: solo el coach lo ve (pantalla de estado de sincronización).
create policy "sync_log: coach lee" on public.sync_log
  for select to authenticated using (public.es_coach());

-- ---------------------------------------------------- permisos (GRANT) ----
-- RLS decide QUÉ FILAS; GRANT decide QUÉ OPERACIONES/COLUMNAS.
-- Quitamos todo y damos solo lo necesario, como segunda capa de seguridad.

revoke all on all tables in schema public from anon, authenticated;

grant select on all tables in schema public to authenticated;
grant update (nombre) on public.miembros to authenticated;
grant delete on public.miembros to authenticated;
grant insert, update, delete on public.invitaciones to authenticated;
grant insert, update, delete on public.listas, public.lista_problemas to authenticated;
grant update (nombre_equipo, inicio_temporada, puntos_base, puntos_divisor,
              puntos_sin_rating, contar_gym) on public.config to authenticated;
