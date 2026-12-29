/* SPDX-License-Identifier: AGPL-3.0-or-later. Study content adapted from PhysyApps, CC BY-SA 4.0. */
'use strict';
let tab=0,topicId=-1,section=0,driving=-1,driveIndex=0,shown=false;
let vtab=0,search='',limit=40,deckSession=null;
function learn(){
 if(tab===0&&topicId>=0)return lesson();
 if(tab===3&&driving>=0)return drive();
 return heading('Lessons',courseTabs())+[theory,language,numbers,drives,videoLibrary,()=>'<div class="card pad">'+btn('coach:scenes','Start scenarios / Inizia scenari','primary full')+'</div>'][tab]()
}
function theory(){
 return atlas.shelf()+`<div class="tile-grid">${ORDER.map(i=>{
 let t=topics[i],list=lessons[i],done=list.filter((_,k)=>S.read[i+'-'+k]).length;
 return btn('topic:'+i,`<div class="tile-pic">${img(t.img,'')||icon(['route','milestone','car-front','signpost','traffic-cone'][i%5],32)}</div>
 <div class="stack"><b>${t.name}</b><span lang="it">${t.it}</span><small>${done}/${list.length} read · ${t.ids.length} questions</small></div>${icon('chevron-right',17)}`,'card tile')
 }).join('')}</div>`
}
function lesson(){
 const t=topics[topicId],list=lessons[topicId],s=list[section],id=t.i+'-'+section;
 return heading(t.name,seg(['Bilingual','Italiano','English'],'lang',S.lang))+
 `<div class="split before">${jump('learnTab:0','All topics')}${btn('start:'+t.i,icon('layers',17)+'Practice topic','outline')}</div>
 <article class="card pad narrow reader">
 <label for="sections">Section ${section+1} of ${list.length}</label>
 <select id="sections">${list.map((v,i)=>option(i,(S.read[t.i+'-'+i]?'✓ ':'')+(i+1)+'. '+(S.lang===1?v.it:v.title),section)).join('')}</select>
 <h2>${md(S.lang===1?s.it:s.title)}</h2>${S.lang===0?`<h3 class="muted" lang="it">${md(s.it)}</h3>`:''}
 ${atlas.lessonBlock(t.i,section)}
 ${videoLink(sectionCue(t.i,section))}
 ${s.blocks.map(b=>b.kind==='figure'?`<figure>${lessonPicture(b)}${S.lang!==1?`<figcaption>${md(b.caption)}</figcaption>`:''}</figure>`:`<div class="paragraph ${b.kind}">${S.lang!==2?`<p lang="it">${md(b.it)}</p>`:''}${S.lang!==1?`<p>${md(b.en)}</p>`:''}</div>`).join('')}
 <div class="split spaced">${section?jump('section:'+(section-1),'Previous'):''}${btn('read',(section<list.length-1?'Mark read & next':'Finish topic')+icon('check',18),'primary')}</div>
 </article>`
}
function language(){
 return `<section class="card pad narrow reader"><h2>${icon('languages')}Reading the Italian</h2><p class="muted">Notice how the grammar changes what the driver may, must or should do.</p>
 ${study.grammar.map((t,i)=>`<details><summary>${i+1}. ${esc(t.title)}</summary>${t.intro||''}
 ${t.sections.map(s=>`<h3>${esc(s.h)}</h3>${s.p||''}${(s.ex||[]).map(e=>{
 const q=bank[e.n];if(!q)return '';
 return `<div class="callout"><div class="split"><b lang="it">${esc(q.it).replace(esc(e.hl),'<mark>'+esc(e.hl)+'</mark>')}</b>${say(q.it)}</div><p>${esc(q.en)}</p>${btn('sample:'+q.n,'Try question '+q.n,'text-btn')}</div>`
 }).join('')}${s.after||''}`).join('')}
 ${t.recap?.rows?`<h3>Quick reference</h3>${t.recap.rows.map(r=>`<p><b>${esc(r[0])}</b> · ${esc(r.slice(1).join(' · '))}</p>`).join('')}`:''}</details>`).join('')}</section>`
}
function numbers(){
 const ref=study.reference;
 return `<section class="card pad narrow reader"><h2>Numbers to remember</h2><p class="muted">Select a category, then try the related statements. The figures are study notes for the question bank.</p>${ref.categories.map(c=>{
 let rows=ref.numbers.filter(r=>r.cat===c.id&&(!r.src?.length||r.src.some(n=>bank[n])));
 return rows.length?`<details><summary>${esc(c.en)}</summary>${rows.map(r=>{
 let n=r.src?.find(n=>bank[n]);
 return `<div class="ref-row"><b>${esc(r.valueEn||r.value)}</b>${pair(r.it,r.en)}${n?tool('sample:'+n,'chevron-right','Try question '+n):''}</div>`
 }).join('')}</details>`:''
 }).join('')}</section>`
}
function drives(){
 return `<div class="tile-grid">${DRIVE_TOPICS.map((t,i)=>btn('drive:'+i,`<div class="tile-pic">${icon('car-front',28)}</div><div class="stack"><b>${esc(t.en)}</b><span lang="it">${esc(t.it)}</span><small>${t.cards.filter(id=>S.drive[id]).length} / ${t.cards.length} learned</small></div>${icon('chevron-right',17)}`,'card tile')).join('')}</div>`
}
function drive(){
 const t=DRIVE_TOPICS[driving],q=DRIVE_CARDS.find(c=>c.id===t.cards[driveIndex]);
 return heading(esc(t.en),jump('learnTab:3','Driving test'))+`<div class="card pad narrow reader">
 <div class="split">${pill('Card '+(driveIndex+1)+' of '+t.cards.length)}${say(q.q)}</div>
 <h2 lang="it">${esc(q.q)}</h2>${img(q.img,'Related symbol','small-figure')}
 ${shown?`<p class="lead muted">${esc(q.en)}</p>
 ${q.a?`<div class="callout"><div class="split">${pair(q.a,q.aEn)}${say(q.a)}</div></div>`:''}
 ${[['know','What to know'],['do','What to do'],['fail','Mistakes to avoid']].map(([key,title])=>q[key]?.length?`<h3>${title}</h3>${q[key].map(([en,it])=>`<div class="paragraph"><p lang="it">${md(it)}</p><p>${md(en)}</p></div>`).join('')}`:'').join('')}
 <div class="buttons">${btn('driveNext:0','Review later','outline')}${btn('driveNext:1','Learned'+icon('check',17),'primary')}</div>`:btn('driveShow','Reveal meaning & guidance','primary spaced')}</div>`
}
function vocab(){
 if(training&&S.course)return drillScreen();
 if(deckSession)return flash();
 const n=Object.keys(S.deck).length;
 return heading('Vocabulary',seg(['All words','Saved ('+n+')','Glossary','Find questions'],'vtab',vtab,'subnav'))+drillBanner()+
 `<section class="card pad narrow">
 <div class="split word-controls"><label class="search">${icon('search',19)}<input type="search" id="search" value="${esc(search)}" aria-label="Search" placeholder="${vtab===3?'Question number, Italian or English':'Search Italian or English'}"></label>
 ${btn('deck',icon('layers',18)+'Flashcards'+(n?' · '+dueDeck().length+' due':''),'primary')}</div>
 <div id="results">${wordResults()}</div></section>`
}
function wordResults(){
 let str=simple(search),candidates=vtab===2?study.glossary:vtab===3?all:words;
 let matches=[];
 candidates.forEach((v,i)=>{
  if(vtab===1&&!S.deck[i])return;
  let it=vtab===3?bank[v].it:v.t||v.term,en=vtab===3?bank[v].en:v.en;
  if(!str||simple(it).includes(str)||simple(en).includes(str)||vtab===3&&v.includes(str))matches.push(i)
 });
 if(str&&vtab!==3)matches.sort((a,b)=>Number(simple(candidates[b].term||candidates[b].t).startsWith(str))-Number(simple(candidates[a].term||candidates[a].t).startsWith(str)));
 if(!matches.length)return `<div class="empty"><h3>${str?'No matches':'Your flashcard deck is empty'}</h3><p>${str?'Try a shorter word.':'Save words with the plus button during practice.'}</p>${btn('vtab:0','Browse vocabulary','outline')}</div>`;
 return `<p class="muted">${matches.length.toLocaleString('en')} ${vtab===3?'questions':'entries'}</p>`+matches.slice(0,limit).map(i=>{
  if(vtab===2){
   let v=candidates[i];return `<details><summary>${esc(v.t)}</summary><div class="paragraph"><p lang="it">${esc(v.d)}</p><p>${esc(v.en)}</p>${say(v.t)}</div></details>`
  }
  if(vtab===3){let q=bank[candidates[i]];return btn('sample:'+q.n,`<div class="stack"><small>${q.n} · ${topics[q.t].name}</small><b lang="it">${esc(q.it)}</b><span>${esc(q.en)}</span></div>${icon('chevron-right',18)}`,'list-btn')}
  return wordRow(i)
 }).join('')+(matches.length>limit?btn('more','Show more','outline full spaced'):'')
}
function flash(){
 let f=deckSession,i=f.ids[f.i],w=words[i];
 if(!w)return heading('Flashcards')+`<div class="card pad narrow empty"><h2>Deck complete</h2><p>${f.ok} / ${f.ids.length} recalled. Missed words are due in 10 minutes.</p>${btn('vtab:1','Back to saved words','primary')}</div>`;
 return heading('Flashcards',jump('vtab:1','Saved words'))+`<section class="card pad narrow flash"><div class="split">${pill('Word '+(f.i+1)+' of '+f.ids.length)}${say(w.term)}</div><h1 lang="it">${esc(w.term)}</h1>${f.open?`<h2>${esc(w.en)}</h2><p>${esc(vocabulary.aids?.[normal(w.term)]?.t||w.note)}</p><div class="buttons">${btn('rate:0','Again in 10 min','outline')}${btn('rate:1','I knew it','primary')}</div>`:btn('flip','Show meaning','primary')}</section>`
}
