#!/usr/bin/env bash
# Lee la key de /tmp/ok.txt, la pone en el .env del demo y reinicia la API. No imprime la key.
cd /home/hermes/work/chatbot-suite || exit 1
K=$(tr -d '\r\n' < /tmp/ok.txt 2>/dev/null)
if [ -z "$K" ]; then echo "ERROR: /tmp/ok.txt vacio"; exit 1; fi
grep -v '^OPENAI_API_KEY=' .env > /tmp/e.$$
printf 'OPENAI_API_KEY=%s\n' "$K" >> /tmp/e.$$
cp /tmp/e.$$ .env
rm -f /tmp/e.$$ /tmp/ok.txt
echo "key seteada (${#K} chars). Reiniciando API..."
docker compose up -d api >/dev/null 2>&1
sleep 7
NK=$(docker exec chatbot_suite_api printenv OPENAI_API_KEY 2>/dev/null)
echo "key efectiva en API: ${#NK} chars"
echo -n "OpenAI /models status (200 = valida): "
curl -s -o /dev/null -w '%{http_code}\n' --max-time 15 https://api.openai.com/v1/models -H "Authorization: Bearer $NK"
