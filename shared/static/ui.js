
function wordPopup(i){
 const w=words[i],hits=matchesFor(i),note=vocabulary.aids?.[normal(w.term)]?.t||w.note;
 modal('Vocabulary',`<div class="split term-head"><h2 lang="it">${esc(w.term)}</h2>${say(w.term)}</div><p class="lead">${esc(w.en)}</p>
 ${pairedNote(i)}
 ${w.gram?`<p class="muted">${esc(w.gram)}</p>`:''}
 ${note?`<div class="callout">${icon('lightbulb',18)} ${md(note)}</div>`:''}
 <div class="buttons">${btn('wordSave:'+i,icon(S.deck[i]?'check':'plus',18)+(S.deck[i]?'Saved · Remove':'Save word'),'outline')}${btn('drillSingle:'+i,'Train this phrase','outline')}${hits.length?btn('context:'+i,'Practice in context ('+hits.length+')','primary'):''}</div>`);
}
function compare(q){
 const other=bank[contrast(q)];
 const hi=(s,b)=>s.split(' ').map(w=>normal(b).split(' ').includes(normal(w))?esc(w):`<mark>${esc(w)}</mark>`).join(' ');
 modal('Compare the wording',`<div class="center">${img(q.img,'Question figure','small-figure')}</div>${[q,other].map((x,i)=>`<div class="comparison"><div class="split">${pill(x.a?'Vero':'Falso',x.a?'':'red')}${say(x.it)}</div><h3 lang="it">${hi(x.it,i?q.it:other.it)}</h3><p>${esc(x.en)}</p><p class="muted">${md(x.why)}</p></div>`).join('')}`)
}
function goalModal(){
 modal('Daily goal',`<p>How many questions would you like to answer each day?</p><div class="options">${[5,10,15,20,25,30,40,50,60,100].map(n=>btn('setGoal:'+n,n,S.goal===n?'primary':'outline')).join('')}</div>
 <p class="muted">Practice and submitted mock answers count. A day with any answers keeps your streak going.</p>`)
}
function filters(){
 const r=S.round;
 modal('Choose practice',`<div class="split"><b>Questions per round</b>${seg(['5','10','20','30'],'size',[5,10,20,30].indexOf(S.size))}</div>
 <p class="muted">Choose a set to start a new round. Completed answers stay in your progress.</p>
 ${Object.entries(SETS).map(([k,label],i)=>{let n=subset(k).length;return btn('start:'+k,icon(['layers','clock-3','rotate-ccw','bookmark','languages','text-search','book-open','book-open'][i])+label+`<span class="push">${n.toLocaleString('en')}</span>`+icon('chevron-right',17),'list-btn '+(k===r.key?'focus':''),'',n?'':'disabled')}).join('')}
 <h3 class="spaced">By topic</h3>${ORDER.map(i=>btn('start:'+i,pair(topics[i].it,topics[i].name)+icon('chevron-right',17),'list-btn')).join('')}`)
}
function resultList(ids,a,isExam=false){
 return ids.map(n=>{
  const q=bank[n],guess=isExam?a[n]:a[n]?.guess,ok=guess===q.a;
  return `<details class="result"><summary>${icon(ok?'circle-check':'circle-x',19)}<span lang="it">${esc(q.it)}</span></summary>
  <div class="result-body">${img(q.img,'Figure '+n,'small-figure')}<p>${esc(q.en)}</p>
  <div class="split"><b>${guess===undefined?'Skipped':'You chose '+(guess?'Vero':'Falso')} · ${q.a?'Vero':'Falso'} is correct</b>${bookmark(n)}</div>${explain(q)}<div class="row actions">${more('rule:'+n,'Go to lesson')}${videoLink(questionCue(q),true)}</div></div></details>`
 }).join('')
}
function summary(r){
 const ids=r.ids.filter(n=>r.answers[n]),bad=ids.filter(n=>!r.answers[n].ok),count=ids.length-bad.length,review=ids.filter(n=>r.answers[n].unsure||!r.answers[n].ok);
 return heading(ids.length===r.ids.length?'Round complete':'Session results')+`<section class="card pad narrow">
 <div class="split"><h2>${icon('target')}${esc(r.caption)}</h2>${pill(count+' / '+ids.length+' correct')}</div>
 <h1 class="spaced">${percent(count,ids.length)}</h1>${bar(count,ids.length)}
 <p>${review.length?review.length+' missed or guessed. Review these in ten minutes.':'Every answer was correct. Try reading the same questions in Italian.'}</p>
 <div class="buttons">${btn('start:mix','New round'+icon('arrow-right',18),'primary')}${review.length?btn('retry','Retry these','outline'):''}${btn('unaided','Repeat in Italian','outline')}</div>
 <h3 class="spaced">Review answers</h3>${resultList(ids,r.answers)}</section>`
}
function progress(){
 const s=stats(all),officialHistory=S.history.filter(e=>e.ids.every(id=>bank[id].official)),exams=officialHistory.filter(e=>wrong(e).length<=3);
 const cards=[['Questions seen',s.seen.toLocaleString('en')+' / '+all.length.toLocaleString('en'),'Unique questions'],['Overall accuracy',percent(s.right,s.total),s.total+(s.total===1?' answer':' answers')],['Independent',percent(s.won,s.solo),s.solo+(s.solo===1?' answer':' answers')+' in Italian'],['Mock exams',exams.length+' / '+officialHistory.length,'Passed · last 40']];
 return heading('Your progress',btn('export',icon('download',17)+'Export progress','outline'))+coachCard()+`<div class="metrics">${cards.map(c=>`<div class="card pad"><b>${c[0]}</b><div class="number">${c[1]}</div><span class="muted">${c[2]}</span></div>`).join('')}</div>
 <div class="columns"><div class="card pad">
 <div class="split"><h2>Topic progress</h2>${pill(s.mastered+' learned')}</div>
 <p class="muted">Answer correctly twice in a row without English help or a marked guess to mark a question learned. Select a topic to practice.</p>
 ${ORDER.map(i=>{let t=topics[i],m=stats(t.ids);return btn('start:'+i,`<div class="stack"><b>${t.name}</b>${bar(m.seen,t.ids.length)}<span>${m.seen} / ${t.ids.length} seen · ${m.mastered} learned</span></div><b>${percent(m.right,m.total)}</b>${icon('chevron-right',16)}`,'list-btn')}).join('')}</div>
 <div class="aside">${daily()}${tutorStats()}<aside class="card pad"><h2>${icon('rotate-ccw')}Review</h2>${Object.entries(SETS).slice(1,5).map(([k,label])=>btn('start:'+k,label+pill(subset(k).length),'list-btn','',subset(k).length?'':'disabled')).join('')}
 <p class="muted small">Misses and guesses are due in 10 minutes. A correct answer with help returns within a day. Independent answers use adaptive intervals. Language gaps are questions you got right with English and missed without it.</p></aside>
 <aside class="card pad"><h2>${icon('history')}Mock history</h2>${historyRows()}</aside></div></div>`
}
function historyRows(){
 return S.history.map((e,i)=>btn('history:'+i,new Date(e.finished).toLocaleDateString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+(e.ids.every(id=>bank[id].official)?'':' · Legacy practice / Esercitazione precedente')+pill((30-wrong(e).length)+'/30',wrong(e).length<=3?'':'red'),'list-btn')).join('')||'<p class="muted">Your submitted exams will appear here.</p>'
}
function remaining(){return Math.max(0,Math.ceil((S.exam.end-Date.now())/1000))}
function exam(){
 const e=S.exam;
 if(!e&&examReport>=0&&S.history[examReport]){
  const h=S.history[examReport],miss=wrong(h),official=h.ids.every(id=>bank[id].official),pass=miss.length<=EXAM_MAX_WRONG;
  return heading(official?'Exam results':'Legacy practice results / Esercitazione precedente',jump('examHome','Mock exams'))+`<div class="card pad narrow">
  <div class="split"><h2>${icon(official&&pass?'badge-check':'rotate-ccw')}${!official?'Practice only / Solo esercitazione':pass?'Passed':'Keep practicing'}</h2>${pill(fmt(Math.round((h.finished-h.start)/1000))+' elapsed')}</div>
  <h1 class="spaced">${30-miss.length} / 30</h1><p>${miss.length} errors, including ${30-Object.keys(h.answers).length} unanswered. ${official?'Up to 3 errors allowed.':'Not counted as official mock evidence / Non conta come simulazione ministeriale.'}</p>
  <div class="buttons">${miss.length?btn('examRetry','Practice missed questions','primary'):''}${btn('examHome','New mock exam','outline')}</div>
  <div class="split spaced"><h3>Review answers</h3>${seg(['All','Errors'],'miss',+viewMissed)}</div>
  ${resultList(viewMissed?miss:h.ids,h.answers,true)||'<p>No errors in this exam.</p>'}</div>`
 }
 if(!e)return heading('Mock exam')+`<div class="columns"><section class="card exam-intro"><div class="landscape"></div><div class="pad">
 <h2>Patente B · Simulazione d’esame</h2>
 <div class="exam-facts">${[['clipboard-check','30 questions'],['timer','20 minutes'],['circle-check','3 errors allowed']].map(([i,v])=>`<b>${icon(i)}${v}</b>`).join('')}</div>
 <p>Decide whether each Italian statement is true or false. You can change answers or flag a question before submitting. Blank answers count as errors.</p>
 <p class="muted">The timer keeps running if you leave. You’ll get bilingual explanations when you finish. Questions are drawn from the 7,020-question official bank. The topic mix is a practice approximation.</p>
 <div class="split spaced">${seg(['Balanced','Random'],'mix',+(S.mix==='random'))}${btn('begin','Start exam'+icon('arrow-right',18),'primary')}</div></div></section>
 <aside class="card pad"><h2>${icon('history')}Recent exams</h2>${historyRows()}</aside></div>`
 const n=e.ids[e.i],q=bank[n];
 return heading('Mock exam',`<span class="timer">${icon('timer')}<b id="timer">${fmt(remaining())}</b></span>`)+`<div class="columns"><article class="card question">
 <div class="split q-top"><b>Domanda ${e.i+1} di 30</b>${btn('flag',icon('flag',17)+(e.flags[n]?'Flagged':'Flag'),e.flags[n]?'text-btn flagged':'muted')}</div>
 ${question(q,{testing:true})}${answers(e.answers[n],true)}
 <div class="split spaced">${btn('examGo:'+(e.i-1),icon('chevron-left',17)+'Previous','text-btn','',e.i===0?'disabled':'')}${e.i===29?btn('submit','Finish exam','primary'):more('examGo:'+(e.i+1),'Next')}</div></article>
 <aside class="card pad"><div class="split"><h2>Questions</h2>${pill(Object.keys(e.answers).length+'/30 answered')}</div>
 <div class="grid30">${e.ids.map((v,i)=>btn('examGo:'+i,i+1,(e.answers[v]!==undefined?'done ':'')+(e.flags[v]?'flagged ':'')+(e.i===i?'current':''),'Question '+(i+1)+(e.answers[v]!==undefined?', answered':'')+(e.flags[v]?', flagged':''))).join('')}</div>
 <p class="muted">${Object.keys(e.flags).length} flagged · ${30-Object.keys(e.answers).length} unanswered</p>${btn('submit','Submit exam','primary full')}</aside></div>`
}
