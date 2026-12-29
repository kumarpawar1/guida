/* Guida Community · AGPL-3.0-or-later. All course content stays usable without a login. */
(()=>{
 if(typeof navigator==='undefined'||window.OFFLINE||!('serviceWorker' in navigator)||!window.isSecureContext)return;
 let installer,reg,refresh=false;
 const get=id=>document.getElementById('pwa-'+id);
 const note=document.createElement('aside');
 note.id='pwa-state';note.setAttribute('aria-live','polite');
 note.innerHTML='<span id="pwa-note"></span><button type="button" id="pwa-install" hidden>Install · Installa</button><button type="button" id="pwa-update" hidden>Update · Aggiorna</button>';
 document.querySelector('#foot').after(note);
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const apple=/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 const paint=()=>{
  const ready=!!reg?.active;
  get('note').textContent=!navigator.onLine?
   (ready?'Offline · Saved lessons available / Lezioni salvate disponibili':'Offline · Reconnect to save lessons / Riconnettiti per salvare le lezioni'):
   reg?.waiting?'New version ready · Nuova versione pronta':
   ready?'Ready offline · Disponibile offline':'Preparing offline access · Preparazione offline';
  get('install').hidden=standalone()||(!installer&&!apple);
  get('update').hidden=!reg?.waiting;
  note.classList.toggle('attention',!!reg?.waiting||!navigator.onLine);
 };
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;paint()});
 window.addEventListener('appinstalled',()=>{installer=null;paint()});
 get('install').onclick=async()=>{
  if(installer){const prompt=installer;installer=null;await prompt.prompt();await prompt.userChoice;paint()}
  else if(apple)get('note').textContent='Safari → Share → Add to Home Screen · Condividi → Aggiungi alla schermata Home'
 };
 get('update').onclick=async()=>{
  if(!reg?.waiting)return;
  if(typeof S!=='undefined'&&S?.exam){get('note').textContent='Finish your exam first · Termina prima la simulazione';return}
  if(!confirm('Reload now? Save or finish open forms first. / Ricaricare ora? Prima termina i moduli aperti.'))return;
  if(typeof studyStore!=='undefined'&&studyStore){await studyStore.flush();if(studyStore.status()!=='ready'){get('note').textContent='Export unsaved progress before updating · Esporta i progressi non salvati prima di aggiornare';return}}
  if(typeof LicenceBrowser!=='undefined')await LicenceBrowser.flush();
  refresh=true;reg.waiting.postMessage('APPLY');
 };
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refresh)location.reload();else paint()});
 addEventListener('offline',paint);
 addEventListener('online',()=>{paint();reg?.update().catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){paint();if(navigator.onLine)reg?.update().catch(()=>{})}});
 paint();
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{
  reg=r;paint();
  r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>setTimeout(paint,50))});
  navigator.serviceWorker.ready.then(paint);
 }).catch(()=>{get('note').textContent='Offline setup unavailable. Download the ZIP. / Scarica il file ZIP per lo studio offline.'});
})();
