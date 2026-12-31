// SPDX-License-Identifier: AGPL-3.0-or-later
// One synthetic channel, fixed relay origin, no user files or identifiers in output.
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {makePairing,makeSyncClient,SyncUnavailable} from '../client.mjs';
import coach from '../../shared/static/coach-core.js';
import {describeResponse,describeFailure} from './pilot-diagnostics.mjs';
import {LIMIT,PART} from './chunked.mjs';

export const PILOT_ORIGIN='https://guida-study-pilot.kmrpawar88.workers.dev';
const requestLimit=70, cleanupReserve=8;
const TAG=/^"[a-f0-9]{64}"$/, KEY=/^[a-f0-9]{64}$/;
class ProbeFailure extends Error{}
const requireCheck=(ok,message)=>{if(!ok)throw new ProbeFailure(message);};
const hash=s=>createHash('sha256').update(s).digest();
const tag=r=>r.headers.get('etag');
const json={'Content-Type':'application/json'};
const hex=n=>randomBytes(n).toString('hex');
const cleanupMessage='Independent D1 inspection required; close pilot and remove temporary keys after checking cleanup.';

export async function pilotV2Probe({pilotKey,fetcher=fetch}={}){
 if(typeof pilotKey!=='string'||!KEY.test(pilotKey))throw new ProbeFailure('Missing or invalid protected synthetic key');
 const pairing=makePairing(), password=hex(32), wrongKey=hex(32), diagnostics=[], leases=new Map();
 const v2=PILOT_ORIGIN+'/v2/channels/'+pairing.channel, v1=PILOT_ORIGIN+'/v1/channels/'+pairing.channel;
 let requests=0, cleaning=false, uncertainStart=false, committed=false, checks=0, stage='preflight', envelopeBytes=0;
 const finish={attempted:false,verifiedAbsent:false,reservationsUncertain:false};
 const check=(ok,message)=>{requireCheck(ok,message);checks++;};
 const allowedPath=/^\/(?:uploads|generations)\/[a-f0-9]{32}(?:\/(?:commit|chunks\/(?:[0-9]|1[0-9])))?$/;
 // Transport invokes this wrapper, including retries. Reserve eight requests for
 // cleanup; hard cap remains lower than the pilot's 90 authorized ops/window.
 const send=async(url,init={})=>{
  if(url!==v1&&url!==v2&&!(url.startsWith(v2+'/')&&allowedPath.test(url.slice(v2.length))))throw new ProbeFailure('Unexpected request destination');
  if(requests>=requestLimit-(cleaning?0:cleanupReserve))throw new ProbeFailure('Synthetic request cap reached');
  const method=init.method||'GET',path=url.slice(v2.length);
  const beginning=method==='PUT'&&/^\/uploads\/[a-f0-9]{32}$/.test(path)&&url.startsWith(v2+'/');
  const number=++requests;
  let r;
  try{
   const headers={...init.headers,'X-Guida-Synthetic-Diagnostic':'1'};
   r=await fetcher(url,{...init,headers,redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:init.signal||AbortSignal.timeout(25000)});
   diagnostics.push({...describeResponse(number,method,r),...await describeFailure(r)});
  }catch{
   if(beginning)uncertainStart=true;
   // Do not leak URLs, credentials, response bodies or arbitrary exceptions.
   throw new ProbeFailure('Transport request failed');
  }
  if(beginning){
   if(r.status===201){
    try{
     const answer=await r.clone().json();
     if(!TAG.test(answer.lease||'')||answer.generation!==path.split('/').at(-1))throw new Error();
     leases.set(path,answer.lease);
    }catch{uncertainStart=true;}
   }else if(r.ok||r.status>=500)uncertainStart=true;
  }
  if(method==='DELETE'&&(r.status===204||r.status===404)&&leases.has(path))leases.delete(path);
  if(method==='PUT'&&r.status===200&&path.endsWith('/commit')){leases.delete(path.slice(0,-7));committed=true;}
  return r;
 };
 const call=async(method='GET',path='',headers={},body,legacy=false)=>{
  return send((legacy?v1:v2)+path,{method,headers:{Authorization:'Bearer '+pairing.accessKey,'X-Guida-Pilot-Key':pilotKey,...headers},body});
 };
 const status=async(method,path,headers,body,expected,legacy=false)=>{
  const response=await call(method,path,headers,body,legacy);check(response.status===expected,'Unexpected HTTP response');
  return response;
 };
 const client=(protocol='chunked-v2')=>makeSyncClient({endpoint:PILOT_ORIGIN,...pairing,...coach,pilotKey,protocol,fetcher:send});
 let passed=false, failure=null;
 try{
  const c=client();
  await status('GET','',{'X-Guida-Pilot-Key':''},undefined,403);
  await status('GET','',{Authorization:''},undefined,401);
  await status('GET','',{},undefined,404);
  stage='oversize-local';
  const before=requests;
  try{await c.push({synthetic:'a'.repeat(4_000_000)},password);throw new ProbeFailure('Oversize backup accepted');}
  catch(e){check(e instanceof SyncUnavailable&&e.status===413&&requests===before,'Oversize backup did not fail before network');}
  stage='near-limit-upload';
  const study={version:1,synthetic:'a'.repeat(3931993)};
  const envelope=await coach.seal(study,password);envelopeBytes=Buffer.byteLength(envelope);
  check(envelopeBytes>=LIMIT-4&&envelopeBytes<=LIMIT,'Synthetic fixture is not near the envelope limit');
  const uploaded=await c.push(study,password);
  check(TAG.test(uploaded.etag),'Expected a strong uploaded revision');
  stage='near-limit-download';
  const pulled=await c.pull(password);
  check(pulled.etag===uploaded.etag,'Downloaded revision changed');
  check(pulled.study?.version===1&&typeof pulled.study?.synthetic==='string'&&
   timingSafeEqual(hash(pulled.study.synthetic),hash(study.synthetic)),'Decrypted study did not round-trip');
  const manifestResponse=await status('GET','',{},undefined,200);
  const current=await manifestResponse.json();
  check(tag(manifestResponse)===uploaded.etag&&current?.format==='guida-sync-manifest'&&current?.hashes?.length===20&&/^[a-f0-9]{32}$/.test(current?.generation||''),'Expected committed twenty-chunk manifest');
  stage='authorization-and-conflicts';
  await status('GET','',{Authorization:'Bearer '+wrongKey},undefined,404);
  await status('DELETE','',{'If-Match':uploaded.etag,Authorization:'Bearer '+wrongKey},undefined,404);
  await status('GET','',{},undefined,409,true);
  await status('DELETE','',{'If-Match':'"'+wrongKey+'"'},undefined,412);
  await status('GET','/generations/'+current.generation+'/chunks/0',{'If-Match':'"'+wrongKey+'"'},undefined,412);
  stage='incomplete-and-fenced-upload';
  // This is a second staged generation of the *same* channel, never a second
  // enrollment. It reuses synthetic encrypted data only, and is never committed.
  const small=JSON.parse(await coach.seal({synthetic:true},password)),cipher=small.ciphertext;
  check(cipher.length<=PART,'Small fixture exceeded one chunk');
  const m=JSON.stringify({format:'guida-sync-manifest',version:2,salt:small.salt,iv:small.iv,ciphertextLength:cipher.length,hashes:[hash(cipher).toString('hex')]});
  const path='/uploads/'+hex(16), precondition={'If-Match':uploaded.etag};
  const started=await status('PUT',path,{...json,...precondition},m,201);
  const lease=(await started.json()).lease;
  check(TAG.test(lease),'Invalid upload lease');
  await status('PUT',path+'/commit',{...precondition,'X-Guida-Upload-Lease':lease},undefined,412);
  await status('PUT',path+'/chunks/0',{'Content-Type':'text/plain','X-Guida-Upload-Lease':'"'+wrongKey+'"'},cipher,412);
  await status('DELETE',path,{'X-Guida-Upload-Lease':lease},undefined,204);
  const unchanged=await status('GET','',{},undefined,200);
  check(tag(unchanged)===uploaded.etag,'Aborted stage changed committed revision');
  passed=true;
 }catch(e){failure=e instanceof ProbeFailure?e.message:'Synthetic operation failed';}
 finally{
  // Do not blindly retry mutations. Recover the reviewed current revision and
  // delete that exact revision. If a reservation response was lost before a
  // lease was acquired, the absent API response cannot establish database emptiness.
  cleaning=true;finish.attempted=true;
  try{
   for(const [path,lease] of leases){
    const r=await call('DELETE',path,{'X-Guida-Upload-Lease':lease});
    if(![204,404,412].includes(r.status))finish.reservationsUncertain=true;
   }
   const current=await call('GET');
   if(current.status===200&&TAG.test(tag(current)||'')){
    const deleted=await call('DELETE','',{'If-Match':tag(current)});
    if(deleted.status===204){committed=true;uncertainStart=false;leases.clear();finish.reservationsUncertain=false;}
    else finish.reservationsUncertain=true;
   }else if(current.status!==404)finish.reservationsUncertain=true;
   const absent=await call('GET');
   finish.reservationsUncertain ||= uncertainStart||leases.size>0;
   finish.verifiedAbsent=absent.status===404&&!finish.reservationsUncertain;
  }catch{finish.reservationsUncertain=true;}
 }
 return {passed:passed&&finish.verifiedAbsent,stage:passed?'complete':stage,failure,checks,requests,envelopeBytes,
  cleanup:finish,operatorAction:cleanupMessage,committed,diagnostics};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  const result=await pilotV2Probe({pilotKey:process.env.PILOT_KEY});
  console.log(JSON.stringify(result,null,2));
  if(!result.passed)process.exitCode=1;
 }catch{console.error('Synthetic pilot unavailable; verify the protected key and closed-pilot settings. No raw exception emitted.');process.exitCode=1;}
}
