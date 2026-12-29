/* Guida · Patente B — 26 Dec 2026. SPDX-License-Identifier: AGPL-3.0-or-later */
'use strict';
const TITLES=[['Information signs','Segnali di indicazione',4267],['Mandatory signs','Segnali di obbligo',4151],['Warning signs','Segnali di pericolo',4057],['Prohibition signs','Segnali di divieto',4105],['Priority signs','Segnali di precedenza',4191],['Roadworks','Segnali temporanei',4330],['Road markings','Segnaletica orizzontale',4210],['Additional panels','Pannelli integrativi',4349],['Following distance','Distanza di sicurezza'],['Overtaking','Sorpasso'],['Speed limits & rail crossings','Velocità e passaggi a livello'],['Stopping & parking','Fermata e sosta'],['Traffic rules & manoeuvres','Norme di circolazione'],['Lights & dashboard','Luci e spie',4581],['Traffic lights & police','Semafori e agenti',4240],['Roads, vehicles & duties','Strade, veicoli e doveri',4003],['Fitness to drive & first aid','Idoneità e primo soccorso'],['Accident prevention','Prevenzione degli incidenti'],['Safety equipment','Dispositivi di sicurezza'],['Vehicle maintenance','Manutenzione del veicolo'],['Motorways & breakdowns','Autostrade e avaria'],['Licences & documents','Patenti e documenti'],['Insurance & liability','Assicurazione e responsabilità'],['Fuel & environment','Consumi e ambiente'],['Junctions & right of way','Precedenza agli incroci',4448]]
const ORDER=[15,2,3,1,4,0,5,7,6,14,10,8,12,24,9,11,20,13,18,19,17,16,21,22,23];
const MODES=['Bilingual','Italian first','Italian only','Guided'],SETS={mix:'Mixed topics',due:'Due for review',errors:'Mistakes',saved:'Bookmarks',gaps:'Language gaps',wording:'Italian wording',rule:'Driving rules',community:'Independent exercises / Esercizi originali'};
const DAY=86400000,STORE='guida.v1';
let bank=Object.create(null),all=[],topics=[],figures,study,words,lookup,lessons=[],S;
function setup(src){
 questions=src.bank;vocabulary=src.words;study=src.study;figures=src.figures;topicReviews=study.reviews;
 topics=Object.keys(topicReviews).map((topic,i)=>({name:TITLES[i][0],it:TITLES[i][1],topic,i,ids:[],img:questions.find(c=>c.id===TITLES[i][2])?.image}));
 for(let c of questions){
  const t=topics.find(t=>t.topic===c.topic);
  for(let a of c.statements){
   const n=a.number;
   bank[n]={n,t:t.i,card:c.id,base:c.base_id||c.id,img:c.image,examImg:a.exam_image===undefined?c.image:a.exam_image,official:a.official!==false,it:a.italian_text,en:a.english_translation,a:a.answer==='VERO',why:a.explanation,perche:a.explanation_it,clause:a.clause?.text,warning:a.warn,warnIt:a.warn_it};
   t.ids.push(n);all.push(n)
  }
 }
 words=[...buildTopicVocabMap().values()].sort((a,b)=>(b.f||0)-(a.f||0));
 lookup=new Map(words.map((w,i)=>[normal(w.term),i]));
 choiceCache.clear();evidenceCache.clear();indexPairs();
 lessons=topics.map(sectionsFor);videos=src.videos||[];videoIndex=null;
}
function normal(s){return String(s||'').toLowerCase().replace(/’/g,"'").trim()}
function simple(s){return normal(s).normalize('NFD').replace(/\p{M}/gu,'')}
function tokens(q){
 if(q.parts)return q.parts;
 const a=[...q.it.matchAll(/[\p{L}\d]+/gu)],parts=[];
 for(let i=0;i<a.length;i++){
  for(let j=Math.min(i+2,a.length-1);j>=i;j--){
   const begin=a[i].index,end=a[j].index+a[j][0].length;
   const id=lookup.get(normal(q.it.slice(begin,end)));
   if(id!==undefined){parts.push({begin,end,id});i=j;break}
  }
 }
 return q.parts=parts
}
function matchesFor(id){
 const term=normal(words[id].term);
 const re=new RegExp('(?:^|[^\\p{L}\\d])'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^\\p{L}\\d])','u');
 return all.filter(n=>re.test(normal(bank[n].it)))
}
function sectionsFor(t){
 const entry=topicReviews[t.topic],its=reviewItBlocks(t.topic);
 const headings=entry.it.split('\n').filter(l=>/^#+ /.test(l)).map(l=>l.replace(/^#+ /,''));
 let items=[],p=[],h=-1;
 function block(src,kind='p'){
  if(!src.trim()||!items.length)return;
  const it=its[entry.pairs?.[reviewBlockHash(src)]]||'';
  if(it)items.at(-1).blocks.push({kind,en:src,it})
 }
 function flush(){if(p.length)block(p.join(' '));p=[]}
 for(let l of entry.en.replace(/\r/g,'').split('\n')){
   let m;if(m=l.match(/^#+ (.*)$/)){flush();items.push({title:m[1],it:/^The US bridge/.test(m[1])?'':headings[++h],blocks:[]});continue}
   if(!l.trim()){flush();continue}
   if(l.trimStart().startsWith('![')){
     flush();for(const m of l.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g))if(figures[m[2]]&&items.length)items.at(-1).blocks.push({kind:'figure',img:m[2],caption:m[1]});continue
   }
   if(m=l.match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/)){flush();block(m[1].trim(),'bullet');continue}
   if(l.startsWith('>')){flush();block(l.slice(1).trim(),'note');continue}
   p.push(l.trim())
 }
 flush();return items.filter(s=>s.blocks.length)
}
// Index the first matching block once per topic. Quiz reviews and the
// video practice sets use the same alignment without repeated text hashing.
const sectionIndexes=new WeakMap();
function sectionFor(q){
 const hash=topicReviews[topics[q.t].topic].claims?.[q.n],list=lessons[q.t];
 if(!sectionIndexes.has(list)){
  const byHash=new Map(),byImage=new Map();
  list.forEach((s,i)=>s.blocks.forEach(b=>{
   if(b.en){const h=reviewBlockHash(b.en);if(!byHash.has(h))byHash.set(h,i)}
   if(b.img&&!byImage.has(b.img))byImage.set(b.img,i)
  }));
  sectionIndexes.set(list,{byHash,byImage})
 }
 const m=sectionIndexes.get(list);
 return m.byHash.get(hash)??m.byImage.get(q.img)??0
}
function contrast(q){
 const a=normal(q.it).split(/\s+/);
 const rank=n=>{const b=normal(bank[n].it).split(/\s+/);return b.filter(w=>a.includes(w)).length/(a.length+b.length)};
 return topics[q.t].ids.filter(n=>bank[n].base===q.base&&bank[n].img===q.img&&bank[n].a!==q.a).sort((a,b)=>rank(b)-rank(a))[0]
}
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function shift(delta){const d=new Date();d.setDate(d.getDate()+delta);return d}
function streak(){let i=S.days[day()]?0:1,c=0;while(S.days[day(shift(-i))]&&i<5000){i++;c++}return c}
function fresh(){return {version:1,video:freshVideos(),goal:20,size:10,mode:3,rate:.9,dark:false,original:false,studio:false,mix:'topics',round:null,exam:null,days:{},history:[],scores:{},stars:{},deck:{},lex:{},skills:{},course:null,drive:{},read:{},scenes:{},lang:0}}
function book(n){return S.scores[n]||{seen:0,correct:0,run:0,solo:0,won:0}}
function subset(key){
 const now=Date.now();
 if(key==='mix')return all;
 if(key==='community')return all.filter(n=>!bank[n].official);
 if(key==='due')return all.filter(n=>book(n).due<=now);
 if(key==='errors')return all.filter(n=>book(n).weak);
 if(key==='wording'||key==='rule')return all.filter(n=>book(n).weak&&book(n).cause===(key==='rule'?'rule':'it'));
 if(key==='gaps')return all.filter(n=>book(n).gap);
 if(key==='saved')return all.filter(n=>S.stars[n]);
 return topics[+key]?.ids||[]
}
function newRound(key='mix',custom,caption){
 let ids=choose(custom||subset(key),S.size,key==='mix'&&!custom&&!Object.keys(S.scores).length);
 if(!ids.length)return false;
 S.round={ids,i:0,key,caption:caption||SETS[key]||topics[+key]?.name||'Practice',answers:{},reveal:false,helped:false,promptTime:Date.now()};
 return true
}
function loadExamHistory(){return S.history.map(h=>({items:h.ids.map(n=>({n}))}))}
function examMix(){return S.mix}
function beginExam(now=Date.now()){
 const ids=buildExamItems().map(x=>x.stmt.number);
 S.exam={ids,i:0,answers:{},flags:{},start:now,end:now+EXAM_SECONDS*1000,novel:ids.filter(n=>!book(n).seen).length}
}
function wrong(e){return e.ids.filter(n=>e.answers[n]!==bank[n].a)}
function finishExam(now=Date.now()){
 let e=S.exam;if(!e)return;
 for(let n of e.ids)if(typeof e.answers[n]==='boolean')record(n,e.answers[n]===bank[n].a,false,now);
 e.finished=Math.min(e.end,now);S.history=[e,...S.history].slice(0,40);S.exam=null
}
function stats(ids){
 let seen=0,total=0,right=0,solo=0,won=0,mastered=0;
 for(let n of ids){let s=book(n);if(s.seen)seen++;if(s.soloRun>=2)mastered++;total+=s.seen;right+=s.correct;solo+=s.solo;won+=s.won}
 return {seen,total,right,solo,won,mastered}
}
function percent(a,b){return b?Math.round(a/b*100)+'%':'—'}
function dueDeck(){return Object.keys(S.deck).filter(id=>S.deck[id].due<=Date.now()).map(Number)}
