/* SPDX-License-Identifier: AGPL-3.0-or-later. Transport only; caller validates study data. */
'use strict';
const GuidaSyncTransport=(()=>{
 const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
 const makePairing=()=>({channel:hex(16),accessKey:hex(32)});
 class SyncConflict extends Error{constructor(){super('Study backup changed on another device; download and review both versions before replacing.');this.name='SyncConflict'}}
 class SyncUnavailable extends Error{constructor(status,retryAfter=0){super('Sync unavailable ('+status+')');this.name='SyncUnavailable';this.status=status;this.retryAfter=retryAfter;}}
 function makeSyncClient({endpoint,channel,accessKey,pilotKey,seal,open,fetcher=fetch,maxBytes=5*1024*1024,protocol='v1'}){
  const url=new URL(endpoint);const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||(local&&url.protocol==='http:')))throw Error('A trusted HTTPS sync endpoint is required');
  if(!/^[a-f0-9]{32}$/.test(channel)||!/^[a-f0-9]{64}$/.test(accessKey)||typeof seal!=='function'||typeof open!=='function'||(pilotKey!==undefined&&!/^[a-f0-9]{64}$/.test(pilotKey))||!Number.isSafeInteger(maxBytes)||maxBytes<1024||maxBytes>14*1024*1024)throw Error('Invalid pairing or encryption helpers');
  if(!['v1','chunked-v2'].includes(protocol))throw Error('Unsupported sync protocol');
  const v2=protocol==='chunked-v2', PART=262144, LIMIT=5242880;
  if(v2)maxBytes=Math.min(maxBytes,LIMIT);
  const resource=url.href.replace(/\/$/,'')+(v2?'/v2':'/v1')+'/channels/'+channel;
  const envelope=(m,ciphertext)=>({format:'guida-study-encrypted',version:1,kdf:'PBKDF2-SHA256',iterations:600000,salt:m.salt,iv:m.iv,ciphertext});
  const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
  function validateManifest(m){
   if(!m||m.format!=='guida-sync-manifest'||m.version!==2||!/^[A-Za-z0-9+/]{22}==$/.test(m.salt||'')||!/^[A-Za-z0-9+/]{16}$/.test(m.iv||'')||!Number.isSafeInteger(m.ciphertextLength)||m.ciphertextLength<24||m.ciphertextLength%4||!Array.isArray(m.hashes)||m.hashes.length!==Math.ceil(m.ciphertextLength/PART)||m.hashes.length>20||m.hashes.some(h=>typeof h!=='string'||!/^[a-f0-9]{64}$/.test(h))||JSON.stringify(envelope(m,'')).length+m.ciphertextLength>maxBytes)throw Error('Invalid encrypted manifest');
  }
  let busy=false,pauseUntil=0;
  async function request(method,headers={},body,path=''){
   if(Date.now()<pauseUntil)throw new SyncUnavailable(429,Math.ceil((pauseUntil-Date.now())/1000));
   // Only retry reads after transient transport failure; never repeat an ambiguous mutation.
   for(let attempt=0;;attempt++){
    let res;
    try{res=await fetcher(resource+path,{method,headers:{Authorization:'Bearer '+accessKey,...(pilotKey?{'X-Guida-Pilot-Key':pilotKey}:{}),...headers},body,redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});}
    catch{if(method==='GET'&&attempt<2){await new Promise(r=>setTimeout(r,250*2**attempt+Math.random()*200));continue;}throw new SyncUnavailable(0);}
    if(res.status===412)throw new SyncConflict();
    if(!res.ok){
     const n=Number(res.headers.get('Retry-After'));
     const wait=(res.status===429||res.status===503)?Math.max(60,Math.min(3600,Number.isFinite(n)?n:60)):0;
     if(wait)pauseUntil=Date.now()+wait*1000;
     throw new SyncUnavailable(res.status,wait);
    }
    return res;
   }
  }
  const revision=res=>validRevision(res.headers.get('etag'));
  function validRevision(value){if(!/^"[a-f0-9]{64}"$/.test(value||''))throw Error('A reviewed revision is required');return value;}
  async function boundedText(res,limit=maxBytes){
   const length=res.headers.get('Content-Length');if(length!==null&&Number(length)>limit)throw new SyncUnavailable(413);
   if(!res.body)throw Error('Missing encrypted backup');
   const reader=res.body.getReader(), chunks=[];let total=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new SyncUnavailable(413);}chunks.push(value);}}finally{reader.releaseLock();}
   const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
   return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  }
  async function exclusive(operation){if(busy)throw Error('Sync already in progress');busy=true;try{return await operation();}finally{busy=false;}}
  return {
   pull(passphrase){return exclusive(async()=>{
    const res=await request('GET'), tag=revision(res);
    let encrypted=JSON.parse(await boundedText(res));
    if(v2&&encrypted.format==='guida-sync-manifest'){
     validateManifest(encrypted);
     if(!/^[a-f0-9]{32}$/.test(encrypted.generation||''))throw Error('Invalid generation');
     const parts=[];
     for(let i=0;i<encrypted.hashes.length;i++){
      const part=await request('GET',{'If-Match':tag},undefined,'/generations/'+encrypted.generation+'/chunks/'+i);
      if(revision(part)!==tag)throw new SyncConflict();
      const piece=await boundedText(part,PART);
      if(piece.length!==Math.min(PART,encrypted.ciphertextLength-i*PART)||await digest(piece)!==encrypted.hashes[i])throw Error('Invalid ciphertext chunk');
      parts.push(piece);
     }
     encrypted=envelope(encrypted,parts.join(''));
    }
    return {etag:tag,study:await open(encrypted,passphrase)};
   });},
   push(study,passphrase,tag=null){return exclusive(async()=>{
    const payload=await seal(study,passphrase);
    if(new TextEncoder().encode(payload).byteLength>maxBytes)throw new SyncUnavailable(413);
    const precondition=tag===null?{'If-None-Match':'*'}:{'If-Match':validRevision(tag)};
    if(!v2){const res=await request('PUT',{'Content-Type':'application/json',...precondition},payload);return {etag:revision(res)};}
    const m=JSON.parse(payload),parts=[],hashes=[];
    if(typeof m.ciphertext!=='string'||m.format!=='guida-study-encrypted'||m.version!==1||m.kdf!=='PBKDF2-SHA256'||m.iterations!==600000)throw Error('Invalid encryption envelope');
    for(let i=0;i<m.ciphertext.length;i+=PART){const piece=m.ciphertext.slice(i,i+PART);parts.push(piece);hashes.push(await digest(piece));}
    const manifest={format:'guida-sync-manifest',version:2,salt:m.salt,iv:m.iv,ciphertextLength:m.ciphertext.length,hashes};
    validateManifest(manifest);
    const generation=hex(16),path='/uploads/'+generation;let lease=null,committing=false;
    try{
     const started=JSON.parse(await boundedText(await request('PUT',{'Content-Type':'application/json',...precondition},JSON.stringify(manifest),path),4096));
     if(started.generation!==generation)throw Error('Invalid upload generation');
     lease=validRevision(started.lease);
     for(let i=0;i<parts.length;i++)await request('PUT',{'Content-Type':'text/plain','X-Guida-Upload-Lease':lease},parts[i],path+'/chunks/'+i);
     committing=true;
     const res=await request('PUT',{...precondition,'X-Guida-Upload-Lease':lease},undefined,path+'/commit');
     return {etag:revision(res)};
    }catch(error){
     // Only abandon our exact incomplete upload; never retry a mutation or a possibly successful commit.
     if(lease&&!committing)try{await request('DELETE',{'X-Guida-Upload-Lease':lease},undefined,path);}catch{}
     throw error;
    }
   });},
   remove(tag){return exclusive(async()=>{await request('DELETE',{'If-Match':validRevision(tag)});});}
  };
 }
 return {makePairing,makeSyncClient,SyncConflict,SyncUnavailable};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GuidaSyncTransport;
