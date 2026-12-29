# Reglas del repositorio (Perfil SDD iterativo)

## Principio rector
La especificación viva en el repositorio —no el historial del chat— es la fuente de verdad antes de modificar código. No es cascada: no crees ni pidas un catálogo maestro de specs al inicio.

## Cuándo activar una spec
- **Obligatorio:** cambios en `auth/`, `permissions/`, `migrations/`, `webhooks/`, contratos de API o cambios que afecten a otros miembros del equipo.
- **Opcional:** cambios que ya fallaron dos veces por ambigüedad o que el usuario pida explícitamente especificar.
- **Fuera de spec:** ajustes cosméticos o *typos* aislados, siempre que no alteren comportamiento ni contratos.

## Flujo de trabajo
1. **Explorar (solo lectura):** lee únicamente los archivos y tests relevantes.
2. **Borrador mínimo:** crea o actualiza `specs/<modulo>/spec.md` solo para el cambio actual (sin inventar módulos futuros). Incluye: alcance, reglas/contratos, casos borde, fuera de alcance y criterios de aceptación verificables.
3. **Marcar pendientes y acotar dudas:** marca lo no decidido como `PENDIENTE` y haz como máximo **2 preguntas bloqueantes** antes de editar código. Espera aprobación explícita del borrador.
4. **Plan y tareas cortas:** resume en `plan.md` / `tasks.md` (solo si el cambio abarca múltiples archivos o sesiones) los pasos verificables.
5. **Implementar con verificación:** aplica TDD cuando haya un resultado determinista. Si cambia un requisito, aplica primero un bloque `## Delta` en la spec antes de editar código.
6. **Cierre con evidencia:** reporta exactamente qué comandos/tests corriste, cuáles pasaron, cuáles fallaron o quedaron pendientes y si la spec quedó sincronizada.

## Disciplina de evidencia
- Nunca des por válidos tests, migraciones o lints que no hayas ejecutado en esta sesión.
- Mantén *diffs* acotados al alcance aprobado.
