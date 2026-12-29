/* SPDX-License-Identifier: AGPL-3.0-or-later. Local, evidence-based study coach. */
'use strict';
const GuidaCoach=(()=>{
 const DAY=86400000, causes=['it','rule','slip','figure','sign','guess'];
 const pct=(n,d)=>d?Math.round(n*100/d):null;
 function assess(rows,scores={},history=[],now=Date.now()){
  const byId=new Map(),groups=new Map();
  for(const q of rows){if(!q.official)continue;byId.set(q.id,q);if(!groups.has(q.topic))groups.set(q.topic,[]);groups.get(q.topic).push(q)}
  const metrics=items=>{
   let seen=0,solo=0,won=0,retained=0,weak=0,due=0,guessed=0,seconds=0,timed=0,assisted=0;
   const mistakes=Object.fromEntries(causes.map(k=>[k,0])),concepts=new Set(),covered=new Set();
   for(const q of items){const p=scores[q.id]||{},c=q.concept||q.id;concepts.add(c);
    if(p.seen){seen++;covered.add(c);solo+=p.solo||0;won+=p.won||0;assisted+=p.helpCount||0;guessed+=p.guessCount||0;seconds+=p.seconds||0;timed+=p.timed||0;
     if(p.weak){weak++;if(mistakes[p.cause]!==undefined)mistakes[p.cause]++}
     if(p.due<=now)due++;
     if(p.soloRun>=2&&!p.weak&&p.due>now)retained++;
    }
   }
   return {total:items.length,seen,solo,won,independent:pct(won,solo),retained,weak,due,guessed,assisted,meanSeconds:timed?Math.round(seconds/timed):null,concepts:concepts.size,covered:covered.size,mistakes};
  };
  const topics=[...groups].map(([topic,items])=>({topic,...metrics(items)}));
  // Evidence is deliberately separate from historical practice-only mocks and from modelled pass probability.
  const officialMocks=history.filter(h=>Number.isFinite(h.start)&&h.start>=0&&Number.isFinite(h.finished)&&h.finished>=h.start&&h.finished<=h.start+20*60*1000&&h.finished<=now&&Array.isArray(h.ids)&&h.ids.length===30&&new Set(h.ids).size===30&&h.ids.every(id=>byId.has(id))).sort((a,b)=>b.finished-a.finished);
  const recent=officialMocks.slice(0,5).map(h=>{
   const errors=h.ids.filter(id=>typeof h.answers?.[id]!=='boolean'||h.answers[id]!==byId.get(id).answer).length;
   return {errors,pass:errors<=3,daysAgo:Math.floor((now-h.finished)/DAY),novel:Number.isInteger(h.novel)&&h.novel>=0&&h.novel<=30?h.novel:null,elapsed:Math.round((h.finished-h.start)/1000)};
  });
  const distinct=new Set(officialMocks.slice(0,5).flatMap(h=>h.ids)).size;
  const total=metrics([...byId.values()]);
  const streak=recent.findIndex(h=>!h.pass),passes=streak<0?recent.length:streak;
  const recentThree=recent.slice(0,3);
  const freshEvidence=recentThree.length===3&&recentThree.every(h=>h.daysAgo<=14&&h.pass&&h.novel!==null)&&recentThree.reduce((n,h)=>n+h.novel,0)>=30;
  const stage=recent.length<3?'gather':freshEvidence&&total.solo>=90&&total.independent>=90?'target':'revise';
  return {total,topics,recent,distinct,passes,excluded:history.length-officialMocks.length,stage,freshEvidence};
 }
 function plan(rows,scores,history,limit=10,now=Date.now()){
  limit=Math.max(1,Math.min(30,Number.isInteger(limit)?limit:10));
  const evidence=assess(rows,scores,history,now);
  const topics=evidence.topics.sort((a,b)=>{
   const risk=t=> (1-t.covered/Math.max(1,t.concepts))*2 + (t.weak+t.due)/Math.max(1,t.seen) + (t.independent===null?1:1-t.independent/100);
   return risk(b)-risk(a)||a.topic-b.topic;
  });
  const chosen=[],ids=new Set(),concepts=new Set(),texts=new Set();
  const normalized=q=>String(q.it||q.id).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const rank=q=>{const p=scores[q.id];return !p?.seen?2:p.due<=now?(p.weak?0:1):p.weak?3:4};
  const pools=new Map(topics.map(t=>[t.topic,rows.filter(q=>q.official&&q.topic===t.topic).sort((a,b)=>rank(a)-rank(b)||((scores[a.id]?.due||0)-(scores[b.id]?.due||0))||a.id.localeCompare(b.id))]));
  for(const relax of [false,true])for(let turn=0;turn<limit&&chosen.length<limit;turn++){
   let added=false;
   for(const t of topics){const q=pools.get(t.topic).find(q=>!ids.has(q.id)&&!texts.has(normalized(q))&&(relax||!concepts.has(q.concept||q.id)));if(!q)continue;
    chosen.push(q.id);ids.add(q.id);concepts.add(q.concept||q.id);texts.add(normalized(q));added=true;if(chosen.length===limit)break;}
   if(!added)break;
  }
  return chosen;
 }
 function cleanScenario(raw,allowed){
  const out={};for(const id of allowed){const x=raw?.[id];if(x&&Number.isInteger(x.tries)&&x.tries>0&&x.tries<=100000&&Number.isInteger(x.correct)&&x.correct>=0&&x.correct<=x.tries)out[id]={tries:x.tries,correct:x.correct}}
  return out;
 }
 // Portable authenticated ciphertext for study progress only. No account or licence documents.
 const iterations=600000,encode={encode:s=>new TextEncoder().encode(s)},decode={decode:a=>new TextDecoder('utf-8',{fatal:true}).decode(a)};
 const b64=a=>{let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)};
 const un64=s=>{if(typeof s!=='string'||s.length>20000000||s.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Invalid encrypted backup');return Uint8Array.from(atob(s),x=>x.charCodeAt(0))};
 const label=()=>encode.encode('Guida study backup v1');
 async function key(password,salt){
  if(typeof password!=='string'||password.length<12||password.length>256)throw Error('Use 12–256 characters');
  const material=await crypto.subtle.importKey('raw',encode.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function seal(state,password){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await key(password,salt);
  const data=encode.encode(JSON.stringify(state));if(data.length>10000000)throw Error('Backup too large');
  const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:label()},k,data));
  return JSON.stringify({format:'guida-study-encrypted',version:1,kdf:'PBKDF2-SHA256',iterations,salt:b64(salt),iv:b64(iv),ciphertext:b64(sealed)});
 }
 async function open(raw,password){
  if(raw?.format!=='guida-study-encrypted'||raw.version!==1||raw.kdf!=='PBKDF2-SHA256'||raw.iterations!==iterations)throw Error('Invalid encrypted backup');
  const salt=un64(raw.salt),iv=un64(raw.iv),ciphertext=un64(raw.ciphertext);
  if(salt.length!==16||iv.length!==12||ciphertext.length<16||ciphertext.length>10000016)throw Error('Invalid encrypted backup');
  const out=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:label()},await key(password,salt),ciphertext);
  return JSON.parse(decode.decode(out));
 }
 return {assess,plan,causes,cleanScenario,seal,open};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GuidaCoach;
