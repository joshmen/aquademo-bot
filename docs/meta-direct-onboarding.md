# Meta Direct Onboarding Checklist

Este documento define qué necesita JMS y qué necesita el cliente para conectar Facebook/Instagram directo al agente sin usar Manychat/WATI.

## Resumen

El cliente conserva la propiedad de sus activos de Meta. JMS opera como proveedor técnico/autorizado.

```text
Cliente = dueño de Facebook Page, Instagram, Business Manager, datos y leads
JMS = proveedor que configura app/webhooks/agente/admin
```

No pedir contraseñas personales. La forma correcta es acceso por Meta Business Manager, partner/admin temporal o sesión guiada.

## Alcance inicial

Primera fase:

- Facebook Messenger
- Instagram DM
- Webhook directo a nuestra API
- Conversaciones/leads visibles en admin
- Respuesta Graph API en modo `dry-run` por defecto

Fuera de esta fase:

- WhatsApp Business Platform
- Lead Ads
- Ads API
- Comentarios -> DM automático si requiere permisos extra
- App Review final de Meta
- Campañas pagadas

## Requisitos del cliente

1. **Meta Business Manager / Business Suite** del negocio.
2. **Página de Facebook** del negocio.
3. **Instagram profesional/business** conectado a esa Página.
4. Acceso de administrador o partner para JMS.
5. Link a política de privacidad del negocio o landing con aviso simple.
6. Confirmar dónde llegan más mensajes:
   - Instagram DM
   - Facebook Messenger
   - comentarios
   - anuncios click-to-message
7. Lista de preguntas frecuentes y datos de calificación:
   - zona/colonia
   - casa o negocio
   - servicio buscado
   - nombre/teléfono
   - intención: cotización, instalación, mantenimiento

## Requisitos técnicos JMS

Crear o usar una Meta App con:

- App ID
- App Secret
- Webhook Verify Token generado por JMS
- Page Access Token de la página conectada
- Webhook URL pública HTTPS
- Permisos de mensajería aplicables a Facebook/Instagram

Variables esperadas en API:

```bash
Meta__Enabled=true
Meta__DryRun=true
Meta__VerifyToken=<token generado>
Meta__AppSecret=<app secret>
Meta__PageAccessToken=<page token>
Meta__GraphApiVersion=v23.0
```

Nunca commitear tokens reales.

## Flujo de conexión recomendado

1. Cliente confirma que sus redes son del negocio y no personales.
2. Cliente agrega a JMS como partner/admin o hacemos sesión guiada.
3. Crear/configurar Meta App en modo desarrollo.
4. Configurar webhook:
   - Callback URL: `https://<api-publica>/integrations/meta/webhook`
   - Verify token: valor de `Meta__VerifyToken`
5. Suscribir Página/Instagram a eventos de mensajes.
6. Probar con usuarios permitidos en modo desarrollo.
7. Validar que el mensaje aparece en admin.
8. Activar respuesta real solo cuando `DryRun=false` y JMS apruebe.
9. Si se requiere producción abierta, preparar App Review.

## Qué pedirle al cliente sin tecnicismos

```text
Necesito que tengas una página de Facebook del negocio y un Instagram profesional conectado. No necesito tu contraseña: me puedes agregar como administrador/partner o lo hacemos en llamada y tú autorizas la conexión.

Primero lo dejamos en prueba para que los mensajes de Instagram/Facebook entren al panel y se conviertan en prospectos ordenados. WhatsApp lo dejamos para una segunda fase.
```

## Riesgos y bloqueos comunes

- Instagram no está en modo profesional/business.
- Instagram no está conectado a la Página de Facebook.
- El cliente no tiene Business Manager o no sabe quién lo administra.
- Meta App queda limitada en modo desarrollo.
- App Review puede tardar para producción real.
- Las reglas de mensajería limitan respuestas fuera de ventanas permitidas.
- Comentarios -> DM puede requerir permisos/flujo adicional.

## Checklist para llamada con cliente

- [ ] ¿Tienes acceso administrador a la Página de Facebook?
- [ ] ¿Tu Instagram es profesional/business?
- [ ] ¿Facebook e Instagram están conectados en Business Suite?
- [ ] ¿Dónde te llegan más prospectos: IG, FB, WhatsApp?
- [ ] ¿La gente comenta “precio/info” en publicaciones?
- [ ] ¿Qué preguntas te hacen siempre?
- [ ] ¿Qué datos necesitas para cotizar?
- [ ] ¿Quieres que el sistema solo capture leads o también sugiera agenda?
- [ ] ¿Quién responde hoy esos mensajes?
- [ ] ¿Tienes una página/aviso de privacidad?
