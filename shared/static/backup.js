/* SPDX-License-Identifier: AGPL-3.0-or-later. Offline, versioned progress. */
'use strict';
function restore(raw){
 const s=fresh(),now=Date.now();
 s.restoreNotice=raw?.restoreNotice===true;
 const check=v=>{if(!v)throw Error('Invalid or incompatible backup')};
 const counter=(v,limit=1e8)=>{check(Number.isSafeInteger(v)&&v>=0&&v<=limit);return v};
 const time=t=>counter(t,8640000000000000);
 const index=(v,l)=>counter(v,l-1);
 const fields=ob=>Object.entries(ob||{});
 const levels=raw?.progress||raw?.data?.progress;
 if(levels?.L1||levels?.L2||levels?.L3){
  for(let l of ['L3','L2','L1'])for(let card of Object.values(levels[l]||{}))for(const [n,p] of fields(card.st)){
   if(!bank[n]||!p?.seen||s.scores[n])continue;
   s.scores[n]={seen:counter(p.seen),correct:counter(p.correct,p.seen),run:counter(p.streak||0,p.seen),weak:p.correct<p.seen&&!(p.streak>=2),due:0,solo:0,won:0}
  }
  check(Object.keys(s.scores).length);return s
 }
 check(raw?.version===1&&raw.scores&&raw.days);
 if([5,10,15,20,25,30,40,50,60,100].includes(raw.goal))s.goal=raw.goal;
 if([5,10,20,30].includes(raw.size))s.size=raw.size;
 if([.65,.75,.9,1,1.15].includes(raw.rate))s.rate=raw.rate;
 s.mode=index(raw.mode,4);s.lang=index(raw.lang||0,3);s.dark=!!raw.dark;s.original=!!raw.original;s.studio=!!raw.studio;
 if(raw.mix==='random')s.mix='random';
 for(let [n,p] of fields(raw.scores))if(bank[n])s.scores[n]={seen:counter(p.seen),correct:counter(p.correct,p.seen),run:counter(p.run,p.seen),due:time(p.due),last:time(p.last||0),solo:counter(p.solo,p.seen),won:counter(p.won,p.solo),lastGuess:!!p.lastGuess,weak:!!p.weak,gap:!!p.gap,assisted:!!p.assisted,mem:memoryOK(p.mem),soloRun:counter(p.soloRun??(p.solo===p.seen?p.run:0),p.seen),cause:GuidaCoach.causes.includes(p.cause)?p.cause:'',helpCount:counter(p.helpCount||0,p.seen),guessCount:counter(p.guessCount||0,p.seen),seconds:counter(p.seconds||0,300*p.seen),timed:counter(p.timed||0,p.seen)};
 for(let [k,d] of fields(raw.days))if(/^\d{4}-\d\d-\d\d$/.test(k))s.days[k]=counter(d);
 for(let [n,on] of fields(raw.stars))if(bank[n]&&on)s.stars[n]=true;
 for(let [i,w] of fields(raw.deck))if(String(+i)===i&&words[+i])s.deck[i]={run:counter(w.run),due:time(w.due)};
 for(let [i,w] of fields(raw.lex))if(String(+i)===i&&words[+i])s.lex[i]={run:counter(w.run),due:time(w.due),mem:memoryOK(w.mem),tries:counter(w.tries),hits:counter(w.hits,w.tries),task:skillKeys.includes(w.task)?w.task:null};
 for(let k of skillKeys)if(raw.skills?.[k]){const v=raw.skills[k];s.skills[k]={tries:counter(v.tries),hits:counter(v.hits,v.tries)}}
 s.scenes=GuidaCoach.cleanScenario(raw.scenes,GuidaScenarios.map(q=>q.id));
 s.video=restoreVideos(raw.video);
 s.course=restoreCourse(raw.course);
 for(let [i,on] of fields(raw.drive))if(on&&DRIVE_CARDS.some(c=>c.id===i))s.drive[i]=true;
 for(let [i,on] of fields(raw.read))if(on&&/^\d\d?-\d\d?$/.test(i))s.read[i]=true;
 function sheet(r,isExam){
  check(Array.isArray(r.ids)&&r.ids.length>0&&r.ids.length<=30&&r.ids.every(n=>typeof n==='string'&&bank[n])&&new Set(r.ids).size===r.ids.length);
  const a={ids:r.ids,i:counter(r.i,r.ids.length-(isExam?1:0)),answers:{},flags:{}};
  for(let n of a.ids){
   if(r.flags?.[n])a.flags[n]=true;
   const v=r.answers[n];if(v===undefined)continue;
   if(isExam){check(typeof v==='boolean');a.answers[n]=v}
   else{check(typeof v.guess==='boolean');a.answers[n]={guess:v.guess,helped:!!v.helped,unsure:!!v.unsure,ok:v.guess===bank[n].a}}
  }
  if(isExam){check(a.ids.length===30);a.start=time(r.start);a.end=a.start+EXAM_SECONDS*1000;if(r.finished)a.finished=time(r.finished);if(r.novel!==undefined)a.novel=counter(r.novel,30)}
  else{a.promptTime=Date.now();a.caption=String(r.caption||'Practice').slice(0,100);a.key=String(r.key).slice(0,22);a.reveal=!!r.reveal;a.helped=!!r.helped;a.unsure=!!r.unsure;a.extraHelp=!!r.extraHelp;check(a.ids.slice(0,a.i).every(n=>a.answers[n]))}
  return a
 }
 if(raw.round)s.round=sheet(raw.round,false);
 if(raw.exam){
  try{
   const active=sheet(raw.exam,true);
   check(active.ids.every(n=>bank[n].official)&&active.start<=now&&!Object.prototype.hasOwnProperty.call(raw.exam,'finished'));
   s.exam=active
  }catch{s.restoreNotice=true}
 }
 // Preserve compatible legacy practice results, but exclude invalid clocks,
 // incomplete history and any malformed records without losing other study data.
 if(raw.history!=null&&!Array.isArray(raw.history))s.restoreNotice=true;
 for(const e of Array.isArray(raw.history)?raw.history.slice(0,40):[]){
  try{const h=sheet(e,true);check(Number.isFinite(h.finished)&&h.start<=h.finished&&h.finished<=h.end&&h.finished<=now);s.history.push(h)}
  catch{s.restoreNotice=true}
 }
 return s
}
