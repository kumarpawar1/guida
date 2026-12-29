// Guida Web 4.0 · Node 22+ · SPDX-License-Identifier: AGPL-3.0-or-later
// Runs offline against the packaged HTML, with a minimal DOM and an in-memory IndexedDB fixture.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const html=execFileSync('python3',['-c','import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile("dist/Guida.zip").read("Guida.html"))'],{maxBuffer:48000000,encoding:'utf8'});
assert(!html.includes('<script src=')&&!html.includes('rel="stylesheet"'));
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1].replace(/\nlaunch\(\);\s*$/,''));
const edition=JSON.parse(fs.readFileSync('dist/data/edition.json','utf8'));
const expected=fs.existsSync('dist/data/TT2112.pdf')?fs.readFileSync('dist/data/TT2112.pdf'):null;
const cache=new Map(),normal=new Map();
const indexedDB={open(){
 const req={};queueMicrotask(()=>{
  req.result={transaction(){
   let aborted=false;
   const tx={abort(){aborted=true;tx.onabort?.()},objectStore(){return {
    get(k){const get={};queueMicrotask(()=>{get.result=structuredClone(cache.get(k));get.onsuccess?.();if(!aborted)tx.oncomplete?.()});return get},
    put(d,k){cache.set(k,structuredClone(d))},delete(k){cache.delete(k)}
   }}};
   return tx
  }};req.onsuccess()
 });return req
}};
const nodes=new Map();
function make(hasStore=true){
 nodes.clear();
 const el=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',value:'',checked:false,open:false,dataset:{},classList:{add(){},remove(){},toggle(){}},focus(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(k)};
 const document={querySelector:q=>el(q),getElementById:id=>el('#'+id),querySelectorAll:()=>[],addEventListener(){},documentElement:el('html')};
 const box={document,window:{addEventListener(){},scrollTo(){},scrollY:0},console,assert,crypto:globalThis.crypto,TextEncoder,TextDecoder,atob,btoa,URL,Blob,location:{hash:'#licence',pathname:'/',search:''},history:{pushState(){},replaceState(){}},indexedDB:hasStore?indexedDB:null,localStorage:{getItem:k=>normal.get(k),setItem:(k,v)=>normal.set(k,v)},setTimeout,clearTimeout,setInterval:()=>0};
 vm.createContext(box);
 for(const body of code)vm.runInContext(body,box);
 return {el,run:expr=>vm.runInContext(expr,box)}
}
(async()=>{
 let a=make();await a.run('launch()');
 assert(a.el('#app').innerHTML.includes('Plan your path to B'));
 assert.equal(a.run('all.length'),edition.officialQuestions+edition.additionalPractice);
 assert.equal(a.run('words.length'),6214);
 if(expected)assert.deepEqual(Buffer.from(a.run('window.OFFLINE.tt2112'),'base64'),expected);else assert.equal(a.run('window.OFFLINE.tt2112'),undefined);
 assert.equal(a.run('window.OFFLINE.journey.steps.length'),19);
 assert.equal(a.run('LicenceBrowser.status(0).mode'),'visit');
 const act=arg=>a.run('Journey.handle('+JSON.stringify(arg)+')');
 act('to-profile');
 for(const [k,v] of Object.entries({age:'yes',nation:'other',res:'reg',stay:'long',place:'MI',city:'Milano',lic:'none',gear:'manual',medical:'ordinary',support:'no'}))a.el('#j-'+k).value=v;
 act('stay');act('done-1');act('doc-permit');await a.run('LicenceBrowser.flush()');
 assert.equal(cache.size,0);
 assert(!normal.get(edition.edition==='community'?'guida.community.v1':'guida.v1').includes('Milano'));
 act('remember');await act('confirm');await a.run('LicenceBrowser.flush()');
 assert.equal(cache.get('record').key.extractable,false);assert.equal(cache.get('record').key.algorithm.name,'AES-GCM');
 assert(!Buffer.from(cache.get('record').data).includes('Milano'));
 act('lang-1');act('lang-0');await a.run('LicenceBrowser.flush()');
 const older=a;a=make();await a.run('launch()');
 assert(a.el('#app').innerHTML.includes('Milano')&&a.el('#app').innerHTML.includes('1 / 18'));
 act('to-docs');assert(a.el('#app').innerHTML.includes('Residence permit or card'));
 act('to-form');assert(a.el('#app').innerHTML.includes('MILANO'));
 if(expected){const pdf=await a.run('JourneyPDF.create({isForm:true,val:k=>({office:"MILANO",surname:"Esempio",given:"Prova",sex:"F",born:"Milano",bp:"MI",state:"IT",dob:"2000-01-01",nation:"ITALIANA",tax:"XXXXXXXXXXXXXXX1",city:"Milano",prov:"MI",street:"Esempio",number:"1",postal:"20100"})[k.slice(2)]||""})'.replace('JourneyPDF.create','document.getElementById("j-accept").checked=true;JourneyPDF.create'));
 assert.equal(Buffer.from(pdf,'base64').subarray(0,4).toString(),'%PDF');
 assert.equal(await a.run('PDFLib.PDFDocument.load("'+pdf+'").then(x=>x.getPageCount())'),14);}
 else{assert(a.el('#app').innerHTML.includes('j-f-template'));}
 const cal=a.run('LicenceBrowser.calendar(["2028-02-29","2028-02-29","2027-12-31"])');
 assert.equal((cal.match(/BEGIN:VEVENT/g)||[]).length,2);
 assert(cal.includes('20280301\r\n')&&cal.includes('20280101\r\n')&&cal.includes('TRIGGER:-P1D')&&!cal.includes('Milano'));
 const flow=require('../dist/flow.js'),db=require('../dist/data/journey.json');
 const plan=flow.blank();plan.p={place:'MI',lic:'none',nation:'other',stay:'long'};
 const today=flow.today(),ago=x=>flow.add(today,0,-x);
 const dates={4:{appointment:ago(130)},5:{visit:ago(130),filed:ago(120)},8:{desk:ago(120)},9:{filed:ago(120)},11:{written:ago(110)},13:{issue:ago(69),end:flow.add(ago(69),12)},17:{road:ago(2)},18:{license:ago(2)}};
 const set=obj=>Object.entries(obj).forEach(([k,v])=>a.el('#j-'+k).value=v);
 const have=new Set(['permit']);
 const saveDates=o=>{set(o);act('dates-'+Object.keys(o).join('_'))};
 for(const step of flow.plan(db,plan).slice(1)){
  const id=step.id;
  act('to-step'+id);assert(a.el('#app').innerHTML.includes('Step '+id));
  if(dates[id])saveDates(dates[id]);
  for(const doc of step.documents)if(!have.has(doc)){act('doc-'+doc);have.add(doc)}
  if(id===12){
   set({result:ago(110),out:'fail'});act('result-written');act('to-step11');
   saveDates({written:ago(70)});act('done-11');act('to-step12');
   set({result:ago(70),out:'pass'});act('result-written')
  }
  if(id===14){
   act('to-driving');set({regime:'legacy'});act('regime');
   for(let j=0;j<3;j++){set({'lessons-type':String(j),'lessons-date':ago(60-j),'lessons-min':'120'});act('log-lessons')}
   act('doc-training');act('to-step14')
  }
  if(id===15){
   act('to-driving');act('clearance');set({'extra-type':'private','extra-date':ago(10),'extra-min':'90'});act('log-extra');act('to-step15')
  }
  if(id===18){set({result:ago(2),out:'pass'});act('result-road')}
  act('done-'+id);assert(a.el('#app').innerHTML.includes('jhero'),'Completion of step '+id)
 }
 await a.run('LicenceBrowser.flush()');
 a=make();await a.run('launch()');
 assert(a.el('#app').innerHTML.includes('18 / 18'));
 console.log('PASS all 19 stages, theory resit, certified and private driving, practical pass and restart');
 act('to-info');act('erase');await act('confirm');
 assert.equal(cache.size,0);assert(normal.has(edition.edition==='community'?'guida.community.v1':'guida.v1'));
 await older.run('LicenceBrowser.save("{}")');assert.equal(older.run('LicenceBrowser.status(0).mode'),'conflict');
 assert.equal(cache.size,0);
 a=make(false);await a.run('launch()');
 assert.equal(a.run('LicenceBrowser.status(0).mode'),'blocked');assert(a.el('#app').innerHTML.includes('Plan your path'));
 assert.equal(Object.keys(flow.officeDirectory.choices).length,97);
 for(const [place,city] of [['TO','Torino'],['MB','Monza']]){
  act('to-profile');set({age:'yes',nation:'it',res:'reg',place,city,lic:'none',gear:'manual',medical:'ordinary',support:'no'});act('stay');act('to-services');
  const html=a.el('#app').innerHTML;
  assert(html.includes('Portale · Uffici UMC')&&html.includes('Portale · Medici'));
  assert(!html.includes('ASST · Municipio 1'));
  assert(html.includes(place==='TO'?'Official directory choice: Torino (TO)':'No exact match for your province code'));
 }
 console.log('PASS official national office choice and missing-code handling, non-Milan provider filtering');
 console.log('PASS offline study, 19-step guide, opt-in encryption, reload, calendar, TT2112, deletion, stale tab and storage fallback')
})().catch(err=>{console.error(err.message?.slice(0,220),String(err.stack).split('\n').filter(l=>l.trim().startsWith('at ')).slice(0,4));process.exitCode=1});

