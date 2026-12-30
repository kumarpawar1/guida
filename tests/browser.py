"""Run against the actual distribution, including project subpath, SW and offline navigation."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import functools,os,shutil,tempfile,threading,zipfile
BASE=Path(__file__).resolve().parents[1]
class Static(SimpleHTTPRequestHandler):
 # WebKit's Playwright offline emulation aborts even cached navigation/file
 # loads. Disconnect the real origin instead, leaving the SW able to operate.
 blocked=False
 def do_GET(self):
  if Static.blocked:
   self.close_connection=True
   return
  super().do_GET()
 def log_message(self,*a):pass
 def end_headers(self):
  for line in (BASE/'web/ui/_headers').read_text().splitlines():
   if line.startswith('  '):
    k,v=line.strip().split(': ',1);self.send_header(k,v)
  super().end_headers()

class CleanURL(Static):
 # Cloudflare Pages' extension-less HTML canonical URL.
 def do_GET(self):
  if not Static.blocked and self.path=='/index.html':
   self.send_response(308);self.send_header('Location','/');self.end_headers();return
  super().do_GET()

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 site=Path(tmp)/'guida'
 shutil.copytree(BASE/'web/dist',site)
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=tmp))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base='http://127.0.0.1:%s/guida/'%server.server_port
 engine=os.getenv('GUIDA_BROWSER','chromium')
 if engine not in {'chromium','webkit'}:raise ValueError('Unsupported browser engine '+engine)
 browser=getattr(pw,engine).launch(executable_path=(os.getenv('CHROMIUM') or None) if engine=='chromium' else None,headless=True)
 for width in [360,1280]:
  mobile={'user_agent':pw.devices['iPhone 13']['user_agent']} if engine=='webkit' and width<500 else {}
  ctx=browser.new_context(viewport={'width':width,'height':820},is_mobile=width<500,has_touch=width<500,reduced_motion='reduce',**mobile)
  p=ctx.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
  p.set_default_timeout(30000)
  try:
   p.goto(base)
   assert "script-src 'self'" in p.locator('meta[http-equiv="Content-Security-Policy"]').get_attribute('content')
   p.wait_for_selector('[data-act="answer:1"]')
   def layout():
    sizes=p.evaluate('[document.documentElement.scrollWidth,innerWidth]')
    if width==360 and sizes[0]>361:
     print(p.url,sizes,p.evaluate('''Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>361&&!e.closest('nav')).slice(0,4).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right,e.textContent.slice(0,32)])'''),flush=True)
     raise ValueError('overflow')
    assert sizes[0]<=sizes[1]+1,(sizes,p.url)
   layout()
   def hit(action):
    # The header is recreated on every render. On a slow desktop runner,
    # returning from a long journey screen can leave the viewport scrolling
    # while image layout settles. Target the actual navigation bar and wait
    # for the real transition rather than forcing a click or dispatching JS.
    if action.startswith('nav:'):
     p.evaluate('window.scrollTo(0,0)')
     target=p.locator('#head nav [data-act="'+action+'"]')
     target.wait_for(state='visible')
     target.click(timeout=30000)
     p.wait_for_function("a=>document.querySelector('#head nav [data-act=\"'+a+'\"]')?.getAttribute('aria-current')==='page'",arg=action)
    else:
     p.locator('[data-act="'+action+'"]').first.click()
   hit("answer:1")
   p.wait_for_selector('#feedback')
   assert p.locator('#feedback [lang=it]').count()>0
   assert p.evaluate("Promise.race([navigator.serviceWorker.ready.then(r=>!!r.active),new Promise(resolve=>setTimeout(()=>resolve(false),30000))])")
   for _ in range(60):
    if p.evaluate("!!navigator.serviceWorker.controller"):break
    p.wait_for_timeout(500)
   assert p.evaluate("!!navigator.serviceWorker.controller")
   p.reload()
   p.wait_for_selector('#feedback')
   assert p.evaluate('!!navigator.serviceWorker.controller')
   assets=p.evaluate("caches.keys().then(async l=>(await (await caches.open(l[0])).keys()).map(q=>q.url))")
   assert len(assets)>35 and all(k.startswith(base) and not k.endswith('zip') for k in assets)
   hit("nav:5")
   p.wait_for_selector('.journey')
   layout()
   hit('journey:lang-1')
   assert 'La mia patente' in p.inner_text('.journey')
   if os.environ.get('GUIDA_SHOTS'):p.screenshot(path=os.environ['GUIDA_SHOTS']+'/'+str(width)+'.png')
   if engine=='webkit':Static.blocked=True
   else:ctx.set_offline(True)
   p.goto(base+'#licence/docs')
   p.reload()
   p.wait_for_selector('.journey')
   layout()
   for section in ['profile','step1','step19','costs','driving','pay','dates','help','services','form']:
    p.goto(base+'#licence/'+section)
    p.wait_for_function("key=>document.querySelector('.journey h1')&&location.hash==='#licence/'+key",arg=section)
    p.wait_for_timeout(80)
    layout()
   hit('nav:1')
   p.wait_for_selector("#app .subnav")
   p.wait_for_function("location.hash===''")
   layout()
   hit('nav:3')
   p.wait_for_function("document.title.startsWith('Mock exam')")
   layout()
   hit('nav:0')
   assert p.locator('#feedback').count()==1
   if engine=='webkit':Static.blocked=False
   else:ctx.set_offline(False)
   assert p.evaluate("navigator.onLine")
   if engine=='webkit' and width<500:
    p.locator('#pwa-install').click()
    assert 'Safari' in p.inner_text('#pwa-note')
   if width==1280:
    worker=site/'sw.js'
    worker.write_text(worker.read_text().replace('const version=prefix+', "const version=prefix+'v2'+"))
    p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)")
    p.wait_for_selector('#pwa-update:visible')
    p.on('dialog',lambda dialog:dialog.accept())
    with p.expect_navigation():p.click('#pwa-update')
    p.wait_for_selector('#feedback')
    assert len(p.evaluate("caches.keys()"))==1
   assert not errors,errors[:5]
   print('PASS '+engine,width,'quiz, feedback, IT, layout, offline reload ('+('server disconnect' if engine=='webkit' else 'network emulation')+'), journeys, study, exams, reconnect',len(assets))
  except Exception:
   print('Failed at',engine,width,p.url,errors[:6],p.inner_text('body')[:250],flush=True)
   raise
  finally:
   Static.blocked=False
   ctx.close()
 # Verify restored IDs, practice-only segregation and genuine exam image selection.
 restored=browser.new_context(viewport={'width':360,'height':820})
 p=restored.new_page();p.goto(base);p.wait_for_selector('[data-act="answer:1"]')
 assert p.evaluate("[all.length, all.filter(n=>bank[n].official).length, subset('community').length]")==[7070,7020,50]
 assert p.evaluate("(()=>{for(const mix of ['topics','random']){S.mix=mix;for(let i=0;i<20;i++){beginExam();if(S.exam.ids.length!==30||new Set(S.exam.ids).size!==30||!S.exam.ids.every(n=>bank[n].official))return false;S.exam=null}}return true})()")
 qid=p.evaluate("all.find(n=>bank[n].official&&bank[n].examImg&&bank[n].img!==bank[n].examImg)")
 assert qid
 p.evaluate("n=>{S.exam=null;S.original=false;newRound('mix',[n]);render()}",qid)
 p.wait_for_function("document.querySelector('.art img')?.naturalWidth>0")
 assert p.evaluate("n=>document.querySelector('.art img').src===plateURL(bank[n].img)",qid)
 p.locator('[data-act="zoom:'+str(qid)+'"]').click()
 p.locator('[data-plate-action="original"]').click()
 p.wait_for_function("n=>document.querySelector('#lightbox img')?.src===figures[bank[n].examImg]&&document.querySelector('#lightbox img').naturalWidth>0",arg=qid)
 p.locator('[data-plate-action="close"]').click()
 p.evaluate("n=>{beginExam();S.exam.ids[0]=n;page=3;render()}",qid)
 p.wait_for_function("n=>document.querySelector('.art img')?.src===figures[bank[n].examImg]&&document.querySelector('.art img').naturalWidth>0",arg=qid)
 p.locator('[data-act="zoom:'+str(qid)+'"]').click()
 assert p.locator('[data-plate-action="study"]').count()==0
 p.wait_for_function("n=>document.querySelector('#lightbox img')?.src===figures[bank[n].examImg]",arg=qid)
 p.locator('[data-plate-action="close"]').click()
 p.evaluate("()=>{S.exam=null;page=0;newRound('community');render()}")
 assert 'Esercizio non ministeriale' in p.inner_text('.question')
 print('PASS restored 7020 official questions, 50 independent exercises, 40 mock papers, official image and zoom')
 p.goto(base+'#licence/profile')
 p.wait_for_selector('#j-place')
 for k,v in {'age':'yes','nation':'it','res':'reg','lic':'none','gear':'manual','medical':'ordinary','support':'no'}.items():p.locator('#j-'+k).select_option(v)
 p.locator('#j-place').fill('TO')
 p.locator('#j-city').fill('Torino')
 p.locator('[data-act="journey:stay"]').click()
 p.goto(base+'#licence/services')
 p.wait_for_selector('.journey .jc')
 assert 'Official directory choice: Torino (TO)' in p.inner_text('.journey')
 assert 'ASST · Municipio 1' not in p.inner_text('.journey')
 assert p.locator('.journey a[href*="ricerca-medici-certificatori"]').count()>0
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
 print('PASS national office label, correct provider filtering, doctor registry and mobile layout')
 restored.close()
 # New coach, scenario and encrypted transfer end-to-end.
 coached=browser.new_context(viewport={'width':360,'height':820})
 p=coached.new_page();p.goto(base);p.wait_for_selector('[data-act="answer:1"]')
 p.locator('[data-act="nav:4"]').first.click()
 assert p.locator('.coach-card').count()==1
 p.locator('[data-act="coach:detail"]').first.click()
 assert 'not a validated pass prediction' in p.inner_text('#modal')
 p.locator('[data-act="coach:plan"]').last.click()
 assert p.evaluate("S.round.ids.every(n=>bank[n].official)&&S.mode===3")
 p.locator('[data-act="nav:1"]').first.click()
 p.locator('[data-act="learnTab:5"]').click()
 p.locator('[data-act="coach:scenes"]').click()
 p.locator('[data-act="scene:0"]').click()
 p.locator('[data-act="sceneAnswer:0-1"]').click()
 assert 'Correct' in p.inner_text('#modal')
 assert p.evaluate("S.scenes.junction.correct===1&&S.history.length===0")
 p.locator('[data-act="close"]').click()
 p.locator('[data-act="settings"]').first.click()
 p.locator('[data-act="coach:backup"]').click()
 p.locator('#coach-pass').fill('Synthetic test passphrase')
 p.locator('#coach-confirm').fill('Synthetic test passphrase')
 with p.expect_download() as downloaded:p.locator('[data-act="coach:encrypt"]').click()
 download=downloaded.value
 assert 'guida-study-encrypted' in Path(download.path()).read_text()
 p.locator('[data-act="settings"]').first.click()
 p.locator('#import').set_input_files(download.path())
 p.wait_for_selector('#coach-pass')
 p.locator('#coach-pass').fill('Synthetic test passphrase')
 p.locator('[data-act="coach:decrypt"]').click()
 p.wait_for_selector('[data-act="restore"]')
 p.locator('[data-act="restore"]').click()
 assert p.evaluate("S.scenes.junction.correct===1")
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
 print('PASS coach, seven scenario catalogue, isolated scoring and encrypted browser export/import')
 coached.close()
 # Regression: stale browser tabs cannot silently erase new scores.
 tabs=browser.new_context(viewport={'width':360,'height':820},service_workers='block')
 a=tabs.new_page();a.goto(base);a.wait_for_selector('[data-act="answer:1"]')
 a.evaluate("studyStore.flush()")
 b=tabs.new_page();b.goto(base);b.wait_for_selector('[data-act="answer:1"]')
 b.evaluate("studyStore.flush()")
 # Single-character shortcuts must be focused on answer controls.
 a.locator('[data-act="nav:0"]').first.focus()
 a.keyboard.press('v')
 assert a.locator('#feedback').count()==0
 a.locator('[data-act="answer:1"]').focus()
 a.keyboard.press('v')
 a.wait_for_selector('#feedback')
 a.evaluate("studyStore.flush()")
 b.wait_for_selector('#study-storage-notice [role="alert"]')
 assert 'will not overwrite' in b.inner_text('#study-storage-notice')
 stored=a.evaluate("localStorage.getItem(STORE)")
 b.locator('[data-act="nav:4"]').first.click()
 b.evaluate("studyStore.flush()")
 assert b.evaluate("localStorage.getItem(STORE)")==stored
 assert a.evaluate("Object.keys(JSON.parse(localStorage.getItem(STORE)).scores).length")>=1
 tabs.close()
 # CSP recovery must work even when a course data fetch fails.
 retry=browser.new_context(service_workers='block')
 p=retry.new_page()
 pattern='**/data/bank.json'
 p.route(pattern,lambda r:r.abort())
 p.goto(base);p.wait_for_selector('#startup-retry')
 p.unroute(pattern)
 with p.expect_navigation():p.locator('#startup-retry').click()
 p.wait_for_selector('[data-act="answer:1"]')
 retry.close()
 print('PASS stale-tab protection, scoped shortcuts and CSP-safe startup recovery')
 # Test the actual downloaded file with networking disabled from first launch.
 with zipfile.ZipFile(site/'Guida.zip') as archive:
  standalone=Path(tmp)/'Guida.html'
  standalone.write_bytes(archive.read('Guida.html'))
 isolated=browser.new_context(viewport={'width':360,'height':820},offline=engine=='chromium')
 # WebKit rejects file navigation in its simulated offline mode. Block
 # any HTTP(S) request and require that the single file requests none.
 attempted=[]
 if engine=='webkit':
  def deny(route):
   attempted.append(route.request.url);route.abort()
  isolated.route('http://**/*',deny)
  isolated.route('https://**/*',deny)
 offline=isolated.new_page()
 offline.set_default_timeout(15000)
 failures=[]
 offline.on('pageerror',lambda e:failures.append(str(e)))
 offline.goto(standalone.as_uri())
 offline.locator('[data-act="answer:1"]').first.click()
 offline.wait_for_selector('#feedback [lang=it]')
 offline.locator('[data-act="nav:5"]').first.click()
 offline.wait_for_selector('.journey .jnode')
 assert offline.locator('.journey .jnode').count()==19
 assert not failures,failures
 assert not attempted,attempted
 print('PASS standalone Guida.html, offline first launch, bilingual feedback and 19 steps')
 isolated.close()
 # Cloudflare's root /index.html redirect used to break SW installation with
 # redirect:error. Test a new root origin without changing the existing GH
 # Pages subpath test, including a real service worker-controlled offline reload.
 clean=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(CleanURL,directory=site))
 threading.Thread(target=clean.serve_forever,daemon=True).start()
 origin='http://127.0.0.1:%s/'%clean.server_port
 ctx=browser.new_context(viewport={'width':360,'height':820})
 try:
  assert ctx.request.get(origin+'index.html',max_redirects=0).status==308
  p=ctx.new_page();p.goto(origin);p.wait_for_selector('[data-act="answer:1"]')
  p.wait_for_function('() => navigator.serviceWorker.controller !== null',timeout=45000)
  assert p.evaluate("caches.match(new URL('index.html',location.href)).then(r=>!!r)")
  p.locator('[data-act="answer:1"]').first.click();p.wait_for_selector('#feedback')
  p.evaluate('studyStore.flush()')
  if engine=='webkit':Static.blocked=True
  else:ctx.set_offline(True)
  p.reload();p.wait_for_selector('#feedback')
  print('PASS canonical HTML redirect root, scoped caching and offline progress reload')
 finally:
  Static.blocked=False;ctx.close();clean.shutdown()
 browser.close()
 server.shutdown()
