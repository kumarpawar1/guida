/* Guida · Patente B. SPDX-License-Identifier: AGPL-3.0-or-later */
'use strict';
let openWord=-1,pendingBackup=null,termList=null;
const SOURCE='https://github.com/pjgrandinetti/patente-b-for-americans/tree/5ed9026127ce31441d0663f7a88fb40526cbdfaf';
const PORTAL='https://www.ilportaledellautomobilista.it/web/portale-automobilista/listati-quiz-patenti';
function settings(){
 modal('Study settings',`<div class="setting">Daily goal ${btn('goal',S.goal+' questions '+icon('chevron-right',17),'text-btn')}</div>
 <label class="setting">Italian speech speed<select id="rate">${[.65,.75,.9,1,1.15].map(v=>option(v,v+'×',S.rate)).join('')}</select></label>
 <div class="setting">Appearance ${seg(['Light','Dark'],'dark',+S.dark)}</div>
 <div class="setting plate-preference">Practice figures ${seg(['Enhanced','Original'],'original',+S.original)}</div>
 <div class="setting plate-preference">Sign background ${seg(['Lakeside','Plain'],'studio',+S.studio)}</div>
 <p class="muted small">Enhanced figures include study redraws. Tap to zoom or compare with the original. Timed exams always use the originals on white.</p>
 <h3 class="spaced">Progress & backups</h3><p class="muted">Study progress stays in this browser. Licence records are separate and excluded from this backup. Export a copy before switching devices or clearing browser data. Import a Guida backup or the question history from a PhysyApps .patente file.</p>
 <div class="buttons">${btn('export',icon('download',17)+'Export','outline')}<label class="outline file">${icon('upload',17)}Import<input type="file" id="import" accept=".json,.patente,application/json"></label></div>
 ${btn('coach:backup','Encrypted transfer / Backup cifrato','outline full')}
 <p class="muted small">Moving between GitHub Pages and another Guida website? Export an encrypted backup here, then open Settings → Import on the other site. Both sites retain separate progress; no automatic migration. / Cambio sito Guida? Esporta un backup cifrato, poi importalo nelle impostazioni del nuovo sito. I progressi dei due siti restano separati.</p>
 ${GuidaSyncPilot.enabled()?btn('pilot:open','Encrypted sync pilot / Sincronizzazione pilota','outline full'):''}
 ${window.OFFLINE?'':'<a class="list-btn" href="Guida.zip" download>Offline app & source '+icon('download',17)+'</a>'}
 ${btn('about','About Guida & sources'+icon('chevron-right',17),'list-btn')}`)
}
function about(){
 modal('About Guida',`<h3>Patente B · English & Italian</h3>
 <p><a href="https://github.com/kumarpawar1/guida" target="_blank" rel="noopener">Guida on GitHub · Codice sorgente</a></p>
 <p>Guida is an independent study app adapted from <a target="_blank" rel="noopener" href="${SOURCE}">Patente B for Americans</a> by Philip J. Grandinetti and PhysyApps. Adapted 26 December 2026 with a new interface, bilingual drills and adaptive review using FSRS-7.</p>
 <p>The 7,020 Italian questions and keys were checked against the 30 October 2026 A/B list from the <a target="_blank" rel="noopener" href="${PORTAL}">Italian Ministry of Infrastructure and Transport</a>. 50 independent practice questions remain available for study only. Mock exams use ministry questions and exact ministry illustrations. English translations, explanations and study guidance use AI-assisted material. They can contain mistakes. Follow the official Italian text and your instructor’s guidance.</p>
 <p>Guida Web 5.0.1 · Milan pilot. My licence helps you prepare your own application. Confirm appointments, eligibility, certificates and results with the appropriate office or practitioner. Review current official requirements before acting.</p>
 <p>Progress is stored locally. Speech uses your browser’s Italian voices and can depend on your device or internet connection.</p>
 <p>Video links and chapter times come from <a href="${playlistLink}" ${androidVideo()?'':'target="_blank" rel="noopener"'}>Patente B Teoria Bilingue on YouTube</a>. Chapters are related study material. Playback requires internet and opens YouTube’s player. Chapter selections and watched status are saved locally. Videos and subtitles remain with their uploader.</p>
 <p>Code © 2026 PhysyApps and Guida contributors, AGPL-3.0-or-later, without warranty. Adapted learning content under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Ministry material and third-party illustrations retain their own terms.</p>
 <p class="links"><a href="legal/pdf-lib.txt" target="_blank">PDF library</a> · <a href="legal/Licensing.txt" target="_blank">Licensing</a> · <a href="legal/AGPL.txt" target="_blank">AGPL</a> · <a href="legal/Image-credits.txt" target="_blank">Figure credits</a> · <a href="legal/Figure-provenance.json">Per-image sources</a> · <a href="legal/Official-source.json">Official bank source</a> · <a href="legal/Lucide.txt" target="_blank">Lucide</a> · <a href="legal/FSRS.txt" target="_blank">FSRS</a> · <a href="legal/SRS-kit.txt" target="_blank">SRS Kit</a> · <a href="assets/OFL.txt" target="_blank">DM Sans</a> · <a href="data/audit.json" target="_blank">Data check</a></p>
 ${window.OFFLINE?'<p>Corresponding source is in the accompanying dist and scripts folders.</p>':'<a class="primary full" href="Guida.zip" download>Download the offline app & source</a>'}`,true)
}
function exportData(data=JSON.stringify(S)){
 const blob=new Blob([data],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='Guida-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function importFile(file){
 if(!file)return;
 try{
  if(file.size>15e6)throw Error();
  offerRestore(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
 }catch{pendingBackup=null;modal('Could not read this backup','<p>Choose an unmodified Guida JSON or a compatible PhysyApps progress file. Your progress is unchanged.</p>')}
}
function speak(text,rate=S.rate){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast('Italian speech is unavailable in this browser.');return}
 let t=new SpeechSynthesisUtterance(ttsPad(text));t.lang='it-IT';t.rate=rate;
 const voices=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('it'));
 if(voices.length)t.voice=voices.find(v=>v.localService)||voices[0];
 t.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('Check your Italian voice in device settings.')};
 window.speechSynthesis.cancel();window.speechSynthesis.speak(t)
}
function go(i){
 if(typeof Journey!=='undefined'){
  if(i===5)Journey.enter(page===5);
  else if(page===5){Journey.away();LicenceBrowser.setRoute('')}
 }
 closeVideo(false);page=i;dismissPlate();closeModal();window.speechSynthesis?.cancel();render(true)
}
function start(key,ids,label){
 if(!newRound(key,ids,label)){toast('No questions in this set yet.');return}
 training=false;deckSession=null;
 if(key==='gaps')S.mode=2;
 go(0)
}
function grade(guess){
 if(locked)return;
 reply(guess);locked=true;setTimeout(()=>locked=false,260);render();
 const f=$('#feedback');if(f&&f.getBoundingClientRect().bottom>innerHeight-68)f.scrollIntoView({block:'center'})
}
function tick(){
 if(!S?.exam)return false;
 const el=$('#timer'),t=remaining();
 if(el){el.textContent=fmt(t);el.classList.toggle('urgent',t<120)}
 if(!t){finishExam();examReport=0;viewMissed=false;go(3);toast('Time is up. Your exam has been submitted.');return true}
 return false
}
function act(value,el){
 if(GuidaSyncPilot.applying())return;
 const [action,arg]=value.split(':'),i=+arg,r=S.round,n=r.ids[r.i],e=S.exam,ex=e?.ids[e.i];
 if(tick())return;
 if(e&&!['examGo','examAnswer','flag','submit','finish','close','zoom','nav'].includes(action)){toast('Finish the timed exam first.');return}
 if(action==='journey'){Journey.handle(arg,el);return}
 if(action==='pilot'){GuidaSyncPilot.action(arg);return}
 if(coachAction(action,arg))return;
 if(videoAction(action,arg))return;
 if(tutorAction(action,arg)||drillAction(action,arg,el))return;
 switch(action){
 case 'close':closeModal();break;
 case 'nav':
  if(e&&i!==3){toast('Submit the timed exam before leaving.');return}
  training=false;
  if(i===1){topicId=driving=-1}
  if(i===2){deckSession=null;vtab=0;search=''}
  if(i===3)examReport=-1;
  go(i);break;
 case 'about':about();break;
 case 'goal':goalModal();break;
 case 'setGoal':S.goal=i;closeModal();render();break;
 case 'settings':settings();break;
 case 'dark':S.dark=!!i;render();settings();break;
 case 'original':case 'studio':S[action]=!!i;render();settings();break;
 case 'export':exportData();break;
 case 'dismissRestoreNotice':S.restoreNotice=false;render();break;
 case 'reloadStudy':if(confirm('Reload saved progress? Export unsaved progress first. / Ricaricare i progressi salvati? Esporta prima quelli non salvati.'))location.reload();break;
 case 'restore':
  if(studyStore?.status()==='conflict'){toast('Export and reload first / Prima esporta e ricarica');closeModal();break}
  if(pendingBackup){training=false;deckSession=null;S=pendingBackup;inputIssue=false;pendingBackup=null;if(!S.round)newRound();go(S.exam?3:0);tick()}break;
 case 'speak':speak(el.dataset.speech);break;
 case 'source':modal('Question '+arg,`<p>${esc(topics[bank[arg].t].topic)}</p><p>Italian A/B theory list · 30 October 2026</p><a href="${PORTAL}" target="_blank" rel="noopener">View the Ministry’s question lists</a>`);break;
 case 'guideMode':S.mode=[3,0,1,2][i];r.reveal=r.extraHelp=false;render();break;
 case 'reveal':r.reveal=r.helped=true;render();break;
 case 'answer':grade(!!i);break;
 case 'next':
  if(locked||!r.answers[n])break;
  r.i++;r.promptTime=Date.now();r.unsure=r.extraHelp=r.reveal=r.helped=false;go(0);break;
 case 'bookmark':case 'later':
  {let id=arg||n;if(action==='bookmark'&&S.stars[id])delete S.stars[id];else S.stars[id]=true;
  if(page===3||$('#modal').open){save();el.outerHTML=bookmark(id)}else render();
  toast(S.stars[id]?'Saved to Bookmarks':'Bookmark removed')}break;
 case 'filter':filters();break;
 case 'size':S.size=[5,10,20,30][i];save();filters();break;
 case 'start':start(arg);break;
 case 'retry':start('custom',r.ids.filter(id=>r.answers[id]&&(!r.answers[id].ok||r.answers[id].unsure)),'Retry mistakes');break;
 case 'unaided':S.mode=2;start('custom',r.ids,'Italian review');break;
 case 'report':modal('This round',summary(r),true);break;
 case 'extra':openPlate(arg);break;
 case 'zoom':{const q=bank[arg];openPlate(questionImageSource(q,!!e),'Question '+arg,!!e,q.examImg);break;}
 case 'compare':compare(bank[arg]);break;
 case 'allTerms':termList=arg;openWord=-1;modal('Key words',[...new Set(tokens(bank[arg]).map(x=>x.id))].map(wordRow).join(''));break;
 case 'hint':case 'word':if(page===0&&n&&!r.answers[n])r.helped=true;save();openWord=i;wordPopup(i);break;
 case 'wordSave':
  if(S.deck[i])delete S.deck[i];else S.deck[i]={run:S.lex[i]?.run||0,due:S.lex[i]?.due||0};
  save();if(page!==1)render();
  if($('#modal').open){if(openWord===i)wordPopup(i);else if(termList)act('allTerms:'+termList)}
  else toast(S.deck[i]?'Added to flashcards':'Removed from flashcards');
  break;
 case 'context':start('custom',matchesFor(i),words[i].term);break;
 case 'sample':start('custom',[arg],'Question '+arg);break;
 case 'rule':tab=0;topicId=bank[arg].t;section=sectionFor(bank[arg]);go(1);break;
 case 'learnTab':topicId=driving=-1;tab=i;go(1);break;
 case 'topic':topicId=i;section=Math.max(0,lessons[i].findIndex((_,k)=>!S.read[i+'-'+k]));go(1);break;
 case 'section':section=i;go(1);break;
 case 'lang':S.lang=i;render();break;
 case 'read':S.read[topicId+'-'+section]=true;if(++section>=lessons[topicId].length)topicId=-1;go(1);break;
 case 'drive':driving=i;driveIndex=0;shown=false;go(1);break;
 case 'driveShow':shown=true;render();break;
 case 'driveNext':{
  const ids=DRIVE_TOPICS[driving].cards;if(i)S.drive[ids[driveIndex]]=true;else delete S.drive[ids[driveIndex]];
  shown=false;if(++driveIndex>=ids.length)driving=-1;go(1);break}
 case 'vtab':training=false;vtab=i;deckSession=null;search='';limit=40;go(2);break;
 case 'more':limit+=40;$('#results').innerHTML=wordResults();break;
 case 'deck':{
  let ids=dueDeck();if(!ids.length)ids=Object.keys(S.deck).map(Number);
  if(!ids.length){modal('Create a flashcard deck','<p>Use the plus button beside an Italian phrase to save it. Saved words become flashcards.</p>');break}
  deckSession={ids:shuffleFirst(ids,ids.length),i:0,ok:0,open:false};go(2);break}
 case 'flip':deckSession.open=true;render();break;
 case 'rate':rateWord(deckSession.ids[deckSession.i++],!!i,false,Date.now(),true);deckSession.ok+=i;deckSession.open=false;go(2);break;
 case 'mix':S.mix=i?'random':'topics';render();break;
 case 'begin':beginExam();go(3);break;
 case 'flag':if(e.flags[ex])delete e.flags[ex];else e.flags[ex]=true;render();break;
 case 'examAnswer':e.answers[ex]=!!i;render();break;
 case 'examGo':if(i>=0&&i<30){e.i=i;go(3)}break;
 case 'submit':modal('Submit exam?',`<p>You have ${30-Object.keys(e.answers).length} unanswered and ${Object.keys(e.flags).length} flagged questions. Blank answers count as errors.</p><div class="buttons">${btn('close','Go back','outline')}${btn('finish','Submit now','primary')}</div>`);break;
 case 'finish':finishExam();examReport=0;viewMissed=false;go(3);break;
 case 'history':examReport=i;viewMissed=false;go(3);break;
 case 'examHome':examReport=-1;go(3);break;
 case 'miss':viewMissed=!!i;render();break;
 case 'examRetry':{
  const ids=wrong(S.history[examReport]);S.round={ids,i:0,key:'custom',caption:'Exam review',answers:{},reveal:false,helped:false};go(0);break}
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-act]');
 if(el&&!el.disabled)act(el.dataset.act,el);
 else if(ev.target===$('#modal')){const b=ev.target.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)closeModal()}
});
document.addEventListener('input',ev=>{if(ev.target.id==='production'&&S.course)S.course.draft=ev.target.value.slice(0,180);if(ev.target.id==='search'){search=ev.target.value;limit=40;$('#results').innerHTML=wordResults()}});
document.addEventListener('change',ev=>{
 const t=ev.target;
 if(t.id==='sections'){section=+t.value;render(true)}
 if(t.id==='rate'){S.rate=+t.value;save();speak('Patente di guida')}
 if(t.id==='import')importFile(t.files[0])
});
document.addEventListener('keydown',ev=>{
 if(GuidaSyncPilot.applying()){ev.preventDefault();return;}
 if(currentCue||$('#lightbox').open)return;
 if(page===5&&!$('#modal').open&&ev.key==='Enter'&&ev.target.id==='j-query'&&!ev.isComposing){ev.preventDefault();Journey.handle('ask');return}
 if(page===5&&!$('#modal').open&&ev.key==='Escape'&&!ev.target.closest('input,textarea,select')){Journey.back();return}
 if(ev.key==='Enter'&&!ev.repeat&&!ev.isComposing&&ev.target.id==='production'&&!$('#modal').open){ev.preventDefault();act('drillCheck');return}
 if(!S||ev.repeat||ev.ctrlKey||ev.altKey||ev.metaKey||ev.target.closest('input,select,textarea')||$('#modal').open)return;
 let k=ev.key.toLowerCase();
 const answerFocus=!!ev.target.closest('.answers button'),questionFocus=!!ev.target.closest('.question');
 if(S.exam&&page===3){
  if(answerFocus&&(k==='v'||k==='f')){ev.preventDefault();act('examAnswer:'+Number(k==='v'))}
  if(questionFocus&&(k==='arrowleft'||k==='arrowright')){ev.preventDefault();act('examGo:'+(S.exam.i+(k==='arrowleft'?-1:1)))}
 }else if(page===0&&S.round?.ids[S.round.i]){
  let graded=S.round.answers[S.round.ids[S.round.i]];
  if(!graded&&answerFocus&&(k==='v'||k==='f')){ev.preventDefault();act('answer:'+Number(k==='v'))}
  if(graded&&questionFocus&&k==='arrowright'){ev.preventDefault();act('next')}
 }
});
async function launch(){
 try{
  let data=window.OFFLINE||Object.fromEntries(await Promise.all(['bank','words','study','figures','videos'].map(async name=>{
   let r=await fetch('data/'+name+'.json');if(!r.ok)throw Error(name);return [name,await r.json()]
  })));
  setup(data);S=fresh();
  let raw;try{
   studyStore=createStudyStore({storage:localStorage,key:STORE,locks:navigator.locks,onStatus:mode=>{if(mode==='failed')storageOK=false;refreshStudyNotice()}});
   raw=studyStore.load();
   addEventListener('storage',e=>{if(e.key===STORE||e.key===null)studyStore.check()});
  }catch{storageOK=false}
  if(raw)try{S=restore(JSON.parse(raw))}catch{inputIssue=true}
  if(!S.round)newRound();if(S.exam)page=3;
  if(typeof Journey!=='undefined'){
   await Journey.init();LicenceBrowser.listen();
   if(!S.exam&&LicenceBrowser.route()){page=5;Journey.enter(false,LicenceBrowser.route())}
   if(S.exam)LicenceBrowser.setRoute('',true)
  }
  render(false,!raw);tick();setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(training&&document.hidden)save();tick()});
 }catch(e){console.error(e);$('#app').innerHTML='<div class="waiting"><h2>Could not load Guida</h2><p>Check your connection, then reload. For offline use open Guida.html from the extracted download.</p><button id="startup-retry" class="primary">Try again / Riprova</button></div>';$('#startup-retry').addEventListener('click',()=>location.reload())}
}
launch();
