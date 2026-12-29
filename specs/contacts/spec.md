# Spec: `contacts` — Contactos

- **Estado:** APROBADA v4 (vigente)
- **Iteración:** 1 — MVP unipersonal
- **Dependencias:** `companies` (relación N:1 opcional)
- **Transversal:** `specs/i18n/spec.md` (base de internacionalización); `specs/database/spec.md` (MariaDB 11.4 y migraciones)
- **Stack:** Next.js (App Router) + TypeScript + Prisma + MariaDB 11.4

## Delta

### 2026-12-29 — Ajustes del usuario al borrador v1

- **Email:** pasa de opcional a **obligatorio**, con validación de formato, normalización a minúsculas y unicidad entre contactos activos.
- **Teléfono:** pasa de "sin validación de formato" a validación de caracteres permitidos (dígitos, guiones `-`, espacios y paréntesis `( )`) y cantidad de dígitos (5–15). Los signos de máscara se admiten en el valor ingresado; `+`, letras y otros signos quedan rechazados.
- **Borrado:** pasa de físico a **lógico (soft delete)** con `deletedAt`; los eliminados no aparecen en listado, búsqueda, detalle ni listas de empresa; la unicidad de email se evalúa solo entre contactos activos.
- **Internacionalización:** español como único idioma visible con base de multidiomas (`specs/i18n/spec.md`).
- **Sin cambios:** nombre completo en un solo campo, búsqueda y listado.

### 2026-12-29 — Cambio de motor de base de datos

- **Stack:** SQLite → MySQL/MariaDB (intercambiables; mismo `schema.prisma` con provider `mysql` y las mismas migraciones). Ver `specs/database/spec.md`.
- **Unicidad parcial:** se mantiene el contrato (solo entre contactos activos) y se refuerza en base de datos mediante índice único sobre una columna clave activa (`NULL` para eliminados), porque MySQL/MariaDB no tienen índice único parcial.
- **Búsqueda, orden y comparación:** se mantiene el contrato (case-insensitive, sin ignorar acentos, orden locale `es`); se implementa con claves normalizadas en minúsculas, colación binaria (`utf8mb4_bin`) y lógica portable de orden, sin depender de las colaciones por defecto de cada motor.

### 2026-12-29 — Motor definitivo MariaDB 11.4 y migraciones obligatorias

- **Motor:** MySQL/MariaDB intercambiables → **MariaDB 11.4** como único motor soportado y probado (Prisma `provider = "mysql"`).
- **Estructura:** toda creación o modificación del esquema (tablas, columnas, índices, clave activa, etc.) se realiza mediante migraciones versionadas en el repositorio; se prohíben `db push` y el DDL manual.
- **Unicidad parcial:** se mantiene el contrato (solo entre contactos activos, reforzado en base de datos con columna clave activa + índice único); el índice se crea mediante migración versionada. Ver `specs/database/spec.md`.

## Alcance

1. Modelo `Contact`:

   | Campo | Tipo | Obligatorio | Regla |
   |---|---|---|---|
   | `id` | string | sí | generado por la aplicación, inmutable |
   | `name` | string | sí | 1–100 caracteres tras normalizar; no único |
   | `email` | string | sí | normalizado a minúsculas; formato de email; único entre contactos activos; ≤ 254 caracteres |
   | `phone` | string \| null | no | ≤ 30 caracteres; solo dígitos, guiones `-`, espacios y paréntesis `( )`; 5–15 dígitos |
   | `jobTitle` | string \| null | no | ≤ 100 caracteres |
   | `companyId` | string \| null | no | FK a `Company.id` de una empresa activa; al eliminar lógicamente la empresa → `null` |
   | `notes` | string \| null | no | ≤ 2000 caracteres; texto plano |
   | `createdAt` | datetime | sí | automático |
   | `updatedAt` | datetime | sí | automático en cada escritura |
   | `deletedAt` | datetime \| null | no | `null` = activo; fecha/hora = eliminado lógicamente; no editable desde la UI |

2. Vistas (interfaz en español):
   - **Listado** (`/contacts`): contactos activos ordenados alfabéticamente por nombre, paginados de 20 en 20, con buscador por nombre, email, teléfono, cargo o nombre de empresa.
   - **Alta y edición**: formulario con validaciones en español y selector de empresa (solo empresas activas, en orden alfabético, + opción `"Sin empresa"`). No se persiste nada si hay errores.
   - **Detalle** (`/contacts/[id]`): datos del contacto activo, enlace a su empresa activa si tiene, acciones editar y eliminar.
   - **Eliminación**: confirmación explícita de borrado lógico.

## Reglas y contratos

- **Nombre**
  - Se aplica `trim` y se colapsan espacios internos repetidos a uno solo antes de validar y guardar.
  - Obligatorio: si queda vacío → error `"El nombre es obligatorio"`.
  - Longitud: 1–100 caracteres → si excede, error `"El nombre no puede superar los 100 caracteres"`.
  - No es único: pueden existir dos contactos activos con el mismo nombre.
- **Email**
  - **Obligatorio**: vacío o solo espacios → error `"El email es obligatorio"`.
  - Normalización: `trim` y minúsculas. Ejemplo: `"  Ana@Ejemplo.COM "` → `"ana@ejemplo.com"`.
  - Longitud máxima 254 caracteres → si excede, error `"El email no puede superar los 254 caracteres"`.
  - Formato: parte local no vacía y sin espacios, un solo `@`, dominio con al menos un punto y TLD de 2+ letras, sin espacios. Si no cumple → error `"El email no es válido"`.
  - Unicidad: comparación en minúsculas **solo entre contactos activos** (`deletedAt IS NULL`). Duplicado → error `"Ya existe un contacto con ese email"`. Al editar un contacto, su propio email no cuenta como duplicado. Un contacto eliminado lógicamente no bloquea reutilizar su email.
  - La base de datos refuerza la unicidad solo entre contactos activos mediante un índice único sobre una columna clave activa (`NULL` para eliminados), creado mediante migración versionada en MariaDB 11.4 (ver `specs/database/spec.md`).
- **Teléfono**
  - Opcional: vacío o solo espacios → `null`.
  - Longitud total máxima 30 caracteres (incluidos guiones, espacios y paréntesis) → si excede, error `"El teléfono no puede superar los 30 caracteres"`.
  - Caracteres permitidos: dígitos `0-9`, guion `-`, espacio y paréntesis `(`, `)`. Cualquier otro carácter (letras, `+`, `.`, etc.) → error `"El teléfono solo puede contener números, espacios, guiones y paréntesis"`.
  - Cantidad de dígitos: entre 5 y 15 inclusive → si no, error `"El teléfono debe contener entre 5 y 15 dígitos"`. Los guiones, espacios y paréntesis no cuentan como dígitos.
  - El valor se guarda recortado tal como se ingresó (no se reformatea ni se quitan guiones, espacios o paréntesis).
- **Cargo**
  - Opcional: vacío o solo espacios → `null`.
  - Máximo 100 caracteres → si excede, error `"El cargo no puede superar los 100 caracteres"`.
- **Notas**
  - Opcional: vacío o solo espacios → `null`.
  - Máximo 2000 caracteres → si excede, error `"Las notas no pueden superar los 2000 caracteres"`.
  - Texto plano: se muestra escapado, sin interpretar HTML ni Markdown.
- **Empresa**
  - Opcional: `"Sin empresa"` o vacío → `null`.
  - El selector muestra solo empresas activas (`deletedAt IS NULL`), en orden alfabético.
  - Si se envía un `companyId`, debe existir una empresa **activa** con ese id; si no existe o está eliminada lógicamente → error `"La empresa seleccionada no existe"`.
  - Al eliminar lógicamente una empresa, los contactos asociados quedan con `companyId = null` (ver `specs/companies/spec.md`).
  - El detalle de una empresa activa lista solo sus contactos activos (ver `specs/companies/spec.md`).
- **Listado, orden y búsqueda**
  - Solo se listan y cuentan contactos activos (`deletedAt IS NULL`).
  - Orden: `name` ascendente con comparación locale `es` (insensible a mayúsculas); desempate por `createdAt` ascendente y luego `id` ascendente. El orden se resuelve con lógica portable independiente de la colación del motor (ver `specs/database/spec.md`).
  - Paginación: 20 por página. Si la página solicitada excede el total, se muestra la última página válida (si no hay contactos activos, estado vacío).
  - Búsqueda `q`: `trim`; vacía → lista completa. Coincidencia por substring case-insensitive (minúsculas Unicode) en `name`, `email`, `phone` (sobre el valor guardado, con su máscara), `jobTitle` o el nombre de la empresa activa asociada, mediante claves normalizadas en minúsculas y colación binaria. No ignora acentos (`alvaro` no encuentra `Álvaro`).
  - Sin coincidencias → estado vacío `"No se encontraron contactos"`.
- **Eliminación lógica (soft delete)**
  - Eliminar asigna `deletedAt` (fecha/hora actual) y actualiza `updatedAt`. El registro permanece en la base de datos; no se borra físicamente en los flujos normales.
  - Confirmación: `"Se eliminará <nombre>. Esta acción no se puede deshacer."`
  - El contacto deja de aparecer en el listado, la búsqueda, el detalle y la lista de contactos de su empresa; ver, editar o eliminar un contacto eliminado → 404 con mensaje `"Contacto no encontrado"`.
  - Su email queda disponible para nuevos contactos activos.
  - En el MVP no hay UI de papelera ni de restauración.
- **Registros inexistentes o eliminados**: ver, editar o eliminar un contacto que no existe o está eliminado lógicamente → 404 con mensaje `"Contacto no encontrado"`.
- **Timestamps**: `createdAt` se asigna al crear; `updatedAt` cambia en cada escritura; `deletedAt` solo lo asigna la eliminación lógica. Ninguno es editable desde la UI.
- **Internacionalización (base)**: todos los textos visibles, mensajes de error y confirmaciones provienen del catálogo de mensajes en español; la lógica de dominio devuelve códigos de error estables y la UI los traduce. Ver `specs/i18n/spec.md`.

## Casos borde

- Nombre vacío, solo espacios o de más de 100 caracteres → error, no persiste.
- Dos contactos activos con el mismo nombre → permitido.
- Email vacío o solo espacios → error `"El email es obligatorio"`.
- Email con mayúsculas o espacios → se normaliza a minúsculas y se recorta.
- Email inválido (`ana@`, `ana.ejemplo.com`, `ana @ejemplo.com`) → error `"El email no es válido"`.
- Email duplicado con distinto casing (`Ana@Ejemplo.com` vs `ana@ejemplo.com`) entre contactos activos → error.
- Editar un contacto manteniendo su propio email → permitido; cambiarlo a un email de otro contacto activo → error.
- Email de un contacto eliminado lógicamente → otro contacto activo puede usarlo.
- Teléfono vacío o solo espacios → `null`; `"(55) 1234-5678"`, `"55 1234 5678"` y `"5512345678"` son válidos.
- Teléfono con letras, `+` o `.` (`"55-ABCD"`, `"+55 1234 5678"`, `"55.1234.5678"`) → error de caracteres.
- Teléfono con 4 dígitos (`"1234"`), 16 dígitos o sin dígitos (`"---"`) → error de cantidad de dígitos; con 5 o 15 dígitos → válido.
- Teléfono de más de 30 caracteres → error de longitud.
- Cargo o notas vacíos o solo espacios → `null`; exceder el máximo → error.
- `companyId` inexistente o de una empresa eliminada lógicamente → error `"La empresa seleccionada no existe"`; `"Sin empresa"` o vacío → `null`.
- Empresa eliminada lógicamente → el contacto activo permanece con `companyId = null` y su detalle muestra `"Sin empresa"`.
- Contacto eliminado lógicamente → no aparece en el listado ni en el detalle de su empresa; su detalle devuelve 404; su email puede reutilizarse.
- Búsqueda por nombre de empresa (`acm` encuentra contactos de `Acme`) → funciona.
- Búsqueda por teléfono: `"1234"` encuentra `"(55) 1234-5678"` (coincidencia sobre el valor guardado).
- Búsqueda sin coincidencias → estado vacío `"No se encontraron contactos"`.
- Búsqueda con acentos: coincidencia literal (`alvaro` no encuentra `Álvaro`).
- Contacto inexistente o eliminado al ver, editar o eliminar → 404 con mensaje en español.
- Página fuera de rango → última página válida.
- Nombres o notas con emojis o caracteres Unicode de 4 bytes → se guardan y recuperan sin error (`utf8mb4`).

## Fuera de alcance

- Múltiples emails o teléfonos por contacto, direcciones, avatar y redes sociales.
- Teléfonos con prefijo `+`, extensiones o formato canónico E.164 (solo se admite la máscara indicada).
- Etiquetas, segmentos, filtros guardados y campos personalizados.
- Historial/timeline de interacciones y actividades (iteraciones posteriores).
- Importación/exportación CSV y detección difusa de duplicados o fusión de contactos.
- Papelera, restauración, deshacer eliminación y purga física programada de registros con `deletedAt`.
- Historial de cambios o auditoría.
- Autenticación, usuarios y permisos.
- Oportunidades (iteración 2) y dashboard (iteración 4).
- Verificación de emails por envío o servicios externos.
- Búsqueda tolerante a acentos o full-text.
- Traducciones a otros idiomas y selector de idioma (solo se deja la base i18n).
- Otros motores de base de datos distintos de MariaDB 11.4.

## Criterios de aceptación

- [ ] **CA-01 — Alta mínima:** crear con `name="Ana Pérez"` y `email="ana@ejemplo.com"` guarda `phone`, `jobTitle`, `companyId` y `notes` como `null`, y `deletedAt` como `null`; aparece en el listado y en su detalle.
- [ ] **CA-02 — Alta completa:** crear con nombre, `"  Ana@Ejemplo.COM "`, teléfono `"(55) 1234-5678"`, cargo, notas y una empresa activa guarda el email como `"ana@ejemplo.com"` y el teléfono recortado tal cual; el detalle enlaza la empresa y el contacto aparece en la lista de contactos activos del detalle de esa empresa.
- [ ] **CA-03 — Nombre:** vacío o solo espacios → error `"El nombre es obligatorio"`; más de 100 caracteres → error de longitud; sin registro nuevo; dos contactos activos con el mismo nombre → permitido.
- [ ] **CA-04 — Email obligatorio, normalización y formato:** vacío o solo espacios → error `"El email es obligatorio"`; inválido (`ana@`, `ana.ejemplo.com`, `ana @ejemplo.com`) → error `"El email no es válido"`; con mayúsculas o espacios se normaliza; más de 254 caracteres → error de longitud.
- [ ] **CA-05 — Unicidad de email entre activos:** duplicado case-insensitive entre contactos activos → error `"Ya existe un contacto con ese email"`; editar un contacto conservando su propio email → permitido; tras eliminar lógicamente un contacto, otro contacto activo puede usar su email.
- [ ] **CA-06 — Teléfono:** vacío o solo espacios → `null`; `"(55) 1234-5678"`, `"55 1234 5678"` y `"5512345678"` son válidos; letras, `+` o `.` → error de caracteres; 4 o 16 dígitos, o `"---"` → error de cantidad de dígitos; más de 30 caracteres → error de longitud.
- [ ] **CA-07 — Campos opcionales:** cargo y notas vacíos o solo espacios → `null`; exceder sus máximos (100 y 2000) muestra el error correspondiente y no persiste.
- [ ] **CA-08 — Empresa:** un `companyId` inexistente o de una empresa eliminada lógicamente → error `"La empresa seleccionada no existe"`; el selector solo lista empresas activas; tras eliminar lógicamente la empresa asociada, el contacto sigue activo con `companyId = null` y su detalle muestra `"Sin empresa"`.
- [ ] **CA-09 — Listado y búsqueda:** con 25 contactos activos, la página 1 muestra 20 en orden alfabético (con desempate) y la página 2 muestra 5; `q` busca por nombre, email, teléfono (valor guardado), cargo y nombre de empresa activa sin distinguir mayúsculas/minúsculas; sin coincidencias muestra `"No se encontraron contactos"`; una página fuera de rango muestra la última página válida; los contactos eliminados lógicamente no aparecen ni cuentan.
- [ ] **CA-10 — Eliminación lógica:** la confirmación muestra el nombre del contacto; al confirmar, la fila conserva `deletedAt` no nulo, el contacto desaparece del listado y de la lista de contactos activos de su empresa, y volver a verlo o editarlo devuelve 404 con `"Contacto no encontrado"`.
- [ ] **CA-11 — Base i18n:** todos los textos visibles, errores y confirmaciones provienen del catálogo `es`; no hay literales visibles hardcodeados; la lógica de dominio devuelve códigos de error estables (`specs/i18n/spec.md`, CA-01 a CA-06).
- [ ] **CA-12 — Verificación:** tests automáticos cubren CA-01 a CA-11 (validaciones, normalización, unicidad entre activos, teléfono con máscara, relación con empresa, listado/búsqueda, borrado lógico y base i18n) y la suite de integración se ejecuta sobre MariaDB 11.4 preparada mediante migraciones (`specs/database/spec.md`, CA-01 a CA-07); el comando y el resultado se reportan al cierre.

## Decisiones aprobadas

- `email` es obligatorio, normalizado a minúsculas, validado y único entre contactos activos.
- `name` es un único campo de nombre completo (sin separar nombre/apellido).
- `phone` es opcional; admite solo dígitos, guiones `-`, espacios y paréntesis `( )`; entre 5 y 15 dígitos; máximo 30 caracteres; no se admite `+`, extensiones ni otros caracteres; se guarda recortado tal como se ingresa.
- El borrado es lógico (`deletedAt`), sin UI de papelera, restauración ni purga física en el MVP; el email de un contacto eliminado puede reutilizarse.
- Al eliminar lógicamente una empresa, sus contactos quedan sin empresa.
- La búsqueda es por substring sin distinguir mayúsculas/minúsculas, pero no ignora acentos; el orden es locale `es` y se resuelve con lógica portable independiente de la colación del motor.
- El español es el único idioma visible, con la base i18n de `specs/i18n/spec.md`.
- Motor de base de datos: MariaDB 11.4 con Prisma (`provider = "mysql"`); toda creación o modificación de estructura se hace solo con migraciones versionadas (`specs/database/spec.md`).

**PENDIENTE:** ninguno. Decisiones aprobadas y vigentes.
