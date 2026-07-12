#!/usr/bin/env bash
# Servicio persistente de tuneles AquaDemo. systemd lo reinicia si muere (Restart=always).
# Al arrancar: levanta 3 tuneles cloudflared, captura URLs, escribe DEMO_URLS.md,
# reconfigura admin/widget (NEXT_PUBLIC) y los recrea. Luego monitorea; si un tunel
# muere, sale con error para que systemd reinicie todo limpio.
export PATH="/usr/local/bin:$HOME/.local/bin:$HOME/.hermes/node/bin:$PATH"
DIR="$HOME/work/chatbot-suite"
cd "$DIR" || exit 1

pkill -f 'cloudflared tunnel --url' 2>/dev/null
sleep 2
for port in 1054 3020 3021; do
  nohup cloudflared tunnel --url "http://localhost:$port" > "/tmp/cf-$port.log" 2>&1 &
done
sleep 16

API_URL=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' /tmp/cf-1054.log | head -1)
LANDING_URL=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' /tmp/cf-3020.log | head -1)
ADMIN_URL=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' /tmp/cf-3021.log | head -1)

{
  echo "# Demo AquaDemo - URLs publicas (servicio auto-restart)"
  echo ""
  echo "- API (puerto 1054): ${API_URL:-NO-DISPONIBLE}"
  echo "- LANDING (widget) (puerto 3020): ${LANDING_URL:-NO-DISPONIBLE}"
  echo "- BACKOFFICE (admin) (puerto 3021): ${ADMIN_URL:-NO-DISPONIBLE}"
} > "$DIR/DEMO_URLS.md"

if [ -n "$API_URL" ]; then
  tmp=$(mktemp)
  grep -vE '^(NEXT_PUBLIC_CHATBOT_URL|NEXT_PUBLIC_LANDING_URL|NEXT_PUBLIC_ADMIN_URL)=' .env > "$tmp" 2>/dev/null || true
  printf 'NEXT_PUBLIC_CHATBOT_URL=%s\n' "$API_URL" >> "$tmp"
  printf 'NEXT_PUBLIC_LANDING_URL=%s\n' "$LANDING_URL" >> "$tmp"
  printf 'NEXT_PUBLIC_ADMIN_URL=%s\n' "$ADMIN_URL" >> "$tmp"
  cp "$tmp" .env
  docker compose up -d admin widget >/dev/null 2>&1
fi

# Monitor: si algun tunel muere, salir para que systemd reinicie limpio.
while true; do
  sleep 30
  for port in 1054 3020 3021; do
    if ! pgrep -f "cloudflared tunnel --url http://localhost:$port" >/dev/null; then
      echo "tunel del puerto $port murio; saliendo para reinicio" >&2
      pkill -f 'cloudflared tunnel --url' 2>/dev/null
      exit 1
    fi
  done
done
