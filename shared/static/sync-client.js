/* SPDX-License-Identifier: AGPL-3.0-or-later. Transport only; caller validates study data. */
'use strict';
const GuidaSyncTransport=(()=>{
 const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
 const makePairing=()=>({channel:hex(16),accessKey:hex(32)});
 class SyncConflict extends Error{constructor(){super('Study backup changed on another device; download and review both versions before replacing.');this.name='SyncConflict'}}
 class SyncUnavailable extends Error{constructor(status,retryAfter=0){super('Sync unavailable ('+status+')');this.name='SyncUnavailable';this.status=status;this.retryAfter=retryAfter;}}
 function makeSyncClient({endpoint,channel,accessKey,pilotKey,seal,open,fetcher=fetch,maxBytes=5*1024*1024}){
  const url=new URL(endpoint);const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||(local&&url.protocol==='http:')))throw Error('A trusted HTTPS sync endpoint is required');
  if(!/^[a-f0-9]{32}$/.test(channel)||!/^[a-f0-9]{64}$/.test(accessKey)||typeof seal!=='function'||typeof open!=='function'||(pilotKey!==undefined&&!/^[a-f0-9]{64}$/.test(pilotKey))||!Number.isSafeInteger(maxBytes)||maxBytes<1024||maxBytes>14*1024*1024)throw Error('Invalid pairing or encryption helpers');
  const resource=url.href.replace(/\/$/,'')+'/v1/channels/'+channel;
  let busy=false,pauseUntil=0;
  async function request(method,headers={},body){
   if(Date.now()<pauseUntil)throw new SyncUnavailable(429,Math.ceil((pauseUntil-Date.now())/1000));
   // Only retry reads after transient transport failure; never repeat an ambiguous mutation.
   for(let attempt=0;;attempt++){
    let res;
    try{res=await fetcher(resource,{method,headers:{Authorization:'Bearer '+accessKey,...(pilotKey?{'X-Guida-Pilot-Key':pilotKey}:{}),...headers},body,redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});}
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
  async function boundedJSON(res){
   const length=res.headers.get('Content-Length');if(length!==null&&Number(length)>maxBytes)throw new SyncUnavailable(413);
   if(!res.body)throw Error('Missing encrypted backup');
   const reader=res.body.getReader(), chunks=[];let total=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>maxBytes){await reader.cancel();throw new SyncUnavailable(413);}chunks.push(value);}}finally{reader.releaseLock();}
   const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
   return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }
  async function exclusive(operation){if(busy)throw Error('Sync already in progress');busy=true;try{return await operation();}finally{busy=false;}}
  return {
   pull(passphrase){return exclusive(async()=>{const res=await request('GET');const tag=revision(res);return {etag:tag,study:await open(await boundedJSON(res),passphrase)};});},
   push(study,passphrase,tag=null){return exclusive(async()=>{const payload=await seal(study,passphrase);if(new TextEncoder().encode(payload).byteLength>maxBytes)throw new SyncUnavailable(413);const res=await request('PUT',{'Content-Type':'application/json',...(tag===null?{'If-None-Match':'*'}:{'If-Match':validRevision(tag)})},payload);return {etag:revision(res)};});},
   remove(tag){return exclusive(async()=>{await request('DELETE',{'If-Match':validRevision(tag)});});}
  };
 }
 return {makePairing,makeSyncClient,SyncConflict,SyncUnavailable};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GuidaSyncTransport;
