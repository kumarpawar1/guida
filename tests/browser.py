"""Run against the actual distribution, including project subpath, SW and offline navigation."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import functools,os,shutil,tempfile,threading,zipfile
BASE=Path(__file__).resolve().parents[1]
class Static(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):
  for line in (BASE/'web/ui/_headers').read_text().splitlines():
   if line.startswith('  '):
    k,v=line.strip().split(': ',1);self.send_header(k,v)
  super().end_headers()

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 site=Path(tmp)/'guida'
 shutil.copytree(BASE/'web/dist',site)
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=tmp))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base='http://127.0.0.1:%s/guida/'%server.server_port
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,headless=True)
 for width in [360,1280]:
  ctx=browser.new_context(viewport={'width':width,'height':820},is_mobile=width<500,has_touch=width<500)
  p=ctx.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
  p.set_default_timeout(12000)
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
   def hit(action):p.locator('[data-act="'+action+'"]').first.click()
   hit("answer:1")
   p.wait_for_selector('#feedback')
   assert p.locator('#feedback [lang=it]').count()>0
   assert p.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)")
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
   ctx.set_offline(True)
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
   p.wait_for_function("document.querySelector('#app').innerText.length>120")
   layout()
   hit('nav:3')
   layout()
   hit('nav:0')
   assert p.locator('#feedback').count()==1
   ctx.set_offline(False)
   assert p.evaluate("navigator.onLine")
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
   print('PASS Chromium',width,'quiz, feedback, IT, layout, offline reload, journeys, study, exams, reconnect',len(assets))
  except Exception:
   print('Failed at',p.url,errors[:6],p.inner_text('body')[:250])
   raise
  finally:ctx.close()
 # Test the actual downloaded file with networking disabled from first launch.
 with zipfile.ZipFile(site/'Guida.zip') as archive:
  standalone=Path(tmp)/'Guida.html'
  standalone.write_bytes(archive.read('Guida.html'))
 isolated=browser.new_context(viewport={'width':360,'height':820},offline=True)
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
 print('PASS standalone Guida.html, offline first launch, bilingual feedback and 19 steps')
 isolated.close()
 browser.close()
 server.shutdown()
