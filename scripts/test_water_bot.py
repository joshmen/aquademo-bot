#!/usr/bin/env python3
import json
import sys
import urllib.request

BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://127.0.0.1:1054'
QUESTIONS = [
    'Hola, quiero dejar de comprar garrafones, ¿qué me recomiendas?',
    '¿Cuánto cuesta un purificador para casa?',
    'Es para oficina de 12 personas en Culiacán',
    '¿Cuánto tarda la instalación?',
    '¿Cada cuánto se cambian los filtros?',
    '¿Manejan ósmosis inversa?',
    '¿Puedo pagar con transferencia?',
    'Quiero agendar una instalación, mi teléfono es 6671234567',
    '¿Esto incluye facturación CFDI?',
    '¿Eres Handy Suites?',
]


def post_json(path, payload):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(payload).encode(),
        headers={'Content-Type': 'application/json', 'Accept': 'application/json'},
        method='POST',
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def chat(public_id, msg):
    req = urllib.request.Request(
        f'{BASE}/public/conversations/{public_id}/chat',
        data=json.dumps({'message': msg}).encode(),
        headers={'Content-Type': 'application/json', 'Accept': 'text/event-stream'},
        method='POST',
    )
    answer = []
    done = {}
    with urllib.request.urlopen(req, timeout=120) as r:
        for raw in r:
            line = raw.decode('utf-8', errors='replace').strip()
            if not line.startswith('data:'):
                continue
            data = line[5:].strip()
            if not data or data == '[DONE]':
                continue
            try:
                payload = json.loads(data)
            except Exception:
                answer.append(data)
                continue
            if 'delta' in payload:
                answer.append(payload['delta'])
            if payload.get('done'):
                done = payload
    return ''.join(answer).strip(), done


def main():
    conv = post_json('/public/conversations', {'visitorId': 'water-bot-test', 'originPage': 'smoke-test'})
    public_id = conv['publicId']
    bad_terms = ['Handy', 'CFDI', 'ERP', 'cobranza', 'rutas']
    failures = []
    print(f'conversation={public_id}')
    for q in QUESTIONS:
        ans, done = chat(public_id, q)
        lower = ans.lower()
        leaked = [t for t in bad_terms if t.lower() in lower]
        if leaked:
            failures.append((q, leaked, ans))
        print('\nQ:', q)
        print('A:', ans[:800])
        print('handoff=', done.get('handoff'), 'sources=', [s.get('title') for s in done.get('sources', [])][:3])
    if failures:
        print('\nFAILURES:')
        for q, leaked, ans in failures:
            print('-', q, 'leaked=', leaked, 'answer=', ans[:300])
        raise SystemExit(1)
    print('\nSMOKE_OK')

if __name__ == '__main__':
    main()
