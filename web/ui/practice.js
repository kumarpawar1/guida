/* Guida — bilingual learning interface. SPDX-License-Identifier: AGPL-3.0-or-later */
'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=20)=>`<svg class="icon i-${name}" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||''}</svg>`;
function btn(act,label,cls='',title='',attrs=''){return `<button type="button" class="${cls}" data-act="${esc(act)}" ${title?`aria-label="${esc(title)}" title="${esc(title)}"`:''} ${attrs}>${label}</button>`}
const tool=(act,symbol,label,cls='',size=20)=>btn(act,icon(symbol,size),'tool '+cls,label);
const pill=(it,cls='')=>`<span class="pill ${cls}">${esc(it)}</span>`;
const tag=lang=>`<span class="badge ${lang}">${lang}</span>`;
const pair=(it,en)=>`<div class="stack"><b lang="it">${esc(it)}</b><span>${esc(en)}</span></div>`;
const say=(text,cls='')=>btn('speak',icon('volume-2',21),'tool sound '+cls,'Listen in Italian',`data-speech="${esc(text)}"`);
const heading=(label,extra='',left='')=>`<div class="page-head"><div class="row heading"><h1>${label}</h1>${left}</div>${extra}</div>`;
const seg=(names,key,idx,cls='')=>`<div class="seg ${cls}">${names.map((name,i)=>btn(key+':'+i,esc(name),i===idx?'on':'','',`aria-pressed="${idx===i}"`)).join('')}</div>`;
const more=(act,label)=>btn(act,esc(label)+icon('arrow-right',17),'text-btn');
const jump=(act,label)=>btn(act,icon('arrow-left',17)+esc(label),'text-btn');
const img=(src,alt='',cls='')=>imageHTML(src,alt,cls);
const option=(id,txt,sel)=>`<option value="${esc(id)}" ${id===sel?'selected':''}>${esc(txt)}</option>`;
const bar=(n,k)=>`<div class="bar"><span style="width:${Math.min(100,n*100/(k||1))}%"></span></div>`;
function md(t){return esc(t).replace(/\[([^\]]+)\]\(notes:([\w./-]+)\)/g,(_,label,file)=>figures[file]?btn('extra:'+file,label,'inline-word ref-image'):label).replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<i>$1</i>').replace(/`([^`]+)`/g,'<b>$1</b>')}
function fmt(sec){return [Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')}
const pageNames=['Practice','Lessons','Vocabulary','Mock exam','Progress','My licence'];
let page=0,toastId,locked=false,storageOK=true,inputIssue=false,examReport=-1,viewMissed=false;
function toast(msg){
 const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastId);toastId=setTimeout(()=>t.classList.remove('show'),2800)
}
let studyStore;
function studyNotice(){
 const conflict=studyStore?.status()==='conflict';
 const message=conflict?'Another tab changed saved progress. This tab will not overwrite it. Export your current session and close other Guida tabs before reloading. / Un’altra scheda ha modificato i progressi. Questa scheda non li sovrascriverà. Esporta la sessione e chiudi le altre schede Guida prima di ricaricare.':inputIssue?'Saved data could not be read. Export this session before leaving. Restore a backup in settings to resume saving. / Dati salvati non leggibili; esporta la sessione o ripristina un backup.':!storageOK?'This browser blocked storage. Export a backup before leaving. / Archivio non disponibile. Esporta un backup prima di uscire.':'';
 return message?`<div class="callout warn" role="alert">${esc(message)} ${btn('export','Export progress / Esporta progressi','text-btn')} ${conflict?btn('reloadStudy','Reload latest / Ricarica','text-btn'):''}</div>`:''
}
function refreshStudyNotice(){
 const banner=$('#study-storage-notice');
 if(banner)banner.innerHTML=studyNotice()
}
function save(){
 if(inputIssue||!studyStore||(typeof GuidaSyncPilot!=='undefined'&&GuidaSyncPilot.applying()))return;
 return studyStore.save(JSON.stringify(S))
}
function modal(title,content,wide=false){
 const el=$('#modal');el.className=wide?'wide':'';
 el.innerHTML=`<div class="split modal-header"><h2 id="modalName">${esc(title)}</h2>${tool('close','x','Close')}</div><div class="modal-body">${content}</div>`;
 if(!el.open)el.showModal();el.scrollTop=0
}
function closeModal(){if(typeof GuidaSyncPilot!=='undefined'&&GuidaSyncPilot.applying())return;if($('#modal').open)$('#modal').close()}
function nav(){
 let d=streak(),icons=['layers','book-open','languages','clipboard-check','chart-no-axes-column','route'];
 $('#head').innerHTML=`<div class="wrap header-inner"><button class="brand" data-act="nav:0" aria-label="Guida home"><img src="assets/guida.svg" width="40" height="40" alt="">Guida<span>Patente B</span></button>
 <nav aria-label="Study">${pageNames.map((name,i)=>btn('nav:'+i,icon(icons[i],19)+(typeof Journey==='undefined'?name:Journey.tab(i,name)),page===i?'active':'','',page===i?'aria-current="page"':'')).join('')}</nav>
 <div class="header-end">${btn('goal',icon('flame',21)+d+(d===1?' day':' days'),'streak',d+' day study streak')}<span class="divider"></span>${tool('settings','settings','Study settings','',22)}</div></div>`;
 $('#foot').innerHTML=`<span>Guida · Patente B &nbsp; / &nbsp; Guida Web 5.0.1</span><div class="row">${btn('about','Sources & credits')}${window.OFFLINE?'':'<a href="Guida.zip" download>Offline app & source</a>'}</div>`;
}
function restoredExamNotice(){
 return S.restoreNotice?'<div class="callout warn" role="status">An invalid or incompatible saved exam was removed; other study progress is retained. / Una simulazione salvata non valida è stata rimossa; gli altri progressi sono conservati. '+btn('dismissRestoreNotice','Dismiss / Chiudi','text-btn')+'</div>':''
}
function render(up=false,persist=true){
 const r=S.round;if(!page&&r&&r.ids[r.i]&&!r.answers[r.ids[r.i]]&&activeMode(r.ids[r.i])===0)r.helped=true;
 if(persist)save();document.documentElement.classList.toggle('dark',S.dark);nav();
 const screen=[practice,learn,vocab,exam,progress,()=>Journey.view()][page];document.title=(page===5?Journey.tab(5,pageNames[5]):pageNames[page])+' · Guida';
 $('#app').innerHTML='<div id="study-storage-notice">'+studyNotice()+'</div>'+restoredExamNotice()+screen();
 if(up)window.scrollTo(0,0)
}
function week(){
 const mon=(new Date().getDay()+6)%7;
 return `<div class="week">${[...'MTWTFSS'].map((l,i)=>{
 const n=S.days[day(shift(i-mon))]||0;
 return `<div class="${i===mon?'today ':''}${n>=S.goal?'met':n?'some':''}" title="${n} answered"><span>${l}</span><b>${n>=S.goal?icon('check',15):n||''}</b></div>`
 }).join('')}</div>`
}
function daily(){
 const n=S.days[day()]||0,p=Math.min(100,Math.floor(n*100/S.goal));
 return `<aside class="card side daily"><div class="split"><h2>${icon('target',22)}Daily goal</h2>${tool('goal','pencil','Edit daily goal','',17)}</div>
 <div class="row stat"><div class="ring" style="--pct:${p}%"><b>${p}%</b></div><div><div class="number">${n} <span>/ ${S.goal}</span></div><div class="muted">${p===100?'Daily goal reached':'Questions today'}</div></div></div>${week()}</aside>`
}
function wordSave(i){
 const chosen=!!S.deck[i];return tool('wordSave:'+i,chosen?'check':'plus',(chosen?'Remove from flashcards · ':'Save to flashcards · ')+words[i].term,'add '+(chosen?'added':''),17)
}
function wordRow(i){
 const w=words[i];return `<div class="word-row">${btn('word:'+i,pair(w.term,w.en),'term')}${wordSave(i)}</div>`
}
function keyWords(q,show){
 let ids=[...new Set(tokens(q).map(w=>w.id))];
 return `<aside class="card side keys"><div class="split"><h2>${icon('book-open-text',22)}Key words</h2>${show&&ids.length?btn('allTerms:'+q.n,'View all','text-btn'):''}</div>
 ${show?(ids.slice(0,4).map(wordRow).join('')||'<p class="muted">No matching terms. Search the vocabulary library for a phrase.</p>'):`<p class="muted">${activeMode(q.n)===2?'Translations and key words appear after your answer.':'Try reading the Italian first. Tap an underlined phrase if you need help.'}</p>`}${show&&ids.length?btn('drillQuestion:'+q.n,icon('languages',17)+'Practice these words','outline full word-drill'):''}</aside>`
}
function markWords(q){
 let p=0,html='';
 for(let m of tokens(q)){html+=esc(q.it.slice(p,m.begin))+btn('hint:'+m.id,esc(q.it.slice(m.begin,m.end)),'inline-word');p=m.end}
 return html+esc(q.it.slice(p))
}
function art(q,exam=false){return questionPlate(q,exam)}
function question(q,{graded=false,testing=false}={}){
 const mode=testing?2:graded?0:activeMode(q.n);
 let dual=!testing&&(graded||!mode||mode===1&&S.round.reveal);
 let hints=!testing&&(graded||mode!==2);
 return `${!q.official&&!testing?'<p class="muted small">Independent practice · Esercizio non ministeriale</p>':''}${art(q,testing)}<div class="question-text ${q.img?'':'no-art'}">
 <div class="line">${testing?'':tag('IT')}<div class="italian" lang="it">${hints?markWords(q):esc(q.it)}</div>${testing?'':say(q.it)}</div>
 ${dual?`<div class="line english">${tag('EN')}<div>${esc(q.en)}</div></div>`:!testing&&mode===1?btn('reveal',icon('eye',17)+'Show English','text-btn reveal'):''}</div>`
}
function answers(selected,exam=false){
 return `<div class="answers ${exam?'testing':''}">${[true,false].map(t=>btn((exam?'examAnswer:':'answer:')+Number(t),icon(t?'check':'x',24)+(t?'Vero':'Falso')+`<kbd>${t?'V':'F'}</kbd>`,(t?'yes':'no')+(selected===t?' selected':''),'',exam?`aria-pressed="${selected===t}"`:'')).join('')}</div>`
}
function bookmark(n){return tool('bookmark:'+n,'bookmark',S.stars[n]?'Remove bookmark':'Bookmark question',S.stars[n]?'starred':'',22)}
function explain(q){
 return `<div class="reason"><div>${tag('EN')}${md(q.why)}</div><div lang="it">${tag('IT')}${md(q.perche)}</div>${q.warning?`<details><summary>Watch the wording</summary><p>${esc(q.warning)}</p><p lang="it">${esc(q.warnIt)}</p></details>`:''}</div>`
}
function feedback(q,r,a){
 let other=contrast(q);
 return `<div class="feedback ${a.ok?'':'incorrect'}" id="feedback" role="status"><div class="split"><h3>${icon(a.ok?'circle-check':'circle-x',22)}${a.ok?'Correct':'Incorrect'} · ${q.a?'Vero':'Falso'}</h3><small>${a.unsure?'Guess · ':''}Review ${whenDue(book(q.n).due)}</small></div>
 ${afterAnswer(q,a)}<div class="row actions">${btn('rule:'+q.n,icon('book-open',17)+'Read the rule','text-btn')}${videoLink(questionCue(q),true)}${other?btn('compare:'+q.n,icon('layers',17)+'Compare wording','text-btn'):''}</div></div>
 ${btn('next',(r.i===r.ids.length-1?'See results':'Next question')+icon('arrow-right'),'primary full next')}`
}
function practice(){
 const r=S.round,n=r.ids[r.i],q=bank[n],a=r.answers[n];
 if(!q)return summary(r);
 const title=heading('Daily practice',seg(['Guided','Bilingual','Italian first','Italian only'],'guideMode',[3,0,1,2].indexOf(S.mode),'language-tabs'),btn('filter',icon('sliders-horizontal',17)+esc(r.caption)+icon('chevron-down',16),'filter'));
 const mode=activeMode(n),show=!!a||!mode||mode===1&&r.reveal;
 const confidence=`<div class="support-tools">${guideLine(n)}${btn('unsure',icon('circle-help',16)+(r.unsure?'Guess marked':'I’m guessing'),'guess-mark '+(r.unsure?'chosen':''),'',`aria-pressed="${!!r.unsure}"`)}</div>`;
 return title+(typeof Journey==="undefined"?"":Journey.reminder())+`<div class="columns"><div class="main-col"><article class="card question">
 <div class="q-top split"><div class="row count"><strong>Question ${r.i+1} <span>of ${r.ids.length}</span></strong>
 <div class="steps">${r.ids.map((v,j)=>`<i class="${r.answers[v]?r.answers[v].ok?'good':'bad':j===r.i?'here':''}"></i>`).join('')}</div></div>
 <div class="row topic">${pill(mode===2&&!a?topics[q.t].it:topics[q.t].name)}${bookmark(n)}</div></div>
 ${question(q,{graded:!!a})}${a?feedback(q,r,a):confidence+answers()}</article>
 <div class="under split">${btn('source:'+n,icon('file-text',15)+'Question '+n)}${a?btn('contentFeedback:'+n,'Report / Segnala','text-btn'):''}${a?btn('report',icon('chart-column',16)+'Session results'):btn('later',S.stars[n]?'Saved for review':`Not sure? <b>Review later</b>`)}</div>
 </div><div class="aside">${daily()}${btn('coach:detail','Study coach / Tutor','outline full')}${keyWords(q,show)}</div></div>`
}
