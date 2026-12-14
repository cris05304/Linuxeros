# Linuxeros ICPC — App de práctica (PWA)

App para que el equipo de ICPC vea quién practica, qué temas le faltan a cada quien y qué problemas resolver, sincronizada con Codeforces.

**App en línea:** https://chadluxeros.vercel.app

La especificación completa está en [`ESPECIFICACION_ICPC.md`](./ESPECIFICACION_ICPC.md).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala las dependencias (solo la primera vez o al agregar librerías) |
| `npm run dev` | Arranca el servidor de desarrollo en http://localhost:5173 |
| `npm run build` | Revisa los tipos de TypeScript y genera la versión de producción en `dist/` |
| `npm run lint` | Busca errores comunes en el código |

## Estructura

```
src/
  dominio/      # lógica pura (puntos, rachas, filtros) con tests
  datos/        # cliente Supabase, consultas, Realtime
  componentes/  # piezas de UI reutilizables
  vistas/       # pantallas completas
supabase/
  migrations/   # SQL de tablas, vistas y RLS
  functions/    # Edge Functions (sync con Codeforces)
tests/          # pruebas de flujos con Playwright
```

## Progreso

- [x] Hito 0 — Arranque (local)
- [ ] Hito 1 — Dominio
- [ ] Hito 2 — Login + perfil
- [ ] Hito 3 — Sincronización
- [ ] Hito 4 — Top + perfil
- [ ] Hito 5 — Listas
- [ ] Hito 6 — Tiempo real + PWA
