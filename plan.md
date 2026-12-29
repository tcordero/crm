# Plan — Iteración 1: `companies` + `contacts` (bases `i18n` y `database`)

Specs aprobadas: `specs/companies/spec.md` (v4), `specs/contacts/spec.md` (v4), `specs/i18n/spec.md` (v3), `specs/database/spec.md` (v2).

## Decisiones técnicas

- **Stack:** Next.js 15 (App Router) + TypeScript + React 19; CSS propio (sin librería de UI).
- **Base de datos:** Prisma 6 con `provider = "mysql"` contra MariaDB 11.4 (`mariadb:11.4` en Docker, `utf8mb4` / `utf8mb4_bin`). Estructura gestionada **solo con migraciones versionadas** en `prisma/migrations`; prohibidos `prisma db push` y DDL manual. Los tests se ejecutan sobre `crm_test` preparada por migraciones.
- **Unicidad entre activos (soft delete):** columnas `activeNameKey`, `activeDomainKey` y `activeEmailKey` con índice único; guardan el hash SHA-256 de la clave normalizada en minúsculas y valen `NULL` al eliminar lógicamente (independiente de la colación del motor; múltiples `NULL` permitidos). Se mantienen en cada escritura dentro de transacciones.
- **Búsqueda, orden y paginación:** en la capa de servicios, sobre registros activos (`deletedAt IS NULL`), con `Intl.Collator('es', { sensitivity: 'base' })` y los desempates de cada spec (empresas: `id`; contactos: `createdAt`, `id`). Paginación de 20 con página fuera de rango → última válida.
- **Dominio puro (`src/domain`):** normalización y validación con códigos de error estables (p. ej. `companies.name.required`), sin texto localizado. Servicios (`src/services`) orquestan Prisma y traducen violaciones `P2002` a errores de campo.
- **i18n:** catálogo `src/i18n/messages/es.ts` (todos los textos visibles y mensajes de error), helper `t(locale, key, params)` + `tPlural`, registro de locales para tests y formato de fechas/números con `Intl`. Único locale activo: `es`.
- **UI:** Server Components para listados/detalles (búsqueda por query `?q=` y paginación `?page=`); Server Actions + formularios cliente controlados (`useActionState`) para alta/edición/borrado con confirmación modal; `notFound()` + `not-found.tsx` por módulo para 404.
- **Entorno local:** `docker-compose.yml` con MariaDB 11.4 (puerto local `127.0.0.1:3307`, porque en el equipo había otra MariaDB de WSL ocupando el 3306; init script crea `crm` y `crm_test`); `.env` y `.env.test` locales, con `.env.example` / `.env.test.example` versionados.

## Estructura prevista

- `prisma/schema.prisma`, `prisma/migrations/<timestamp>_init/migration.sql`
- `src/domain/{errors,keys,text,companies,contacts}.ts`
- `src/services/{companies,contacts}.ts`, `src/lib/prisma.ts`
- `src/i18n/{index.ts,messages/es.ts}`
- `src/app/...` (layout, páginas de empresas y contactos, server actions, componentes cliente, estilos)
- `tests/{domain,i18n,integration}/...`
- `scripts/reset-test-db.mjs`, `docker-compose.yml`, `docker/mariadb/init/01-databases.sql`

## Pasos verificables

1. **Scaffold y entorno:** `git init`, `.gitignore`, `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, Docker Compose y envs; `docker compose up -d` y esperar healthcheck; `npm install`.
2. **Base de datos y migraciones:** `prisma/schema.prisma`; generar y versionar la migración inicial con `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script` en `prisma/migrations/<timestamp>_init/migration.sql` (con `utf8mb4` / `utf8mb4_bin`) y aplicarla con `npx prisma migrate deploy`; `npm run test:db:reset` aplica las migraciones desde cero en `crm_test` (CA-01/CA-02 `database`). No se usa `migrate dev` porque el usuario `crm` no tiene permisos para crear la shadow database.
3. **Dominio + i18n (TDD):** tests de validaciones/normalización/errores y de catálogo (completitud, plurales, locale alternativo, formato) primero; implementar hasta verde.
4. **Servicios + integración (TDD):** tests de integración contra MariaDB 11.4 para CRUD, soft delete, unicidad, desasociación, búsqueda, orden y paginación; implementar servicios hasta verde.
5. **UI:** layout `lang="es"`, navegación, listados, alta/edición/detalle, eliminar con confirmación, 404 y estados vacíos; verificar `npm run build` y smoke HTTP con `next start`.
6. **Cierre:** suite completa, `typecheck`, `build`, smoke; actualizar `tasks.md` y reportar evidencia (sin cambios de requisitos, por lo que no hay `## Delta` nuevo).

## Comandos de verificación

- `docker compose up -d` (y `docker compose ps` para healthcheck)
- `npm run test:db:reset` — migraciones desde cero en `crm_test`
- `npm test` — Vitest (dominio, i18n e integración)
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — build de producción de Next.js

## Notas

- Docker Desktop se inició al comenzar la iteración; el daemon quedó operativo. La MariaDB de WSL ocupaba el puerto 3306, por eso el contenedor publica `127.0.0.1:3307`.
- El repositorio no tenía git; se inicializa para versionar migraciones (sin commits salvo indicación).
- Se fijó `typescript@^5.9.3`: TypeScript 7 (compilador nativo) no expone `ts.sys`, que Next.js 15 necesita para cargar `next.config.ts` y validar tipos en el build.
- `npm start` sirve la app en el puerto 3100 durante el smoke (se puede cambiar con `PORT`).
