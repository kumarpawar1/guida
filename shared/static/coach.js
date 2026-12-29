/* SPDX-License-Identifier: AGPL-3.0-or-later. Shared offline coach and study transfer UI. */
'use strict';
let coachRows=null,scenarioChoice=null,pendingCipher=null,backupBusy=false;
function coachBank(){
 if(!coachRows||coachRows.length!==all.length||coachRows[0]?.id!==all[0])coachRows=all.map(id=>({id,topic:bank[id].t,concept:String(bank[id].base),official:bank[id].official,answer:bank[id].a,it:bank[id].it}));
 return coachRows;
}
function coachEvidence(){return GuidaCoach.assess(coachBank(),S.scores,S.history)}
const dualText=(a,b)=>'<span>'+esc(a)+'</span><small lang="it" class="coach-it">'+esc(b)+'</small>';
function coachCard(){
 const e=coachEvidence(),m=e.total,headline=e.stage==='target'?['Practice target met','Obiettivo di esercitazione raggiunto']:e.stage==='gather'?['Gather exam evidence','Raccogli dati dalle simulazioni']:['Keep revising','Continua a ripassare'];
 const cell=(label,it,value)=>'<div><span class="muted">'+dualText(label,it)+'</span><b>'+esc(value)+'</b></div>';
 return '<section class="card pad coach-card"><div class="split"><h2>'+icon('graduation-cap',22)+' Study coach / Tutor</h2>'+pill(headline[0])+'</div><p class="muted">'+dualText('Your study evidence, not a probability of passing.','Dati di studio, non una probabilità di superamento.')+'</p><div class="coach-metrics">'+cell('Official coverage','Quesiti ministeriali',m.seen+' / '+m.total)+cell('Independent accuracy','Senza aiuti',m.independent===null?'—':m.independent+'%')+cell('Retained for now','Ricordati',m.retained)+cell('Recent passes','Prove superate',e.recent.filter(x=>x.pass).length+' / '+e.recent.length)+'</div><div class="buttons">'+btn('coach:plan',dualText('Start recommended practice','Inizia ripasso consigliato'),'primary')+btn('coach:detail',dualText('Readiness details','Preparazione'),'outline')+btn('coach:scenes',dualText('Driving scenarios','Scenari di guida'),'outline')+'</div></section>';
}
function coachDetail(){
 const e=coachEvidence(),m=e.total,prior=GuidaCoach.plan(coachBank(),S.scores,S.history,10).map(id=>bank[id].t),rank=[...new Set(prior)];
 const reasons={it:['Italian wording','Lingua italiana'],rule:['Driving rule','Regola stradale'],slip:['Misread','Lettura frettolosa'],figure:['Figure interpretation','Interpretazione figura'],sign:['Similar signs','Segnali simili'],guess:['Guess or uncertainty','Risposta incerta']};
 modal('Study plan / Piano di studio','<div class="coach-body"><p>'+dualText('Practice a mix of due mistakes and new concepts. Guida uses only the official bank for this plan; no cloud profiling.','Alterna errori da ripassare e concetti nuovi. Il piano usa solo i quiz ministeriali; nessuna profilazione cloud.')+'</p><div class="coach-metrics"><div>'+dualText('Concepts seen','Concetti visti')+'<b>'+m.covered+' / '+m.concepts+'</b></div><div>'+dualText('Due questions','Quesiti da ripassare')+'<b>'+m.due+'</b></div><div>'+dualText('Marked guesses','Risposte incerte')+'<b>'+m.guessed+'</b></div><div>'+dualText('Mean observed answer time','Tempo medio risposta')+'<b>'+(m.meanSeconds===null?'—':m.meanSeconds+' s')+'</b></div></div><h3>Recent official mocks / Simulazioni recenti</h3>'+(e.recent.length?e.recent.map(x=>'<div class="coach-line">'+dualText(x.errors+' errors · '+(x.novel===null?'new-question evidence unavailable':x.novel+' previously unseen'),x.errors+' errori · '+(x.novel===null?'dati precedenti non disponibili':x.novel+' mai viste prima'))+pill(x.pass?'Pass':'Review',x.pass?'':'red')+'</div>').join(''):'<p class="muted">No completed official mock yet / Nessuna simulazione ministeriale conclusa.</p>')+'<p class="muted small">'+dualText('Practice target: 3 recent passes, at least 30 previously unseen questions across those papers, and at least 90 independent answers with 90% accuracy. Older mocks without novelty data remain in history. This is a conservative study target, not a validated pass prediction.','Obiettivo: 3 prove recenti superate, almeno 30 quesiti mai visti nelle tre prove e almeno 90 risposte senza aiuti con il 90% di accuratezza. Le prove precedenti restano nello storico. Non è una previsione validata.')+'</p><h3>Recommended topics / Argomenti consigliati</h3>'+rank.map(i=>{const t=e.topics.find(x=>x.topic===i);return btn('start:'+i,pair(topics[i].it,topics[i].name)+pill(t.seen+'/'+t.total),'list-btn')}).join('')+'<h3>Mistake diagnosis / Analisi errori</h3>'+Object.entries(reasons).map(([k,v])=>'<div class="coach-line">'+dualText(...v)+'<b>'+m.mistakes[k]+'</b></div>').join('')+btn('coach:plan',dualText('Start mixed revision','Inizia ripasso misto'),'primary full')+'</div>',true);
}
function scenesView(){
 modal('Driving scenarios / Scenari di guida','<p class="muted">'+dualText('Try simplified, illustrated decisions. These exercises do not count as official mock questions or certified driving.','Prova decisioni illustrate e semplificate. Non contano come quiz ministeriali o guide certificate.')+'</p>'+GuidaScenarios.map((q,i)=>{const s=S.scenes[q.id];return btn('scene:'+i,pair(q.title[1],q.title[0])+pill(s?s.correct+'/'+s.tries:'New'),'list-btn')}).join(''),true)
}
function sceneView(i){
 const q=GuidaScenarios[i];if(!q)return;const answered=scenarioChoice?.i===i,correct=answered&&scenarioChoice.choice===q.answer;
 const art='<div class="scenario-road '+q.scene+(correct?' scene-correct':'')+'" role="img" aria-label="'+esc(q.prompt.join(' / '))+'"><div class="scene-roadway"></div><div class="scene-roadway aux"></div><div class="scene-mark">'+esc(q.mark||'')+'</div>'+q.cars.map(([text,x,y])=>'<span class="scene-car car-'+text+'" style="left:'+x+'%;top:'+y+'%">'+text+'</span>').join('')+(q.scene==='brake'?(answered?'<div class="brake-bar short">1×</div><div class="brake-bar long">4×</div>':'<div class="scene-mark">v → 2v</div>'):'')+'</div>';
 modal(q.title.join(' / '),'<div class="coach-body">'+art+'<p>'+dualText(...q.prompt)+'</p><div class="scene-choices">'+q.options.map((o,j)=>btn('sceneAnswer:'+i+'-'+j,dualText(...o),answered?(j===q.answer?'primary':j===scenarioChoice.choice?'outline wrong-choice':'outline'):'outline','',answered?'disabled':'')).join('')+'</div>'+(answered?'<div role="status" class="callout"><b>'+dualText(correct?'Correct':'Review the decision',correct?'Corretto':'Ripassa la decisione')+'</b><p>'+dualText(...q.why)+'</p><p class="muted small">Official reference / Quesito ministeriale '+q.ref+'</p>'+btn('sample:'+q.ref,dualText('Try related official question','Prova il quesito ministeriale'),'text-btn')+'</div><div class="buttons">'+btn('sceneRetry:'+i,'Retry / Riprova','outline')+btn('coach:scenes','All scenarios / Tutti','outline')+(i+1<GuidaScenarios.length?btn('scene:'+(i+1),'Next / Avanti','primary'):'')+'</div>':'')+'</div>',true)
}
function reportIssue(id){
 const q=bank[id];if(!q)return;
 // Prefill only the public question identifier. No study history, location or identity.
 const u='https://github.com/kumarpawar1/guida/issues/new?title='+encodeURIComponent('Content feedback: question '+id)+'&body='+encodeURIComponent('Question ID: '+id+'\nVersion: 5.0.1\nCategory (translation / explanation / figure / source): \nSuggested correction and official source: \n\nPlease omit personal information.');
 modal('Report content / Segnala contenuto','<p>'+dualText('Review or report an incorrect translation, explanation or illustration. The link opens a draft with only the public question ID; you choose what to send.','Segnala traduzione, spiegazione o figura errata. Il link apre una bozza con il solo ID pubblico; scegli cosa inviare.')+'</p><a class="primary" rel="noopener" target="_blank" href="'+esc(u)+'">Open GitHub draft / Apri bozza</a>');
}
function backupDialog(cipher=null){
 pendingCipher=cipher;backupBusy=false;
 modal(cipher?'Unlock study backup / Sblocca backup':'Encrypted study backup / Backup cifrato','<p>'+dualText('Only learning progress is transferred. No private administrative documents or credentials. Remember your passphrase; Guida cannot recover it.','Trasferisce solo i progressi di studio. Nessun documento amministrativo o credenziale. Conserva la passphrase: Guida non può recuperarla.')+'</p><label for="coach-pass">Passphrase (12+ characters)</label><input id="coach-pass" type="password" minlength="12" maxlength="256" autocomplete="off">'+(cipher?'':'<label for="coach-confirm">Repeat / Ripeti</label><input id="coach-confirm" type="password" minlength="12" maxlength="256" autocomplete="off">')+'<p id="coach-error" role="status" class="muted"></p>'+btn(cipher?'coach:decrypt':'coach:encrypt',cipher?'Unlock / Sblocca':'Encrypt & save / Cifra e salva','primary full'));
}
function offerRestore(raw){
 if(raw?.format==='guida-study-encrypted'){backupDialog(raw);return}
 pendingBackup=restore(raw);
 modal('Restore progress?', '<p>This file contains '+Object.keys(pendingBackup.scores).length+' practiced questions, '+Object.keys(pendingBackup.deck).length+' saved words and '+pendingBackup.history.length+' exams.</p><p>Restoring replaces the current progress on this device.</p><div class="buttons">'+btn('export','Back up current data','outline')+btn('restore','Replace progress','primary')+'</div>');
}
async function backupOperation(decrypt){
 if(backupBusy)return;
 const error=$('#coach-error'),p=$('#coach-pass'),c=$('#coach-confirm'),password=p?.value||'';
 if(password.length<12||(!decrypt&&password!==c?.value)){error.textContent='Use a matching passphrase of at least 12 characters / Usa almeno 12 caratteri.';return}
 if(!globalThis.crypto?.subtle){error.textContent='Encryption needs a secure browser context / Contesto sicuro necessario.';return}
 backupBusy=true;error.textContent='Working / Elaborazione…';p.value='';if(c)c.value='';
 try{if(decrypt){const raw=await GuidaCoach.open(pendingCipher,password);pendingCipher=null;offerRestore(raw)}
 else{const data=await GuidaCoach.seal(S,password);exportData(data);closeModal();toast('Encrypted study backup / Backup cifrato')}}
 catch{if(error.isConnected)error.textContent='Could not complete the backup. Check your passphrase or file / Controlla passphrase o file.'}
 finally{backupBusy=false}
}
function coachAction(action,arg){
 if(action==='coach'){
  if(arg==='plan'){const ids=GuidaCoach.plan(coachBank(),S.scores,S.history,S.size);S.mode=3;start('coach',ids,'Recommended practice / Ripasso');}
  else if(arg==='detail')coachDetail();
  else if(arg==='scenes')scenesView();
  else if(arg==='backup')backupDialog();
  else if(arg==='encrypt'||arg==='decrypt')void backupOperation(arg==='decrypt');
  else return false;
  return true;
 }
 if(action==='scene'||action==='sceneRetry'){scenarioChoice=null;sceneView(+arg);return true}
 if(action==='sceneAnswer'){
  const [i,j]=arg.split('-').map(Number),q=GuidaScenarios[i];if(!q||!Number.isInteger(j)||!q.options[j]||scenarioChoice?.i===i)return true;
  const s=S.scenes[q.id]||{tries:0,correct:0};s.tries++;s.correct+=+(q.answer===j);S.scenes[q.id]=s;scenarioChoice={i,choice:j};save();sceneView(i);return true;
 }
 if(action==='contentFeedback'){reportIssue(arg);return true}
 return false
}
