/* Guida 3 · in-lesson visual study. SPDX-License-Identifier: AGPL-3.0-or-later
   Short-lived self-check. Does not read or record test scores or consume attempts. */
'use strict';
const atlas=(()=>{
 const choose=(en,it)=>S.lang===1?it:en;
 const label=([it,en],join=false)=>S.lang===1?esc(it):S.lang===2?esc(en):join?esc(it+' · '+en):`<span lang="it">${esc(it)}</span><span class="vx-en">${esc(en)}</span>`;
 const letter=i=>String.fromCharCode(i+65);
 const action=(key,body,cls='',attrs='')=>`<button type="button" class="${cls}" data-vx="${key}" ${attrs}>${body}</button>`;
 const labId='visual-lab';
 let active=null;
 const list=[
  [15,1,'Road anatomy','Parti della strada'],[8,5,'Stopping distance','Spazio di arresto'],[12,3,'Blind spots','Angoli ciechi'],
  [9,2,'Overtaking','Sorpasso'],[24,1,'Right of way','Precedenza'],[11,0,'Parking','Parcheggio']
 ];
 function shelf(){
  if(S.exam)return '';
  return `<section class="vx-shelf" aria-label="Visual lessons"><div class="vx-intro"><strong>${choose('Visual lessons','Lezioni illustrate')}</strong><span>${choose('Explore a diagram or choose a topic below.','Esplora una figura o scegli un argomento qui sotto.')}</span></div>
  <div class="vx-picks">${list.map(([i,k,en,it],j)=>{
   let d=atlasData.get(i,k),x=j===2?1:j===3?2:j===4?1:0;
   return action('jump-'+j,`<span class="vx-thumb">${atlasArt.draw(d,x,d.ticks?.[x]??0,{speed:50,time:1,decel:6})}</span><b>${choose(en,it)}</b>`,'vx-pick')
  }).join('')}</div></section>`
 }
 function model(d){
  const m={d,i:d.focus,opts:{speed:50,time:1,decel:6,wet:d.wet},quiz:null,t:0,run:false};
  m.t=at(m,m.i);return m
 }
 function at(m,n){
  if(m.d.name==='distance'){
   const {speed,time,decel}=m.opts,brake=time/(time+speed/3.6/decel);
   return [0,brake,1][n]
  }
  return m.d.ticks?.[n]||0
 }
 function phase(m){
  if(m.d.name==='distance')return m.t>=1?2:m.t>=at(m,1)?1:0;
  let n=0;while(n<m.d.labels.length-1&&m.t>=(at(m,n)+at(m,n+1))/2)n++;return n
 }
 function shuffled(labels){
  const values=labels.map((_,i)=>i);
  for(let n=values.length-1;n>0;n--){
   const j=Math.floor(Math.random()*(n+1));
   [values[n],values[j]]=[values[j],values[n]]
  }
  return values
 }
 function recall(m){
  m.quiz={order:shuffled(m.d.labels),n:0,wrong:-1,solved:false,missed:new Set()};
  nextPrompt(m)
 }
 function nextPrompt(m){
  const q=m.quiz;q.wrong=-1;q.solved=false;
  if(m.d.ticks){
   q.choices=shuffled(m.d.labels);
   m.i=q.order[q.n];m.t=at(m,m.i);
   if(m.d.name==='distance'&&m.i===1)m.t=(m.t+1)/2;
  }
 }
 function answer(m,n){
  const q=m.quiz;if(!q||q.solved)return;
  if(n===q.order[q.n]){q.solved=true;q.wrong=-1}
  else {q.wrong=n;q.missed.add(q.n)}
 }
 function pic(m){
  const {d,i,opts,t,quiz:q}=m;
  return atlasArt.draw(d,q&&!q.solved&&!d.ticks?-1:i,t,opts)
 }
 function pins(m){
  const {d,i,quiz:q}=m;
  if(!d.pts)return '';
  return d.pts.map(([x,y],j)=>{
   if(d.name==='gap'&&m.opts.wet&&j>0)x+=j===1?53:106;
   const good=!!q?.solved&&i===j,bad=q?.wrong===j,on=(!q&&i===j)||good;
   const txt=q?choose('Point ','Punto ')+letter(j):letter(j)+' · '+label(d.labels[j],true);
   const css=d.pics?`left:${j*100/d.pts.length}%;width:${100/d.pts.length}%`:`left:${x/6}%;top:${y/3}%`;
   return action('pin-'+j,`<span>${bad?'×':good?'✓':letter(j)}</span>`,'vx-pin'+(d.pics?' vx-pane':'')+(on?' selected':'')+(bad?' wrong':''),
    `style="${css}" aria-label="${txt}" ${q?q.solved?'disabled':'':'aria-pressed="'+on+'"'}`)
  }).join('')
 }
 function note(m){
  const {d,i}=m,txt=d.steps?.[i]||d.hint;
  return `<div class="vx-tip"><div>${txt?label(txt):label(d.labels[i])}</div>${say(d.labels[i][0])}</div>`
 }
 function keys(m){
  const {d,i,quiz:q}=m;
  return `<div class="vx-keys">${(q&&!q.solved?q.choices:d.labels.map((_,j)=>j)).map((j,slot)=>{
   const l=d.labels[j];
   const chosen=(!q||q.solved)&&i===j,bad=q?.wrong===j;
   return action('pick-'+j,`<span class="vx-abc">${q&&!q.solved?letter(slot):d.ticks?j+1:letter(j)}</span><span>${q&&!q.solved?esc(l[S.lang===2?1:0]):label(l)}</span>`,
    'vx-key'+(chosen?' selected':'')+(bad?' wrong':''),q?q.solved?'disabled':'':'aria-pressed="'+chosen+'"')
  }).join('')}</div>`
 }
 function moving(m){
  return (m.run?icon('pause',16):icon('play',16))+choose(m.run?'Pause':m.t>=1?'Replay':'Play',m.run?'Pausa':m.t>=1?'Rivedi':'Avvia')
 }
 function timeline(m){
  return `<div class="vx-line">${action('play',moving(m),'vx-play')}
   <input type="range" min="0" max="1000" value="${Math.round(1000*m.t)}" aria-label="${choose('Move through the scene','Scorri la scena')}" aria-valuetext="${label(m.d.labels[m.i],true)}" data-scrub>
   ${action('reset',icon('rotate-ccw',18),'vx-reset','aria-label="'+choose('Back to the start','Torna all’inizio')+'"')}</div>`
 }
 function settings(m){
  if(m.d.name==='gap')return `<div class="vx-weather">${['Dry','Rain'].map((k,j)=>action('wet-'+j,choose(k,['Asciutto','Pioggia'][j]),'',`aria-pressed="${+m.opts.wet===j}"`)).join('')}</div>`;
  if(m.d.name!=='distance')return '';
  const menu=(key,l,values,unit)=>`<label>${l}<select data-option="${key}">${values.map(n=>`<option value="${n}" ${m.opts[key]===n?'selected':''}>${n} ${unit}</option>`).join('')}</select></label>`;
  return `<div class="vx-settings">${menu('speed',choose('Speed','Velocità'),[30,50,70,90,110,130],'km/h')}${menu('time',choose('Reaction','Reazione'),[.5,1,1.5,2,2.5],'s')}${menu('decel',choose('Deceleration','Decelerazione'),[3,4,5,6,7,8],'m/s²')}</div>`
 }
 function caution(d){
  if(d.name==='distance')return choose('Model only. The scale adjusts to fit. Constant deceleration on level ground. Values are rounded separately. Do not use as a safe following distance.','Solo simulazione. La scala si adatta al totale. Decelerazione costante in piano. Valori arrotondati separatamente. Non usare come distanza di sicurezza.');
  if(d.ticks||['space','cut','queue','gap','headlights'].includes(d.name))return choose('Schematic view · Distances are illustrative.','Schema indicativo · Distanze non in scala.');
  return ''
 }
 function quizBody(m){
  const {d,quiz:q}=m,target=q.order[q.n],last=q.n===q.order.length-1;
  let query=d.ticks?choose('Which stage is shown?','Quale fase vedi?'):choose('Find ','Trova ')+`<b lang="${S.lang===2?'en':'it'}">${esc(d.labels[target][S.lang===2?1:0])}</b>`;
  const message=q.solved?choose('Correct','Corretto')+' · '+label(d.labels[target],true):q.wrong>=0?choose('Try again.','Riprova.')+(d.ticks?'':' '+letter(q.wrong)+' = '+label(d.labels[q.wrong],true)):query;
  return `<div class="vx-ask" role="status"><span>${q.n+1} / ${q.order.length}</span><div>${message}${q.wrong>=0?' · '+query:''}</div>${!d.ticks&&!q.solved?say(d.labels[target][0]):''}</div>
   <div class="vx-picture"><div class="vx-canvas">${pic(m)}</div>${pins(m)}</div>${d.ticks?keys(m):''}
   ${q.solved?note(m)+`<div class="vx-end">${last?`<span>${q.order.length-q.missed.size} / ${q.order.length} ${choose('first try','al primo tentativo')}</span>`:''}${action(last?'again':'next',choose(last?'Try again':'Next',last?'Riprova':'Avanti'),'primary')}</div>`:''}`
 }
 function body(m){
  const {d,quiz:q}=m,alert=caution(d);
  return `<div class="vx-top"><b>${icon(d.ticks?'route':'scan-line',18)}${choose(q?'Quick check':d.ticks?'Step by step':d.pics?'Picture vocabulary':'Explore the diagram',q?'Verifica':d.ticks?'Passo per passo':d.pics?'Lessico illustrato':'Esplora la figura')}</b>
   ${action(q?'exit':'quiz',icon(q?'eye':'eye-off',16)+choose(q?'Study':'Test me',q?'Studia':'Verifica'),'vx-toggle')}</div>
  ${q?quizBody(m):`<div class="vx-picture"><div class="vx-canvas">${pic(m)}</div>${pins(m)}</div>
   ${d.ticks?timeline(m):''}${settings(m)}${keys(m)}<div class="vx-note" aria-live="polite">${note(m)}</div>${alert?`<div class="vx-fine">${alert}</div>`:''}`}`
 }
 function lessonBlock(i,k){
  if(S.exam)return '';
  const m=model(atlasData.get(i,k));
  return `<section id="${labId}" data-scene="${m.d.key}" class="vx" aria-label="${choose('Visual lesson','Lezione illustrata')}">${body(m)}</section>`
 }
 function context(node){
  const box=node.closest('#'+labId);
  if(!box||!S||S.exam||page!==1||tab!==0||topicId<0||box.dataset.scene!==topicId+'.'+section)return null;
  if(!active||active.box!==box){if(active)stop(active);active=model(atlasData.get(topicId,section));active.box=box}
  return active
 }
 function refresh(m,focus){
  m.box.innerHTML=body(m);
  if(focus)m.box.querySelector(focus)?.focus({preventScroll:true})
 }
 function stop(m){
  if(!m.run)return;
  m.run=false;
  cancelAnimationFrame(m.frame);
  const a=m.box.querySelector('[data-vx="play"]');if(a)a.innerHTML=moving(m)
 }
 function update(m){
  let old=m.i;m.i=phase(m);
  const b=m.box;b.querySelector('.vx-canvas').innerHTML=pic(m);
  const range=b.querySelector('[data-scrub]');range.value=Math.round(m.t*1000);
  if(m.i!==old){
   b.querySelectorAll('.vx-key').forEach((a,i)=>{a.classList.toggle('selected',m.i===i);a.setAttribute('aria-pressed',String(m.i===i))});
   b.querySelector('.vx-note').innerHTML=note(m);range.setAttribute('aria-valuetext',m.d.labels[m.i].join(' · '))
  }
  if(!m.run)b.querySelector('[data-vx="play"]').innerHTML=moving(m)
 }
 function play(m){
  if(m.run){stop(m);return}
  if(m.t>=1)m.t=0;
  m.run=true;
  const elapsed=m.t;
  let startTime,last=-100;
  const ms=m.d.name==='distance'?1000*(m.opts.time+m.opts.speed/3.6/m.opts.decel):m.d.name==='pass'?8200:6200;
  m.box.querySelector('[data-vx="play"]').innerHTML=moving(m);
  const tick=now=>{
   if(!m.run||!m.box.isConnected||currentCue||S.exam||document.hidden){stop(m);return}
   if(startTime==null)startTime=now;
   if(now-last>32){
    m.t=Math.min(1,elapsed+(now-startTime)/ms);last=now;
    update(m);if(m.t>=1){stop(m);return}
   }
   m.frame=requestAnimationFrame(tick)
  };
  m.frame=requestAnimationFrame(tick)
 }
 document.addEventListener('click',ev=>{
  const a=ev.target.closest('[data-vx]');if(!a||a.disabled||!S||S.exam||currentCue)return;
  const [cmd,arg]=a.dataset.vx.split('-'),n=Number(arg);
  if(cmd==='jump'&&page===1&&list[n]){
   tab=0;[topicId,section]=list[n];go(1);return
  }
  const m=context(a);if(!m)return;
  if(cmd==='play'){play(m);return}
  stop(m);
  let focus='[data-vx="'+a.dataset.vx+'"]';
  switch(cmd){
   case 'reset':m.i=0;m.t=0;break;
   case 'pin':case 'pick':
    if(m.quiz){
     answer(m,n);
     if(m.quiz.solved){m.i=n;focus='.vx-end button'}
    }else{m.i=n;m.t=at(m,n)}
    break;
   case 'quiz':case 'again':recall(m);focus='[data-vx="exit"]';break;
   case 'next':m.quiz.n++;nextPrompt(m);focus='[data-vx="exit"]';break;
   case 'exit':m.quiz=null;m.t=at(m,m.i);focus='[data-vx="quiz"]';break;
   case 'wet':m.opts.wet=!!n;m.i=1;break;
   default:return
  }
  refresh(m,focus)
 });
 document.addEventListener('input',ev=>{
  if(!ev.target.hasAttribute?.('data-scrub'))return;
  const m=context(ev.target);if(!m)return;
  stop(m);m.t=Number(ev.target.value)/1000;update(m)
 });
 document.addEventListener('change',ev=>{
  const key=ev.target.dataset?.option;if(!['time','speed','decel'].includes(key))return;
  const m=context(ev.target);if(!m)return;
  stop(m);m.opts[key]=Number(ev.target.value);m.i=0;m.t=0;
  refresh(m,'[data-option="'+key+'"]')
 });
 return {shelf,lessonBlock,model,body,at,phase,recall,answer,nextPrompt}
})();
