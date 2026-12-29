# Spec: `i18n` — Base de internacionalización

- **Estado:** APROBADA v3 (vigente)
- **Iteración:** 1 — MVP unipersonal (solo base técnica; el multidioma completo queda para post-MVP)
- **Dependencias:** transversal a `companies` y `contacts`
- **Stack:** Next.js (App Router) + TypeScript + Prisma + MariaDB 11.4

## Delta

### 2026-12-29 — Cambio de motor de base de datos

- **Stack:** SQLite → MySQL/MariaDB (intercambiables). Sin cambios funcionales en i18n; ver `specs/database/spec.md`.

### 2026-12-29 — Motor definitivo MariaDB 11.4 y migraciones obligatorias

- **Stack:** MySQL/MariaDB → **MariaDB 11.4**; la estructura de base de datos se gestiona solo con migraciones versionadas. Sin cambios funcionales en i18n; ver `specs/database/spec.md`.

## Contexto

La interfaz arranca en español, pero debe montarse la base para incorporar otros idiomas más adelante sin rehacer la lógica de negocio ni los componentes.

## Alcance

1. **Español como único idioma visible en la iteración 1** (`locale = "es"`, `<html lang="es">`).
2. **Catálogo central de mensajes** para todos los textos visibles: títulos, etiquetas, botones, estados vacíos, mensajes de error de validación, confirmaciones y textos de accesibilidad.
   - Organizado por espacio de nombres (`common`, `companies`, `contacts`, ...).
   - Los componentes, páginas y validadores no contienen texto visible hardcodeado; consumen el catálogo a través de un helper de traducción (`t()` o equivalente).
3. **Errores de dominio con códigos estables**:
   - La capa de dominio/validación devuelve códigos (p. ej. `companies.name.required`, `contacts.email.invalid`) y parámetros, nunca texto localizado.
   - La UI mapea cada código al mensaje en español definido en las specs de cada módulo.
   - Todo código de error definido en dominio tiene su mensaje en el catálogo `es`.
4. **Formato por locale**: fechas, horas y números visibles se formatean con la locale activa usando `Intl` (o equivalente), no con plantillas manuales.
5. **Extensible a nuevos locales**: agregar un locale debe consistir en añadir un catálogo de mensajes y registrarlo, sin cambiar dominio ni componentes.

## Reglas y contratos

- El locale por defecto y único activo en la iteración 1 es `es`.
- Los mensajes de error que las specs de `companies` y `contacts` citan literalmente en español son las traducciones `es` de los códigos de error; el contrato estable es el código.
- El contenido ingresado por el usuario (nombres, notas, etc.) no se traduce ni se altera.
- Pluralización y conteos (p. ej. `"2 contactos quedarán sin empresa"`) usan el mecanismo de mensajes/plurales del catálogo, no concatenaciones fijas en componentes.

## Casos borde

- Un código de error sin mensaje en el catálogo `es` debe hacer fallar el test de completitud (no se permite texto vacío ni clave cruda visible).
- Un mensaje con parámetros (p. ej. nombre de empresa o cantidad de contactos) se interpola desde el catálogo, no se concatena en el componente.
- Fechas nulas (p. ej. `deletedAt` cuando el registro está activo) se muestran con el texto del catálogo (p. ej. `"—"` o `"No aplica"`), nunca como `null` o `Invalid Date`.

## Fuera de alcance

- Selector de idioma, detección automática del idioma del navegador y rutas con prefijo de locale (`/es/...`, `/en/...`).
- Traducciones distintas de español.
- Traducción de datos ingresados por usuarios o de nombres de campos de la base.
- Formatos regionales específicos (monedas, husos horarios configurables).
- Herramientas externas de traducción o CMS de contenidos.

## Criterios de aceptación

- [ ] **CA-01 — Catálogo central:** todos los textos visibles de las pantallas de `companies` y `contacts` (títulos, etiquetas, botones, estados vacíos, confirmaciones y accesibilidad) provienen del catálogo de mensajes `es`; no hay literales visibles hardcodeados en componentes ni páginas.
- [ ] **CA-02 — Códigos estables:** las validaciones de dominio devuelven códigos de error estables (sin texto localizado) y la UI muestra el mensaje en español correspondiente definido en las specs de cada módulo.
- [ ] **CA-03 — Completitud:** un test automático verifica que todo código de error definido en dominio tiene mensaje en el catálogo `es`; si falta uno, el test falla.
- [ ] **CA-04 — Formato por locale:** las fechas y números visibles se formatean con la locale activa (`es`) mediante `Intl` o equivalente; un valor nulo se muestra con el texto del catálogo.
- [ ] **CA-05 — Extensibilidad:** existe un test que, con un catálogo de prueba en otro locale registrado sin tocar dominio ni componentes, resuelve al menos un mensaje a través del helper de traducción.
- [ ] **CA-06 — Idioma base:** la aplicación renderiza en español con `lang="es"` y no muestra claves crudas de mensajes en las pantallas de la iteración 1.

## Decisiones aprobadas

- La base i18n cubre textos de UI, errores de validación y formato de fechas/números; el multidioma completo (selector y más idiomas) queda para post-MVP.
- Los errores de dominio se comunican con códigos estables y la UI los traduce.
- El contenido ingresado por el usuario no se traduce.

**PENDIENTE:** ninguno. Decisiones aprobadas y vigentes.
