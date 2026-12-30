# SPDX-License-Identifier: AGPL-3.0-or-later
"""Read-only smoke test of the immutable reviewed Cloudflare staging PWA.
Never needs a cloud credential; all learning data is synthetic and ephemeral.
"""
import json, os
from playwright.sync_api import sync_playwright
url='https://bd346a56.guida-migration-preview.pages.dev/'
with sync_playwright() as pw:
    options={'headless':True}
    if os.getenv('CHROMIUM'): options['executable_path']=os.environ['CHROMIUM']
    browser=pw.chromium.launch(**options)
    results=[]
    for width in [360,1280]:
        ctx=browser.new_context(viewport={'width':width,'height':820},is_mobile=width<500,has_touch=width<500,reduced_motion='reduce')
        page=ctx.new_page(); errors=[]; request_urls=[]
        page.on('pageerror',lambda e: errors.append(str(e))); ctx.on('request',lambda r:request_urls.append(r.url));page.set_default_timeout(45000)
        response=page.goto(url,wait_until='domcontentloaded',timeout=45000)
        assert response.status==200
        page.wait_for_selector('[data-act="answer:1"]')
        bank=page.evaluate("[all.length, all.filter(n=>bank[n].official).length, subset('community').length]"); assert bank==[7070,7020,50],bank
        page.locator('[data-act="answer:1"]').first.click(); page.wait_for_selector('#feedback')
        assert page.locator('#feedback [lang=it]').count()>0
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert page.evaluate("Promise.race([navigator.serviceWorker.ready.then(r=>!!r.active),new Promise(resolve=>setTimeout(()=>resolve(false),45000))])")
        page.wait_for_function('()=>!!navigator.serviceWorker.controller',timeout=45000)
        page.reload();page.wait_for_selector('#feedback');assert page.evaluate('!!navigator.serviceWorker.controller')
        caches=page.evaluate('caches.keys().then(async l=>(await (await caches.open(l[0])).keys()).map(q=>q.url))');assert len(caches)>35 and all(k.startswith(url) and not k.endswith('zip') for k in caches)
        ctx.set_offline(True);page.wait_for_function('()=>!navigator.onLine');page.goto(url+'#licence/docs');page.reload();page.wait_for_selector('.journey');page.locator('[data-act="journey:lang-1"]').first.click();assert 'La mia patente' in page.inner_text('.journey');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.evaluate('window.scrollTo(0,0)');page.locator('#head nav [data-act="nav:0"]').click();page.wait_for_function("()=>document.querySelector('#head nav [data-act=\"nav:0\"]')?.getAttribute('aria-current')==='page'");page.wait_for_selector('#feedback');assert page.evaluate('!!navigator.serviceWorker.controller');assert not errors,errors[:5]
        ctx.set_offline(False)
        remote=[u for u in request_urls if '.workers.dev' in u]; assert not remote,remote
        result={'width':width,'bank':bank,'cache_entries':len(caches),'offline_reload':True,'bilingual':True,'progress_preserved':True,'cloud_api_calls':len(remote),'page_errors':len(errors)}
        results.append(result); print(json.dumps(result),flush=True);ctx.close()
    browser.close(); print('LIVE_PREVIEW_RESULTS='+json.dumps(results),flush=True)
