# admin/ (bandeja de agente standalone) — POR CONSTRUIR

La bandeja actual vive acoplada al dashboard de HandySales (NextAuth, `@/lib/api`,
componentes/contextos compartidos). Para el producto NO se extrae tal cual: se
construye un **admin Next.js minimo standalone** que hable directo con el `api/`.

## Qué debe hacer

- Next.js minimo (sin depender de HandySales). Login simple.
- Consumir los endpoints `/agent/*` del `api/` y el hub SignalR `/hubs/inbox`.
- Pestañas: Esperan / Activas / Todas / Cerradas. Ver hilo, tomar, responder, cerrar.
- Badges en tiempo real (SignalR).

## Auth

El `api/` valida JWT firmado con `Jwt__Secret` (issuer/audience configurables) y
exige rol `SUPER_ADMIN`. El admin necesita un login que emita/obtenga ese JWT.
Opción simple para el MVP: un login contra un usuario/clave de env que devuelva un
JWT SUPER_ADMIN firmado con el mismo secreto.

## Referencia

En `reference/` están los 2 archivos de la bandeja original de HandySales, SOLO
como referencia de la lógica y los contratos de datos (tipos, endpoints, flujo).
**NO copiar** su acoplamiento (NextAuth, `@/lib/api`, componentes SLDS): reescribir
limpio.

- `reference/inbox-page.reference.tsx` — la página de bandeja (UI + estados + SignalR).
- `reference/inboxAdmin.reference.ts` — el cliente HTTP + tipos (espejo de los DTOs del api).

## Endpoints del api (contratos)

- `GET /agent/conversations?tab=waiting|active|all|closed`
- `GET /agent/conversations/{id}`
- `POST /agent/conversations/{id}/take`
- `POST /agent/conversations/{id}/messages` (body: `{ message }`)
- `POST /agent/conversations/{id}/close`
- `GET /agent/badges`
- SignalR: `/hubs/inbox` (grupos: `agents`, `conv:{id}`)
