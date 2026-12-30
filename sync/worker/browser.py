"""Synthetic browser regressions for origin isolation and invite-gated sync UX.

Run after scripts/assemble.py and scripts/build-web.sh. No external service or
real data is needed. The API here is intercepted; tests.mjs verifies actual D1.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import functools, json, os, secrets, shutil, subprocess, sys, tempfile, threading

ROOT=Path(__file__).resolve().parents[2]
ENDPOINT='https://guida-reliability.invalid.workers.dev'
PASSPHRASE='Synthetic portability test password only'

class Static(SimpleHTTPRequestHandler):
 def __init__(self,*args,directory,**kwargs):
  self.headers_file=Path(directory)/'_headers'
  super().__init__(*args,directory=directory,**kwargs)
 def end_headers(self):
  for line in self.headers_file.read_text().splitlines():
   if line.startswith('  '):
    k,v=line.strip().split(': ',1);self.send_header(k,v)
  super().end_headers()
 def log_message(self,*a):pass

def start(site):
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=site))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 return server,'http://127.0.0.1:%s/'%server.server_port

def hit(page,name):page.locator('[data-act="'+name+'"]').first.click()
def scores(page):return page.evaluate('Object.keys(S.scores).length')
def ready(page,url):page.goto(url);page.wait_for_selector('[data-act="answer:1"]')
def transfer(page):
 hit(page,'settings');hit(page,'coach:backup')
 page.locator('#coach-pass').fill(PASSPHRASE);page.locator('#coach-confirm').fill(PASSPHRASE)
 with page.expect_download() as downloaded:hit(page,'coach:encrypt')
 return downloaded.value

def pair(page,channel,access,invite):
 hit(page,'settings');hit(page,'pilot:open')
 page.locator('#pilot-channel').fill(channel);page.locator('#pilot-key').fill(access);page.locator('#pilot-invite').fill(invite)
 hit(page,'pilot:connect')
 assert 'Check consent' in page.inner_text('#pilot-status')
 page.locator('#pilot-consent').check();hit(page,'pilot:connect')
 page.wait_for_selector('#pilot-pass')

def pass_for(page,action):
 page.locator('#pilot-pass').fill(PASSPHRASE)
 if action=='push':page.locator('#pilot-repeat').fill(PASSPHRASE)
 hit(page,'pilot:'+action)

with tempfile.TemporaryDirectory() as work,sync_playwright() as pw:
 tmp=Path(work);regular=tmp/'regular';pilot=tmp/'web/dist'
 shutil.copytree(ROOT/'web/dist',regular);shutil.copytree(ROOT/'web/dist',pilot)
 (tmp/'scripts').mkdir();shutil.copy2(ROOT/'scripts/configure-sync-preview.py',tmp/'scripts/configure-sync-preview.py')
 configcmd=[sys.executable,str(tmp/'scripts/configure-sync-preview.py'),'--confirm-synthetic-pilot','--endpoint']
 original_manifest=(pilot/'sync-config.js').read_bytes()
 for bad in ['http://synthetic.workers.dev','https://synthetic.workers.dev/path','https://synthetic.workers.dev/?key=fake','https://user@synthetic.workers.dev','https://unrelated.invalid']:
  assert subprocess.run(configcmd+[bad],capture_output=True).returncode!=0
  assert (pilot/'sync-config.js').read_bytes()==original_manifest
 assert subprocess.run(configcmd+[ENDPOINT],capture_output=True).returncode==0
 assert ENDPOINT in (pilot/'sync-config.js').read_text() and ENDPOINT in (pilot/'_headers').read_text() and ENDPOINT in (pilot/'index.html').read_text()
 assert ENDPOINT not in (regular/'sync-config.js').read_text() and ENDPOINT not in (regular/'_headers').read_text()
 # Prevent accidental reconfiguring to a different endpoint.
 assert subprocess.run(configcmd+['https://other.invalid.workers.dev'],capture_output=True).returncode!=0
 a,aurl=start(regular);b,burl=start(pilot)
 engine=os.getenv('GUIDA_BROWSER','chromium')
 browser=getattr(pw,engine).launch(executable_path=(os.getenv('CHROMIUM') or None) if engine=='chromium' else None,headless=True)
 ctx=browser.new_context(viewport={'width':360,'height':820},service_workers='block',accept_downloads=True)
 # Route every HTTPS request to synthetic handler or block; no public service touched.
 channel,access,invite=(secrets.token_hex(n) for n in (16,32,32))
 record={'body':None,'tag':None};calls=[]
 def route(request):
  req=request.request
  if not req.url.startswith(ENDPOINT+'/'):request.abort();return
  hdr={'Access-Control-Allow-Origin':burl.rstrip('/'),'Access-Control-Expose-Headers':'ETag, Retry-After','Access-Control-Allow-Methods':'GET,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,X-Guida-Pilot-Key,Content-Type,If-Match,If-None-Match','Cache-Control':'no-store'}
  if req.method=='OPTIONS':request.fulfill(status=204,headers=hdr);return
  calls.append(req.method)
  assert req.url==ENDPOINT+'/v1/channels/'+channel
  auth=req.headers.get('authorization');secret=req.headers.get('x-guida-pilot-key')
  if auth!='Bearer '+access or secret!=invite:request.fulfill(status=403,headers=hdr);return
  if req.method=='PUT':
   if record['tag'] is None:assert req.headers.get('if-none-match')=='*'
   elif req.headers.get('if-match')!=record['tag']:request.fulfill(status=412,headers=hdr);return
   raw=json.loads(req.post_data);assert raw['format']=='guida-study-encrypted';assert 'scores' not in raw
   record.update(body=req.post_data,tag='"'+secrets.token_hex(32)+'"')
   request.fulfill(status=200,headers={**hdr,'ETag':record['tag']});return
  if req.method=='GET':
   if record['body'] is None:request.fulfill(status=404,headers=hdr);return
   request.fulfill(status=200,headers={**hdr,'ETag':record['tag'],'Content-Type':'application/json'},body=record['body']);return
  if req.method=='DELETE':
   assert req.headers.get('if-match')==record['tag'];record.update(body=None,tag=None);request.fulfill(status=204,headers=hdr);return
  request.fulfill(status=404,headers=hdr)
 ctx.route('https://**/*',route)
 try:
  first=ctx.new_page();ready(first,aurl);hit(first,'answer:1');first.wait_for_selector('#feedback');first.evaluate('studyStore.flush()');assert scores(first)==1
  hit(first,'settings');assert first.locator('[data-act="pilot:open"]').count()==0;hit(first,'close')
  download=transfer(first);assert json.loads(Path(download.path()).read_text())['format']=='guida-study-encrypted'
  second=ctx.new_page();ready(second,burl);assert scores(second)==0 and scores(first)==1
  hit(second,'settings');assert second.locator('[data-act="pilot:open"]').count()==1
  second.locator('#import').set_input_files(download.path());second.wait_for_selector('#coach-pass');second.locator('#coach-pass').fill(PASSPHRASE);hit(second,'coach:decrypt')
  second.wait_for_selector('[data-act="restore"]');assert scores(second)==0 # no automatic overwrite
  hit(second,'restore');second.wait_for_function('()=>Object.keys(S.scores).length===1');second.evaluate('studyStore.flush()')
  assert scores(first)==1 and scores(second)==1 and not calls
  print('PASS two distinct real origins, explicit encrypted migration, source preserved and cloud disabled by default',flush=True)
  pair(second,channel,access,invite);assert not calls
  pass_for(second,'push');second.locator('#pilot-status').filter(has_text='saved').wait_for()
  assert calls==['PUT'];assert record['body'] and PASSPHRASE not in record['body'] and access not in record['body']
  # A conflicting remote update rejects a stale replace; no local changes.
  hit(first,'next');hit(first,'answer:1');first.wait_for_selector('#feedback');first.evaluate('studyStore.flush()');assert scores(first)==2
  record['body']=first.evaluate('passphrase=>GuidaCoach.seal(S,passphrase)',PASSPHRASE)
  record['tag']='"'+secrets.token_hex(32)+'"';second.on('dialog',lambda dialog:dialog.accept())
  pass_for(second,'push');second.locator('#pilot-status').filter(has_text='Conflict').wait_for()
  assert scores(second)==1 and calls==['PUT','PUT']
  # Download needs explicit consent before changing local data.
  pass_for(second,'pull');second.wait_for_selector('#pilot-apply-confirm');assert scores(second)==1
  hit(second,'pilot:apply');second.locator('#pilot-status').filter(has_text='Could not').wait_for();assert scores(second)==1
  second.locator('#pilot-apply-confirm').check();hit(second,'pilot:apply');second.wait_for_selector('#modal',state='hidden');second.evaluate('studyStore.flush()')
  assert scores(second)==2 and calls==['PUT','PUT','GET']
  # Session credentials are not persisted; reconnect and review before deletion.
  second.reload();second.wait_for_selector('#feedback');assert scores(second)==2
  for secret in (access,invite,PASSPHRASE):assert secret not in second.evaluate('JSON.stringify(localStorage)') and secret not in second.evaluate('JSON.stringify(sessionStorage)')
  pair(second,channel,access,invite);pass_for(second,'pull');second.wait_for_selector('#pilot-apply-confirm')
  second.locator('#pilot-pass').fill(PASSPHRASE);second.locator('#pilot-repeat').fill(PASSPHRASE)
  with second.expect_download() as downloaded:hit(second,'pilot:export')
  assert json.loads(Path(downloaded.value.path()).read_text())['format']=='guida-study-encrypted';assert scores(second)==2
  hit(second,'pilot:delete');second.locator('#pilot-status').filter(has_text='Cloud record deleted').wait_for()
  assert record['tag'] is None and scores(second)==2 and calls[-2:]==['GET','DELETE']
  assert first.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and second.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  print('PASS opt-in, no learning/connection traffic, encrypted upload, revision conflict, explicit pull/apply, reload, encrypted local export and reviewed cloud deletion, key non-persistence',flush=True)
 finally:
  ctx.close();browser.close();a.shutdown();b.shutdown()
