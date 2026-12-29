/* Guida | independent applications. SPDX-License-Identifier: AGPL-3.0-or-later */
'use strict';
const Journey=(()=>{
 const F=LicenceFlow,G=()=>LicenceBrowser;
 let db,original,rulesReview=false,s=F.blank(),tabId='home',trail=[],error='',unavailable=false,approve;
 const t=x=>Array.isArray(x)?x[s.lang]:String(x).split('~')[s.lang]??x;
 const tr=x=>esc(t(x)),money=n=>n==null?'—':(n/100).toLocaleString(s.lang?'it-IT':'en-IE',{style:'currency',currency:'EUR'}),date=d=>d?d.split('-').reverse().join('/'):'—';
 const names={home:'My licence~La mia patente',profile:'My route~Percorso',docs:'Documents~Documenti',pay:'Payments~Pagamenti',services:'Services~Servizi',costs:'Cost calculator~Calcolo costi',driving:'Driving log~Diario di guida',help:'Ask Guida~Chiedi a Guida',form:'TT2112',info:'Data & privacy~Dati e privacy',dates:'Deadlines~Scadenze',revision:'Study plan~Piano di studio'};
 const owners={self:'Do it yourself~In autonomia',office:'You + UMC~Tu e UMC',school:'Authorised school~Autoscuola autorizzata',doctor:'Authorised doctor~Medico abilitato',supervisor:'Supervisor or instructor~Accompagnatore o istruttore',instructor:'Qualified instructor~Istruttore abilitato'};
 const costsNames={history:'History certificate~Anamnestico',photos:'Photos & copies~Foto e copie',visit:'Doctor or CML~Medico o CML',required:'Certified lessons~Guide certificate',extra:'Extra lessons~Guide aggiuntive',vehicle:'Exam vehicle~Veicolo esame',escort:'Instructor at exam~Istruttore all’esame',expenses:'Other charges, test & payment fees~Altre spese, esame e commissioni',repeat:'Resits & new applications~Ripetizioni e nuove domande'};
 const dateLabels={appointment:'Medical appointment~Visita prenotata',visit:'Medical certificate issued~Rilascio certificato medico',desk:'Desk appointment~Appuntamento sportello',filed:'Application filed~Domanda presentata',register:'Registration if different~Registrazione se diversa',written:'Theory exam~Esame di teoria',issue:'Permit issued~Rilascio foglio rosa',end:'Printed permit expiry~Scadenza stampata',road:'Practical exam~Prova pratica',license:'B issued~Rilascio B',medical:'File medical receipt by~Presenta ricevuta medica entro',slip:'Collect DTT 0671~Ritiro DTT 0671',theory:'Theory window ends~Fine termine teoria',permit:'End of learner permit~Fine foglio rosa',earliest:'First possible road test~Prima data possibile pratica',novice:'Three-year mark~Fine triennio'};
 const skills=['Vehicle checks~Controlli del veicolo','Mirrors & blind spots~Specchi e angoli ciechi','Junctions & priority~Incroci e precedenza','Reversing & parking~Retromarcia e parcheggio','Cyclists & pedestrians~Ciclisti e pedoni','Lane changes & merging~Cambio corsia e immissione','Night & visibility~Notte e visibilità','Independent driving~Guida autonoma'];
 const yesno={yes:'Yes~Sì',no:'No'},val=k=>document.getElementById('j-'+k)?.value.trim()||'';
 const B=(key,label,cls='jb',sym='')=>btn('journey:'+key,(sym&&!sym.startsWith('arrow-')?icon(sym,18):'')+tr(label),cls);
 const goto=k=>B('to-'+k,names[k]||k,'jb','arrow-right'),row=x=>`<div class="jr">${x}</div>`;
 const note=x=>`<p class="jn">${tr(x)}</p>`, warn=x=>`<div class="jw">${icon('info',17)}<div>${tr(x)}</div></div>`;
 const box=(h,body,aside='')=>`<section class="jc"><div class="jline"><h2>${tr(h)}</h2>${aside}</div>${body}</section>`;
 const input=(key,label,v='',type='text',attrs='')=>`<label class="ji">${tr(label)}<input id="j-${key}" type="${type}" value="${esc(v)}" maxlength="96" autocomplete="off" ${attrs}></label>`;
 const pick=(key,label,options,sel='')=>`<label class="ji">${tr(label)}<select id="j-${key}">${option('','—',sel)}${Object.entries(options).map(([k,l])=>option(k,t(l),sel)).join('')}</select></label>`;
 const ck=(key,label,checked,small='')=>btn('journey:'+key,`<i>${checked?icon('check',16):''}</i><span>${tr(label)}${small?`<small>${tr(small)}</small>`:''}</span>`,'jcheck '+(checked?'marked':''),'',`aria-pressed="${!!checked}"`);
 const group=x=>`<div class="jfields">${x}</div>`;
 const links=keys=>row([...new Set(keys)].filter(k=>db.sources[k]).map(k=>`<a href="${esc(db.sources[k].url)}" target="_blank" rel="noopener noreferrer">${esc(db.sources[k].title)} ${icon('external-link',13)}</a>`).join(''));
 const contact=o=>row([o.phone||o.contact,o.mail].filter(Boolean).map(x=>`<a href="${x.includes('@')?'mailto':'tel'}:${esc(x)}">${esc(x)}</a>`).join(''));
 const list=()=>F.readiness(db,s),step=id=>list().find(x=>x.id===+id),next=()=>list().find(a=>!a.optional&&!a.done&&!a.dep.length);
 function save(optIn=false){
  if(unavailable)return;
  return G().save(JSON.stringify({schema:1,s,custom:null,rulesReview}),optIn)
 }
 async function init(){
  try{
   original=db=window.OFFLINE?.journey||await (await fetch('data/journey.json')).json();
   const raw=await G().load();if(raw===null)throw Error();
   if(raw){const restored=F.restoreJourney(original,JSON.parse(raw));s=restored.s;rulesReview=restored.rulesReview}
  }catch{unavailable=true;error='Could not read the licence data. Saving is paused. Reload before erasing.~Dati patente non accessibili. Salvataggio sospeso. Ricarica prima di cancellarli.'}
 }
 function enter(home=false,k=''){
  if(home||k){tabId=k||'home';trail=[]}
  G().setRoute(tabId)
 }
 function open(k){page=5;enter(false,k);render(true)}
 function browserStatus(){
  const {mode,label}=G().status(s.lang);
  return `<div class="jsave"><span role="status" id="j-save-status" data-mode="${mode}">${esc(label)}</span>
   <button id="j-remember" class="jl" data-act="journey:remember" ${mode==='visit'?'':'hidden'}>${tr('Remember here~Salva qui')}</button></div>`
 }
 function navigate(k,record=true){
  if(k!==tabId&&record&&tabId!=='form')trail.push(tabId);
  if(k==='home')trail=[];
  G().setRoute(k);
  tabId=k;render(true)
 }
 function away(){if(tabId==='form')tabId='docs';trail=[]}
 function back(){if(tabId==='home')return false;navigate(trail.pop()||'home',false);return true}
 const tab=(i,name)=>s.lang?['Esercizi','Studia','Lessico','Simulazioni','Progressi','Patente'][i]:name;
 function milestones(){
  const d=F.dates(db,s),a=s.date,done=k=>step(k)?.done;
  const pairs=[['appointment',!done(5)&&a.appointment],['medical',!done(9)&&d.medical],['desk',!done(9)&&a.desk],['slip',d.slip],
   ['written',!F.direct(s)&&!done(12)&&a.written],['theory',!done(12)&&d.written],['earliest',!done(18)&&d.earliest],['road',!done(18)&&a.road],['permit',!done(18)&&d.permit],['novice',d.novice]];
  return pairs.map(([k,d])=>[dateLabels[k],d]).concat(Object.entries(s.expiry).filter(([k])=>k!=='fitness'&&db.items[k]&&F.applies(s,db.items[k].condition)).map(([k,v])=>[db.items[k].label,v])).filter(x=>F.valid(x[1])).sort((a,b)=>a[1].localeCompare(b[1]))
 }
 function deadlines(short=false){
  const ds=milestones();if(short&&!ds.length)return '';
  return box(names.dates,(!ds.length?note('Record the dates in each step to calculate reminders.~Registra le date nelle tappe per calcolare i promemoria.'):ds.slice(0,short?2:ds.length).map(([label,d])=>`<div class="jline jsep"><div><strong>${date(d)}</strong><br>${tr(label)}</div>${d>=F.today()?B('remind-'+d,'Calendar~Calendario','jl','calendar-days'):tr('Review~Verifica')}</div>`).join(''))+(short?goto('dates'):note('These are estimates. Check dates on your documents and with UMC. Import the .ics file in your calendar and confirm the alert. It contains only the date and a generic title.~Date stimate. Controlla i documenti e chiedi conferma all’UMC. Importa il file .ics nel calendario e verifica l’avviso. Contiene solo data e titolo generico.')+(ds.some(x=>x[1]>=F.today())?B('remind-all','Download upcoming dates · ICS~Scarica prossime scadenze · ICS','jb','calendar-days'):'')))

 }
 function reminder(){
  if(!db||!s.p.place||unavailable)return '';
  const x=milestones().find(([k,d])=>d>=F.today()&&d<=F.add(F.today(),0,7));
  return x?B('to-dates',t(x[0])+' · '+date(x[1]),'jb','calendar-days'):''
 }
 function home(){
  const steps=list(),req=steps.filter(x=>!x.optional),n=req.filter(x=>x.done).length,total=req.length,nx=next(),p=s.p;
  let phases=[['Get ready~Preparazione',1,5],['Apply~Domanda',6,9],['Theory~Teoria',10,12],['On the road~Alla guida',13,17],['Your licence~Patente',18,19]];
  let timeline=phases.map(([label,from,to])=>{
   const set=steps.filter(x=>x.id>=from&&x.id<=to);if(!set.length)return '';
   return `<section class="jstage"><h3>${tr(label)}<span>${set.filter(item=>item.done).length} / ${set.length}</span></h3>${set.map(a=>btn('journey:to-step'+a.id,`<i>${a.done?icon('check',16):a.id}</i><span>${tr(a.title)}<small>${tr(owners[a.actor])}${a.done?' · '+tr('Done~Fatto'):a.optional?' · '+tr('Optional~Facoltativo'):a.dep.length?' · '+tr('After~Dopo')+' '+a.dep.join(', '):''}</small></span>${icon('chevron-right',17)}`,'jnode '+(a.done?'marked':a.id===nx?.id?'current':''))).join('')}</section>`
  }).join('');
  let shortcuts=[['docs','file-text'],['services','signpost'],['costs','chart-column'],['pay','list-checks'],['driving','car-front'],['help','circle-help']];
  const tests=mocks().miss,pass=tests.filter(x=>x.length<=3).length;
  const hero=`<div class="jhero"><div><small>${p.place?esc(p.city)+' · '+esc(p.place):tr('Independent candidate~Candidato privatista')}</small>
   <h2>${p.place?nx?tr(nx.title):tr('Journey complete~Percorso completato'):tr('Plan your path to B~Organizza la tua patente B')}</h2>
   ${B('to-'+(!p.place?'profile':nx?'step'+nx.id:'docs'),!p.place?'Set up my route~Crea percorso':nx?'Continue~Continua':names.docs,'jb',!p.place?'route':'')}</div>
   <div class="jring" style="--pct:${Math.round(n*100/total)}%" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="${total}" aria-label="${tr('Core steps~Tappe principali')}"><b>${n} / ${total}</b><small>${tr('steps~tappe')}</small></div></div>`;
  const actions=`<div class="jtiles">${shortcuts.map(([k,i])=>B('to-'+k,names[k],'jt',i)).join('')}</div>`;
  const outline=box('My licence journey~Il mio percorso patente',note('Open any step to see what you need. Extra driving practice is optional and excluded from your progress count.~Apri una tappa per sapere cosa serve. Le guide aggiuntive sono facoltative e non rientrano nel conteggio.')+timeline,B('to-profile','Edit~Modifica','jl','pencil'));
  const sidebar=(milestones().length?deadlines(true):box(names.dates,note('Add appointments, exam dates and document expiries as you go. Export reminders to your calendar.~Aggiungi appuntamenti, esami e scadenze dei documenti. Esporta i promemoria nel calendario.')+B('to-dates','View dates~Vedi scadenze','jl','calendar-days')))+
   (!F.direct(s)?box('Theory preparation~Preparazione teoria',note(tests.length?['Recent mock exams passed · '+pass+' / '+tests.length,'Ultime simulazioni superate · '+pass+' / '+tests.length]:'Use your mock results to find the topics that need more practice.~Usa i risultati delle simulazioni per individuare gli argomenti da ripassare.')+row(B('to-revision',names.revision,'jb','book-open')+B('mock','Mock exam~Simulazione','jl','timer'))):'')+
   box('Before you apply~Prima di presentare la domanda',note('Milan pilot. Only the office or provider can confirm an appointment or application. For other provinces, check local instructions.~Progetto pilota Milano. Solo l’ufficio o il fornitore può confermare appuntamenti e domande. Per le altre province consulta le istruzioni locali.')+B('to-info','Sources & privacy~Fonti e privacy','jl','shield-check'));
  return (p.place&&!F.eligible(s)?warn('Confirm your route with the office before paying.~Conferma il percorso con l’ufficio prima di pagare.'): '')+
   `<div class="jdashboard">${hero}${actions}<div class="jtimeline">${outline}</div><aside class="jside">${sidebar}</aside></div>`
 }
 const fields={
  age:['Have you turned 18?~Hai compiuto 18 anni?',yesno],
  nation:['Citizenship group~Cittadinanza',{it:'Italian~Italiana',eu:'Other EU~Altra UE',eea:'Other EEA~Altra SEE',other:'Outside EU/EEA~Extra UE/SEE'}],
  res:['Residence in Italy~Residenza in Italia',{reg:'Registered~Anagrafica',normal:'Normal residence~Residenza normale',unknown:'Other or unsure~Altro o incerto'}],
  stay:['Immigration document~Titolo di soggiorno',{valid:'Valid permit or card~Permesso o carta validi',long:'EU long-term permit~Permesso UE di lungo periodo',first:'First issue receipt~Ricevuta primo rilascio',renew:'Renewal receipt~Ricevuta rinnovo',unknown:'Other or unsure~Altro o incerto'}],
  lic:['Current licence~Patente attuale',{none:'None · first application~Nessuna · prima domanda',am:'Italian AM~AM italiana',a:'Italian A1, A2, A or B1~A1, A2, A o B1 italiana',eu:'EU / EEA licence~Patente UE / SEE',foreign:'Other foreign licence~Patente estera extra UE / SEE',other:'Other / special case~Altro / caso particolare'}],
  gear:['Gearbox~Cambio',{manual:'Manual~Manuale',auto:'Automatic~Automatico'}],
  medical:['Medical route~Percorso medico',{unsure:'To check~Da verificare',ordinary:'Ordinary~Ordinario',cml:'Local commission~Commissione locale'}],
  support:['Ask about exam support?~Informazioni sugli ausili?',yesno]
 };
 function profile(){
  const p=s.p,P=k=>pick(k,...fields[k],p[k]);
  return box('Your circumstances~La tua situazione',note('No name, date of birth or document numbers. Your selections stay on this device.~Nessun nome, data di nascita o numero di documento. Le scelte restano sul dispositivo.')+
   group(P('age')+P('nation')+`<div id="j-stayField" ${p.nation==='other'?'':'hidden'}>${P('stay')}</div>`+P('res')+
    input('place','Province code · MI~Sigla provincia · MI',p.place)+input('city','Municipality~Comune',p.city)+P('lic')+P('gear')+P('medical')+P('support'))+
    `<div id="j-hints">${hints(p,true)}</div>`+(G().canRemember()?note('Saving here encrypts this plan in your browser. Anyone using the same browser profile can view it. On a shared computer choose this visit only.~Il percorso viene cifrato nel browser. Chi usa lo stesso profilo del browser può leggerlo. Su un dispositivo condiviso scegli solo questa visita.'):'')+
   row(B('profile',G().canRemember()?'Save in this browser~Salva nel browser':G().active()?'Save my route~Salva percorso':'Use for this visit~Usa per questa visita','jb solid','check')+(G().canRemember()?B('stay','Use for this visit~Usa per questa visita'):'')+goto('info')))+links(['res','foreign','stay'])
 }
 function hints(p,form=false){
  const a=[],foreign=F.foreign({p}),c=db.exchange.countries[p.issued];
  if(p.age==='no')a.push('Study now. Milan accepts filing after the 18th birthday.~Studia ora. Milano accetta la domanda dopo il 18° compleanno.');
  if(p.res==='normal')a.push('Confirm normal residence and personal ties with UMC, usually 185 days per year. Ask about students and cross-border cases.~Verifica residenza normale e legami con UMC, in genere 185 giorni all’anno. Chiedi per studenti e frontalieri.');
  if(p.gear==='auto')a.push('Confirm an automatic exam car and restriction code 78.~Conferma auto automatica per esame e codice 78.');
  if(p.place&&p.place!=='MI')a.push('Milan pilot. Use the national directory for other offices and confirm all local forms and fees.~Progetto pilota Milano. Per altri uffici verifica moduli e costi locali nell’elenco nazionale.');
  if(p.lic==='eu')a.push('A valid EU/EEA licence is generally recognised. Check exchange or renewal before starting exams.~Una patente UE/SEE valida è in genere riconosciuta. Verifica conversione o rinnovo prima degli esami.');
  if(p.lic==='foreign'){
   a.push('Check the MIT list, residence period, issue before residence, validity, category and translations with UMC before paying.~Verifica l’elenco MIT, residenza, rilascio prima della residenza, validità, categoria e traduzioni con UMC prima di pagare.');
   if(c)a.push(p.issued==='special'?'Only certain official or diplomatic cases are listed.~Sono indicati solo alcuni casi governativi o diplomatici.':p.issued==='other'?'No ordinary agreement identified in this list. Check the latest MIT list.~Nessun accordo ordinario individuato. Verifica l’elenco MIT aggiornato.':t('Agreement to check~Accordo da verificare')+' · '+t(c.name)+(c.years?' · '+c.years+t(' years of residence~ anni di residenza'):'')+(c.until?' · '+t('listed end~scadenza indicata')+' '+date(c.until):''))
  }
  if(p.lic==='a')a.push('Check direct admission to the practical exam.~Verifica accesso diretto alla prova pratica.');
  return (form&&p.lic==='foreign'?pick('issued','Issuing country~Stato di rilascio',Object.fromEntries(Object.entries(db.exchange.countries).map(([k,v])=>[k,v.name])),p.issued):'')+a.map(note).join('')+(form&&(foreign||p.lic==='a')?pick('confirm',p.lic==='a'?'UMC confirms theory exemption?~UMC conferma esonero teoria?':'UMC confirms new exam application?~UMC conferma domanda per esame?',yesno,p.confirm):'')
 }
 function values(){
  const p=Object.fromEntries([...Object.keys(fields),'confirm','place','city','issued'].map(k=>[k,val(k)]));
  p.place=p.place.toUpperCase();if(p.nation!=='other')delete p.stay;
  if(p.lic!=='foreign')delete p.issued;if(!F.foreign({p})&&p.lic!=='a')delete p.confirm;
  return p
 }
 const docsFor=()=>Object.keys(db.items).filter(k=>F.applies(s,db.items[k].condition));
 function docList(keys,full=false){
  return keys.map(k=>{
   const a=db.items[k],expires=s.expiry[k]||'';
   return `<article class="jsep">${ck('doc-'+k,a.label,s.docs[k],expires?date(expires):'')}${expires&&expires<F.today()?warn('Date passed. Check renewal.~Data superata. Verifica rinnovo.'):''}${full?`<details><summary>${tr(a.expiry?'Instructions & expiry~Istruzioni e scadenza':'What to bring~Cosa portare')}</summary>${note(a.detail)}${a.expiry?row(input('expiry-'+k,'Printed expiry~Scadenza indicata',expires,'date')+B('expiry-'+k,'Save date~Salva data','jl','check')):''}${links([a.src])}</details>`:''}</article>`
  }).join('')
 }
 function documents(){
  const keys=docsFor(),n=keys.filter(k=>s.docs[k]).length;
  return box('Application kit~Fascicolo domanda',note('Tick only what you already have. No scans or ID numbers stored. Some items are needed later.~Spunta solo ciò che possiedi. Nessuna scansione o numero salvato. Alcune voci servono in seguito.')+
   row(B('to-form','Fill TT2112~Compila TT2112','jb solid','file-text')+B('export','Print kit · PDF~Stampa kit · PDF','jb','download'))+
   note('Checklist, deadlines, instructions, costs and practice log. Save privately.~Elenco, date, istruzioni, costi e diario. Salva in un luogo privato.')+links(['tt','address','notice','audio','dsa','examNotice','examRequest','docs']))+
   box('Documents in this route~Documenti del percorso',bar(n,keys.length)+note([keys.length-n+' still needed',keys.length-n+' mancanti'])+docList(keys,true),`<b>${n} / ${keys.length}</b>`)+row(goto('pay')+goto('profile'))
 }
 function payments(){
  return box('PagoPA · Patente B',warn('Standard Milan route. Check the current fee, purpose and region at the Portal. Never share SPID or CIE.~Percorso ordinario Milano. Verifica importo, causale e regione sul Portale. Non condividere SPID o CIE.')+
   `<ol>${['Sign in yourself and open Pagamento pratiche online PagoPA. Choose a new payment and the correct tariff schedule.~Accedi e apri Pagamento pratiche online PagoPA. Scegli un nuovo pagamento e il tariffario corretto.',
    'Select the purpose shown below. Check the applicant tax code and quantity. Confirm the basket and check service charges before paying.~Scegli la causale sotto. Verifica codice fiscale del titolare e quantità. Conferma il carrello e controlla le commissioni prima di pagare.',
    'Pay online or use the notice at an enabled provider. Return to your Portal payments and print the final receipt. Check the name and status before ticking it here.~Paga online o usa l’avviso presso un prestatore abilitato. Torna nei pagamenti del Portale e stampa la ricevuta definitiva. Verifica nome e stato prima di spuntare qui.',
    'Keep each receipt separate. If payment fails check its status before trying again.~Conserva ricevute separate. Se il pagamento fallisce verifica lo stato prima di riprovare.'].map(x=>`<li>${tr(x)}</li>`).join('')}</ol>`+links(['pay','payhelp','portal']))+
    db.fees.map(f=>box(f.label,`<div class="jline"><code>${esc(f.code)}</code><strong>${money(f.cents)}</strong></div>`+note(step(f.at).when)+ck('doc-'+f.id,'Paid and receipt saved~Pagato e ricevuta salvata',s.docs[f.id])+links([f.src,'pay']),B('to-step'+f.at,'#'+f.at,'jl'))).join('')+goto('costs')
 }
 function desk(){
  const o=db.offices[s.p.place||'MI'];if(!o){
   const code=s.p.place,name=F.officeChoice(code);
   return box('Find your local office~Cerca l’ufficio locale',
    (name?note(['Official directory choice: '+name+' ('+code+')','Voce nell’elenco ufficiale: '+name+' ('+code+')']):warn('No exact match for your province code in the office directory. Ask which office serves your municipality.~Nessuna corrispondenza esatta per la sigla nell’elenco degli uffici. Chiedi quale ufficio serve il tuo comune.'))+
    note('Open the national directory, choose the office, and confirm the local booking, filing, exams, fees and collection procedure. Only Milan has locally reviewed instructions in Guida.~Apri l’elenco nazionale, scegli l’ufficio e verifica prenotazioni, domanda, esami, tariffe e ritiri. Guida ha verificato le istruzioni locali solo per Milano.')+
    links(['directory','portal'])+
    '<details><summary>'+tr('Browse directory choices~Vedi le voci dell’elenco')+'</summary>'+note('Official portal labels as checked on 29/12/2026; some use legacy codes. Not a complete list of residence provinces.~Voci del Portale verificate il 29/12/2026; alcune usano sigle storiche. Non è un elenco completo delle province di residenza.')+
    Object.entries(F.officeDirectory.choices).map(([k,v])=>'<div class="jsep"><b>'+esc(k)+'</b> · '+esc(v)+'</div>').join('')+'</details>');
  }
  return box(o.name,`<b>${esc(o.address)}</b>`+contact(o)+note(o.hours)+note('For applications book Area Patenti online. For tests ask the desk for the current channel and bring the full file. Milan lists foglio rosa collection without appointment. Check the day and counter first.~Per domande prenota online Area Patenti. Per esami chiedi il canale aggiornato e porta la pratica completa. A Milano il ritiro del foglio rosa è indicato senza appuntamento. Verifica prima giorno e sportello.')+links(['office','book','addressMI','contact','hours','directory','docs','process']))
 }
 function mocks(){
  const tests=S.history.filter(e=>e.ids.every(n=>bank[n]?.official)).slice(0,5),miss=tests.map(wrong),pool=miss.flat(),scores={};
  pool.forEach(n=>{const i=bank[n].t;scores[i]=(scores[i]||0)+1});
  return {tests,miss,pool:[...new Set(pool)],ordered:Object.entries(scores).sort((a,b)=>b[1]-a[1]).slice(0,3)}
 }
 function revision(){
  const {tests,miss,pool,ordered}=mocks(),passed=miss.filter(x=>x.length<=3).length;
  return box('Theory readiness~Preparazione teoria',note('Guida uses your five most recent official-bank mocks. Three passes in a row is a practice target, never a prediction.~Guida usa le ultime cinque simulazioni. Tre prove superate di fila sono un obiettivo di studio, mai una previsione.')+
   (tests.length?`<strong>${passed} / ${tests.length} ${tr('passed~superate')}</strong>`+row(miss.map(m=>pill(m.length+' '+t('errors~errori'))).join(''))+note(tests.length>=3&&miss.slice(0,3).every(m=>m.length<=3)?'Target reached. Repeat under exam conditions.~Obiettivo raggiunto. Ripeti in condizioni d’esame.':'Practise your weak topics and try again.~Ripassa i punti deboli e riprova.'):note('Start with a timed mock to reveal weak areas.~Inizia con una simulazione a tempo per individuare i punti deboli.'))+
   ordered.map(([i,num],j)=>`<div class="jline jsep"><div>${tr('Day~Giorno')} ${j+1} · ${esc(s.lang?topics[i].it:topics[i].name)}<small>${num} ${tr('missed~errori')}</small></div>${B('study-'+i,'Review~Ripassa','jl')}</div>`).join('')+
   note('Study one topic a day, redo missed questions and take the next mock without hints.~Studia un argomento al giorno, ripeti gli errori e fai la simulazione successiva senza aiuti.')+
   row(B('learn','Lessons & videos~Lezioni e video','jb','book-open')+(pool.length?B('mistakes','Retry errors~Riprova errori'):'')+B('mock','Mock exam~Simulazione','jb solid','timer')))
 }
 function dateFields(keys){
  return box('My dates~Le mie date',(keys.includes('visit')?note('If already filed, include the filing date to check certificate validity at submission.~Se hai già presentato la domanda, indica la data per verificare la validità alla presentazione.'):'')+group(keys.map(k=>input(k,dateLabels[k],s.date[k],'date')).join(''))+row(B('dates-'+keys.join('_'),'Save dates~Salva date','jb','save')+goto('dates')))
 }
 function outcome(k,record){
  const a=F.attempts(db,s,k),test=k==='written',date0=test?11:17;
  return box(test?'Theory attempts~Prove teoriche':'Road tests~Prove pratiche',
   note([a.count+' attempts left · '+date(a.from)+' – '+date(a.until),a.count+' prove residue · '+date(a.from)+' – '+date(a.until)])+
   note('Estimated limits. Have UMC confirm the first and last eligible day.~Termini stimati. Verifica con UMC primo e ultimo giorno utile.')+
   s[k].map((r,i)=>`<div class="jline"><span>${date(r.date)} · ${tr(r.pass?'Passed~Superato':'Failed~Non superato')}</span>${i===s[k].length-1?B('undo-'+k,'Undo~Annulla','jl'):''}</div>`).join('')+
   (a.passed?'':(!a.open&&a.until?warn('Time or attempts exhausted. Consult UMC before another application. Earlier results can still be recorded.~Tempo o prove esauriti. Consulta UMC prima di una nuova domanda. Puoi registrare un risultato precedente.'):'')+
    (record?group(input('result',test?dateLabels.written:dateLabels.road,s.date[k]||'','date')+pick('out','Official outcome~Esito ufficiale',{pass:'Passed~Superato',fail:'Failed~Non superato'}))+row(B('result-'+k,'Record result~Registra esito','jb solid')+B('to-step'+date0,'Rebook~Riprenota')):'')))
 }
 function detail(a){
  if(!a)return home();
  const id=a.id,d=F.dates(db,s),dt={4:['appointment'],5:['visit','filed'],8:['desk'],9:['filed','register'],11:['written'],13:['issue','end'],17:['road'],18:['license']};
  const fees=a.fees.map(k=>{const f=db.fees.find(x=>x.id===k);return f?esc(f.code)+' · '+money(f.cents):tr(costsNames[k])+' · '+tr('quote~preventivo')});
  return row(icon('badge-check')+tr(owners[a.actor])+' · '+tr(a.optional?'Optional~Facoltativo':id===10?'Study~Studio':'Required~Obbligatorio'))+
   box(a.title,warn(a.when)+row(a.after.map(n=>B('to-step'+n,'#'+n+' '+t(step(n).title),'jl',step(n).done?'check':'arrow-left')).join(''))+
    (a.dep.length?warn(['Finish step '+a.dep.join(', ')+' first.','Completa prima la tappa '+a.dep.join(', ')+'.']):'')+
    `<ol>${a.instructions.map(i=>`<li>${tr(i)}</li>`).join('')}</ol><b>${fees.join(' · ')||tr('No separate fixed charge listed~Nessun costo fisso separato indicato')}</b>`+
    row((a.fees.some(k=>db.fees.some(f=>f.id===k))?goto('pay'):'')+(a.fees.length?goto('costs'):'')+goto('help'))+
    `<small>${esc(a.legal)} · ${esc(a.jurisdiction)} · ${date(a.checked)}</small>`+links(a.sources),`<strong>${String(id).padStart(2,'0')}</strong>`)+
   (id===1?box(names.profile,hints(s.p)+(F.eligible(s)?note('Standard exam route selected. UMC confirms eligibility.~Percorso per esame selezionato. L’UMC conferma i requisiti.'):warn('Set up or check your route.~Imposta o verifica il percorso.'))+goto('profile')):'')+
   (id===6?row(goto('form')+B('export','Print kit · PDF~Stampa kit · PDF')):'')+
   ([3,4,5].includes(id)?box('Medical route~Percorso medico',note('Check referrals with a doctor. Do not record diagnoses.~Verifica l’invio con il medico. Non registrare diagnosi.')+note(t(fields.medical[1][s.p.medical]||fields.medical[1].unsure)+' · '+date(d.medical))+row(goto('profile')+goto('services'))):'')+
   ([8,9,11,13,17].includes(id)?desk():'')+
   ([10,11,12].includes(id)?revision():'')+
   ([11,12,17,18].includes(id)?outcome(id<13?'written':'road',id===12||id===18):'')+
   (dt[id]?dateFields(dt[id]):'')+
   ([14,15,16].includes(id)?row(goto('driving')+goto('services')):'')+
   (id===19?note(['Check limits until '+date(d.novice),'Verifica i limiti fino al '+date(d.novice)]):'')+
   (a.documents.length?box('Checklist~Elenco',docList(a.documents)+goto('docs')):'')+
   box('Your record~La tua registrazione',(!a.special?warn(({1:'Check your profile.~Verifica il profilo.',4:'Select an ordinary visit or CML and enter the booked date.~Scegli visita ordinaria o CML e data prenotata.',14:'Log training and confirm the applicable regime.~Registra le guide e conferma il regime.',15:'Log a practice session.~Registra una guida.',12:'Record a pass to continue.~Registra il superamento per continuare.',18:'Record the pass and licence date.~Registra superamento e data della patente.'})[id]||'Complete or verify the dates and validity above.~Completa o verifica date e validità sopra.'):'')+
   (a.missing.length||a.expired.length?note('Missing or expired documents. Check each item.~Documenti mancanti o scaduti. Verifica le voci.'):'')+
   row(B('done-'+id,a.done?'Reopen~Riapri':'I completed this step~Ho completato la tappa',a.done?'jb':a.ok?'jb solid':'jb disabled','check')+goto('home'))+
   note('Only you can confirm a payment, booking or submission. Guida stores your record only.~Solo tu puoi confermare pagamenti, prenotazioni e invii. Guida salva solo la tua registrazione.'))
 }
 const amount=(k,label,v)=>input(k,label,v,'text','inputmode="decimal" placeholder="€ —"');
 function services(){
  const qs=s.quotes.map((q,i)=>({...q,i})).sort((a,b)=>a.type.localeCompare(b.type)||(a.price+a.fee)-(b.price+b.fee));
  const types={...costsNames,package:'School package~Pacchetto autoscuola'};
  return desk()+box('Compare offers~Confronta offerte',note('Compare the same hours and inclusions. Quotes are grouped by service and sorted by total. Check availability, insurance and authorisation directly.~Confronta a parità di ore e voci. Preventivi raggruppati per servizio e ordinati per totale. Verifica disponibilità, assicurazione e autorizzazione direttamente.')+
   qs.map(q=>`<article class="jsep"><small>${tr(types[q.type])} · ${q.checked?tr('Checked by you~Verificato da te'):tr('Unverified~Non verificato')}</small><div class="jline"><b>${esc(q.name)}</b><strong>${money(q.price+q.fee)}</strong></div><p>${esc(q.area)} · ${esc(q.slot)}<br>${esc(q.terms)}<br>${money(q.price)} + ${money(q.fee)} ${tr('extras~extra')}</p>${row(B('use-'+q.i,'Use in costs~Usa nei costi','jl','plus')+B('delquote-'+q.i,'Delete~Elimina','jl'))}</article>`).join('')+
   group(pick('type','Service~Servizio',types)+input('provider','Provider~Fornitore')+input('area','Area~Zona')+input('slot','Availability~Disponibilità')+amount('price','Quoted total~Totale offerta')+amount('fee','Extra charges~Supplementi')+input('terms','Inclusions, hours & exclusions~Incluso, ore ed esclusioni')+pick('checked','Authorisation verified by you?~Hai verificato l’abilitazione?',yesno,'no'))+
   row(B('addquote','Add offer~Aggiungi offerta','jb solid','plus')+goto('costs')))+
   (s.p.place&&s.p.place!=='MI'?box('Find providers~Cerca fornitori',note('Use the official medical practitioner register and ask the responsible UMC which schools, instructors and dual-control vehicles are authorised for the service you need. No local commercial quotations have been independently verified here.~Usa l’elenco ufficiale dei medici certificatori e chiedi all’UMC competente quali autoscuole, istruttori e veicoli a doppi comandi sono abilitati per il servizio. Qui non sono stati verificati preventivi commerciali locali.')+links(['finder','directory','portal'])+goto('help')):box('Find providers~Cerca fornitori',warn('Milan leads only. Commercial prices are advertised examples. Guida has not checked individual authorisations, availability or final charges. Confirm the named doctor in the registry and the school, instructor and vehicle with UMC.~Solo contatti di Milano. Prezzi commerciali pubblicizzati. Guida non ha verificato singole abilitazioni, disponibilità o costi finali. Controlla medico nell’elenco e scuola, istruttore e veicolo presso UMC.')+note('The ordinary ASST booking portal was unavailable. Check the service page or call Mon–Fri 09:00–12:00. CML uses a separate route.~Il portale ASST ordinario non era disponibile. Controlla la pagina del servizio o chiama lun–ven 09:00–12:00. Per CML usa il canale dedicato.')+links(['finder','asst','cmlbook','process','vehicle'])+
    db.providers.map(p=>`<div class="jsep"><h3>${esc(p.name)}</h3>${note(p.scope)}${contact(p)}${links([p.src])}</div>`).join('')+goto('help')))
 }
 function budget(){
  const c=F.costs(db,s),partial=c.missing.length>0;
  const metric=(title,x)=>`<div><small>${tr(title)}</small><b>${money(x)}</b></div>`;
  return box('Independent route~Da privatista',`<div class="jmoney">${metric(partial?'Known subtotal~Subtotale noto':'Expected~Previsto',c.estimate)}${metric('Paid~Pagato',c.actual)}${metric('Remaining known~Residuo noto',c.left)}${metric('School total~Totale scuola',c.full)}${metric(c.saving!==null&&c.saving<0?'Extra cost~Costo in più':'Potential saving~Risparmio',c.saving===null?null:Math.abs(c.saving))}</div>`+
    (partial?warn(['Still to price · '+c.missing.map(k=>costsNames[k][0]).join(', '),'Da stimare · '+c.missing.map(k=>costsNames[k][1]).join(', ')]):'')+
    note('Enter totals in euros. Use zero only for excluded or bundled costs. A settled line uses actual payments only. Mark receipts under Payments. Save before leaving.~Importi totali in euro. Usa zero solo per voci escluse o già comprese. A saldo conta solo quanto pagato. Spunta le ricevute in Pagamenti. Salva prima di uscire.')+row(goto('pay')+goto('services')))+
   box('Standard public charges~Oneri pubblici ordinari',db.fees.map(f=>`<div class="jline jsep"><span>${esc(f.code)} · ${tr(f.label)}</span><strong>${money(f.cents)}${s.docs[f.id]?' ✓':''}</strong></div>`).join('')+note('Normally required. Verify local variations and exemptions. Enter commissions separately.~Normalmente dovuti. Verifica variazioni locali ed esenzioni. Inserisci le commissioni a parte.')+links(['mit','med','docs']))+
   box('Your quotes & payments~Preventivi e pagamenti',note('Budget for medical checks, required lessons unless exempt, a compliant car and instructor. Split package costs once.~Prevedi visite, guide obbligatorie salvo esonero, auto idonea e istruttore. Conta i pacchetti una sola volta.')+
   F.variable.map(k=>{const b=s.budget[k]||{};return `<div class="jsep"><h3>${tr(costsNames[k])}</h3>${group(amount('plan-'+k,'Estimate~Stima',b.plan)+amount('paid-'+k,'Paid~Pagato',b.paid))}<label><input type="checkbox" id="j-final-${k}" ${b.final?'checked':''}> ${tr('Fully settled~Saldato')}</label></div>`}).join('')+
   group(amount('package','School package~Pacchetto autoscuola',s.budget.package)+amount('excluded','All extras outside package~Tutti gli extra esclusi',s.budget.excluded))+
   row(B('budget','Save & calculate~Salva e calcola','jb solid','check')))
 }
 function driving(){
  const d=F.dates(db,s),r=db.regimes[s.regime],mods=F.modules(db,s);
  const ranges=Object.fromEntries(Object.entries(db.regimes).map(([k,x])=>[k,x.hours.reduce((a,b)=>a+b,0)+' h · '+(k==='new'?'DM 294/2025':'DM 20/04/2012')]));
  const log=(cert)=>{
   const key=cert?'lessons':'extra',items=s[key],count=items.filter(m=>!cert||m.regime===s.regime).filter(m=>F.within(db,s,m.date)).reduce((n,m)=>n+m.minutes,0);
   return `<strong>${count} min</strong>`+items.map((m,i)=>`<div class="jline jsep"><span>${date(m.date)} · ${m.minutes} min<br>${cert?tr(db.regimes[m.regime].modules[m.module]):tr(m.kind==='pro'?'Instructor~Istruttore':'Private~Privata')} ${(cert&&m.regime!==s.regime)||!F.within(db,s,m.date)?' · '+tr('Excluded~Esclusa'):''}</span>${B('remove-'+key+'_'+i,'Delete~Elimina','jl')}</div>`).join('')+
   ((cert&&!r)?'':group(input(key+'-date','Date~Data',F.today(),'date')+input(key+'-min','Minutes~Minuti','60','number','min="1" max="600"')+
   pick(key+'-type',cert?'Module~Modulo':'Type~Tipo',cert?Object.fromEntries(mods.map((m,i)=>[i,m.name])):{private:'Private~Privata',pro:'Instructor~Istruttore'}))+
    row(B('log-'+key,'Log session~Registra guida','jb','plus')))
  };
  return box('Foglio rosa',note([date(s.date.issue)+' – '+date(d.permit)+' · Earliest test estimate '+date(d.earliest),date(s.date.issue)+' – '+date(d.permit)+' · Prima prova stimata '+date(d.earliest)])+row(B('to-step13','Permit details~Dati foglio rosa')+B('to-step18','Exam history~Storico prove')))+
   box('Certified lessons~Guide certificate',warn(step(14).instructions[0])+note(step(14).instructions[1])+pick('regime','Confirmed by UMC for your permit~Confermato da UMC per il tuo foglio',{...ranges,exempt:'Written exemption~Esonero scritto'},s.regime)+row(B('regime','Set confirmed rule~Imposta regola confermata','jb','check')+goto('services'))+
    mods.map(x=>`<div class="jsep"><div class="jline"><b>${tr(x.name)}</b><span>${x.minutes} / ${x.goal} min</span></div>${bar(x.minutes,x.goal)}</div>`).join('')+
    log(true)+ck('doc-training','I hold official proof or exemption~Ho l’attestazione o l’esonero ufficiale',s.docs.training)+links(['old','six','eight','gazette']))+
   box('Extra practice · optional~Guide aggiuntive · facoltative',step(15).instructions.map(note).join('')+warn('This log gives no permission to drive. Check rules with UMC. Under the new programme finish certified modules first.~Il diario non autorizza alla guida. Verifica le regole con UMC. Nel nuovo programma completa prima i moduli certificati.')+
   ck('clearance','I checked the conditions with UMC~Ho verificato le condizioni con UMC',s.clearance)+log(false)+links(['a122','old','eight']))+
   box('Skills checklist~Competenze',skills.map((x,i)=>ck('skill-'+i,x,s.skills[i])).join('')+note('Suggested next practice: discuss the first two unchecked skills with your authorised supervisor or instructor. This is a self-assessment, not a practical test readiness certificate.~Prossima pratica: concorda le prime due competenze non spuntate con l’accompagnatore o l’istruttore autorizzato. È un’autovalutazione, non un’attestazione di idoneità.')+skills.filter((_,i)=>!s.skills[i]).slice(0,2).map(x=>'<div class="jline jsep"><b>'+tr(x)+'</b></div>').join('')+row(B('export','Print · PDF~Stampa · PDF','jb','download')+B('to-step17','Practical test~Prova pratica')))
 }
 const phrases=[
 ['UMC appointment~Appuntamento UMC','Vorrei presentare la domanda per la patente B da privatista. Quale servizio devo prenotare? Potete confermare documenti e modalità per prenotare gli esami?','Which service, documents and exam booking procedure should I use?'],
 ['Medical visit~Visita medica','Vorrei prenotare una visita per il conseguimento della patente B. Quali certificati e ricevute devo portare? Quanto costa la visita e qual è la prima data disponibile?','What should I bring, what will it cost and when is the first slot?'],
 ['Foreign licence~Patente estera','Vorrei verificare se la mia patente estera è riconosciuta o convertibile. Quali date, traduzioni e documenti servono per la verifica?','Is my licence recognised or exchangeable? Which dates, translations and documents are needed?'],
 ['Driving rules~Regole di guida','Per la data di rilascio del mio foglio rosa, quale programma di guide obbligatorie si applica? Da quando posso esercitarmi privatamente e con quali attestazioni?','Which programme applies? When can I practise privately and what proof do I need?'],
 ['Itemised quote~Preventivo dettagliato','Sono privatista. Vorrei un preventivo separato per guide certificate, guide extra, utilizzo del veicolo a doppi comandi e accompagnamento all’esame con istruttore abilitato. Quali costi aggiuntivi, abilitazioni e disponibilità ci sono?','I want a breakdown for training, extra hours, dual controls, exam accompaniment, additional costs, credentials and availability.'],
 ['Exam resit~Ripetizione esame','Vorrei verificare le prove residue, il primo giorno utile e la scadenza della mia pratica. Serve un nuovo pagamento o una nuova domanda? È possibile il riporto della teoria?','How many attempts remain and what are the dates? Do I need to pay or reapply? Can the theory result be carried over?']
 ];
 const glossary=[['privatista','A candidate who handles their own application.~Candidato che presenta personalmente la domanda.'],['UMC · Motorizzazione Civile','The local motor vehicle office that handles applications and exams.~Ufficio territoriale che gestisce domande ed esami.'],['conseguimento','Obtaining a licence, distinct from renewal.~Ottenimento della patente, diverso dal rinnovo.'],['bollo','A stamp duty. Check its specific purpose before paying.~Imposta da pagare per lo specifico atto.'],['riporto','Carrying a theory pass into a new application when allowed. Ask UMC about timing.~Trasferimento dell’esito positivo di teoria a una nuova domanda nei casi previsti. Verifica i termini con UMC.']];
 function summaryOf(a){
  return a?`<h3>${a.id}. ${tr(a.title)}</h3>${note(a.instructions[0])}${a.missing.map(k=>pill(t(db.items[k].label))).join(' ')}${links(a.sources.slice(0,2))}${B('to-step'+a.id,'Go to step~Apri tappa','jl','arrow-right')}`:note('All steps completed~Percorso completato')
 }
 function ask(query){
  const words=x=>normal(x).replace(/[^\p{L}\d]+/gu,' ').split(' ').filter(k=>k.length>2&&!['what','which','the','for','how','are','can','con','per','del','della','come','che','mia','una','devo','and','where','quando','quale','patente','licence'].includes(k));
  const q=words(query);
  if(!q.length||q.some(x=>['next','prossimo','prossima','adesso','ora','now','missing','manca'].includes(x)))return summaryOf(next());
  const results=[];
  function rank(keys,body){
   const terms=words(keys),score=q.reduce((n,x)=>n+(terms.includes(x)?4:terms.some(y=>x.length>4&&y.startsWith(x.slice(0,-1)))?1:0),0);
   if(score)results.push({score,body})
  }
  for(const [k,v] of glossary)rank(k,`<b>${esc(k)}</b>`+note(v)+links(['process','mit']));
  for(const k of docsFor()){
   const a=db.items[k];rank(a.label.join(' ')+' '+db.sources[a.src].title,`<b>${tr(a.label)}</b>`+note(a.detail)+links([a.src])+goto('docs'))
  }
  for(const a of list())rank(a.title.join(' ')+' '+a.instructions.flat().join(' ')+' '+a.fees.map(k=>db.fees.find(x=>x.id===k)?.code||'').join(' '),summaryOf(a));
  return results.length?results.sort((a,b)=>b.score-a.score).slice(0,3).map(x=>`<div class="jsep">${x.body}</div>`).join(''):warn('No reliable match. Ask UMC.~Nessuna corrispondenza affidabile. Contatta UMC.')
 }
 function phrase(i){
  const [label,it,en]=phrases[i];
  return `<p lang="it">${esc(it)} ${say(it)}</p>${s.lang?'':note(en)}<label class="ji">${tr('Italian email draft · review before copying~Bozza email in italiano · controlla prima di copiare')}<textarea rows="8" autocomplete="off" id="j-letter">${esc('Oggetto – Patente B · '+label.split('~')[1]+'\n\nBuongiorno,\n'+it+'\n\nGrazie per la disponibilità.\nCordiali saluti,\n[Nome e cognome]')}</textarea></label>`+B('select-letter','Select draft~Seleziona bozza','jl')
 }
 function help(){
  const id=next()?.id||19;
  const prompt=t(['Use Guida licence_journey for step '+id+' of the Milan Patente B process. Explain Italian terms in English, give a checklist and draft an Italian enquiry. Link each rule to its official source, flag uncertainty, and do not request personal data or submit anything.','Usa licence_journey di Guida per la tappa '+id+' della patente B a Milano. Spiega i termini anche in inglese, prepara un elenco e una richiesta in italiano. Collega ogni regola alla fonte ufficiale, indica i dubbi e non chiedere dati personali né inviare nulla.']);
  return box('Ask about your next step~Chiedi della prossima tappa',note('Local search and templates. Use short phrases without personal information. No model or office receives your text.~Ricerca locale e modelli. Usa frasi brevi senza dati personali. Nessun modello o ufficio riceve il testo.')+
   row(input('query','Term or question~Termine o domanda','','text','placeholder="Foglio rosa, N067, TT2112…"')+B('ask','Find~Cerca','jb solid','search'))+
   `<div id="j-response">${ask('')}</div>`)+
   box('At the desk or by email~Allo sportello o via email',pick('phrase','Situation~Situazione',Object.fromEntries(phrases.map((x,i)=>[i,x[0]])),'0')+`<div id="j-draft">${phrase(0)}</div>`+row(goto('services')+goto('form')))+
   box('Italian terms~Termini italiani',glossary.map(([k,v])=>`<details><summary>${esc(k)}</summary>${note(v)}</details>`).join('')+links(['mit','process']))+
   box('ChatGPT & Claude · MCP',note('Optional Milan prompt for Guida MCP 1.1. Copy it yourself. Agent text is a draft. Check official sources.~Richiesta facoltativa per Milano con Guida MCP 1.1. Copiala tu. La risposta è una bozza. Verifica le fonti ufficiali.')+`<label class="ji"><textarea id="j-agent" rows="6" readonly>${esc(prompt)}</textarea></label>`+B('select-agent','Select prompt~Seleziona testo','jl'))
 }
 function info(){
  return box('Your control~Controllo dei dati',note('Choose whether to remember this journey. Saved records are encrypted in this browser and can be opened by anyone using this browser profile. Closing a private window or clearing site data can erase them. The Android app, other web addresses and study backups are separate. TT2112 entries clear when leaving the form. Erasing removes local records and review reminders. Delete downloaded PDFs and calendar events separately.~Scegli se salvare il percorso. I dati sono cifrati nel browser e visibili a chiunque usi questo profilo. Chiudendo una finestra privata o cancellando i dati del sito puoi perderli. App Android, altri indirizzi web e backup di studio sono separati. I campi TT2112 si svuotano uscendo dal modulo. La cancellazione rimuove anche i promemoria di verifica. Elimina PDF ed eventi del calendario separatamente.')+
   note('External sites and apps apply their own policies. Guida does not book, charge, certify or represent you. Only you submit official requests.~Siti e app esterni applicano le loro regole. Guida non prenota, incassa, certifica o rappresenta. Solo tu invii le richieste ufficiali.')+links(['law','gdpr'])+
   B('erase','Erase licence data~Cancella dati patente','jb danger'))+
   box('Rules & sources~Regole e fonti',note([db.version+' · checked '+date(db.verified),db.version+' · verifica '+date(db.verified)])+note('Only the reviewed rules included in this release are used for calculations. A JSON check can confirm an exact match; an external file cannot replace them. Get reviewed updates through Guida releases and confirm current requirements with UMC.~Solo le regole verificate incluse in questa versione sono usate nei calcoli. Il controllo JSON conferma una corrispondenza esatta; un file esterno non può sostituirle. Usa gli aggiornamenti Guida e verifica i requisiti con l’UMC.')+row(B('import','Check JSON against this release~Confronta JSON con questa versione','jb','upload'))+links(Object.keys(db.sources)))
 }
 function view(){
  if(!db)return warn('Unable to load the guide. Study is available.~Guida non caricata. Studio disponibile.');
  const screens={home,profile,docs:documents,pay:payments,driving,revision,services,costs:budget,dates:deadlines,info,help,form:()=>JourneyPDF.wizard({t,tr,box,group,input,pick,note,warn,B,links,s,db})};
  const isStep=tabId.startsWith('step');
  const body=isStep?detail(step(+tabId.slice(4))):screens[tabId]();
  return `<div class="journey ${tabId==='home'?'jhome':'jsub'}" lang="${s.lang?'it':'en'}"><div class="jtop">${tabId==='home'?`<h1>${tr(names.home)}</h1>`:`<div class="jbreadcrumbs">${B('home',names.home,'jl')}<span>/</span><h1>${isStep?tr('Step~Tappa')+' '+tabId.slice(4):tr(names[tabId])}</h1></div>`}${browserStatus()}<div class="jlang">${btn('journey:lang-0','EN',!s.lang?'jl active':'jl','English','aria-pressed="'+(!s.lang)+'"')}${btn('journey:lang-1','IT',s.lang?'jl active':'jl','Italiano','aria-pressed="'+!!s.lang+'"')}</div></div>${error?warn(error):''}${rulesReview?warn('Previously imported rules are no longer active. Your recorded progress and expenses are retained. Affected payment checks are reopened. Recheck dates, paid fees and training requirements with UMC.~Le regole importate in precedenza non sono più attive. Progressi e spese sono conservati. Ricontrolla le ricevute riaperte, le date e i requisiti di guida con l’UMC.')+row(B('ackrules','I will recheck~Ricontrollerò','jl')):''}${F.today()>db.reviewAfter?warn('Check for updated rules before acting.~Verifica nuove regole prima di procedere.'):''}
   ${!s.p.place&&!['profile','home','info','help'].includes(tabId)?row(B('to-profile','Personalise this plan first~Personalizza il percorso','jb solid','route')):''}${body}
   <div class="jfoot">${tabId!=='home'?B('home',names.home,'jl','route'):''}${B('to-info',names.info,'jl','shield-check')}<small>${date(db.verified)} · ${tr('Independent guide · verify with UMC~Guida indipendente · verifica con UMC')}</small></div></div>`
 }
 function importRules(raw){
  try{
   if(!raw||raw.length>450000)throw Error();
   F.validate(original,JSON.parse(raw));
   toast(t('File matches this release. No rules changed.~Il file corrisponde a questa versione. Nessuna regola modificata.'))
  }catch{toast(t('File does not match the reviewed release. No rules changed.~Il file non corrisponde alla versione verificata. Nessuna regola modificata.'))}
 }
 function verify(question,fn){
  approve=fn;
  modal(t('Please confirm~Conferma'),note(question)+row(btn('close',tr('Cancel~Annulla'),'outline')+B('confirm','Confirm~Conferma','jb solid')))
 }
 const message=x=>toast(t(x)),invalid=()=>message('Check the missing or invalid fields.~Controlla i campi mancanti o non validi.');
 function changed(up=false){const pos=window.scrollY;save();render(up);if(!up)window.scrollTo(0,pos)}
 function handle(arg,el){
  const [cmd,v]=arg.split('-'),n=+v;
  if(cmd==='confirm'){const run=approve;approve=null;closeModal();return run?.()}
  if(cmd==='to'){if(page!==5){page=5;trail=[]}navigate(v);return}
  if(cmd==='home')return navigate('home');
  if(cmd==='back')return back();
  if(cmd==='lang'){
   if(n===s.lang)return;
   const tmp=[...document.querySelectorAll('.journey input,.journey select,.journey textarea')].map(e=>[e.id,e.value,e.checked]);
   s.lang=n;changed();
   function recover(){for(const [id,value,checked] of tmp){const el=document.getElementById(id);if(el){el.value=value;el.checked=checked}}}
   recover();if(tabId==='profile'){refreshProfile();recover()}
   if(tabId==='help')$('#j-draft').innerHTML=phrase(+val('phrase'));return
  }
  if(cmd==='erase')return verify('Remove licence records and review reminders? Study progress and external files stay intact.~Eliminare i dati e i promemoria di verifica della patente? Progressi e file esterni restano intatti.',async()=>{
   if(!await G().erase())return message('Erase failed~Cancellazione non riuscita');
   s=F.blank();db=original;error='';unavailable=false;rulesReview=false;navigate('home')
  });
  if(cmd==='remember')return verify('Save this journey in this browser? Anyone using this browser profile can open it. Study exports exclude it.~Salvare in questo browser? Chi usa questo profilo del browser potrà leggere il percorso. Il backup di studio lo esclude.',()=>save(true));
  if(cmd==='import'){G().readRules(importRules);return}
  if(cmd==='ackrules'){rulesReview=false;changed(true);return}
  if(cmd==='profile'||cmd==='stay'){
   const p=values();if(!p.age||!p.nation||!p.res||!p.gear||!p.lic||!p.city||!/^[A-Z]{2}$/.test(p.place)||p.nation==='other'&&!p.stay)return invalid();
   if(['lic','issued','confirm','place','nation','res','stay','age'].some(k=>p[k]!==s.p[k])){s.done[1]=false;s.clearance=false}
   s.p=p;save(cmd==='profile'&&G().canRemember());navigate('step1');return
  }
  if(cmd==='doc'){
   s.docs[v]=!s.docs[v];const receipt=db.fees.find(f=>f.id===v);
   if(receipt){if(s.docs[v])s.budget[v]={paid:(receipt.cents/100).toFixed(2),final:true};else delete s.budget[v]}
   if(v==='training'||v==='pink')s.clearance=false;
   changed();return
  }
  if(cmd==='expiry'){
   const exp=val('expiry-'+v);
   if(exp&&!F.valid(exp))return invalid();
   if(exp)s.expiry[v]=exp;else delete s.expiry[v];
   changed();message('Date updated~Data aggiornata');return
  }
  if(cmd==='dates'){
   const temp={...s.date};
   for(const k of v.split('_')){
    const value=val(k);if(value&&!F.valid(value))return invalid();
    if(value)temp[k]=value;else delete temp[k]
   }
   if((temp.end&&(!temp.issue||temp.end<=temp.issue))||(temp.visit&&temp.filed&&temp.visit>temp.filed))return invalid();
   if(temp.issue!==s.date.issue||temp.end!==s.date.end){s.clearance=false;s.regime='';s.docs.training=false}
   s.date=temp;changed();message('Dates updated~Date aggiornate');return
  }
  if(cmd==='done'){
   const a=step(n);
   if(!a.ok&&!a.done)return message('Check prerequisites, dates and checklist first.~Verifica prima requisiti, date ed elenco.');
   s.done[n]=!a.done;if(s.done[n]){save();navigate('home');return}
   changed();return
  }
  if(cmd==='result'){
   const date=val('result'),pass=val('out')==='pass',k=v==='written'?11:17;
   if(!step(k)?.done||!val('out')||!F.allowed(db,s,v,date,F.today(),true))return message('Confirm the booking step, date range and result first.~Verifica prenotazione, intervallo di date ed esito.');
   s[v].push({date,pass});s.date[v]=date;s.done[k+1]=false;
   if(!pass){s.done[k]=false;delete s.date[v]}changed();return
  }
  if(cmd==='undo')return verify('Remove the latest result and reopen this test?~Rimuovere l’ultimo esito e riaprire la prova?',()=>{s[v].pop();delete s.date[v];const k=v==='written'?11:17;s.done[k]=s.done[k+1]=false;changed()});
  if(cmd==='remind'){
   const d=arg.slice(7),days=d==='all'?milestones().map(x=>x[1]).filter(x=>x>=F.today()):[d];
   if(days.length&&days.every(F.valid))G().remind(days);
   return
  }
  if(cmd==='learn')return act('nav:1');
  if(cmd==='mock')return act('nav:3');
  if(cmd==='study'||cmd==='mistakes'){
   const ids=cmd==='study'?topics[n].ids:mocks().pool;
   return verify('Start a new round? This replaces your current round and retains scores.~Nuova sessione? Sostituirà quella attuale mantenendo i punteggi.',()=>{away();start(cmd==='study'?v:'errors',ids,t('Targeted review~Ripasso mirato'))})
  }
  if(cmd==='regime'){
   const r=val('regime');if(r!==s.regime){s.regime=r;s.clearance=false;s.docs.training=false;s.done[14]=false}changed();return
  }
  if(cmd==='skill'){s.skills[n]=!s.skills[n];changed();return}
  if(cmd==='clearance'){s.clearance=!s.clearance;changed();return}
  if(cmd==='log'){
   const cert=v==='lessons',kind=val(v+'-type'),m={date:val(v+'-date'),minutes:+val(v+'-min'),...(cert?{regime:s.regime,module:+kind}:{kind})};
   if(!kind||!step(13).done||!F.logOK(db,s,m,cert))return message('Complete step 13. Check date, minutes, sequence or private practice conditions.~Completa la tappa 13. Verifica data, minuti, sequenza o condizioni per guide private.');
   s[v].push(m);changed();return
  }
  if(cmd==='remove'){const [key,i]=v.split('_');return verify('Delete session?~Eliminare la guida?',()=>{s[key].splice(+i,1);changed()})}
  if(cmd==='addquote'){
   const q={type:val('type'),name:val('provider'),area:val('area'),slot:val('slot'),price:F.money(val('price')),fee:F.money(val('fee')),terms:val('terms'),checked:val('checked')==='yes'};
   if(!q.name||!q.type||q.price===null||q.fee===null)return message('Enter service, provider and both prices, including zero extras.~Indica servizio, fornitore e prezzi, anche zero per extra.');
   s.quotes.push(q);changed();message('Offer added~Offerta aggiunta');return
  }
  if(cmd==='delquote'){s.quotes.splice(n,1);changed();return}
  if(cmd==='use'){
   const q=s.quotes[n],x=((q.price+q.fee)/100).toFixed(2);
   return verify('Replace the estimate for this service?~Sostituire la stima per il servizio?',()=>{
    if(q.type==='package')s.budget.package=x;else s.budget[q.type]={...s.budget[q.type],plan:x,final:false};save();navigate('costs')
   })
  }
  if(cmd==='budget'){
   const b={package:val('package'),excluded:val('excluded')},prices=[b.package,b.excluded];
   for(const k of F.variable){
    const plan=val('plan-'+k),paid=val('paid-'+k),final=document.getElementById('j-final-'+k).checked;
    if(final&&!paid)return message('Enter the settled amount, even if zero.~Indica il saldo anche se zero.');
    b[k]={plan,paid,final};prices.push(plan,paid)
   }
   if(prices.some(x=>x&&F.money(x)===null))return invalid();
   s.budget=b;changed(true);return
  }
  if(cmd==='ask'){$('#j-response').innerHTML=ask(val('query'));return}
  if(cmd==='select'){$('#j-'+v).focus();$('#j-'+v).select();return}
  if(cmd==='export'||cmd==='print'){
   const isForm=cmd==='print';el.disabled=true;
   JourneyPDF.create({isForm,val,t,s,db,list:list(),dates:milestones(),skills,owners,costsNames,money,date}).then(pdf=>{
    if(!G().savePdf)throw Error();G().savePdf(pdf,isForm)
   }).catch(e=>{message(e.safe||'PDF unavailable. Check fields or use the official blank form.~PDF non disponibile. Controlla i campi o usa il modulo ufficiale.')}).finally(()=>{el.disabled=false})
  }
 }
 function refreshProfile(reset=false){
  const p=values();if(reset)p.confirm='';$('#j-stayField').hidden=p.nation!=='other';$('#j-hints').innerHTML=hints(p,true)
 }
 if(typeof document!=='undefined')document.addEventListener('change',ev=>{
  if(page!==5)return;
  if(tabId==='profile'&&ev.target.id!=='j-confirm')refreshProfile(['j-lic','j-issued'].includes(ev.target.id));
  if(ev.target.id==='j-phrase')$('#j-draft').innerHTML=phrase(+val('phrase'))
 });
 return {init,handle,back,away,enter,open,tab,view,reminder,importRules}
})();
