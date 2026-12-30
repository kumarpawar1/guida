/* SPDX-License-Identifier: AGPL-3.0-or-later. Explicit Android test-only encrypted study transfer. */
'use strict';
const GuidaSyncPilot=(()=>{
 const limit=5*1024*1024;
 let session=null,remote=null,tag=null,busy=false,inPanel=false;
 const enabled=()=>!!GuidaAndroidSync.endpoint()&&window.isSecureContext&&!!crypto.subtle;
 const status=msg=>{const el=$('#pilot-status');if(el)el.textContent=msg;};
 const counts=s=>Object.keys(s.scores).length+' questions/quesiti · '+Object.keys(s.deck).length+' words/parole · '+s.history.length+' exams/simulazioni';
 function clear(){
  session=null;remote=null;tag=null;
  for(const id of ['pilot-key','pilot-invite','pilot-pass','pilot-repeat','pilot-channel']){
   const field=document.getElementById(id);if(field)field.value='';
  }
 }
 function pause(){
  clear();
  if(inPanel){inPanel=false;closeModal();GuidaAndroid.pilotScreen(false);}
 }
 function panel(){
  if(!enabled())return;
  inPanel=true;GuidaAndroid.pilotScreen(true);
  if(session){connected();return}
  modal('Encrypted sync pilot / Sincronizzazione pilota',
   '<p><b>Test build · invitation only / Versione di prova · solo su invito.</b></p>'+
   '<p>Optional encrypted study backup. The service sees connection metadata, encrypted sizes and times, but not decrypted study data. Your licence checklist, documents, appointments and medical records never sync. Do not enter personal details into study exercises. / Backup cifrato facoltativo. Il servizio vede i metadati, le dimensioni e gli orari, non i dati decifrati. Pratica patente, documenti, appuntamenti e dati medici non vengono sincronizzati. Non inserire dati personali negli esercizi.</p>'+
   '<p class="muted small">Keep encrypted local backups, pairing keys and passphrases separately. No background sync. Cloud limit: 5 MiB per encrypted backup; larger backups stay local. / Conserva separatamente backup locali cifrati, chiavi e passphrase. Nessuna sincronizzazione in background. Limite cloud: 5 MiB.</p>'+
   '<p class="muted small">Endpoint: '+esc(GuidaAndroidSync.endpoint())+'</p>'+
   '<label><input id="pilot-consent" type="checkbox"> I opt in to this limited pilot / Acconsento alla prova</label>'+
   '<label for="pilot-channel">Channel / Canale</label><input id="pilot-channel" autocomplete="off" maxlength="32" spellcheck="false">'+
   '<label for="pilot-key">Access key / Chiave di accesso</label><input id="pilot-key" type="password" autocomplete="off" maxlength="64" spellcheck="false">'+
   btn('pilot:new','Generate new pairing / Genera coppia','outline full')+
   '<label for="pilot-invite">Pilot invitation key / Codice invito</label><input id="pilot-invite" type="password" autocomplete="off" maxlength="64" spellcheck="false">'+
   btn('pilot:connect','Connect for this session / Connetti per questa sessione','primary full')+
   '<p id="pilot-status" role="status" aria-live="polite"></p>');
 }
 function connected(){
  modal('Encrypted sync pilot / Sincronizzazione pilota',
   '<p class="muted">Channel / Canale: '+esc(session.channel)+' · '+(tag?'Reviewed revision / Revisione verificata':'No reviewed revision / Nessuna revisione verificata')+'</p>'+
   '<p>Use the same strong passphrase on both devices. Closing, leaving or backgrounding this panel clears credentials and any review. A failed transfer may already have reached the server: reconnect and review before retrying. / Usa la stessa passphrase sui due dispositivi. Chiudendo o lasciando il pannello si cancellano credenziali e verifica. Un invio fallito potrebbe essere arrivato al server: riconnetti e verifica prima di riprovare.</p>'+
   '<label for="pilot-pass">Passphrase</label><input id="pilot-pass" type="password" minlength="12" maxlength="256" autocomplete="off">'+
   '<label for="pilot-repeat">Repeat for upload / Ripeti per invio</label><input id="pilot-repeat" type="password" minlength="12" maxlength="256" autocomplete="off">'+
   btn('pilot:pull','Download & review / Scarica e verifica','outline full')+
   btn('pilot:push',tag?'Upload reviewed replacement / Invia sostituzione':'Create new encrypted backup / Crea backup cifrato','primary full')+
   (tag?btn('pilot:delete','Delete cloud backup / Elimina backup cloud','outline full'):'')+
   btn('pilot:disconnect','Disconnect / Disconnetti','text-btn full')+
   '<p id="pilot-status" role="status" aria-live="polite"></p>');
 }
 function snapshot(){
  // Never apply over a stale Activity, unreadable storage, or a timed examination.
  if(!storageOK||inputIssue||S.exam)throw Error('Local study unavailable');
  const raw=JSON.stringify(S);
  if(GuidaAndroid.getProgress()!==raw)throw Error('Local study changed');
  return raw;
 }
 function compatible(raw){
  if(raw?.version!==1||raw.exam||raw.history?.length>40)throw Error('Incompatible study');
  const clean=restore(raw);
  if(clean.restoreNotice||clean.exam)throw Error('Incompatible study');
  // Do not silently drop records from mismatched course editions.
  for(const key of ['scores','stars','deck','lex','days','skills','scenes','read','drive'])
   if(Object.keys(raw[key]||{}).length!==Object.keys(clean[key]||{}).length)throw Error('Incompatible study');
  for(const key of ['opened','watched'])
   if(Object.keys(raw.video?.[key]||{}).length!==Object.keys(clean.video?.[key]||{}).length)throw Error('Incompatible study');
  if((raw.history||[]).length!==clean.history.length)throw Error('Incompatible study');
  return clean;
 }
 function explain(error){
  if(error instanceof GuidaSyncTransport.SyncConflict)return 'Conflict. Download and review before replacing; local progress unchanged. / Conflitto. Scarica e verifica prima di sostituire.';
  if(error.status===413)return 'Backup exceeds cloud size limit. No data removed. Use encrypted local export or self-hosted relay. / Backup troppo grande per il cloud; nessun dato perso. Usa il backup locale o il relay indipendente.';
  if(error.status===429||error.status===503||error.status===507)return 'Cloud paused, unavailable or full. Study continues offline. / Cloud sospeso, non disponibile o pieno. Lo studio continua offline.';
  if(error.status===0)return 'Network unavailable or operation outcome uncertain. Reconnect and review the cloud revision before retrying. / Rete non disponibile o esito incerto. Riconnetti e verifica prima di riprovare.';
  return 'Could not complete synchronization. Check pairing, invitation, passphrase, connection and compatible study; export local progress if needed. / Controlla coppia, invito, passphrase, connessione e compatibilità dello studio; esporta i progressi se necessario.';
 }
 async function operation(arg){
  if(busy||!session)return;
  busy=true;
  const active=session,indicator=$('#pilot-status'),password=$('#pilot-pass')?.value||'',repeat=$('#pilot-repeat')?.value||'';
  if($('#pilot-pass'))$('#pilot-pass').value='';
  if($('#pilot-repeat'))$('#pilot-repeat').value='';
  const visible=()=>session===active&&inPanel&&indicator?.isConnected&&$('#modal').open&&!document.hidden;
  status('Working / Elaborazione…');
  try{
   if(arg==='delete'){
    const reviewedTag=remote?.etag||tag;
    if(!reviewedTag||!confirm('Delete the reviewed cloud backup only? Local study remains. / Eliminare solo il backup cloud verificato? Lo studio locale rimane.'))return;
    if(!visible())return;
    await active.client.remove(reviewedTag);
    if(visible()){tag=null;remote=null;connected();status('Cloud record deleted. Historical provider backups may persist temporarily. / Record cloud eliminato; copie storiche possono restare temporaneamente.');}
    return;
   }
   if(arg==='apply'){
    if(!remote||!$('#pilot-apply-confirm')?.checked)throw Error('Confirmation required');
    const candidate=remote,before=snapshot();
    if(before!==candidate.local||!visible())throw Error('Local study changed');
    // Commit through the native compare-and-set before replacing in-memory state.
    if(!GuidaAndroid.replaceProgressForSync(before,JSON.stringify(candidate.study))){
     storageOK=false;throw Error('Local storage conflict or failure');
    }
    S=candidate.study;training=false;deckSession=null;pendingBackup=null;
    if(!S.round)newRound();
    pause();go(0);
    toast('Cloud study restored / Studio cloud ripristinato');return;
   }
   if(password.length<12||password.length>256||(arg==='push'&&password!==repeat))throw Error('Passphrase mismatch');
   if(arg==='push'){
    if(tag&&!confirm('Replace the reviewed cloud revision with this device’s learning state? / Sostituire la revisione cloud verificata con lo stato di questo dispositivo?'))return;
    const raw=snapshot(),study=compatible(JSON.parse(raw));
    if(!visible())return;
    const result=await active.client.push(study,password,tag);
    if(visible()){tag=result.etag;connected();status('Encrypted backup saved / Backup cifrato salvato');}
   }else if(arg==='pull'){
    const local=snapshot(),result=await active.client.pull(password),study=compatible(result.study);
    if(!visible())return;
    remote={etag:result.etag,study,local};
    modal('Review cloud backup / Verifica backup cloud',
      '<p>Current device / Dispositivo: '+esc(counts(S))+'</p><p>Downloaded / Scaricato: '+esc(counts(study))+'</p>'+
      '<p>This replaces local study only. Export the current version first in Study settings → Encrypted transfer, then reconnect and review again. There is no automatic merging. / Sostituisce solo lo studio locale. Esporta prima la versione attuale in Impostazioni → Backup cifrato; riconnetti e verifica. Nessuna fusione automatica.</p>'+
      '<label><input type="checkbox" id="pilot-apply-confirm"> I reviewed both versions and accept local replacement / Ho verificato e accetto la sostituzione locale</label>'+
      btn('pilot:apply','Replace local study / Sostituisci studio locale','primary full')+
      btn('pilot:delete','Delete reviewed cloud backup without importing / Elimina backup cloud senza importarlo','outline full')+
      btn('pilot:cancel','Cancel / Annulla','outline full')+'<p id="pilot-status" role="status" aria-live="polite"></p>');
   }
  }catch(error){
   // A previous tag is no longer sufficient after a failed mutation or conflict.
   if(session===active){tag=null;remote=null;connected();status(explain(error));}
  }finally{busy=false;}
 }
 function action(arg){
  if(!enabled()||busy)return;
  if(arg==='open'){panel();return;}
  if(arg==='new'){
   if(!$('#pilot-channel'))return;
   const pair=GuidaSyncTransport.makePairing();
   $('#pilot-channel').value=pair.channel;$('#pilot-key').value=pair.accessKey;$('#pilot-key').type='text';
   status('Save the channel and key securely before connecting. / Conserva canale e chiave in modo sicuro prima di connetterti.');return;
  }
  if(arg==='connect'){
   try{
    if(!$('#pilot-consent')?.checked)throw Error('Consent required');
    const channel=$('#pilot-channel').value.trim(),accessKey=$('#pilot-key').value.trim(),pilotKey=$('#pilot-invite').value.trim();
    if(!/^[a-f0-9]{64}$/.test(pilotKey))throw Error('Invitation required');
    const transport=GuidaSyncTransport.makeSyncClient({endpoint:GuidaAndroidSync.endpoint(),protocol:'chunked-v2',channel,accessKey,pilotKey,maxBytes:limit,
     seal:GuidaCoach.seal,open:GuidaCoach.open,fetcher:(...args)=>{
      // Seal/decrypt are asynchronous; refuse subsequent chunks once the panel closes.
      if(session?.client!==transport||!inPanel||!$('#modal').open||!$('#pilot-status')||document.hidden)throw Error('Session closed');
      return GuidaAndroidSync.fetcher(...args);
     }});
    $('#pilot-key').value='';$('#pilot-invite').value='';
    session={channel,client:transport};connected();
   }catch{
    if($('#pilot-key'))$('#pilot-key').value='';
    if($('#pilot-invite'))$('#pilot-invite').value='';
    status('Check consent, channel and keys. / Controlla consenso, canale e chiavi.');
   }
   return;
  }
  if(arg==='disconnect'){GuidaAndroidSync.pause();return;}
  if(arg==='cancel'){remote=null;if(session)connected();return;}
  if(['pull','push','apply','delete'].includes(arg))void operation(arg);
 }
 document.getElementById?.('modal')?.addEventListener('close',()=>{if(inPanel&&!$('#modal').open)GuidaAndroidSync.pause()});
 return {enabled,action,pause};
})();
