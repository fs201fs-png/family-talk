import json, subprocess, sys, os

TOKEN = os.environ.get('CF_TOKEN') or open('/workspace/work/family-push/.cf_token').read().strip()
ACCT = '9e5ae2b381e8a55ddbd2661588091fa8'
BASE = f'https://api.cloudflare.com/client/v4/accounts/{ACCT}'

def curl(method, url, data=None, files=None):
    cmd = ['curl','-s','-X',method,url,'-H',f'Authorization: Bearer {TOKEN}']
    if data is not None:
        cmd += ['-H','Content-Type: application/json','--data-binary',json.dumps(data)]
    if files:
        for k,v in files:
            cmd += ['-F', v]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except Exception:
        return {'raw': out}

mode = sys.argv[1]

if mode == 'kv':
    r = curl('POST', f'{BASE}/storage/kv/namespaces', {'title':'family-talk-push'})
    print(json.dumps(r, ensure_ascii=False, indent=1))
    if r.get('success'):
        open('/workspace/work/family-push/kv_id.txt','w').write(r['result']['id'])

elif mode == 'deploy':
    kv = open('/workspace/work/family-push/kv_id.txt').read().strip()
    vapid = json.load(open('/workspace/work/family-push/vapid.json'))
    meta = {
        'main_module':'worker.js',
        'compatibility_date':'2026-11-22',
        'bindings':[
            {'type':'kv_namespace','name':'PUSH_KV','namespace_id':kv},
            {'type':'plain_text','name':'VAPID_PUBLIC','text':vapid['public']},
            {'type':'plain_text','name':'VAPID_SUBJECT','text':'mailto:201fs@naver.com'}
        ]
    }
    cmd = ['curl','-s','-X','PUT',f'{BASE}/workers/scripts/family-talk-push',
           '-H',f'Authorization: Bearer {TOKEN}',
           '-F',f'metadata={json.dumps(meta)};type=application/json',
           '-F','worker.js=@/workspace/work/family-push/worker.js;type=application/javascript+module']
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    print(out[:800])
    r = curl('PUT', f'{BASE}/workers/scripts/family-talk-push/secrets',
             {'name':'VAPID_PRIVATE','text':vapid['private'],'type':'secret_text'})
    print('secret:', json.dumps(r)[:300])
    r2 = curl('POST', f'{BASE}/workers/scripts/family-talk-push/subdomain', {'enabled':True, 'previews_enabled':False})
    print('subdomain:', json.dumps(r2)[:300])
