# Tasks — Iteración 1

## 0. Preparación del proyecto

- [x] T0.1 `git init` y `.gitignore`
- [x] T0.2 `docker-compose.yml` con MariaDB 11.4 (init crea `crm` y `crm_test`) + `.env.example` / `.env.test.example`; levantar contenedor y verificar healthcheck
- [x] T0.3 `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts` y dependencias instaladas

## 1. Base de datos y migraciones

- [x] T1.1 `prisma/schema.prisma` con `Company` y `Contact` (claves activas únicas, índices, soft delete)
- [x] T1.2 Migración inicial versionada en `prisma/migrations` (sin `db push`)
- [x] T1.3 Script `reset-test-db.mjs` y verificación de migraciones desde cero en `crm_test` (MariaDB 11.4)

## 2. Dominio e i18n (TDD)

- [x] T2.1 i18n: catálogo `es`, helper `t`/`tPlural`, registro de locales, formato de fechas/números + tests
- [x] T2.2 Dominio `companies`: normalización/validación de nombre, dominio y notas + tests
- [x] T2.3 Dominio `contacts`: normalización/validación de nombre, email, teléfono, cargo, notas + tests

## 3. Servicios e integración (TDD)

- [x] T3.1 Empresas: crear, obtener, listar/buscar/paginar, editar, eliminar lógico y desasociar contactos + tests de integración
- [x] T3.2 Contactos: crear, obtener, listar/buscar/paginar, editar, eliminar lógico y relación con empresa + tests de integración
- [x] T3.3 Restricciones únicas en base de datos (duplicados activos fallan; eliminados lógicos no) + tests

## 4. UI

- [x] T4.1 Layout base (`lang="es"`), estilos y navegación
- [x] T4.2 Empresas: listado con búsqueda/paginación, alta, detalle, edición, eliminar con confirmación, estados vacíos y 404
- [x] T4.3 Contactos: listado con búsqueda/paginación, alta, detalle, edición, eliminar con confirmación, estados vacíos y 404
- [x] T4.4 Revisar que no haya literales visibles fuera del catálogo i18n

## 5. Verificación y cierre

- [x] T5.1 `npm test` en verde (dominio, i18n, integración)
- [x] T5.2 `npm run typecheck` y `npm run build` en verde
- [x] T5.3 Smoke HTTP con `next start` (listados, búsqueda, detalle, alta, 404)
- [x] T5.4 Actualizar `tasks.md`, comprobar specs contra implementación y reportar evidencia
