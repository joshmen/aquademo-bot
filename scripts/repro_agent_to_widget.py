#!/usr/bin/env python3
import json
import os
import queue
import subprocess
import threading
import time
import urllib.request

API = os.environ.get('CHATBOT_API', 'http://127.0.0.1:1054').rstrip('/')
ADMIN = os.environ.get('ADMIN_URL', 'http://127.0.0.1:3021').rstrip('/')
ADMIN_USER = os.environ.get('ADMIN_USER', 'admin@example.com')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD') or (open('/tmp/chatbot_admin_password.txt').read().strip() if os.path.exists('/tmp/chatbot_admin_password.txt') else 'admin123')


def post_json(url, payload, headers=None):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json', **(headers or {})}, method='POST')
    with urllib.request.urlopen(req, timeout=60) as r:
        if r.status == 204:
            return None
        body = r.read().decode()
        return json.loads(body) if body else None


def get_json(url, headers=None):
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def token():
    return post_json(f'{ADMIN}/api/login', {'email': ADMIN_USER, 'password': ADMIN_PASSWORD})['token']


def conv_db_id(public_id):
    out = subprocess.check_output([
        'sg','docker','-c',
        f"docker exec chatbot_suite_postgres psql -U handy_user -d handy_chat -tAc \"select id from conversations where public_id='{public_id}'\""
    ], text=True).strip()
    return int(out)


def read_stream(public_id, outq, stop_after=8):
    req = urllib.request.Request(f'{API}/public/conversations/{public_id}/stream', headers={'Accept': 'text/event-stream'})
    try:
        with urllib.request.urlopen(req, timeout=stop_after + 5) as r:
            start = time.time()
            for raw in r:
                line = raw.decode(errors='replace').strip()
                if line.startswith('data:'):
                    data = line[5:].strip()
                    if data:
                        outq.put(data)
                if time.time() - start > stop_after:
                    break
    except Exception as e:
        outq.put(f'ERR:{type(e).__name__}:{e}')


def send_agent(conv_id, tok, text):
    post_json(f'{API}/agent/conversations/{conv_id}/messages', {'message': text}, {'Authorization': f'Bearer {tok}'})


def new_conv():
    data = post_json(f'{API}/public/conversations', {'visitorId': f'repro-{int(time.time()*1000)}', 'originPage': 'agent-to-widget-repro'})
    return data['publicId'], conv_db_id(data['publicId'])


def collect(q, seconds=3):
    end = time.time() + seconds
    items = []
    while time.time() < end:
        try:
            items.append(q.get(timeout=0.2))
        except queue.Empty:
            pass
    return items


def main():
    tok = token()

    # Case 1: subscriber online before agent sends.
    public_id, cid = new_conv()
    q = queue.Queue()
    th = threading.Thread(target=read_stream, args=(public_id, q, 8), daemon=True)
    th.start()
    time.sleep(float(os.environ.get('STREAM_WARMUP_SECONDS', '0.8')))
    msg1 = f'ONLINE_MSG_{int(time.time())}'
    send_agent(cid, tok, msg1)
    items1 = collect(q, float(os.environ.get('COLLECT_SECONDS', '3')))
    ok1 = any(msg1 in x for x in items1)
    print('case_online_received=', ok1)
    print('case_online_events=', items1)

    # Case 2: agent sends while no subscriber is connected, then visitor reconnects.
    public_id2, cid2 = new_conv()
    msg2 = f'OFFLINE_MSG_{int(time.time())}'
    send_agent(cid2, tok, msg2)
    q2 = queue.Queue()
    th2 = threading.Thread(target=read_stream, args=(public_id2, q2, 5), daemon=True)
    th2.start()
    items2 = collect(q2, float(os.environ.get('COLLECT_SECONDS', '4')))
    ok2 = any(msg2 in x for x in items2)
    print('case_reconnect_received=', ok2)
    print('case_reconnect_events=', items2)

    # This is the current bug: online works, reconnect/backfill fails.
    if not ok1:
        raise SystemExit('FAIL: agent message did not arrive even with online subscriber')
    if not ok2:
        raise SystemExit('FAIL: agent message is lost when visitor stream reconnects')
    print('REPRO_OK')

if __name__ == '__main__':
    main()
