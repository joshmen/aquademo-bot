# Chatbot Suite

Bot de atencion al cliente + captura de leads, **white-label, una instancia por empresa**.
Extraido del chatbot "Preguntale a Handy" de HandySales para ofrecerlo como servicio.

## Que incluye

- **`api/`** — Backend .NET 9 (Minimal APIs + SignalR + SSE). RAG con OpenAI (`gpt-4o-mini` + `text-embedding-3-small`) sobre PostgreSQL + **pgvector**. Moderacion, handoff a humano, captura de leads. DB `handy_chat` autonoma.
- **`widget/`** — Widget web (Next.js 15 + React 19). Se incrusta en cualquier sitio con una linea (`embed.js` + iframe). Cliente SSE propio.
- **`admin/`** — (pendiente) Bandeja de agente standalone para responder conversaciones en vivo.

## Arquitectura del flujo

```
visitante --> widget (embed) --> POST /public/conversations/{id}/chat (SSE)
                                    -> redaccion PII -> moderacion
                                    -> RAG (pgvector, top-K) -> OpenAI chat (stream)
                                    -> si confianza baja: handoff -> bandeja de agente (SignalR)
```

## Correr local (stack completo)

```bash
cp .env.example .env      # y pon tu OPENAI_API_KEY
docker compose up --build
```

- Widget: http://localhost:3020
- API:    http://localhost:1054  (health: /health)
- Postgres+pgvector: 127.0.0.1:5433

## Estado / roadmap

- [x] Fase 0: extraccion a repo standalone (api + widget)
- [ ] Fase 0b: bandeja de agente standalone
- [ ] Fase 1: white-label por configuracion (marca, colores, prompt, KB por cliente)
- [ ] Fase 2: canal WhatsApp (Meta Cloud API)
- [ ] Fase 3: Messenger + Instagram + onboarding

## Notas

- La marca sigue siendo "Handy" en esta fase; se parametriza en la Fase 1.
- Instancia por cliente: cada empresa = su deploy, su DB, su config y su KB (sin multi-tenant).
