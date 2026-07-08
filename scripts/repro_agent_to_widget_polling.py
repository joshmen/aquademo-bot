#!/usr/bin/env python3
import json
import os
import subprocess
import time
import urllib.parse
import urllib.request

API = os.environ.get('CHATBOT_API', 'http://127.0.0.1:1054').rstrip('/')
ADMIN = os.environ.get('ADMIN_URL', 'http://127.0.0.1:3021').rstrip('/')
ADMIN_USER = os.environ.get('ADMIN_USER', 'admin@example.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD') or (open('/tmp/chatbot_admin_password.txt').read().strip() if os.path.exists('/tmp/chatbot_admin_password.txt') else 'admin123')


def request_json(method, url, payload=None, headers=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json', **(headers or {})}, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        body = r.read().decode()
        return json.loads(body) if body else None


def conv_db_id(public_id):
    out = subprocess.check_output([
        'sg','docker','-c',
        f"docker exec chatbot_suite_postgres psql -U handy_user -d handy_chat -tAc \"select id from conversations where public_id='{public_id}'\""
    ], text=True).strip()
    return int(out)


def main():
    token = request_json('POST', f'{ADMIN}/api/login', {'email': ADMIN_USER, 'password': ADMIN_PASSWORD})['token']
    conv = request_json('POST', f'{API}/public/conversations', {'visitorId': f'poll-repro-{int(time.time()*1000)}', 'originPage': 'poll-repro'})
    public_id = conv['publicId']
    cid = conv_db_id(public_id)
    msg = f'POLL_MSG_{int(time.time())}'
    request_json('POST', f'{API}/agent/conversations/{cid}/messages', {'message': msg}, {'Authorization': f'Bearer {token}'})
    url = f'{API}/public/conversations/{urllib.parse.quote(public_id)}/messages'
    data = request_json('GET', url)
    messages = data.get('messages', [])
    ok = any(m.get('text') == msg and m.get('type') == 'agent_message' and m.get('messageId') for m in messages)
    print('public_id=', public_id)
    print('poll_received=', ok)
    print('messages=', messages[-5:])
    if not ok:
        raise SystemExit('FAIL: polling fallback did not return agent message')
    print('POLL_REPRO_OK')

if __name__ == '__main__':
    main()
