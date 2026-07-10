#!/usr/bin/env bash
# Levanta los tuneles del demo AquaDemo (cloudflared) y escribe las URLs en DEMO_URLS.md
# El demo corre en docker en este VPS: API=1054, LANDING(widget)=3020, BACKOFFICE(admin)=3021
export PATH="/usr/local/bin:$HOME/.local/bin:$HOME/.hermes/node/bin:$PATH"
pkill -f 'cloudflared tunnel --url' 2>/dev/null
pkill -f 'ngrok http' 2>/dev/null
sleep 2
for port in 1054 3020 3021; do
  nohup cloudflared tunnel --url "http://localhost:$port" > "/tmp/cf-$port.log" 2>&1 &
done
sleep 14
OUT="$HOME/work/chatbot-suite/DEMO_URLS.md"
{
  echo "# Demo AquaDemo - URLs publicas"
  echo ""
  echo "Corre en docker en este VPS. Tuneles cloudflared. Regenerar con: bash demo-expose.sh"
  echo ""
} > "$OUT"
for port in 1054 3020 3021; do
  case $port in 1054) name="API";; 3020) name="LANDING (widget)";; 3021) name="BACKOFFICE (admin)";; esac
  url=$(grep -oE 'https://[a-z0-9-]+[.]trycloudflare[.]com' "/tmp/cf-$port.log" | head -1)
  echo "- $name (puerto $port): ${url:-NO-DISPONIBLE}" >> "$OUT"
  echo "  $name => ${url:-NO-DISPONIBLE}"
done
echo "Escrito en $OUT"