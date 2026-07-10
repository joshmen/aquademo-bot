#!/usr/bin/env bash
# Levanta los tuneles del demo AquaDemo (cloudflared), escribe DEMO_URLS.md y
# AUTO-CONFIGURA admin+widget para que llamen al API por su URL publica
# (evita el "No se pudo conectar con la API / Failed to fetch").
# El demo corre en docker en este VPS: API=1054, LANDING(widget)=3020, BACKOFFICE(admin)=3021
export PATH="/usr/local/bin:$HOME/.local/bin:$HOME/.hermes/node/bin:$PATH"
DIR="$HOME/work/chatbot-suite"
cd "$DIR" || exit 1

pkill -f 'cloudflared tunnel --url' 2>/dev/null
pkill -f 'ngrok http' 2>/dev/null
sleep 2

for port in 1054 3020 3021; do
  nohup cloudflared tunnel --url "http://localhost:$port" > "/tmp/cf-$port.log" 2>&1 &
done
sleep 14

API_URL=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' /tmp/cf-1054.log | head -1)
LANDING_URL=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' /tmp/cf-3020.log | head -1)
ADMIN_URL=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' /tmp/cf-3021.log | head -1)

OUT="$DIR/DEMO_URLS.md"
{
  echo "# Demo AquaDemo - URLs publicas"
  echo ""
  echo "Corre en docker en este VPS. Tuneles cloudflared. Regenerar con: bash demo-expose.sh"
  echo ""
  echo "- API (puerto 1054): ${API_URL:-NO-DISPONIBLE}"
  echo "- LANDING (widget) (puerto 3020): ${LANDING_URL:-NO-DISPONIBLE}"
  echo "- BACKOFFICE (admin) (puerto 3021): ${ADMIN_URL:-NO-DISPONIBLE}"
} > "$OUT"
echo "  API        => ${API_URL:-NO-DISPONIBLE}"
echo "  LANDING    => ${LANDING_URL:-NO-DISPONIBLE}"
echo "  BACKOFFICE => ${ADMIN_URL:-NO-DISPONIBLE}"

# --- AUTO-CONFIG: admin y widget deben apuntar al API publico (no a localhost) ---
if [ -n "$API_URL" ]; then
  tmp=$(mktemp)
  grep -vE '^(NEXT_PUBLIC_CHATBOT_URL|NEXT_PUBLIC_LANDING_URL|NEXT_PUBLIC_ADMIN_URL)=' .env > "$tmp" 2>/dev/null || true
  printf 'NEXT_PUBLIC_CHATBOT_URL=%s\n' "$API_URL" >> "$tmp"
  printf 'NEXT_PUBLIC_LANDING_URL=%s\n' "$LANDING_URL" >> "$tmp"
  printf 'NEXT_PUBLIC_ADMIN_URL=%s\n' "$ADMIN_URL" >> "$tmp"
  cp "$tmp" .env
  echo "Reconfigurando admin/widget hacia el API publico (dev mode, sin rebuild)..."
  if docker compose up -d admin widget >/dev/null 2>&1; then
    echo "admin/widget recreados OK"
  else
    echo "AVISO: no se pudieron recrear admin/widget (revisar docker)"
  fi
else
  echo "AVISO: no se obtuvo URL del API; admin/widget quedan como estaban"
fi
echo "Escrito en $OUT"
