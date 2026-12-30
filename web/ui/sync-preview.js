/* SPDX-License-Identifier: AGPL-3.0-or-later. Invite-only encrypted study transfer. */
'use strict';
const GuidaSyncPilot=(()=>{
 const chunked=GuidaSyncConfig.protocol==='chunked-v2', limit=chunked?5*1024*1024:768*1024, limitLabel=chunked?'5 MiB':'768 KiB';
 let session=null,remote=null,tag=null,busy=false,applying=false;
 const enabled=()=>!!GuidaSyncConfig.endpoint&&!window.OFFLINE&&window.isSecureContext;
 const status=msg=>{const el=$('#pilot-status');if(el)el.textContent=msg;};
 const counts=s=>Object.keys(s.scores).length+' questions · '+Object.keys(s.deck).length+' words · '+s.history.length+' exams';
 function clear(){session=null;remote=null;tag=null;}
 function panel(){
  if(!enabled())return;
  if(session){connected();return;}
  modal('Encrypted sync pilot / Sincronizzazione pilota',
   '<p>Optional, invitation-only. Study stays offline; only encrypted learning backups are sent. Cloudflare sees connection metadata, sizes and times, not decrypted study data. No licence records or documents. / Facoltativo, solo su invito. Vengono inviati solo backup cifrati dello studio, non la pratica patente. Il servizio vede i metadati.</p>'+
   '<p class="muted small">Keep your encrypted local backup, access key and a strong passphrase separately. Cloud limit: '+limitLabel+' per encrypted backup; larger backups stay local. / Conserva un backup locale cifrato, la chiave e una passphrase robusta separatamente. Limite cloud: '+limitLabel+'.</p>'+
   '<p class="muted small">Endpoint: '+esc(GuidaSyncConfig.endpoint)+'</p>'+
   '<label><input id="pilot-consent" type="checkbox"> I opt in to this limited pilot / Acconsento alla prova</label>'+
   '<label for="pilot-channel">Channel / Canale</label><input id="pilot-channel" autocomplete="off" maxlength="32" spellcheck="false">'+
   '<label for="pilot-key">Access key / Chiave di accesso</label><input id="pilot-key" type="password" autocomplete="off" maxlength="64" spellcheck="false">'+
   btn('pilot:new','Generate new pairing / Genera coppia','outline full')+
   '<label for="pilot-invite">Pilot invitation key / Codice invito</label><input id="pilot-invite" type="password" autocomplete="off" maxlength="64">'+
   btn('pilot:connect','Connect for this session / Connetti per questa sessione','primary full')+
   '<p id="pilot-status" role="status" aria-live="polite"></p>');
 }
 function connected(){
  modal('Encrypted sync pilot / Sincronizzazione pilota',
   '<p class="muted">Channel / Canale: '+esc(session.channel)+' · '+(tag?'Reviewed revision / Revisione verificata':'No reviewed revision / Nessuna revisione verificata')+'</p>'+
   '<p>Enter the same strong passphrase on both devices. Delete and replace actions require a reviewed revision. / Usa la stessa passphrase robusta sui due dispositivi. Eliminazione e sostituzione richiedono una revisione verificata.</p>'+
   '<label for="pilot-pass">Passphrase</label><input id="pilot-pass" type="password" minlength="12" maxlength="256" autocomplete="off">'+
   '<label for="pilot-repeat">Repeat for upload / Ripeti per invio</label><input id="pilot-repeat" type="password" minlength="12" maxlength="256" autocomplete="off">'+
   btn('pilot:pull','Download & review / Scarica e verifica','outline full')+
   btn('pilot:push',tag?'Upload reviewed replacement / Invia sostituzione':'Create new encrypted backup / Crea backup cifrato','primary full')+
   (tag?btn('pilot:delete','Delete cloud backup / Elimina backup cloud','outline full'):'')+
   btn('pilot:disconnect','Disconnect / Disconnetti','text-btn full')+
   '<p id="pilot-status" role="status" aria-live="polite"></p>');
 }
 async function snapshot(){
  // Refuse to sync a stale tab, blocked storage, or an active timed exam.
  if(!studyStore||!storageOK||inputIssue||S.exam)throw Error('Local study unavailable / Studio locale non disponibile');
  await studyStore.flush();
  if(!studyStore.check())throw Error('Export and reload first / Prima esporta e ricarica');
  return JSON.stringify(S);
 }
 function explain(error){
  if(error instanceof GuidaSyncTransport.SyncConflict)return 'Conflict. Download and review before replacing; local progress unchanged. / Conflitto. Scarica e verifica prima di sostituire.';
  if(error.status===413)return 'Backup exceeds '+limitLabel+'. No data removed. Use encrypted local export or self-hosted relay. / Backup oltre '+limitLabel+'; nessun dato perso. Usa il backup locale o il relay indipendente.';
  if(error.status===507)return 'Relay capacity reached; use local encrypted export. / Capacità cloud esaurita; usa il backup locale cifrato.';
  if(error.status===429||error.status===503)return 'Cloud paused. Try later; local study is unchanged. / Cloud sospeso. Riprova più tardi; studio locale invariato.';
  if(error.status===0)return 'Network unavailable or operation outcome uncertain. Review the cloud revision before retrying. / Rete non disponibile o esito incerto. Verifica prima di riprovare.';
  return 'Could not complete synchronization. Check pairing, invitation, passphrase and connection; no local changes applied. / Controlla coppia, invito, passphrase e connessione; nessuna modifica locale.';
 }
 async function operation(arg){
  if(busy||!session)return;
  busy=true;
  const active=session,indicator=$('#pilot-status'),password=$('#pilot-pass')?.value||'',repeat=$('#pilot-repeat')?.value||'';
  if($('#pilot-pass'))$('#pilot-pass').value='';
  if($('#pilot-repeat'))$('#pilot-repeat').value='';
  const visible=()=>session===active&&indicator?.isConnected&&$('#modal').open;
  status('Working / Elaborazione…');
  try{
   if(arg==='delete'){
    const reviewedTag=remote?.etag||tag;
    if(!reviewedTag||!confirm('Delete the reviewed cloud backup only? Local study remains. / Eliminare solo il backup cloud verificato? Lo studio locale rimane.'))return;
    await active.client.remove(reviewedTag);
    if(visible()){tag=null;remote=null;connected();status('Cloud record deleted. Historical provider backups may persist temporarily. / Record cloud eliminato; copie storiche possono restare temporaneamente.');}
    return;
   }
   if(arg==='apply'){
    if(!remote||!$('#pilot-apply-confirm')?.checked)throw Error('Confirmation required');
    applying=true;
    const candidate=remote,before=await snapshot();
    if(before!==candidate.local||!visible())throw Error('Local study changed');
    // Commit through the existing CAS-backed local storage before replacing in-memory state.
    if(!await studyStore.save(JSON.stringify(candidate.study)))throw Error('Local storage conflict');
    S=candidate.study;tag=candidate.etag;remote=null;training=false;deckSession=null;
    if(!S.round)newRound();
    applying=false;go(S.exam?3:0);tick();
    toast('Cloud study restored / Studio cloud ripristinato');return;
   }
   if(arg==='export'){
    if(password.length<12||password.length>256||password!==repeat)throw Error('Passphrase mismatch');
    const before=await snapshot(),sealed=await GuidaCoach.seal(JSON.parse(before),password);
    if(visible()){exportData(sealed);status('Local encrypted backup exported / Backup locale cifrato esportato');}
    return;
   }
   if(password.length<12||password.length>256||(arg==='push'&&password!==repeat))throw Error('Passphrase mismatch');
   if(arg==='push'){
    if(tag&&!confirm('Replace the reviewed cloud revision with this device’s learning state? / Sostituire la revisione cloud verificata con lo stato di questo dispositivo?'))return;
    // Snapshot once. No per-question traffic, auto-poll or background transmission.
    const raw=await snapshot(),study=restore(JSON.parse(raw));
    // Reject incompatible backups rather than silently discarding data.
    if(study.restoreNotice)throw Error('Review incompatible examination history');
    if(!visible())return;
    const result=await active.client.push(study,password,tag);
    if(visible()){tag=result.etag;connected();status('Encrypted backup saved / Backup cifrato salvato');}
   }else if(arg==='pull'){
    const local=await snapshot(), result=await active.client.pull(password),study=restore(result.study);
    if(study.restoreNotice)throw Error('Incompatible exam history');
    if(!visible())return;
    remote={etag:result.etag,study,local};
    modal('Review cloud backup / Verifica backup cloud',
      '<p>Current device / Dispositivo: '+esc(counts(S))+'</p><p>Downloaded / Scaricato: '+esc(counts(study))+'</p>'+
      '<p>This replaces local study only. Export the current version first; no automatic merging. / Sostituisce solo lo studio locale. Esporta prima la versione attuale; nessuna fusione automatica.</p>'+
      '<label for="pilot-pass">Local export passphrase / Passphrase backup locale</label><input id="pilot-pass" type="password" minlength="12" maxlength="256" autocomplete="off">'+
      '<label for="pilot-repeat">Repeat / Ripeti</label><input id="pilot-repeat" type="password" minlength="12" maxlength="256" autocomplete="off">'+
      btn('pilot:export','Export local encrypted backup / Esporta backup locale cifrato','outline full')+
      '<label><input type="checkbox" id="pilot-apply-confirm"> I reviewed both versions and accept local replacement / Ho verificato e accetto la sostituzione locale</label>'+
      btn('pilot:apply','Replace local study / Sostituisci studio locale','primary full')+
      btn('pilot:delete','Delete reviewed cloud backup without importing / Elimina backup cloud senza importarlo','outline full')+
      btn('pilot:cancel','Cancel / Annulla','outline full')+'<p id="pilot-status" role="status" aria-live="polite"></p>');
   }
  }catch(error){if(session===active)status(explain(error));}
  finally{busy=false;applying=false;}
 }
 function action(arg){
  if(!enabled()||busy)return;
  if(arg==='open'){if(!busy)panel();return;}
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
    const client=GuidaSyncTransport.makeSyncClient({endpoint:GuidaSyncConfig.endpoint,channel,accessKey,pilotKey,maxBytes:limit,protocol:chunked?'chunked-v2':'v1',...GuidaCoach});
    $('#pilot-key').value='';$('#pilot-invite').value='';
    session={channel,client};connected();
   }catch{status('Check consent, channel and keys. / Controlla consenso, canale e chiavi.');}
   return;
  }
  if(arg==='disconnect'){clear();closeModal();return;}
  if(arg==='cancel'){remote=null;if(session)connected();return;}
  if(['pull','push','apply','delete','export'].includes(arg))void operation(arg);
 }
 // No credential, invitation, decrypted payload, or ETag persists across reload.
 window.addEventListener('pagehide',()=>{
  clear();
  for(const id of ['pilot-key','pilot-invite','pilot-pass','pilot-repeat','pilot-channel']){
   const field=document.getElementById(id);if(field)field.value='';
  }
 });
 document.getElementById('modal').addEventListener('cancel',e=>{if(applying)e.preventDefault();});
 document.getElementById('modal').addEventListener('close',()=>{if(!$('#modal').open)remote=null;});
 return {enabled,action,applying:()=>applying};
})();
