/* Guida 2.0. SPDX-License-Identifier: AGPL-3.0-or-later.
   Short offline retrieval sessions. Explanations and examples stay separate from the exam. */
'use strict';
let training=false,trainingHome=2,drillFilter='mixed';
const skillNames={mixed:'Mixed',meaning:'Meaning',gap:'Fill a gap',type:'Write',listen:'Listen'};
const skillKeys=['meaning','gap','type','listen'];
const evidenceCache=new Map(),choiceCache=new Map();
const wordCount=(n,end='')=>n+(n===1?' word':' words')+end;
function nextTask(id,fallback){
 const w=S.lex[id];
 if(!w?.task)return fallback;
 const path=w.run>0?{meaning:'gap',gap:'type',type:'listen',listen:'type'}:{meaning:'meaning',gap:'meaning',type:'gap',listen:'type'};
 return path[w.task]||fallback
}
function examplesOf(id){
 if(!evidenceCache.has(id)){
  const term=normal(words[id].term);
  const hits=[];
  for(const n of matchesFor(id)){
   const q=bank[n];if(!q.a)continue;
   const source=q.it.toLowerCase().replace(/’/g,"'"),from=source.indexOf(term),end=from+term.length;
   if(from<0||source.lastIndexOf(term)!==from||/\bnon\s+$/i.test(source.slice(0,from)))continue;
   if(/[\p{L}\d]/u.test(source[from-1]||'')||/[\p{L}\d]/u.test(source[end]||''))continue;
   hits.push({n,from,end})
  }
  hits.sort((a,b)=>bank[a.n].it.length-bank[b.n].it.length);
  evidenceCache.set(id,hits)
 }
 return evidenceCache.get(id)
}
function sampleFor(id,seed=0){
 const a=examplesOf(id);
 return a.length?a[seed%Math.min(a.length,6)]:undefined
}
function sentenceHTML(hit,reveal){
 if(!hit)return '';
 const q=bank[hit.n];
 return `<div class="ex-line" lang="it">${esc(q.it.slice(0,hit.from))}${reveal?`<mark>${esc(q.it.slice(hit.from,hit.end))}</mark>`:'<span class="blank" aria-label="missing words">•••••</span>'}${esc(q.it.slice(hit.end))}</div>`
}
function exampleHTML(hit){
 if(!hit||S.round?.ids[S.round.i]===hit.n&&!S.round.answers[hit.n])return '';
 const q=bank[hit.n];
 return `<div class="real-example"><div class="split"><b>In context · ${q.n} · Vero</b>${say(q.it)}</div>
 ${q.img?img(q.img,'Related figure','drill-sign'):''}${sentenceHTML(hit,true)}<p>${esc(q.en)}</p></div>`
}
function relevantWords(n){
 const ids=[...new Set(tokens(bank[n]).map(t=>t.id))];
 return ids.sort((a,b)=>Number(pairInfo.has(b))-Number(pairInfo.has(a)))
}
function guideQueue(){
 let found=[];
 for(const n of subset('wording').sort((a,b)=>book(b).last-book(a).last).slice(0,6))found.push(...relevantWords(n).slice(0,2));
 return [...new Set(found)]
}
function wordSelection(pool){
 let time=Date.now();
 return shuffleFirst([...new Set(pool)],pool.length).sort((a,b)=>{
  const rank=i=>{const w=S.lex[i]||S.deck[i];return !w?1:w.due<=time?0:2};
  return rank(a)-rank(b)||((S.lex[a]?.due||0)-(S.lex[b]?.due||0))
 })
}
function challengeSet(ids,kind,focus=false){
 // Stagger the two sides of each pair. A correction reappears after other items.
 const seeds=[...new Set(ids)].filter(i=>words[i]);
 const result=[];
 const add=(id,task,repeat=false)=>{
  let seed=Math.floor(Math.random()*1e6);
  // Never use an unfinished theory question as the answer key for a drill.
  const current=S.round?.ids[S.round.i];
  if(current&&!S.round.answers[current]&&sampleFor(id,seed)?.n===current)seed++;
  if(task==='gap'&&(!sampleFor(id,seed)||current&&!S.round.answers[current]&&sampleFor(id,seed)?.n===current))task='type';
  result.push({id,task,seed,repeat})
 };
 if(!seeds.length)return [];
 if(focus){
  const one=seeds[0],other=pairInfo.get(one)?.other;
  add(one,kind==='mixed'?'meaning':kind);
  if(other!==undefined)add(other,kind==='mixed'?'gap':kind);
  if(kind==='mixed'){add(one,'type',true);add(one,'listen',true)}
 }else{
  const kinds=['meaning','gap','type','listen','gap'];
  const chosen=seeds.slice(0,5);
  for(const [j,id] of chosen.entries())add(id,kind==='mixed'?nextTask(id,kinds[j]):kind);
  if(chosen.length===1&&kind==='mixed'){add(chosen[0],'type',true);add(chosen[0],'listen',true)}
 }
 return result
}
function startDrill(pool,kind=drillFilter,label='Italian practice',focus=false){
 const cards=challengeSet(pool,kind,focus);if(!cards.length){toast('No words in this set yet.');return}
 if(!training)trainingHome=page===0?0:2;
 if(page===0&&S.round&&!S.round.answers[S.round.ids[S.round.i]])S.round.helped=true;
 training=true;deckSession=null;S.course={label,kind,at:0,cards,results:[],hint:false};
 go(2)
}
function endDrill(){
 const back=trainingHome;
 training=false;S.course=null;deckSession=null;go(back)
}
function openDrillHub(){
 const saved=Object.keys(S.deck).map(Number),due=dueWords(),mine=guideQueue();
 const item=(act,title,detail,ic,disabled=false)=>btn(act,icon(ic,19)+`<div class="stack"><b>${esc(title)}</b><span>${esc(detail)}</span></div>`+icon('chevron-right',17),'list-btn','',disabled?'disabled':'');
 modal('Italian drills',`<p class="muted">Pick an exercise and a set. Mixed practice combines reading, listening and writing.</p>
 <div class="drill-modes">${Object.entries(skillNames).map(([v,t])=>btn('dmode:'+v,t,drillFilter===v?'chosen':'','',`aria-pressed="${drillFilter===v}"`)).join('')}</div>
 ${S.course&&S.course.at<S.course.cards.length?btn('resumeDrill','Resume · '+esc(S.course.label)+' '+(S.course.at+1)+'/'+S.course.cards.length,'primary full spaced'):''}
 ${item('drill:smart','Recommended','Due words, recent language mistakes and new terms','graduation-cap')}
 ${item('drill:due','Due for review',wordCount(due.length,' ready'),'clock-3',!due.length)}
 ${item('drill:saved','My saved words',saved.length+' saved','bookmark',!saved.length)}
 ${mine.length?item('drill:missed','Words from mistakes',mine.length+' from your tagged questions','rotate-ccw'):''}
 <h3 class="spaced">Commonly confused phrases</h3>
 ${contrasts.map((u,g)=>item('drill:'+g,u[0],u[1]+' · 5 pairs',u[2])).join('')}
 <p class="small muted">Starting a new drill replaces an unfinished drill. Your question round stays in place. If no suitable sentence exists, a gap becomes a writing task.</p>`)
}
function mixedSet(group){
 if(group==='due')return [dueWords(),'Due for review'];
 if(group==='missed')return [guideQueue(),'Words from mistakes'];
 if(group==='saved')return [wordSelection(Object.keys(S.deck).map(Number)),'Saved words'];
 if(group==='smart')return [[...new Set([...dueWords(),...guideQueue(),...wordSelection(pairedIds)])],'Recommended'];
 const unit=contrasts[+group];
 const ids=wordSelection(pairedIds.filter(id=>pairInfo.get(id).group===+group));
 // Work with both sides of the most urgent distinction, separated by another question.
 const selected=ids.slice(0,1),opposite=pairInfo.get(selected[0]).other;
 selected.push(...ids.filter(i=>i!==opposite&&i!==selected[0]).slice(0,2),opposite);
 return [[...new Set([...selected,...ids])],unit[0]]
}
function courseCard(){
 return S.course?.cards[S.course.at]
}
// Pair members use a hand-selected third term. Other phrases draw from words
// with similar structure. Avoid near-duplicates and English translation aliases.
const thirds=['consente','è necessario','è consentito','sorpassato','indica','soltanto','sempre','di norma','almeno','non superiore','in salita','a destra','prima di','in prossimità','corsia','consente','in prossimità','sorpassa','precede','distanza di sicurezza','corsia','passaggio a livello','carreggiata','diritto di precedenza','precede'];
function neighbours(id){
 if(choiceCache.has(id))return choiceCache.get(id);
 const info=pairInfo.get(id);
 if(info)return [lookup.get(thirds[Math.floor(pairedIds.indexOf(id)/2)])];
 const split=t=>simple(t).split(/\s+/),src=split(words[id].term),first=src[0],last=src.at(-1),phrase=src.join(' ');
 const meanings=i=>simple(definition(i)).split(/\s*[/,;()]\s*/).filter(Boolean);
 const gloss=meanings(id),end=last.slice(-3),rows=[];
 const infinitive=/(are|ere|ire|arsi|ersi|irsi)$/;
 for(let j=0;j<words.length;j++){
  const term=words[j].term;if(j===id||term.length>Math.max(14,phrase.length*2))continue;
  const seg=split(term),head=seg[0],tail=seg.at(-1),candidate=seg.join(' ');
  if(candidate.includes(phrase)||phrase.includes(candidate)||candidate===phrase)continue;
  if(Math.abs(src.length-seg.length)>1)continue;
  if(last.length>4&&last.slice(0,-1)===tail.slice(0,-1))continue;
  let rank=(src.length===seg.length?6:0)+(head===first?7:0)+(tail.slice(-1)===last.slice(-1)?2:0);
  if(infinitive.test(first))rank+=infinitive.test(head)?10:-5;
  if(tail.endsWith(end)&&end.length>=3)rank+=2;
  if(words[j].f)rank+=Math.min(3,Math.log2(words[j].f+1)*.42);
  rank-=Math.abs(term.length-phrase.length)*.18;
  rows.push({id:j,rank})
 }
 rows.sort((a,b)=>b.rank-a.rank);
 const list=[];
 for(const r of rows){
  const sense=meanings(r.id);if(sense.some(a=>gloss.includes(a)))continue;
  list.push(r.id);gloss.push(...sense);if(list.length===9)break
 }
 choiceCache.set(id,list);return list
}
function optionsFor(c){
 const opposite=pairInfo.get(c.id)?.other;
 const values=[c.id],label=i=>simple(c.task==='gap'?words[i].term:definition(i));
 const add=i=>{if(i!=null&&words[i]&&!values.some(v=>label(v)===label(i)))values.push(i)};
 add(opposite);
 const pool=neighbours(c.id);
 for(let j=0;j<pool.length&&values.length<3;j++)add(pool[(c.seed+j)%pool.length]);
 for(let j=0;values.length<3&&j<pairedIds.length;j++){
  const i=pairedIds[(j+c.seed)%pairedIds.length];
  if(!pairInfo.has(c.id)&&normal(words[c.id].term).includes(normal(words[i].term)))continue;
  add(i)
 }
 const k=Math.floor(c.seed/13)%values.length;
 if((c.seed%7)<3&&values.length===3)[values[1],values[2]]=[values[2],values[1]];
 return values.slice(k).concat(values.slice(0,k))
}
function cleanAnswer(s){return normal(s).normalize('NFC').replace(/[‘’ʼ]/g,"'").replace(/[.!?…]+$/u,'').replace(/\s+/g,' ').trim()}
function scoreDrill(action,value){
 const d=S.course,c=courseCard();if(!c||d.results[d.at])return;
 let id=c.id,answer=words[id].term,correct=false,picked=null,typed='';
 if(action==='pick'){
  if(!optionsFor(c).includes(+value))return;
  picked=+value;correct=picked===id
 }else if(action==='write'){
  typed=String(value||'').trim().slice(0,180);
  if(!typed){toast('Type a phrase or tap Show answer.');return}
  correct=cleanAnswer(typed)===cleanAnswer(answer)
 }
 const help=!!d.hint,attempt={correct,help,picked,typed};
 d.results.push(attempt);
 // Repetitions in a single session are corrective practice, never extra independent wins.
 if(!c.repeat){
  const summary=S.skills[c.task]??={tries:0,hits:0};summary.tries++;summary.hits+=+(correct&&!help);
  const w=rateWord(id,correct,help);w.task=c.task
 }
 else if(!correct){
  // A failed production probe can shorten a previously successful recognition interval.
  if(S.lex[id]){S.lex[id].due=Math.min(S.lex[id].due,Date.now()+TEN_MIN);if(S.lex[id].mem)S.lex[id].mem[4]=S.lex[id].due;S.lex[id].run=0;
   if(S.deck[id])S.deck[id]={run:0,due:S.lex[id].due}}
 }
 if(!correct&&!c.repeat&&!d.cards.some((e,j)=>j>d.at&&e.id===id)&&d.cards.length<10){
  const task=c.task==='meaning'&&sampleFor(id,c.seed+1)&&sampleFor(id,c.seed+1).n!==S.round?.ids[S.round.i]?'gap':'type';
  d.cards.splice(Math.min(d.cards.length,d.at+3),0,{id,seed:c.seed+1,repeat:true,task})
 }
 render(true)
}
function drillFeedback(c,r,hit){
 const w=words[c.id],p=pairInfo.get(c.id);
 const chosen=r.picked==null?r.typed:c.task==='meaning'?definition(r.picked):words[r.picked].term;
 const accent=r.typed&&!r.correct&&simple(cleanAnswer(r.typed))===simple(cleanAnswer(w.term));
 const tip=vocabulary.aids?.[normal(w.term)]?.t||w.note;
 return `<div class="feedback ${r.correct?'':'incorrect'}" role="status"><h3>${icon(r.correct?'circle-check':'rotate-ccw')}${r.correct?(r.help?'Correct with a hint':'Correct'):(accent?'Check the accent':r.typed?'Target wording':chosen?'Try this phrase again':'Study the answer')}</h3>
 ${!r.correct&&chosen?`<p>Your answer · ${esc(chosen)}</p>`:''}
 <div class="split spaced">${pair(w.term,definition(c.id))}${say(w.term)}</div>
 <p class="muted small">${c.repeat?'Extra practice · ':''}Review ${whenDue(S.lex[c.id]?.due||Date.now())}</p></div>
 ${btn('drillNext',(S.course.at+1===S.course.cards.length?'See results':'Next exercise')+icon('arrow-right',18),'primary full next')}
 <div class="split spaced"><h3>${p?'Watch the difference':'Remember this phrase'}</h3>${wordSave(c.id)}</div>
 ${p?pairedNote(c.id):tip?`<p>${md(tip)}</p>`:`<p>${esc(w.en)}</p>`}
 ${exampleHTML(hit)}`
}
function drillSummary(){
 const d=S.course,first=d.results.filter((r,i)=>!d.cards[i].repeat),hits=first.filter(r=>r.correct&&!r.help).length;
 const practiced=[...new Set(d.cards.map(c=>c.id))];
 const context=trainingHome===0?undefined:practiced.find(id=>matchesFor(id).some(n=>!book(n).seen));
 return heading('Drill complete',jump('drillEnd',trainingHome===0?'Return to practice':'Vocabulary'))+`<div class="card pad narrow">
 <h2>${icon('graduation-cap')}${esc(d.label)}</h2><h1 class="spaced">${hits} / ${first.length}</h1>
 <p>Correct on the first attempt without a hint. Drill results stay separate from your exam score.</p>
 ${bar(hits,first.length)}
 ${practiced.map(id=>`<div class="review-time">${wordRow(id)}<small>${whenDue(S.lex[id]?.due||Date.now())}</small></div>`).join('')}
 <div class="buttons">${btn('drillEnd',trainingHome===0?'Resume my question':'Finish','primary')}${btn('drillHub','Another drill','outline')}
 ${context===undefined?'':btn('transfer:'+context,'New round in context'+icon('arrow-right',16),'text-btn')}</div></div>`
}
function drillScreen(){
 const d=S.course,c=courseCard();
 if(!c)return drillSummary();
 const w=words[c.id],answer=d.results[d.at],hit=sampleFor(c.id,c.seed);
 let prompt='';
 if(c.task==='meaning')prompt=`<div class="drill-prompt"><p>What does this mean?</p><h2 lang="it">${esc(w.term)} ${say(w.term)}</h2></div>`;
 if(c.task==='gap')prompt=`<div class="drill-prompt gap-prompt"><p>Complete this Italian statement.</p>${bank[hit.n].img?img(bank[hit.n].img,'Question figure','drill-sign'):''}${sentenceHTML(hit,false)}<p class="cue">${tag('EN')} ${esc(definition(c.id))}</p></div>`;
 if(c.task==='type')prompt=`<div class="drill-prompt"><p>Write the matching Italian phrase.</p><h2>${esc(definition(c.id))}</h2><p class="form-size">${esc(w.term.split(/\s+/).map(v=>'·'.repeat(v.length)).join('  '))}</p></div>`;
 if(c.task==='listen')prompt=`<div class="drill-prompt"><p>Listen and write what you hear.</p>
 <div class="listen-controls">${btn('playWord',icon('volume-2',22)+'Play Italian','primary')}${btn('slowWord',icon('audio-lines',18)+'Slow','outline')}</div>
 ${!answer?btn('audioText','No audio? Use English instead','text-btn'):''}</div>`;
 const typed=c.task==='type'||c.task==='listen';
 const form=typed?`<div class="writing"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" autocorrect="off" lang="it" id="production" maxlength="180" aria-label="Italian response" value="${esc(d.draft||'')}" placeholder="Scrivi in italiano…">
 <div class="accent-row">${[...'àèéìòù'].map(v=>btn('accent:'+v,v)).join('')}</div>
 ${btn('drillCheck','Check answer','primary full')}</div>`:`<div class="choose-meaning">${optionsFor(c).map(i=>btn('pick:'+i,esc(c.task==='gap'?words[i].term:definition(i)),'outline full')).join('')}</div>`;
 const clue=words[c.id].term.split(' ').map(s=>s.slice(0,1)+'·'.repeat(Math.max(0,s.length-1))).join(' ');
 return heading('Italian drills',jump('drillPause','Save & return'))+`<section class="card pad narrow drill">
 <div class="split"><b>${esc(d.label)} · ${d.at+1}/${d.cards.length}</b>${pill(c.repeat?'Try again':skillNames[c.task])}</div>
 ${bar(d.at+(answer?1:0),d.cards.length)}
 ${answer?drillFeedback(c,answer,hit):prompt+form+`<div class="split spaced drill-toolrow">${d.hint?`<b>${esc(typed?clue:bank[hit?.n]?.en||w.gram||'The meaning starts with “'+definition(c.id).slice(0,2)+'…”')}</b>`:btn('drillHint',icon('lightbulb',16)+'Hint','text-btn')}${btn('drillSkip','Show answer','text-btn')}</div>`}
 </section>`
}
function drillAction(action,arg,el){
 const d=S.course,c=courseCard();
 switch(action){
 case 'drillHub':drillFilter='mixed';openDrillHub();break;
 case 'dmode':drillFilter=arg;openDrillHub();break;
 case 'drill':{const [ids,label]=mixedSet(arg);startDrill(ids,drillFilter,label);break}
 case 'resumeDrill':if(d){if(!training)trainingHome=page===0?0:2;training=true;deckSession=null;go(2)}break;
 case 'drillPause':training=false;go(trainingHome);break;
 case 'drillEnd':endDrill();break;
 case 'drillQuestion':{
  const ids=relevantWords(arg);if(ids.length)startDrill(ids,'mixed','Question '+arg);else openDrillHub();break}
 case 'drillSingle':startDrill([+arg],'mixed','Focused practice',true);break;
 case 'transfer':training=false;S.course=null;start('custom',matchesFor(+arg).filter(n=>!book(n).seen),words[arg].term);break;
 case 'playWord':case 'slowWord':speak(words[c.id].term,action==='slowWord'?.65:S.rate);break;
 case 'audioText':c.task='type';render();break;
 case 'drillHint':d.hint=true;render();break;
 case 'drillSkip':scoreDrill('show');break;
 case 'pick':scoreDrill('pick',arg);break;
 case 'drillCheck':scoreDrill('write',$('#production')?.value);break;
 case 'accent':{const field=$('#production');if(!field||field.value.length>=180)break;
  field.setRangeText(arg,field.selectionStart,field.selectionEnd,'end');field.focus();d.draft=field.value;break}
 case 'drillNext':if(d?.results[d.at]){d.at++;d.hint=false;d.draft='';go(2)}break;
 default:return false;
 }
 return true
}
function drillBanner(){
 const due=dueWords().length,open=S.course&&S.course.at<S.course.cards.length;
 return `<div class="drill-banner narrow"><div><h2>${icon('graduation-cap',24)}Italian drills</h2>
 <p>${open?'Continue your saved drill.':due?wordCount(due,' due for review.'):'Learn the difference between similar exam phrases.'}</p></div>
 <div class="row">${open?btn('resumeDrill','Resume','outline'):''}${btn('drillHub',open?'Choose set':'Start a drill'+icon('arrow-right',17),'primary')}</div></div>`
}
function restoreCourse(d){
 if(!d)return null;
 const check=v=>{if(!v)throw Error('Invalid drill')};
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 check(Array.isArray(d.cards)&&d.cards.length>0&&d.cards.length<=10&&valid(d.at,d.cards.length));
 check(Object.keys(skillNames).includes(d.kind)&&Array.isArray(d.results)&&d.results.length<=d.cards.length&&[d.at,d.at+1].includes(d.results.length));
 const cards=d.cards.map(c=>{
  check(valid(c.id,words.length-1)&&valid(c.seed,1000002)&&['gap','meaning','type','listen'].includes(c.task));
  check(c.task!=='gap'||sampleFor(c.id,c.seed));
  return {id:c.id,seed:c.seed,task:c.task,repeat:!!c.repeat}
 });
 const results=d.results.map((r,j)=>{
  check(r.picked==null||optionsFor(cards[j]).includes(r.picked));
  return {picked:r.picked??null,typed:String(r.typed||'').slice(0,180),correct:!!r.correct,help:!!r.help}
 });
 return {at:d.at,label:String(d.label||'Italian practice').slice(0,100),kind:d.kind,draft:String(d.draft||'').slice(0,180),hint:!!d.hint,cards,results}
}
