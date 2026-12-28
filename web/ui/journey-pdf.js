/* Guida | offline PDF exporter. AGPL-3.0-or-later */
'use strict';
const JourneyPDF=(()=>{
 const fields=[
 ['office','UMC office~Ufficio UMC'],['surname','Family name~Cognome'],['given','Given names~Nome'],['sex','Sex on record~Sesso'],
 ['born','Birthplace~Comune di nascita'],['bp','Birth province (if applicable)~Provincia di nascita (se applicabile)'],
 ['state','Country code as confirmed by UMC~Codice Stato confermato da UMC'],['dob','Date of birth~Data di nascita'],['nation','Citizenship in Italian~Cittadinanza in italiano'],
 ['tax','Italian tax code~Codice fiscale'],['city','Residence municipality~Comune di residenza'],['prov','Province~Provincia'],
 ['street','Street (omit VIA or V.)~Indirizzo (ometti VIA o V.)'],['number','House number~Numero civico'],['postal','Postcode~CAP'],['held','Current category, if any~Categoria posseduta, se presente']
 ];
 function wizard({t,tr,box,group,input,pick,note,warn,B,links,s,db}){
  if(db.sources.tt.url!==baseLink)return warn('The linked form has changed. Check the original before filling by hand.~Il modulo collegato è cambiato. Controlla l’originale e compila a mano.')+links(['tt']);
  return box('TT2112 · B',warn('For an application by examination only. The PDF contains personal data. Use a private folder. Check the official form before signing.~Solo per conseguimento con esame. Il PDF contiene dati personali. Usa una cartella privata. Controlla il modello ufficiale prima di firmare.')+
   note('Guida fills common fields on the original pages. Copy spellings from your documents. Enter proper names as written, in Italian where required. Ask UMC about foreign birthplace codes. Review blanks by hand.~Guida compila i campi comuni sulle pagine originali. Copia i dati dai documenti, in italiano dove richiesto. Per codici esteri chiedi a UMC. Verifica e completa a mano i campi vuoti.')+links(['tt','docs']))+
   box('1 · Applicant~1 · Richiedente',group(fields.slice(0,10).map(([k,l])=>k==='sex'?pick('f-sex',l,{M:'M',F:'F'}):input('f-'+k,l,k==='office'&&s.p.place==='MI'?'MILANO':'',k==='dob'?'date':'text')).join('')))+
   box('2 · Address & category~2 · Indirizzo e categoria',group(fields.slice(10).map(([k,l])=>input('f-'+k,l,k==='city'?s.p.city:k==='prov'?s.p.place:'')).join(''))+
    note('Exam and B are selected. Add a phone or email as directed in Milan, previous licence details, attachments, date and signatures by hand. Leave office fields blank. Nothing is submitted. Entries clear on exit.~Selezionati esame e B. Completa a mano recapito telefonico o email come richiesto a Milano, estremi patente, allegati, data e firme. Lascia vuoti i campi riservati. Nessun invio. Dati rimossi all’uscita.')+
    `<label><input id="j-accept" type="checkbox"> ${tr('I will verify every copy against the current official form.~Controllerò ogni copia con il modello ufficiale attuale.')}</label><div class="jr">`+
    B('print','Save TT2112 · PDF~Salva TT2112 · PDF','jb solid','download')+B('to-docs','Clear & leave~Cancella ed esci','jb','x')+'</div>')
 }
 const baseLink='https://www.ilportaledellautomobilista.it/documents/56611/128846273/TT2112.pdf/826c655d-eba2-465a-8ab8-c618bddf1d4e';
 let lib;
 async function library(){
  if(typeof PDFLib!=='undefined')return PDFLib;
  if(!lib)lib=new Promise((ok,fail)=>{const a=document.createElement('script');a.src='pdf-lib.js';a.onload=()=>ok(PDFLib);a.onerror=fail;document.head.appendChild(a)});
  return lib
 }
 const bad=safe=>{throw {safe}};
 function read(val){
  const v=Object.fromEntries(fields.map(([k])=>[k,val('f-'+k).normalize('NFC').toUpperCase()]));
  if(!document.getElementById('j-accept')?.checked)bad('Confirm that you will check the official copies.~Conferma la verifica delle copie ufficiali.');
  for(const [k,l] of fields)if((!v[k]&&!['bp','state','held'].includes(k))||({
   tax:!/^[A-Z0-9]{16}$/.test(v.tax),dob:!LicenceFlow.valid(v.dob)||v.dob>=LicenceFlow.today(),postal:!/^\d{5}$/.test(v.postal),
   prov:!/^[A-Z]{2}$/.test(v.prov),bp:v.bp&&!/^[A-Z]{2}$/.test(v.bp),held:v.held&&!/^[A-Z0-9]{1,3}$/.test(v.held),state:v.state&&!/^[A-Z0-9]{1,4}$/.test(v.state)
  })[k]){document.getElementById('j-f-'+k)?.focus();bad(l.split('~').map((x,i)=>(i?'Controlla · ':'Check · ')+x))}
  v.dob=v.dob.split('-').reverse().join('/');return v
 }
 async function fill(L,v,bytes){
  const doc=await L.PDFDocument.load(bytes,{updateMetadata:false}),font=await doc.embedFont(L.StandardFonts.Helvetica);
  if(doc.getPageCount()!==14)throw Error();
  function write(pg,txt,x,y,w,h,center=false){
   if(!txt)return;
   try{
    const size=Math.min(10,(w-4)/font.widthOfTextAtSize(txt,1));
    if(size<6)throw Error();
    const page=doc.getPage(pg);
    page.drawText(txt,{font,size,x:x+(center?(w-font.widthOfTextAtSize(txt,size))/2:2.5),y:page.getHeight()-y-h/2-size*.35})
   }catch{bad('A field is too long or contains unsupported characters. Use the original by hand. Never abbreviate your legal name.~Campo troppo lungo o caratteri non stampabili. Usa il modulo originale a mano. Non abbreviare il nome legale.')}
  }
  const pos=[[110,139,310,17],[110,172,282,21],[430,172,13,21],[110,238,310,17],[487,238,24,17],[110,274,38,17],[190,274,77,17],[358,274,133,17],[110,303,282,17],[110,339,310,17],[507,339,26,17],[110,375,268,18],[410,375,52,18],[507,375,55,18]];
  const fourth=[139,172,166,227,236,264,265,266,290,324,324,360,360,360];
  for(const [p,delta,check,b] of [[1,0,433,430],[3,3,446,437],[4,0,423,418],[5,3,440,433]]){
   write(p,v.office,232,108+delta,281,15);
   pos.forEach(([x,y,w,h],i)=>write(p,v[fields[i+1][0]],x,p===4?fourth[i]:y+delta,w,h,i===2));
   write(p,'X',35,check,14,14,true);write(p,'B',444,b,22,24,true);write(p,v.held,486,b,22,24,true)
  }
  write(6,v.surname,73,246,96,20);write(6,v.given,175,247,96,20);
  return doc
 }
 async function pack(L,{s,db,list,dates,skills,owners,costsNames,money,date,t}){
  const doc=await L.PDFDocument.create(),f=await doc.embedFont(L.StandardFonts.Helvetica),b=await doc.embedFont(L.StandardFonts.HelveticaBold);
  const c=L.rgb(.01,.43,.35),ink=L.rgb(.09,.18,.23),F=LicenceFlow;
  let page,y=0;
  function fresh(){
   page=doc.addPage([595,842]);y=762;
   page.drawText('Guida   /   Patente B                                     '+db.version,{x:40,y:794,font:b,size:12,color:c});
   page.drawLine({start:{x:40,y:784},end:{x:552,y:784},thickness:1,color:c});
   page.drawText(t('Private checklist only. Confirm all requirements with UMC.~Promemoria privato. Verifica tutti i requisiti con UMC.')+'     /     '+doc.getPageCount(),{x:40,y:24,font:f,size:9,color:c})
  }
  function line(a,heading=false){
   const font=heading?b:f,size=heading?13:10.5;
   let text=t(a).replace(/\s+/g,' '),buf='';
   text=Array.from(text).map(x=>{try{font.encodeText(x);return x}catch{return '?'}}).join('');
   if(heading){if(y<104)fresh();y-=6}
   const draw=()=>{if(y<48)fresh();page.drawText(buf,{font,size,color:heading?c:ink,x:40,y});y-=heading?20:14;buf=''};
   for(const word of text.split(' ')){
    if(font.widthOfTextAtSize(buf+word,size)>505&&buf)draw();
    for(let x of word){if(font.widthOfTextAtSize(buf+x,size)>510)draw();buf+=x}buf+=' '
   }
   draw();y-=3
  }
  fresh();line('My licence journey~Il mio percorso patente',true);
  line('Personal notes only. Attach the official forms, certificates and receipts separately.~Appunti personali. Allega separatamente moduli ufficiali, certificati e ricevute.');
  line(t('Source review~Verifica fonti')+' · '+date(db.verified));
  for(const [label,d] of dates)line(date(d)+'    '+t(label));
  line('Documents~Documenti',true);
  for(const [k,a] of Object.entries(db.items))if(F.applies(s,a.condition))line((s.docs[k]?'[x] ':'[  ] ')+t(a.label)+(s.expiry[k]?' · '+date(s.expiry[k]):'')+'   '+t(a.detail));
  line('Driving skills~Abilità di guida',true);skills.forEach((v,i)=>line((s.skills[i]?'[x] ':'[  ] ')+t(v)));
  for(const key of ['lessons','extra']){
   line(key==='lessons'?'School log · keep official proof~Registro scuola · conserva la prova ufficiale':'Optional practice~Esercitazioni facoltative',true);
   for(const m of s[key])line(date(m.date)+'    '+m.minutes+' min · '+t(m.regime?db.regimes[m.regime].modules[m.module]:m.kind==='private'?'Private~Privata':'Instructor~Istruttore'));
   line('____ / ____ / ______       ______ min      ________________________________________')
  }
  line('Budget · estimated / paid~Spese · previste / pagate',true);
  for(const l of F.costs(db,s).lines)line(t(costsNames[l.k]||db.fees.find(f=>f.id===l.k).label)+'   '+money(l.quote)+' / '+money(l.actual));
  fresh();
  for(const a of list){
   line((a.done?'[x] ':'[  ] ')+a.id+'. '+t(a.title),true);line(t(owners[a.actor])+'   /   '+t(a.when));
   a.instructions.forEach(v=>line(v));line(a.legal+'   /   '+db.sources[a.sources[0]].url)
  }
  return doc
 }
 async function create(ctx){
  const v=ctx.isForm?read(ctx.val):null;
  const L=await library();
  const doc=v?await fill(L,v,window.OFFLINE?LicenceBrowser.from64(window.OFFLINE.tt2112):await (await fetch('data/TT2112.pdf')).arrayBuffer()):await pack(L,ctx);
  return doc.saveAsBase64({useObjectStreams:false,updateFieldAppearances:false})
 }
 return {wizard,create,fill}
})();
