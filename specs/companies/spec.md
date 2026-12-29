# Spec: `companies` — Empresas

- **Estado:** APROBADA v4 (vigente)
- **Iteración:** 1 — MVP unipersonal
- **Dependencias:** ninguna (`contacts` depende de esta spec)
- **Transversal:** `specs/i18n/spec.md` (base de internacionalización); `specs/database/spec.md` (MariaDB 11.4 y migraciones)
- **Stack:** Next.js (App Router) + TypeScript + Prisma + MariaDB 11.4

## Delta

### 2026-12-29 — Ajustes del usuario al borrador v1

- **Borrado:** pasa de físico a **lógico (soft delete)** con `deletedAt`. Los registros eliminados no aparecen en listados, búsquedas, detalle ni selectores; la unicidad de nombre y dominio se evalúa solo entre registros activos. Al eliminar lógicamente una empresa, los contactos asociados se conservan activos y quedan con `companyId = null`.
- **Internacionalización:** el español es el único idioma visible en la iteración 1, pero se agregan las bases de multidiomas (catálogo de mensajes y códigos de error estables) descritas en `specs/i18n/spec.md`.
- **Sin cambios:** dominio normalizado (`acme.com`), búsqueda y listado.

### 2026-12-29 — Cambio de motor de base de datos

- **Stack:** SQLite → MySQL/MariaDB (intercambiables; mismo `schema.prisma` con provider `mysql` y las mismas migraciones). Ver `specs/database/spec.md`.
- **Unicidad parcial:** se mantiene el contrato (solo entre registros activos) y se refuerza en base de datos mediante índice único sobre una columna clave activa (`NULL` para eliminados), porque MySQL/MariaDB no tienen índice único parcial.
- **Búsqueda, orden y comparación:** se mantiene el contrato (case-insensitive, sin ignorar acentos, orden locale `es`); se implementa con claves normalizadas en minúsculas, colación binaria (`utf8mb4_bin`) y lógica portable de orden, sin depender de las colaciones por defecto de cada motor.

### 2026-12-29 — Motor definitivo MariaDB 11.4 y migraciones obligatorias

- **Motor:** MySQL/MariaDB intercambiables → **MariaDB 11.4** como único motor soportado y probado (Prisma `provider = "mysql"`).
- **Estructura:** toda creación o modificación del esquema (tablas, columnas, índices, clave activa, etc.) se realiza mediante migraciones versionadas en el repositorio; se prohíben `db push` y el DDL manual.
- **Unicidad parcial:** se mantiene el contrato (solo entre registros activos, reforzado en base de datos con columna clave activa + índice único); el índice se crea mediante migración versionada. Ver `specs/database/spec.md`.

## Alcance

1. Modelo `Company`:

   | Campo | Tipo | Obligatorio | Regla |
   |---|---|---|---|
   | `id` | string | sí | generado por la aplicación, inmutable |
   | `name` | string | sí | 1–100 caracteres tras normalizar; único entre empresas activas |
   | `domain` | string \| null | no | dominio normalizado; único entre empresas activas si no es `null` |
   | `notes` | string \| null | no | hasta 2000 caracteres; texto plano |
   | `createdAt` | datetime | sí | automático |
   | `updatedAt` | datetime | sí | automático en cada escritura |
   | `deletedAt` | datetime \| null | no | `null` = activa; fecha/hora = eliminada lógicamente; no editable desde la UI |

2. Vistas (interfaz en español):
   - **Listado** (`/companies`): empresas activas ordenadas alfabéticamente por nombre, paginadas de 20 en 20, con buscador por nombre o dominio.
   - **Alta y edición**: formulario con validaciones en español; los errores se muestran junto al campo y no se persiste nada si hay errores.
   - **Detalle** (`/companies/[id]`): datos de la empresa activa, contactos activos asociados (enlace a cada contacto), acciones editar y eliminar.
   - **Eliminación**: confirmación explícita de borrado lógico. Si la empresa tiene contactos activos asociados, la confirmación indica cuántos quedarán sin empresa.

## Reglas y contratos

- **Nombre**
  - Se aplica `trim` y se colapsan espacios internos repetidos a uno solo antes de validar y guardar.
  - Obligatorio: si queda vacío → error `"El nombre es obligatorio"`.
  - Longitud: 1–100 caracteres → si excede, error `"El nombre no puede superar los 100 caracteres"`.
  - Unicidad: comparación en minúsculas (Unicode) sin ignorar acentos (`Acme` ≠ `Ácme`) **solo entre empresas activas** (`deletedAt IS NULL`). Duplicado → error `"Ya existe una empresa con ese nombre"`. Una empresa eliminada lógicamente no bloquea crear otra con el mismo nombre.
  - La base de datos refuerza la unicidad solo entre registros activos mediante un índice único sobre una columna clave activa (`NULL` para eliminados), creado mediante migración versionada en MariaDB 11.4 (ver `specs/database/spec.md`).
- **Dominio**
  - Opcional: vacío o solo espacios → `null`.
  - Normalización: `trim`, minúsculas y se toma el host (se descartan esquema `http(s)://`, `www.` inicial, puerto, ruta, query y `/` final). Ejemplos: `https://www.Acme.com/` → `acme.com`; `Acme.com` → `acme.com`.
  - Formato válido: host con al menos un punto, etiquetas de 1–63 caracteres `[a-z0-9-]` sin guion al inicio/fin, TLD de 2+ letras y longitud total ≤ 253. Si no cumple → error `"El dominio no es válido"`.
  - Unicidad: comparación en minúsculas entre dominios no nulos **de empresas activas**. Duplicado → error `"Ya existe una empresa con ese dominio"`. Varias empresas activas con `domain = null` están permitidas; una empresa eliminada lógicamente no bloquea reutilizar su dominio. La base de datos refuerza esta unicidad con el mismo mecanismo que `name`.
- **Notas**
  - Opcional: vacío o solo espacios → `null`.
  - Máximo 2000 caracteres → si excede, error `"Las notas no pueden superar los 2000 caracteres"`.
  - Texto plano: se muestra escapado, sin interpretar HTML ni Markdown.
- **Eliminación lógica (soft delete)**
  - Eliminar asigna `deletedAt` (fecha/hora actual) y actualiza `updatedAt`. El registro permanece en la base de datos; no se borra físicamente en los flujos normales.
  - Al eliminar lógicamente una empresa, todos los contactos que la referencian quedan con `companyId = null`; los contactos activos se conservan activos (no se eliminan).
  - La confirmación cuenta solo contactos activos:
    - Con contactos activos: `"Se eliminará Acme. 2 contactos quedarán sin empresa."` (singular/plural correcto en el catálogo de mensajes).
    - Sin contactos activos: `"Se eliminará Acme. Esta acción no se puede deshacer."`
  - Una empresa con `deletedAt` no nulo no aparece en listados, búsquedas, detalle, selector de empresa de contactos ni conteos; ver, editar o eliminar una empresa eliminada → 404 con mensaje `"Empresa no encontrada"`.
  - En el MVP no hay UI de papelera ni de restauración.
- **Listado, orden y búsqueda**
  - Solo se listan y cuentan empresas activas (`deletedAt IS NULL`).
  - Orden: `name` ascendente con comparación locale `es` (insensible a mayúsculas); desempate por `id` ascendente. El orden se resuelve con lógica portable independiente de la colación del motor (ver `specs/database/spec.md`).
  - Paginación: 20 por página. Si la página solicitada excede el total, se muestra la última página válida (si no hay empresas activas, estado vacío).
  - Búsqueda `q`: `trim`; vacía → lista completa. Coincidencia por substring case-insensitive (minúsculas Unicode) en `name` o `domain`, mediante claves normalizadas en minúsculas y colación binaria. No ignora acentos (`acme` no encuentra `Ácme`).
  - Sin coincidencias → estado vacío `"No se encontraron empresas"`.
- **Registros inexistentes o eliminados**: ver, editar o eliminar una empresa que no existe o está eliminada lógicamente → 404 con mensaje `"Empresa no encontrada"`.
- **Timestamps**: `createdAt` se asigna al crear; `updatedAt` cambia en cada escritura; `deletedAt` solo lo asigna la eliminación lógica. Ninguno es editable desde la UI.
- **Internacionalización (base)**: todos los textos visibles, mensajes de error y confirmaciones provienen del catálogo de mensajes en español; la lógica de dominio devuelve códigos de error estables y la UI los traduce. Ver `specs/i18n/spec.md`.

## Casos borde

- Nombre con solo espacios o de más de 100 caracteres → error, no persiste.
- Nombre duplicado con distinto casing o espacios (`"  ACME   Corp "` vs `"Acme Corp"`) entre empresas activas → error, no persiste.
- Nombre de una empresa eliminada lógicamente → se puede reutilizar en una empresa nueva.
- Dominio vacío o solo espacios → se guarda `null`; varias empresas activas sin dominio permitidas.
- Dominio con esquema, `www.`, mayúsculas, puerto, ruta o `/` final → se normaliza al host.
- Dominio inválido (`acme`, `http://`, `acme..com`, con espacios) → error, no persiste.
- Dominio duplicado tras normalizar entre empresas activas → error, no persiste. Dominio de una empresa eliminada lógicamente → se puede reutilizar.
- Empresa sin contactos activos: confirmación simple. Empresa con 2 contactos activos: la confirmación indica `"2 contactos quedarán sin empresa."`; al confirmar, la empresa queda con `deletedAt` y los 2 contactos siguen activos con `companyId = null`.
- Contactos eliminados lógicamente de una empresa: no se muestran en su detalle ni se cuentan en la confirmación de eliminación; igualmente quedan con `companyId = null`.
- Empresa inexistente o eliminada lógicamente al ver, editar o eliminar → 404 con mensaje en español.
- Búsqueda con espacios alrededor → se recorta; búsqueda vacía → lista completa. Empresas eliminadas nunca aparecen en resultados ni en totales de paginación.
- Búsqueda sin coincidencias → estado vacío `"No se encontraron empresas"`.
- Búsqueda con acentos: coincidencia literal (`acme` no encuentra `Ácme`).
- Nombres o dominios con emojis o caracteres Unicode de 4 bytes → se guardan y recuperan sin error (`utf8mb4`).

## Fuera de alcance

- Campos adicionales (industria, teléfono, dirección, tamaño, etiquetas) y campos personalizados.
- Papelera, restauración, deshacer eliminación y purga física programada de registros con `deletedAt`.
- Historial de cambios o auditoría.
- Deduplicación difusa o fusión de empresas.
- Validación DNS del dominio o enriquecimiento con servicios externos.
- Importación/exportación CSV.
- Autenticación, usuarios y permisos.
- Búsqueda tolerante a acentos o full-text; orden configurable, filtros guardados o vista kanban.
- Traducciones a otros idiomas y selector de idioma (solo se deja la base i18n).
- API pública y webhooks, y otros motores de base de datos distintos de MariaDB 11.4.

## Criterios de aceptación

- [ ] **CA-01 — Alta:** crear `name="Acme"`, `domain="https://www.Acme.com/"`, `notes="Cliente clave"` guarda `name="Acme"`, `domain="acme.com"` y las notas; la empresa aparece en el listado y en su detalle; `createdAt` y `updatedAt` quedan asignados y `deletedAt` es `null`.
- [ ] **CA-02 — Nombre obligatorio y longitud:** nombre vacío o solo espacios → error `"El nombre es obligatorio"`; más de 100 caracteres → error de longitud; sin registro nuevo.
- [ ] **CA-03 — Unicidad de nombre entre activas:** existiendo `"Acme"` activa, el alta con `"  ACME "` → error `"Ya existe una empresa con ese nombre"`; tras eliminar lógicamente `"Acme"`, crear otra `"Acme"` está permitido.
- [ ] **CA-04 — Normalización y validación de dominio:** `"https://www.Ejemplo.com/ruta?x=1"` → `"ejemplo.com"`; `"no es dominio"` → error `"El dominio no es válido"`; vacío → `null`.
- [ ] **CA-05 — Unicidad de dominio entre activas:** dominio duplicado tras normalizar entre empresas activas → error `"Ya existe una empresa con ese dominio"`; dos empresas activas con `domain = null` se permiten; tras eliminar lógicamente una empresa, su dominio se puede reutilizar.
- [ ] **CA-06 — Edición:** cambiar nombre, dominio o notas persiste los cambios, actualiza `updatedAt` y aplica las mismas validaciones que el alta.
- [ ] **CA-07 — Eliminación lógica con contactos:** con 2 contactos activos asociados, la confirmación indica `"2 contactos quedarán sin empresa."`; al confirmar, la empresa conserva su fila con `deletedAt` no nulo, desaparece del listado, la búsqueda, el detalle y el selector de empresa, y los 2 contactos siguen activos con `companyId = null`; volver a ver o editar la empresa devuelve 404 con `"Empresa no encontrada"`.
- [ ] **CA-08 — Listado y búsqueda:** con 25 empresas activas, la página 1 muestra 20 ordenadas A–Z y la página 2 muestra 5; `q="acm"` filtra por nombre o dominio sin distinguir mayúsculas/minúsculas; una búsqueda sin coincidencias muestra `"No se encontraron empresas"`; una página fuera de rango muestra la última página válida; las empresas eliminadas lógicamente no aparecen ni cuentan.
- [ ] **CA-09 — Detalle:** el detalle de una empresa activa lista solo sus contactos activos asociados y enlaza al detalle de cada contacto; no muestra contactos eliminados lógicamente.
- [ ] **CA-10 — Base i18n:** todos los textos visibles, errores y confirmaciones provienen del catálogo `es`; no hay literales visibles hardcodeados; la lógica de dominio devuelve códigos de error estables (`specs/i18n/spec.md`, CA-01 a CA-06).
- [ ] **CA-11 — Verificación:** tests automáticos cubren CA-01 a CA-10 (validaciones, normalización, unicidad entre activas, listado/búsqueda, borrado lógico con desasociación y base i18n) y la suite de integración se ejecuta sobre MariaDB 11.4 preparada mediante migraciones (`specs/database/spec.md`, CA-01 a CA-07); el comando y el resultado se reportan al cierre.

## Decisiones aprobadas

- `domain` es opcional y único entre empresas activas.
- El borrado es lógico (`deletedAt`), sin UI de papelera, restauración ni purga física en el MVP.
- Al eliminar lógicamente una empresa, los contactos asociados quedan sin empresa y los activos se conservan activos.
- La unicidad de nombre y dominio se evalúa solo entre registros activos y se refuerza en base de datos con una columna clave activa + índice único, creado por migración versionada.
- La búsqueda es por substring sin distinguir mayúsculas/minúsculas, pero no ignora acentos; el orden es locale `es` y se resuelve con lógica portable independiente de la colación del motor.
- El español es el único idioma visible, con la base i18n de `specs/i18n/spec.md`.
- Motor de base de datos: MariaDB 11.4 con Prisma (`provider = "mysql"`); toda creación o modificación de estructura se hace solo con migraciones versionadas (`specs/database/spec.md`).

**PENDIENTE:** ninguno. Decisiones aprobadas y vigentes.
