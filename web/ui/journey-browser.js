/* Guida · browser-only adapters. SPDX-License-Identifier: AGPL-3.0-or-later */
'use strict';
const LicenceBrowser=(()=>{
 const dbName='guida.licence.v1',store='journey',slot='record';
 let key,revision='',db,tasks=Promise.resolve(),pending=0,mode='visit',language=0;
 const text=(en,it)=>language?it:en;
 const label=()=>({
  saved:text('Saved in this browser','Salvato nel browser'),
  saving:text('Saving…','Salvataggio…'),
  visit:text('This visit only','Solo per questa visita'),
  blocked:text('Storage unavailable. Changes last for this visit only.','Archivio non disponibile. Modifiche valide solo per questa visita.'),
  locked:text('Cannot read the saved plan. Reload before making changes.','Impossibile leggere il percorso salvato. Ricarica prima di modificare.'),
  conflict:text('Another tab changed this plan. Reload to see it. Your latest changes here are unsaved.','Percorso modificato in un’altra scheda. Ricarica per vederlo. Ultime modifiche qui non salvate.'),
  failed:text('Save failed. Recent changes are in memory only.','Salvataggio non riuscito. Ultime modifiche solo in memoria.')
 })[mode];
 function notify(){
  const span=document.getElementById('j-save-status');
  if(span){span.textContent=label();span.dataset.mode=mode}
  const action=document.getElementById('j-remember');
  if(action)action.hidden=mode!=='visit';
 }
 const setMode=m=>{mode=m;notify()};
 function status(lang){language=lang;return {mode,label:label()}}
 function open(){
  return new Promise((ok,fail)=>{
   const rq=indexedDB.open(dbName,1);
   rq.onupgradeneeded=()=>rq.result.createObjectStore(store);
   rq.onsuccess=()=>{db=rq.result;db.onversionchange=()=>{db.close();setMode('conflict')};ok(db)};
   rq.onerror=rq.onblocked=()=>fail(Error('database'))
  })
 }
 function read(){return new Promise((ok,fail)=>{
  const tx=db.transaction(store),rq=tx.objectStore(store).get(slot);
  rq.onsuccess=()=>ok(rq.result);rq.onerror=()=>fail(Error('read'));
 })}
 function commit(next,force=false){return new Promise((ok,fail)=>{
  const tx=db.transaction(store,'readwrite'),st=tx.objectStore(store),rq=st.get(slot);
  let stale=false;
  rq.onsuccess=()=>{
   if(!force&&(rq.result?.revision||'')!==revision){stale=true;tx.abort();return}
   if(next)st.put(next,slot);else st.delete(slot)
  };
  tx.oncomplete=()=>{revision=next?.revision||'';ok()};
  tx.onabort=()=>fail(Error(stale?'conflict':'write'))
 })}
 async function load(){
  if(!globalThis.crypto?.subtle||!globalThis.indexedDB){setMode('blocked');return ''}
  try{await open()}catch{setMode('blocked');return ''}
  try{
   const r=await read();if(!r)return '';
   if(r.key?.extractable!==false||!r.revision)throw Error('key');
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv},r.key,r.data);
   key=r.key;revision=r.revision;setMode('saved');return new TextDecoder().decode(bytes)
  }catch{setMode('locked');return null}
 }
 const canRemember=()=>mode==='visit';
 const active=()=>mode==='saved'||mode==='saving';
 function save(data,optIn=false){
  if(!(active()||(optIn&&canRemember())))return tasks;
  ++pending;setMode('saving');
  tasks=tasks.then(async()=>{
   if(mode!=='saving')return;
   key??=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=new TextEncoder().encode(data);
   const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);
   await commit({key,iv,data:sealed,revision:Array.from(iv).join('-')})
  }).catch(err=>setMode(err.message==='conflict'?'conflict':'failed')).finally(()=>{
   if(--pending===0&&mode==='saving')setMode('saved')
  });
  return tasks
 }
 async function erase(){
  await tasks;
  try{
   if(mode==='conflict')return false;
   if(mode==='blocked'){key=null;revision='';return true}
   if(db&&mode!=='visit')await commit(null,mode==='locked');
   key=null;revision='';setMode('visit');return true
  }catch(e){setMode(e.message==='conflict'?'conflict':'failed');return false}
 }
 function checkElsewhere(){
  if(db&&!pending&&active())read().then(v=>{if(!pending&&active()&&v?.revision!==revision)setMode('conflict')}).catch(()=>setMode('failed'))
 }
 function download(content,mime,name){
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:mime}));
  link.download=name;link.href=url;link.rel='noopener';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 function from64(value){const str=atob(value),out=new Uint8Array(str.length);for(let i=0;i<out.length;i++)out[i]=str.charCodeAt(i);return out}
 function savePdf(value,form){
  if(!value.startsWith('JVBER'))throw Error('pdf');
  download(from64(value),'application/pdf',(form?'TT2112-':'Guida-kit-')+LicenceFlow.today()+'.pdf')
 }
 function calendar(days){
  const clean=[...new Set(days)].filter(LicenceFlow.valid).sort();
  if(!clean.length)throw Error('date');
  const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),plain=s=>s.replaceAll('-','');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Guida//Patente B 4//EN','CALSCALE:GREGORIAN',
   ...clean.flatMap(d=>['BEGIN:VEVENT','UID:guida-'+plain(d)+'@guida.invalid','DTSTAMP:'+stamp,
   'DTSTART;VALUE=DATE:'+plain(d),'DTEND;VALUE=DATE:'+plain(LicenceFlow.add(d,0,1)),
   'SUMMARY:Guida · Patente B','CLASS:PRIVATE','TRANSP:TRANSPARENT','BEGIN:VALARM','TRIGGER:-P1D',
   'ACTION:DISPLAY','DESCRIPTION:Guida · Patente B','END:VALARM','END:VEVENT']),
   'END:VCALENDAR',''].join('\r\n')
 }
 function remind(days){
  download(calendar(days),'text/calendar;charset=utf-8','Guida-'+(days.length===1?days[0]:'Patente-B')+'.ics');
  toast(text('Open the .ics file in your calendar and confirm the alert.','Apri il file .ics nel calendario e conferma l’avviso.'))
 }
 function readRules(use){
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
  input.onchange=async()=>{
   try{const file=input.files[0];if(!file)return;if(file.size>450000)throw Error();
    const raw=await file.text();if(page===5&&!S.exam)use(raw)
   }catch{toast(text('Choose a Guida JSON file under 450 KB.','Scegli un file JSON Guida sotto 450 KB.'))}
  };
  input.click()
 }
 function route(){
  const m=location.hash.match(/^#licence(?:\/(docs|profile|pay|costs|services|driving|dates|help|form|revision|info|step(?:[1-9]|1\d)))?$/);
  return m?m[1]||'home':''
 }
 function setRoute(k,replace=false){
  const hash=k?'#licence'+(k==='home'?'':'/'+k):'';
  if(hash===location.hash||(!k&&!route()))return;
  try{history[replace?'replaceState':'pushState'](null,'',location.pathname+location.search+hash)}catch{}
 }
 function listen(){
  window.addEventListener('beforeunload',event=>{
   if(pending){event.preventDefault();event.returnValue=true}
  });
  window.addEventListener('pageshow',checkElsewhere);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkElsewhere()});
  window.addEventListener('pagehide',()=>{
   // Clear identity fields before the browser can retain the page in its back/forward cache.
   document.querySelectorAll('.journey [id^="j-f-"],.journey #j-accept').forEach(e=>{e.value='';e.checked=false})
  });
  window.addEventListener('hashchange',()=>{
   if(!S||S.exam||GuidaSyncPilot.applying())return;
   const dest=route();if(dest){training=false;deckSession=null;closeModal();closeVideo(false);dismissPlate();Journey.open(dest)}
   else if(page===5)go(0)
  })
 }
 return {load,save,erase,status,canRemember,active,savePdf,calendar,remind,readRules,from64,route,setRoute,listen,flush:()=>tasks}
})();

