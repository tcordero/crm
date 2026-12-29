# Backlog candidato — CRM

> **No es una spec.** Es un insumo de priorización para analizar y ajustar en cada iteración. La fuente de verdad de cada cambio es `specs/<modulo>/spec.md` (ver `AGENTS.md`). Este archivo puede agregarse, modificarse o eliminarse cuando haga falta.

## Decisiones acordadas

- **Producto:** CRM de ventas B2B genérico, interfaz en español.
- **Alcance inicial:** uso unipersonal local; sin login en el MVP.
- **Stack:** Next.js (App Router) + TypeScript + Prisma + MariaDB 11.4 (Prisma `provider = "mysql"`; ver `specs/database/spec.md`).
- **Base de datos:** MariaDB 11.4; toda creación o modificación de la estructura se realiza con migraciones versionadas en el repositorio (sin `db push` ni DDL manual).
- **Idioma:** español como único idioma visible al inicio, con bases de multidiomas desde la iteración 1 (`specs/i18n/spec.md`); el multidioma completo se aborda más adelante.
- **Borrado:** lógico (soft delete) en las entidades del MVP; sin papelera ni restauración visible por ahora.

## MVP (orden propuesto)

| Iteración | Módulo(s) | Resultado esperado | Estado |
|---|---|---|---|
| 1 | `companies`, `contacts` (+ base `i18n` y `database`) | Directorio usable: empresas y contactos con relación opcional, búsqueda, CRUD con borrado lógico, base de mensajes multiidioma y base de datos MariaDB 11.4 gestionada con migraciones | Implementada — specs aprobadas: `specs/companies/spec.md` (v4), `specs/contacts/spec.md` (v4), `specs/i18n/spec.md` (v3), `specs/database/spec.md` (v2) |
| 2 | `deals` | Pipeline de oportunidades con etapas, monto y contacto/empresa asociados | Sin spec (se redacta al iniciar) |
| 3 | `activities` | Tareas, llamadas, reuniones y notas vinculadas a contactos u oportunidades | Sin spec (se redacta al iniciar) |
| 4 | `dashboard` | Resumen del embudo, conversión, ingresos y pendientes | Sin spec (se redacta al iniciar) |

## Post-MVP (candidatas, sin priorizar)

- `auth` — Login y sesión local (obligatoria por reglas).
- `users-permissions` — Multiusuario, equipos, roles y permisos (obligatoria por reglas).
- `i18n` (multilenguaje completo) — Selector de idioma, traducciones adicionales y rutas por locale; la base se implementa en la iteración 1.
- `trash-restore` — Papelera y restauración de registros eliminados lógicamente.
- `import-export` — Importar/exportar CSV con validación y detección de duplicados.
- `reminders` — Recordatorios de tareas y vencimientos.
- `tags-segments` — Etiquetas y filtros/segmentos guardados.
- `timeline` — Historial unificado de interacciones por contacto/empresa.
- `email-integration` — Registrar correos enviados/recibidos en el timeline.
- `api-webhooks` — API pública y webhooks (obligatoria por reglas).

## Fuera de alcance inicial

Facturación/cobros, tickets de soporte, email marketing, app móvil nativa, IA, multi-tenant/SaaS, traducciones a otros idiomas en el MVP y motores de base de datos distintos de MariaDB 11.4.

## Reglas de trabajo

- Una spec se redacta solo al iniciar su iteración; no se especifican módulos futuros por adelantado.
- Si cambia un requisito: primero se agrega un bloque `## Delta` en la spec, luego se edita el código.
- Todo cambio en la estructura de base de datos se hace con una migración versionada y requiere spec (por `AGENTS.md`, los cambios en `migrations/` son de especificación obligatoria).
- Cada iteración cierra con los comandos/tests ejecutados y su evidencia.
