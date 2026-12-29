/* Guida | shared workflow for Android, the web and MCP. AGPL-3.0-or-later */
'use strict';
const LicenceFlow=(()=>{
 const iso=d=>d.toISOString().slice(0,10),day=86400000;
 function today(d=new Date()){return iso(new Date(+d-d.getTimezoneOffset()*60000))}
 function valid(s){return typeof s==='string'&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&iso(new Date(s))===s}
 function add(s,n=0,days=0){
  if(!valid(s))return '';
  const d=new Date(s),v=d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth()+n,1);
  const end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  d.setUTCDate(Math.min(v,end)+days);return iso(d)
 }
 // Office lookup labels only, not a residence-province list or local procedure verification.
 const officeDirectory=Object.freeze({checked:'2026-12-29',url:'https://www.ilportaledellautomobilista.it/gms/?pp=servizi-online&cp=gsm',choices:Object.freeze({"AL":"Alessandria","AN":"Ancona","AO":"Aosta","AP":"Ascoli Piceno","AQ":"L'Aquila","AR":"Arezzo","AT":"Asti","AV":"Avellino","BA":"Bari","BG":"Bergamo","BI":"Biella","BL":"Belluno","BN":"Benevento","BO":"Bologna","BR":"Brindisi","BS":"Brescia","BZ":"Bolzano","CA":"Cagliari","CB":"Campobasso","CE":"Caserta","CH":"Chieti","CN":"Cuneo","CO":"Como","CR":"Cremona","CS":"Cosenza","CT":"Catania","CZ":"Catanzaro","FE":"Ferrara","FG":"Foggia","FI":"Firenze","FO":"Forli' e Cesena","FR":"Frosinone","GE":"Genova","GO":"Gorizia","GR":"Grosseto","IM":"Imperia","IS":"Isernia","KR":"Crotone","LC":"Lecco","LE":"Lecce","LI":"Livorno","LO":"Lodi","LT":"Latina","LU":"Lucca","MC":"Macerata","MI":"Milano","MN":"Mantova","MO":"Modena","MS":"Massa Carrara","MT":"Matera","NA":"Napoli","NO":"Novara","NU":"Nuoro","OR":"Oristano","PA":"Palermo","PC":"Piacenza","PD":"Padova","PE":"Pescara","PG":"Perugia","PI":"Pisa","PN":"Pordenone","PR":"Parma","PS":"Pesaro e Urbino","PT":"Pistoia","PV":"Pavia","PZ":"Potenza","RA":"Ravenna","RC":"Reggio Calabria","RE":"Reggio nell'Emilia","RG":"Ragusa","RI":"Rieti","RM":"Roma","RN":"Rimini","RO":"Rovigo","SA":"Salerno","SI":"Siena","SO":"Sondrio","SP":"La Spezia","SR":"Siracusa","SS":"Sassari","SV":"Savona","TA":"Taranto","TE":"Teramo","TN":"Trento","TO":"Torino","TR":"Terni","TS":"Trieste","TV":"Treviso","UD":"Udine","VA":"Varese","VB":"Verbano - Cusio - Ossola","VC":"Vercelli","VE":"Venezia","VI":"Vicenza","VR":"Verona","VT":"Viterbo","VV":"Vibo Valentia"})});
 const officeChoice=code=>Object.prototype.hasOwnProperty.call(officeDirectory.choices,String(code||'').toUpperCase())?officeDirectory.choices[String(code).toUpperCase()]:null;
 const blank=()=>({lang:0,p:{},done:{},docs:{},expiry:{},date:{},marks:{},written:[],road:[],lessons:[],extra:[],skills:{},quotes:[],budget:{},regime:'',clearance:false});
 const direct=s=>s.p.lic==='a'&&s.p.confirm==='yes';
 const foreign=s=>['eu','foreign','other'].includes(s.p.lic);
 function eligible(s){
  const p=s.p;
  return !!(p.age==='yes'&&p.nation&&p.lic&&p.gear&&p.place&&p.city&&
   (p.res==='reg'||(p.res==='normal'&&['eu','eea','it'].includes(p.nation)))&&
   (p.nation!=='other'||['valid','long','renew','first'].includes(p.stay))&&
   (!foreign(s)||p.confirm==='yes')&&(p.lic!=='a'||p.confirm))
 }
 function applies(s,c){
  const p=s.p,x=p.nation==='other';
  return !!({all:true,MI:p.place==='MI',stay:x&&['valid','long'].includes(p.stay),receipt:x&&['first','renew'].includes(p.stay),renew:x&&p.stay==='renew',lic:p.lic&&p.lic!=='none',support:p.support==='yes'&&!direct(s),theory:!direct(s)})[c]
 }
 function plan(db,s){
  return db.steps.filter(a=>!direct(s)||![10,11,12].includes(a.id)).map(a=>({...a,
   documents:a.documents.filter(k=>applies(s,db.items[k].condition)),
   after:a.id===13&&direct(s)?[9]:a.after}))
 }
 const passed=(s,k)=>s[k].find(r=>r.pass)?.date||'';
 function dates(db,s){
  const l=db.limits,d=s.date;
  return {medical:s.expiry.fitness||add(d.visit,l[s.p.medical]||0)&&(['ordinary','cml'].includes(s.p.medical)?add(d.visit,l[s.p.medical]):''),
   slip:!direct(s)&&s.p.place==='MI'&&!s.docs.slip?add(d.register||d.filed,0,l.receipt):'',
   written:!direct(s)?add(d.filed,l.theory):'',
   permit:d.end||add(d.issue||passed(s,'written'),l.permit),
   earliest:add(d.issue,l.wait),novice:add(d.license,l.novice)}
 }
 function attempts(db,s,k,now=today()){
  const l=db.limits,d=dates(db,s),test=k==='written',arr=s[k],last=arr[arr.length-1];
  const start=test?s.date.filed:d.earliest,until=test?d.written:d.permit;
  const from=last&&!last.pass?add(last.date,l.wait):start;
  const passed=!!last?.pass,count=Math.max(0,l[k]-arr.length);
  const expired=!!until&&now>until;
  return {from,until,count,passed,expired,open:!!(from&&until&&from<=until&&count&&!passed&&!expired)}
 }
 function allowed(db,s,k,date,now=today(),result=false){
  const a=attempts(db,s,k,result?date:now);
  return !!(valid(date)&&a.open&&date>=a.from&&date<=a.until&&(!result||date<=now))
 }
 function modules(db,s){
  const r=db.regimes[s.regime];
  return !r?[]:r.hours.map((h,i)=>({name:r.modules[i],goal:h*60,minutes:s.lessons.filter(m=>m.regime===s.regime&&m.module===i&&within(db,s,m.date)).reduce((a,b)=>a+b.minutes,0)}))
 }
 function within(db,s,date){return !!(valid(date)&&s.date.issue&&date>=s.date.issue&&date<=dates(db,s).permit)}
 function trained(db,s){return s.regime==='exempt'||(!!db.regimes[s.regime]&&modules(db,s).every(x=>x.minutes>=x.goal))}
 function logOK(db,s,m,cert,now=today()){
  if(!within(db,s,m.date)||m.date>now||!Number.isInteger(m.minutes)||m.minutes<1||m.minutes>600)return false;
  if(!cert)return m.kind==='pro'||(s.clearance&&s.regime&&s.docs.pink&&(!db.regimes[s.regime]?.requiresCertificateBeforePrivate||(s.docs.training&&validTraining(db,{...s,lessons:s.lessons.filter(r=>r.date<=m.date)}))));
  if(!modules(db,s)[m.module]||m.regime!==s.regime||m.minutes%db.regimes[s.regime].unitMinutes)return false;
  const records=s.lessons.filter(a=>a.regime===m.regime);
  if(records.filter(a=>a.date===m.date).reduce((n,a)=>n+a.minutes,m.minutes)>db.regimes[s.regime].dailyMinutes)return false;
  if(s.regime!=='new')return true;
  const past=i=>records.filter(a=>a.module===i&&a.date<=m.date&&within(db,s,a.date)).reduce((n,a)=>n+a.minutes,0);
  return (m.module===0||past(0)>=60*db.regimes.new.hours[0])&&(m.module!==2||past(1)>=60)
 }
 function validTraining(db,s){
  if(!trained(db,s))return false;
  if(s.regime==='exempt')return true;
  let t={...s,lessons:[]};
  for(let m of s.lessons.filter(m=>m.regime===s.regime).sort((a,b)=>a.date.localeCompare(b.date))){
   if(!logOK(db,t,m,true))return false;t.lessons.push(m)
  }
  return true
 }
 function readiness(db,s,now=today()){
  const d=dates(db,s),ans={},dt=s.date;
  const past=x=>valid(x)&&x<=now;
  for(const a of plan(db,s)){
   const id=a.id,dep=a.after.filter(n=>!ans[n]?.done);
   let missing=a.documents.filter(k=>!s.docs[k]);
   const expired=a.documents.filter(k=>s.expiry[k]&&s.expiry[k]<(id<=9&&dt.filed?dt.filed:id===18&&dt.license?dt.license:now));
   const special=({
    1:eligible(s),4:valid(dt.appointment)&&['ordinary','cml'].includes(s.p.medical),
    5:past(dt.visit)&&!!d.medical&&d.medical>=(dt.filed||now),
    8:valid(dt.desk),9:past(dt.filed)&&dt.filed>=dt.visit&&dt.filed<=d.medical,
    11:!!passed(s,'written')||allowed(db,s,'written',dt.written,dt.written),
    12:!!passed(s,'written')&&passed(s,'written')>=dt.filed&&passed(s,'written')<=d.written,
    13:past(dt.issue)&&dt.issue>=(passed(s,'written')||dt.filed)&&d.permit>dt.issue,
    14:validTraining(db,s),15:s.extra.some(r=>within(db,s,r.date)),
    17:!!passed(s,'road')||allowed(db,s,'road',dt.road,dt.road),
    18:!!passed(s,'road')&&passed(s,'road')>=d.earliest&&passed(s,'road')<=d.permit&&past(dt.license)&&dt.license>=passed(s,'road')
   })[id]??true;
   const ok=!dep.length&&!missing.length&&!expired.length&&special;
   ans[id]={...a,dep,missing,expired,special,ok,done:ok&&!!s.done[id]}
  }
  return Object.values(ans)
 }
 function money(x){
  const str=String(x??'').trim().replace(',','.');
  if(!/^\d{1,6}(\.\d{1,2})?$/.test(str))return null;
  const [whole,frac='']=str.split('.');return Number(whole)*100+Number(frac.padEnd(2,'0'))
 }
 const variable=['history','photos','visit','required','extra','vehicle','escort','expenses','repeat'];
 function costs(db,s){
  const lines=[...db.fees.map(f=>f.id),...variable].map(k=>{
   const f=db.fees.find(f=>k===f.id),entry=s.budget[k]||{},quote=f?f.cents:money(entry.plan);
   const actual=money(entry.paid)??(f&&s.docs[k]?f.cents:0),known=quote!==null||!!entry.final;
   const left=entry.final?0:Math.max((quote??0)-actual,0);
   return {k,quote,actual,left,known}
  });
  const sum=k=>lines.reduce((c,r)=>c+r[k],0),actual=sum('actual'),left=sum('left'),estimate=actual+left;
  const pkg=money(s.budget.package),extras=money(s.budget.excluded);
  const full=pkg!==null&&extras!==null?pkg+extras:null;
  const missing=lines.filter(x=>!x.known).map(x=>x.k);
  return {lines,actual,left,estimate,missing,full,saving:!missing.length&&full!==null?full-estimate:null}
 }
 // Imports can only change existing content, never code, routing, owners or the set of linked hosts.
 function validate(db,v){
  if(v.schema!==1||!valid(v.verified)||!valid(v.reviewAfter)||v.reviewAfter<v.verified||!/^[\d.]{1,24}$/.test(v.version))throw Error('version');
  function match(a,b){
   if(a===null)return b===null||valid(b);
   if(Array.isArray(a))return Array.isArray(b)&&b.length===a.length&&a.every((e,i)=>match(e,b[i]));
   if(typeof a==='object')return b&&typeof b==='object'&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.prototype.hasOwnProperty.call(b,k)&&match(a[k],b[k]));
   return typeof a==='string'?typeof b==='string'&&b.length<3000:b===a
  }
  const normalized=JSON.parse(JSON.stringify(v));
  for(let k in db.sources){
   const u=new URL(v.sources[k].url);
   if(u.origin!==new URL(db.sources[k].url).origin||u.username||u.password||u.protocol!=='https:')throw Error('host')
  }
  for(const k in db.limits){
   if(!Number.isInteger(v.limits[k])||v.limits[k]<1||v.limits[k]>365)throw Error('limits');
   normalized.limits[k]=db.limits[k]
  }
  for(const k in db.regimes){
   const h=v.regimes[k].hours;
   if(h.length!==db.regimes[k].hours.length||!h.every(n=>Number.isInteger(n)&&n>=1&&n<=50))throw Error('hours');
   for(const field of ['dailyMinutes','unitMinutes','requiresCertificateBeforePrivate']){
    const value=v.regimes[k][field];
    if(field==='requiresCertificateBeforePrivate'?typeof value!=='boolean':(!Number.isInteger(value)||value<1||value>600))throw Error('policy');
    normalized.regimes[k][field]=db.regimes[k][field]
   }
   normalized.regimes[k].hours=db.regimes[k].hours
  }
  db.fees.forEach((f,i)=>{
   const n=v.fees[i];if(n.id!==f.id||!Number.isInteger(n.cents)||n.cents<1||n.cents>100000||!/^[A-Z0-9]{2,10}$/.test(n.code))throw Error('fee');
   normalized.fees[i].cents=f.cents
  });
  if(!match(db,normalized))throw Error('shape');
  for(const [i,t] of v.steps.entries())for(const k of ['actor','sources','documents','fees'])if(JSON.stringify(t[k])!==JSON.stringify(db.steps[i][k]))throw Error('structure');
  for(let k in db.items)if(v.items[k].condition!==db.items[k].condition||v.items[k].src!==db.items[k].src)throw Error('item');
  return v
 }
 return {officeDirectory,officeChoice,iso,today,valid,add,blank,direct,foreign,eligible,applies,plan,passed,dates,attempts,allowed,modules,within,trained,logOK,validTraining,readiness,money,variable,costs,validate}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LicenceFlow;
