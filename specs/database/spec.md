# Spec: `database` — Base de datos (MariaDB 11.4) y migraciones

- **Estado:** APROBADA v2 (vigente)
- **Iteración:** 1 — MVP unipersonal (transversal a todas las iteraciones)
- **Dependencias:** transversal a `companies`, `contacts` y futuras entidades
- **Stack:** Next.js (App Router) + TypeScript + Prisma + MariaDB 11.4

## Delta

### 2026-12-29 — Motor definitivo y migraciones obligatorias

- **Motor:** se elige **MariaDB 11.4** como único motor soportado y probado (imagen Docker `mariadb:11.4`). Se mantiene Prisma con `provider = "mysql"` y se evitan características exclusivas de MariaDB, pero la compatibilidad con MySQL ya no forma parte de los criterios de aceptación.
- **Migraciones:** toda creación o modificación de la estructura de la base de datos (tablas, columnas, índices, restricciones, claves activas, etc.) debe hacerse mediante migraciones versionadas y guardadas en el repositorio. Se prohíben `prisma db push`, la sincronización directa del esquema y el DDL manual sobre la base de la aplicación.

## Contexto

El usuario eligió **MariaDB 11.4** como motor de base de datos del proyecto y definió que la estructura se gestione exclusivamente con migraciones. El código, `schema.prisma` y las migraciones versionadas son la fuente de verdad de la estructura.

## Alcance

1. **Motor:** MariaDB 11.4 (imagen local/tests `mariadb:11.4`), accedido mediante Prisma con `provider = "mysql"`. Único motor soportado y probado en la iteración 1.
2. **Migraciones versionadas:** todas las creaciones y modificaciones de estructura se realizan con Prisma Migrate (o el mecanismo de migraciones que se defina en `plan.md`, siempre versionado en el repositorio) y quedan como archivos de migración dentro del repo.
3. **Conjunto de caracteres:** `utf8mb4` para todas las tablas y columnas de texto (Unicode completo: acentos, mayúsculas y emojis).
4. **Semántica de comparación:**
   - La unicidad case-insensitive, la búsqueda por substring case-insensitive y el orden alfabético `es` no dependen de la colación por defecto del motor.
   - La unicidad y la búsqueda se resuelven sobre claves normalizadas a minúsculas con colación binaria (`utf8mb4_bin`) o equivalente; los acentos no se ignoran (`Acme` ≠ `Ácme`; `acme` no encuentra `Ácme`).
   - El orden alfabético `es` se resuelve con lógica portable (p. ej. `Intl.Collator('es')` en la aplicación).
5. **Unicidad con borrado lógico:** la unicidad de `Company.name`, `Company.domain` y `Contact.email` se aplica solo entre registros activos (`deletedAt IS NULL`). MariaDB no tiene índice único parcial, por lo que se refuerza en base de datos con un índice único sobre una columna "clave activa" (generada o mantenida por la aplicación) que vale `NULL` cuando el registro está eliminado; los múltiples `NULL` no colisionan. Si la columna o el índice no se pueden declarar en `schema.prisma`, se crean mediante una migración versionada.
6. **Entorno de desarrollo y tests:** se provee configuración para levantar MariaDB 11.4 en Docker (en el equipo hay Docker CLI 29.6; el servicio estaba detenido al revisar) y ejecutar las migraciones y la suite de integración contra esa base.
7. **Portabilidad razonable:** el esquema usa `provider = "mysql"` y evita características exclusivas de MariaDB sin necesidad; la compatibilidad con MySQL no se exige ni se prueba en esta iteración.

## Reglas y contratos

- **Fuente de verdad de la estructura:** `schema.prisma` + migraciones versionadas en el repositorio.
- **Crear o modificar estructura = nueva migración:** cada cambio de tablas, columnas, tipos, índices, restricciones o relaciones requiere una migración nueva, revisada y guardada en el repositorio. Los datos semilla, si existen, van en un script de seed separado que no crea ni modifica estructura.
- **Prohibido:** `prisma db push`, DDL manual (`CREATE`/`ALTER`/`DROP` ejecutado a mano) sobre la base de la aplicación, y editar una migración ya aplicada o compartida. Para corregir algo ya migrado se crea una migración nueva. `prisma migrate reset` solo se permite en bases locales de desarrollo/tests.
- **Aplicación de migraciones:** los entornos (desarrollo, tests, producción futura) aplican las migraciones con el comando definido en `plan.md` (p. ej. `prisma migrate deploy`), desde una base vacía o existente, sin pasos manuales de estructura.
- **Tests:** la base de tests se prepara aplicando las migraciones (no sincronizando el esquema por otro mecanismo); cada ejecución parte de un estado limpio y reproducible.
- **Consistencia de claves activas y `deletedAt`:** se mantienen en cada escritura (crear, editar y eliminar lógicamente); la base de datos rechaza duplicados activos aunque la validación de la aplicación fallara.
- **Cambios de estructura y specs:** por `AGENTS.md`, todo cambio en `migrations/` requiere spec (con `## Delta` si cambia un requisito) antes de tocar código.
- No se usa SQLite ni MySQL en ningún entorno del proyecto.

## Casos borde

- Base vacía → aplicar todas las migraciones en orden con el comando definido → esquema completo, sin errores, en MariaDB 11.4.
- Migración con SQL no expresable en `schema.prisma` (p. ej. el índice único sobre la clave activa) → vive en la migración versionada y se aplica igual que las demás.
- Crear una empresa, contacto o dominio con la misma clave que un registro eliminado lógicamente → permitido (la clave activa del eliminado es `NULL`).
- Eliminar lógicamente y recrear de inmediato con los mismos datos → permitido.
- Dos registros activos con la misma clave única → la base de datos rechaza el segundo mediante el índice único.
- Nombres con acentos o mayúsculas (`Ácme`, `ACME`, `acme`) → unicidad case-insensitive sin plegar acentos.
- Búsqueda `acme` frente a `Ácme` → no coincide.
- Emojis y caracteres de 4 bytes en notas o nombres → se guardan y recuperan sin error (`utf8mb4`).
- Intento de cambiar el esquema sin migración (p. ej. `db push`) → fuera del flujo permitido; no debe usarse en el proyecto.
- Migración fallida → se corrige con una migración nueva, sin editar una migración anterior ya compartida.

## Fuera de alcance

- Soporte y pruebas con MySQL, PostgreSQL, SQLite u otros motores (aunque `provider = "mysql"` deje la puerta abierta).
- Réplica, clustering, alta disponibilidad, backups automáticos o tuning de producción.
- Migración de datos desde otro motor (no hay código ni datos previos).
- Características específicas de MariaDB (funciones JSON propietarias, full-text, particiones, etc.).
- Proveedores gestionados en la nube y su configuración.
- Herramientas de migración distintas de la definida en `plan.md` (p. ej. ORM alternativo).

## Criterios de aceptación

- [ ] **CA-01 — Migraciones desde cero:** en una base MariaDB 11.4 vacía, el comando de migraciones definido en `plan.md` aplica todas las migraciones versionadas sin errores y deja el esquema completo.
- [ ] **CA-02 — Estructura solo por migraciones:** no se usa `prisma db push` ni DDL manual en el flujo del proyecto; cada tabla, columna, índice o restricción (incluido el índice único de claves activas) proviene de una migración versionada en el repositorio.
- [ ] **CA-03 — Suite contra MariaDB 11.4:** los tests de integración de `companies` y `contacts` (validaciones, unicidad entre activos, búsqueda, orden y borrado lógico) se ejecutan sobre MariaDB 11.4 preparada mediante migraciones y pasan.
- [ ] **CA-04 — Unicidad reforzada en DB:** insertar directamente dos registros activos con la misma clave única falla por restricción de base de datos; dos registros eliminados lógicamente con la misma clave no fallan.
- [ ] **CA-05 — Comparación, orden y charset:** el comportamiento case-insensitive y sensible a acentos de búsqueda y unicidad, el orden alfabético `es`, y el guardado/lectura de acentos, mayúsculas y emojis (`utf8mb4`) son los definidos en las specs de cada módulo.
- [ ] **CA-06 — Sin motores no soportados:** la configuración activa del proyecto no usa SQLite ni MySQL (las menciones históricas en bloques `## Delta` no cuentan).
- [ ] **CA-07 — Reproducibilidad:** un entorno nuevo puede reconstruir la base desde cero solo con el repositorio (dependencias + configuración de MariaDB 11.4 + migraciones), sin pasos manuales de estructura.

## Decisiones aprobadas

- Motor único: MariaDB 11.4 con Prisma (`provider = "mysql"`); sin pruebas de compatibilidad con MySQL en esta iteración.
- Toda creación o modificación de estructura se hace con migraciones versionadas en el repositorio; prohibidos `db push` y el DDL manual.
- La base de tests se construye aplicando las mismas migraciones que desarrollo.
- Unicidad parcial entre activos resuelta con columna clave activa + índice único, creado por migración.
- Entorno local/tests con contenedor Docker `mariadb:11.4`.

**PENDIENTE:** ninguno. Decisiones aprobadas y vigentes.
