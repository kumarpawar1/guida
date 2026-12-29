/* Guida 2.0 · AGPL-3.0-or-later. Teaching policies layered on the FSRS-7 model.
   Scores describe practice on this device. They do not predict exam success. */
'use strict';
const TEN_MIN=600000;
const causeNames={it:'Italian wording',rule:'Driving rule',slip:'Misread it',figure:'Figure',sign:'Similar signs',guess:'Guess'};
function memoryOK(m){
 if(m==null)return undefined;
 if(!Array.isArray(m)||m.length!==8||m.some(v=>!Number.isFinite(v))||
    m[0]<.0001||m[0]>36500||m[1]<.0001||m[1]>36500||m[2]<1||m[2]>10||
    !Number.isSafeInteger(m[3])||m[3]<0||!Number.isSafeInteger(m[4])||m[4]<m[3]||
    m[4]>8640000000000000||![1,2,3].includes(m[5])||
    !Number.isSafeInteger(m[6])||m[6]<1||m[6]>1e8||
    !Number.isSafeInteger(m[7])||m[7]<0||m[7]>m[6])throw Error('Invalid memory state');
 return m.slice();
}
function schedule(p,grade,now=Date.now()){
 // Preserve legacy due dates until the learner next attempts that item.
 // A miss gets a short retry. Re-test a supported success in a day or less.
 const last=p.mem&&p.mem[3]<=now?p.mem:null;
 const m=GuidaMemory.next(last,grade,now);
 const cap=grade===1?TEN_MIN:grade===2?DAY:120*DAY;
 p.due=grade===1?now+TEN_MIN:Math.min(now+cap,Math.max(now+TEN_MIN,m[4]));
 m[4]=p.due;p.mem=m;
}
function whenDue(due,now=Date.now()){
 let delta=due-now;
 if(delta<=0)return 'now';
 if(delta<3600000)return 'in '+Math.ceil(delta/60000)+' min';
 if(delta<DAY)return 'in '+Math.ceil(delta/3600000)+' h';
 if(delta<1.5*DAY)return 'in 1 day';
 return 'in '+Math.round(delta/DAY)+' days'
}
function support(n){
 if(S.mode!==3)return S.mode;
 const p=book(n);
 if(p.soloRun>0)return 2;
 if(p.run>0&&p.seen&&!p.lastGuess)return 1;
 if(p.weak||p.gap)return p.cause==='it'||p.gap?0:1;
 if(p.seen)return p.soloRun>0?2:1;
 const topic=stats(topics[bank[n].t].ids);
 if(topic.seen>=5&&topic.solo>=8&&topic.won/topic.solo>=.8)return 2;
 return topic.seen>=2&&topic.right>=2?1:0
}
function activeMode(n){
 if(S.mode===3&&S.round?.extraHelp)return 1;
 return support(n)
}
function record(n,ok,helped,now=Date.now(),guess=false){
 const p=book(n), independent=ok&&!helped&&!guess;
 p.seen++;p.helpCount=(p.helpCount||0)+ +!!helped;p.guessCount=(p.guessCount||0)+ +!!guess;p.last=now;p.lastGuess=guess;p.correct+=+ok;p.run=ok?p.run+1:0;
 if(!ok||guess){p.weak=true;p.cause=guess?'guess':''}
 if(helped&&ok&&!guess)p.assisted=true;
 if(!helped&&!guess){p.solo++;p.won+=+ok;p.gap=!ok&&!!p.assisted}
 if(!ok||guess)p.soloRun=0;
 else if(independent)p.soloRun=(p.soloRun||0)+1;
 else p.soloRun=0;
 if(p.soloRun>=2){p.weak=false;p.cause=''}
 schedule(p,!ok||guess?1:helped?2:3,now);
 const d=day(new Date(now));S.days[d]=(S.days[d]||0)+1;
 S.scores[n]=p
}
function reply(guess){
 let r=S.round,n=r.ids[r.i];if(!n||r.answers[n])return;
 const ok=bank[n].a===guess,helped=!!(activeMode(n)===0||r.helped||r.reveal);
 r.answers[n]={guess,ok,helped,unsure:!!r.unsure};
 const now=Date.now(),elapsed=Math.round((now-(r.promptTime||now))/1000);
 record(n,ok,helped,now,!!r.unsure);
 if(elapsed>0&&elapsed<=300){const p=S.scores[n];p.seconds=(p.seconds||0)+elapsed;p.timed=(p.timed||0)+1}
}
function rateWord(id,ok,help=false,now=Date.now(),selfRated=false){
 const w=S.lex[id]||{run:S.deck[id]?.run||0,tries:0,hits:0};
 if(!selfRated){w.tries++;w.hits+=+(ok&&!help)}w.run=ok&&!help?w.run+1:0;
 schedule(w,!ok?1:help?2:3,now);S.lex[id]=w;
 if(S.deck[id])S.deck[id]={run:w.run,due:w.due};
 return w
}
function dueWords(){
 const now=Date.now();
 return [...new Set([...Object.keys(S.lex),...Object.keys(S.deck)])].map(Number)
 .filter(i=>(S.lex[i]||S.deck[i]).due<=now)
 .sort((a,b)=>(S.lex[a]||S.deck[a]).due-(S.lex[b]||S.deck[b]).due)
}
function choose(ids,k,first=false){
 // Give overdue work priority, separate near-duplicate prompts and vary topics.
 let now=Date.now(),a=shuffleFirst(ids.slice(),ids.length);
 function priority(n){
  let p=S.scores[n];
  if(!p)return 3;
  if(p.due<=now)return p.weak?0:p.gap?1:2;
  return p.weak?4:5;
 }
 a.sort((x,y)=>priority(x)-priority(y)||((priority(x)<3)?book(x).due-book(y).due:0));
 if(first&&ids.length)a.unshift(ids.includes('18924')?'18924':ids.includes('80004')?'80004':ids[0]);
 const result=[],used=new Set(),texts=new Set(),topicSeen=new Set();
 const take=n=>{result.push(n);used.add(bank[n].base);texts.add(simple(bank[n].it));topicSeen.add(bank[n].t)};
 for(let level=0;level<4&&result.length<k;level++){
  for(const n of a){
   if(result.length>=k)break;
   if(result.includes(n))continue;
   if(level<3&&texts.has(simple(bank[n].it)))continue;
   if(level<2&&used.has(bank[n].base))continue;
   if(!level&&priority(n)>=3&&topicSeen.has(bank[n].t))continue;
   take(n)
  }
 }
 return result
}
function guideHelp(){
 modal('How Guided practice works',`<div class="guide-steps">
 <div>${tag('EN')}<div><b>Read both languages</b><p>Start with Italian and English together on new topics. Tap an underlined phrase to see its meaning.</p></div></div>
 <div>${icon('eye',21)}<div><b>Ask for English when you need it</b><p>After a successful attempt, try the Italian first. Reveal a phrase or the whole sentence. Either counts as help.</p></div></div>
 <div>${tag('IT')}<div><b>Try it independently</b><p>On familiar questions Guida hides the hints. You can still ask for help. Mark a guess before answering to get a shorter review interval.</p></div></div></div>
 <p class="muted small">Two correct answers in a row without help or guesses mark a question learned. Switch modes whenever you like. A timed mock always uses Italian.</p>`)
}
function guideLine(n){
 const mode=activeMode(n);
 return `<div class="guide-line">${S.mode===3?btn('guideHelp',icon('graduation-cap',18)+['Read both languages','Try Italian first','Read in Italian'][mode]+icon('circle-help',14),'guide-caption'):''}
 ${S.mode===3&&mode===2?btn('extraHelp','Need a hint?','text-btn'):''}</div>`
}
function afterAnswer(q,a){
 const word=relevantWords(q.n).find(i=>pairInfo.has(i));
 const summary=word===undefined?'':btn('word:'+word,
  icon('languages',17)+pair(words[word].term,definition(word))+icon('chevron-right',17),'tapped-term');
 const why=q.why.length+q.perche.length>430?
  `<details class="long-why"><summary>${q.a?'Why it’s true':'Why it’s false'} · IT & EN</summary>${explain(q)}</details>`:explain(q);
 return causeView(q,a)+summary+why
}
function causeView(q,a){
 if(a.ok&&!a.unsure)return '';
 const reason=book(q.n).cause;
 return `<div class="diagnose"><b>${a.unsure?'What made you unsure?':'What tripped you up?'}</b><div class="chips">
 ${Object.entries(causeNames).map(([k,v])=>btn('cause:'+k,v,k===reason?'chosen':'','',`aria-pressed="${k===reason}"`)).join('')}</div>
 ${reason==='it'?btn('drillQuestion:'+q.n,icon('languages',17)+'Practice these phrases','text-btn'):reason==='rule'?more('rule:'+q.n,'Study the rule'):reason==='slip'?'<p>Read the subject and the verb together on your next try.</p>':''}</div>`
}
function tutorStats(){
 const due=dueWords(),studied=Object.values(S.lex),tot=studied.reduce((n,w)=>n+w.tries,0),hits=studied.reduce((n,w)=>n+w.hits,0);
 const vocabMiss=subset('wording'),ruleMiss=subset('rule');
 return `<aside class="card pad learning-stats"><h2>${icon('languages')}Italian recall</h2>
 <div class="number">${percent(hits,tot)}</div><p class="muted">${tot?`${hits} of ${tot} correct on the first try without a hint`:'Try a word drill to measure your recall.'}</p>
 ${tot?`<div class="skill-stats">${skillKeys.map(k=>{const v=S.skills[k];return `<div class="split"><span>${skillNames[k]}</span><b>${v?.tries?v.hits+' / '+v.tries:'—'}</b></div>`}).join('')}</div>`:''}
 ${btn(due.length?'drillDue':'drillHub',icon('layers',18)+(due.length?'Review '+wordCount(due.length):'Start an Italian drill'),'primary full')}
 <div class="split spaced"><b>Tagged mistakes</b></div>
 ${[['wording','Italian wording',vocabMiss],['rule','Driving rule',ruleMiss]].map(([k,name,ids])=>btn('start:'+k,name+pill(ids.length),'list-btn','',ids.length?'':'disabled')).join('')}</aside>`
}
function tutorAction(action,arg){
 let r=S.round,n=r.ids[r.i];
 switch(action){
 case 'drillDue':startDrill(dueWords(),'mixed','Due for review');break;
 case 'guideHelp':guideHelp();break;
 case 'extraHelp':r.extraHelp=true;render();break;
 case 'unsure':if(!r.answers[n]){r.unsure=!r.unsure;render()}break;
 case 'cause':if(n&&causeNames[arg]&&r.answers[n]&&S.scores[n]){
   const p=S.scores[n];p.cause=p.cause===arg?'':arg;render();
  }break;
 default:return false;
 }
 return true
}
