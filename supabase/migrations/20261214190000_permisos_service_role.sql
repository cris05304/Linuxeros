-- Las Edge Functions usan el rol `service_role`. Los proyectos nuevos de
-- Supabase ya no le dan permisos automáticos sobre tablas nuevas, así que se
-- los damos explícitamente. (`service_role` ignora RLS: nunca va al navegador.)

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Y para las tablas que creemos en migraciones futuras:
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
