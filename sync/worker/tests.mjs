// SPDX-License-Identifier: AGPL-3.0-or-later
// End-to-end synthetic tests using the real local workerd/D1 runtime; no remote account.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash,randomBytes} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {makePairing,makeSyncClient,SyncConflict} from '../client.mjs';
import {validEnvelope as validNodeEnvelope} from '../server.mjs';
import worker,{validEnvelope} from './index.mjs';
import coach from '../../shared/static/coach-core.js';

const LIMIT=768*1024, ORIGIN='https://example.test', ENDPOINT='https://api.example.test';
const pilotKey=randomBytes(32).toString('hex'), wrongKey=randomBytes(32).toString('hex');
const passphrase='Synthetic only; long test password';
const marker='SYNTHETIC-private-marker-never-real';
const minimal={version:1,scores:{'18924':{seen:2}},days:{'2026-12-30':2},mode:0,marker};
const migration=readFileSync(new URL('./migrations/0001_channels.sql',import.meta.url),'utf8');
// D1 exec accepts one complete statement per line. Preserve multiline triggers
// as one prepared statement and run the actual migration atomically via batch.
const migrationStatements=migration.replace(/^--[^\n]*$/gm,'').trim().split(/\n(?=CREATE |INSERT )/);
const scriptPath=fileURLToPath(new URL('./index.mjs',import.meta.url));
function options(bindings={},d1Persist){return convertV4MiniflareOptions({modules:[{type:"ESModule",path:scriptPath},{type:"ESModule",path:fileURLToPath(new URL("./chunked.mjs",import.meta.url))}],modulesRoot:fileURLToPath(new URL("./",import.meta.url)),compatibilityDate:'2026-12-17',d1Databases:{DB:'guida-test'},...(d1Persist?{resourcePersistencePath:d1Persist}:{}),bindings:{PILOT_KEY:pilotKey,ALLOWED_ORIGINS:ORIGIN,SYNC_MODE:'pilot',...bindings}})}
async function start(t,bindings={},d1Persist,initialize=true){
 const mf=new Miniflare(options(bindings,d1Persist));t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');
 if(initialize)await db.batch(migrationStatements.map(sql=>db.prepare(sql)));
 const fetcher=(url,init)=>mf.dispatchFetch(url,init);
 const path=p=>ENDPOINT+'/v1/channels/'+p.channel;
 function req(p,method='GET',headers={},body){return fetcher(path(p),{method,headers:{Authorization:'Bearer '+p.accessKey,'X-Guida-Pilot-Key':pilotKey,...headers},body});}
 function client(pairing,fetchOverride=fetcher){return makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,fetcher:fetchOverride});}
 return {mf,db,path,fetcher,req,client};
}
const syntheticEnvelope=n=>JSON.stringify({format:'guida-study-encrypted',version:1,kdf:'PBKDF2-SHA256',iterations:600000,salt:Buffer.alloc(16).toString('base64'),iv:Buffer.alloc(12).toString('base64'),ciphertext:Buffer.alloc(n).toString('base64')});
const createHeaders={'Content-Type':'application/json','If-None-Match':'*'};
const updateHeaders=tag=>({'Content-Type':'application/json','If-Match':tag});
const tagOf=r=>{const tag=r.headers.get('etag');assert.match(tag??'',/^"[a-f0-9]{64}"$/);assert.match(r.headers.get('cache-control')||'',/(?:^|,\s*)no-store(?:,|$)/);assert.match(r.headers.get('cache-control')||'',/(?:^|,\s*)no-transform(?:,|$)/);return tag;};
const occupancy=async db=>(await db.prepare('SELECT channels FROM occupancy WHERE id=1').first()).channels;

test('closed pilot fails shut, preserves static-route isolation and does not require D1 for liveness',async t=>{
 const {req,fetcher,db}=await start(t,{SYNC_MODE:'closed'});
 assert.equal((await fetcher(ENDPOINT+'/health')).status,200);
 assert.equal((await fetcher(ENDPOINT+'/grades.json')).status,404);
 assert.equal((await req(makePairing(),'PUT',createHeaders,syntheticEnvelope(16))).status,503);
 assert.equal(await occupancy(db),0);
});
test('workerd/D1 crypto client parity, CORS, conditional writes and deletion',async t=>{
 const {db,req,fetcher,path,client}=await start(t);
 const pairing=makePairing(),c=client(pairing),other=client(pairing);
 const first=await c.push(minimal,passphrase);
 assert.deepEqual(await other.pull(passphrase),{etag:first.etag,study:minimal});
 await assert.rejects(other.pull('incorrect password'));
 const row=await db.prepare('SELECT * FROM channels WHERE id=?').bind(pairing.channel).first();
 assert.equal(row.token_hash,createHash('sha256').update(pairing.accessKey).digest('hex'));
 assert.doesNotMatch(JSON.stringify(row),new RegExp(marker));
 assert(validNodeEnvelope(JSON.parse(row.payload),LIMIT));
 assert(validEnvelope(JSON.parse(row.payload)));
 assert.equal(await occupancy(db),1);
 assert.equal((await fetcher(path(pairing))).status,403);
 assert.equal((await req(pairing,'GET',{'X-Guida-Pilot-Key':wrongKey})).status,403);
 assert.equal((await req(pairing,'GET',{Authorization:''})).status,401);
 assert.equal((await req(pairing,'GET',{Authorization:'Bearer '+wrongKey})).status,404);
 assert.equal((await req(pairing,'GET',{Origin:'https://unknown.test'})).status,403);
 const preflight=await fetcher(path(pairing),{method:'OPTIONS',headers:{Origin:ORIGIN,'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'authorization,content-type,if-match,x-guida-pilot-key'}});
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),ORIGIN);
 assert.match(preflight.headers.get('access-control-allow-headers'),/x-guida-pilot-key/i);
 const allowed=await req(pairing,'GET',{Origin:ORIGIN});assert.equal(allowed.headers.get('access-control-allow-origin'),ORIGIN);assert.match(allowed.headers.get('access-control-expose-headers'),/ETag/i);assert.equal(tagOf(allowed),first.etag);
 assert.equal((await req(pairing,'PUT',{'Content-Type':'application/json'},row.payload)).status,428);
 assert.equal((await req(pairing,'PUT',{...createHeaders,'If-Match':first.etag},row.payload)).status,428);
 assert.equal((await req(pairing,'PUT',updateHeaders(first.etag),'{}')).status,400);
 assert.equal((await req(pairing,'PUT',{...updateHeaders(first.etag),'Content-Type':'application/jsonx'},row.payload)).status,415);
 assert.equal((await req(pairing,'PUT',createHeaders,row.payload)).status,412);
 assert.equal((await req(pairing,'PUT',{...createHeaders,Authorization:'Bearer '+wrongKey},row.payload)).status,404);
 const revised={...minimal,mode:2};const second=await other.push(revised,passphrase,first.etag);assert.notEqual(first.etag,second.etag);
 await assert.rejects(c.push(minimal,passphrase,first.etag),SyncConflict);
 await assert.rejects(c.remove(first.etag),SyncConflict);
 assert.deepEqual((await c.pull(passphrase)).study,revised);
 assert.equal((await req(pairing,'DELETE',{Authorization:'Bearer '+wrongKey,'If-Match':second.etag})).status,404);
 await c.remove(second.etag);assert.equal(await occupancy(db),0);
 await assert.rejects(c.pull(passphrase),/404/);
});
test('parallel CAS and channel allocation cannot overwrite or exceed capacity',async t=>{
 const {db,req}=await start(t,{MAX_CHANNELS:'1'});
 const candidates=Array.from({length:6},()=>makePairing());const payload=syntheticEnvelope(16);
 const created=await Promise.all(candidates.map(p=>req(p,'PUT',createHeaders,payload)));
 assert.equal(created.filter(r=>r.status===200).length,1);assert.equal(created.filter(r=>r.status===507).length,5);
 const i=created.findIndex(r=>r.status===200),winner=candidates[i];let tag=tagOf(created[i]);assert.equal(await occupancy(db),1);
 const updates=await Promise.all(Array.from({length:10},(_,i)=>req(winner,'PUT',updateHeaders(tag),syntheticEnvelope(16+i))));
 assert.equal(updates.filter(r=>r.status===200).length,1);assert.equal(updates.filter(r=>r.status===412).length,9);
 const newTag=tagOf(updates.find(r=>r.status===200));assert.notEqual(newTag,tag);tag=newTag;
 const row=await db.prepare('SELECT revision,etag FROM channels WHERE id=?').bind(winner.channel).first();assert.equal(row.revision,2);assert.equal(row.etag,tag);
 const racing=await Promise.all([req(winner,'PUT',updateHeaders(tag),payload),req(winner,'DELETE',{'If-Match':tag})]);
 assert.equal(racing.filter(r=>r.status===200||r.status===204).length,1);
 assert.equal(racing.filter(r=>r.status===412||r.status===404).length,1);
 let result=await req(winner);if(result.status===200)assert.equal((await req(winner,'DELETE',{'If-Match':tagOf(result)})).status,204);
 assert.equal(await occupancy(db),0);
 assert.equal((await req(candidates.find((_,j)=>j!==i),'PUT',createHeaders,payload)).status,200);
 assert.equal(await occupancy(db),1);
});
test('canonical encoding, bounded body, D1 row safety, and no truncation',async t=>{
 const {db,req}=await start(t);const p=makePairing();
 const raw=JSON.parse(syntheticEnvelope(16));
 for(const body of [JSON.stringify({...raw,unapproved:1}),JSON.stringify({...raw,iv:'aGVsbG8='}),JSON.stringify({...raw,iterations:1}),JSON.stringify({...raw,ciphertext:raw.ciphertext.replace(/A==$/,'B==')}),JSON.stringify({...raw,ciphertext:'%%%%'}),'null']){
  assert.equal((await req(p,'PUT',createHeaders,body)).status,400,body.slice(-150));
 }
 assert.equal(await occupancy(db),0);
 let n=Math.floor((LIMIT-200)/4)*3;while(Buffer.byteLength(syntheticEnvelope(n))>LIMIT)n-=3;while(Buffer.byteLength(syntheticEnvelope(n+3))<=LIMIT)n+=3;
 const near=syntheticEnvelope(n),oversized=syntheticEnvelope(n+3);assert(Buffer.byteLength(near)<=LIMIT&&Buffer.byteLength(near)>LIMIT-4);assert(Buffer.byteLength(oversized)>LIMIT);
 const response=await req(p,'PUT',createHeaders,near);assert.equal(response.status,200);const tag=tagOf(response);
 assert.equal((await req(p,'PUT',updateHeaders(tag),oversized)).status,413);
 const roundtrip=await req(p);assert.equal(tagOf(roundtrip),tag);assert.equal(await roundtrip.text(),near);
 assert.equal((await db.prepare('SELECT length(CAST(payload AS BLOB)) AS bytes FROM channels').first()).bytes,Buffer.byteLength(near));
 // The independent SQLite constraint also rejects oversized writes, even if a future adapter regresses.
 await assert.rejects(db.prepare('UPDATE channels SET payload=?').bind(oversized).run());
 assert.equal((await req(p,'DELETE',{'If-Match':tag})).status,204);
});
test('read-only mode permits authenticated recovery/deletion but refuses uploads; simulated D1 failure is safe',async t=>{
 const {mf,req,db}=await start(t);const p=makePairing();const r=await req(p,'PUT',createHeaders,syntheticEnvelope(16));const tag=tagOf(r);
 // Reuse D1 in the same Miniflare instance while switching the pilot policy.
 await mf.setOptions(options({SYNC_MODE:'read-only'}));
 assert.equal((await req(p)).status,200);
 const paused=await req(p,'PUT',updateHeaders(tag),syntheticEnvelope(16));assert.equal(paused.status,503);assert(paused.headers.get('retry-after'));
 assert.equal((await req(p,'DELETE',{'If-Match':tag})).status,204);
 // Fault injection via direct Worker fetch: simulate enforced provider quota/unavailability.
 const failure=await worker.fetch(new Request(ENDPOINT+'/v1/channels/'+p.channel,{headers:{Authorization:'Bearer '+p.accessKey,'X-Guida-Pilot-Key':pilotKey}}),{DB:{prepare(){throw Error('SYNTHETIC_INTERNAL_ERROR')}} ,SYNC_MODE:'pilot',PILOT_KEY:pilotKey,ALLOWED_ORIGINS:ORIGIN});
 assert.equal(failure.status,503);assert(failure.headers.get('retry-after'));assert.doesNotMatch(await failure.text(),/SYNTHETIC_INTERNAL_ERROR/);
});
test('bounded isolated rate limit and error backoff response, no real provider load',async t=>{
 const {req}=await start(t);const p=makePairing();let r;
 for(let i=0;i<91;i++){r=await req(p);assert.equal(r.status,i<90?404:429)}
 assert.equal(r.headers.get('retry-after'),'60');
});
test('durable D1 channel survives local runtime redeployment; encrypted data is portable to Node',async t=>{
 const temp=mkdtempSync(join(tmpdir(),'guida-d1-test-'));t.after(()=>rmSync(temp,{recursive:true,force:true}));
 const p=makePairing();let tag;const first=new Miniflare(options({},temp));
 try{
  const db=await first.getD1Database('DB');await db.batch(migrationStatements.map(sql=>db.prepare(sql)));
  const client=makeSyncClient({endpoint:ENDPOINT,...p,...coach,pilotKey,fetcher:(...a)=>first.dispatchFetch(...a)});tag=(await client.push(minimal,passphrase)).etag;
 }finally{await first.dispose()}
 const {client,req}=await start(t,{},temp,false);
 assert.deepEqual(await client(p).pull(passphrase),{etag:tag,study:minimal});
 const rowResponse=await req(p);const envelope=await rowResponse.json();assert(validNodeEnvelope(envelope,5*1024*1024));assert.deepEqual(await coach.open(envelope,passphrase),minimal);
 await client(p).remove(tag);
});

test('client retries read transport failures with a strict bound; does not replay ambiguous mutations',async()=>{
 const pairing=makePairing(),tag='"'+'a'.repeat(64)+'"',envelope=await coach.seal(minimal,passphrase);
 const attempts=[];
 const c=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,fetcher:async(url,init)=>{
  attempts.push(init.method);assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');assert.equal(init.credentials,'omit');assert.equal(init.referrerPolicy,'no-referrer');
  assert.equal(init.headers.Authorization,'Bearer '+pairing.accessKey);assert.equal(init.headers['X-Guida-Pilot-Key'],pilotKey);
  if(init.method==='GET'&&attempts.length===3)return new Response(envelope,{headers:{ETag:tag}});
  throw Error('synthetic disconnected transport');
 }});
 assert.deepEqual(await c.pull(passphrase),{etag:tag,study:minimal});
 assert.deepEqual(attempts,['GET','GET','GET']);
 await assert.rejects(c.push(minimal,passphrase,tag),e=>e.status===0);
 await assert.rejects(c.remove(tag),e=>e.status===0);
 assert.deepEqual(attempts,['GET','GET','GET','PUT','DELETE']);
 const permanent=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,fetcher:async()=>{attempts.push('offline');throw Error('offline')}});
 await assert.rejects(permanent.pull(passphrase),e=>e.status===0);
 assert.equal(attempts.filter(x=>x==='offline').length,3);
});
test('client honors quota pause, serializes operations and rejects oversized and malformed transport responses',async()=>{
 const pairing=makePairing(),tag='"'+'b'.repeat(64)+'"';let calls=0;
 const c=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,fetcher:async()=>{calls++;return new Response(null,{status:503,headers:{'Retry-After':'3600'}})}});
 await assert.rejects(c.pull(passphrase),e=>e.status===503&&e.retryAfter===3600);
 await assert.rejects(c.pull(passphrase),e=>e.status===429&&e.retryAfter>0&&e.retryAfter<=3600);
 assert.equal(calls,1);
 let unblock;const pending=new Promise(resolve=>unblock=resolve);
 const serialized=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,fetcher:()=>pending});
 const reading=serialized.pull(passphrase);
 await assert.rejects(serialized.remove(tag),/already in progress/);
 unblock(new Response(await coach.seal(minimal,passphrase),{headers:{ETag:tag}}));
 assert.deepEqual((await reading).study,minimal);
 const stream=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(1025));controller.close()}});
 let opened=false;
 const oversize=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,maxBytes:1024,fetcher:async()=>new Response(stream,{headers:{ETag:tag}}),open:async()=>{opened=true}});
 await assert.rejects(oversize.pull(passphrase),e=>e.status===413);assert.equal(opened,false);
 for(const invalid of [undefined,'W/'+tag,'invalid']){
  const headers=invalid===undefined?{}:{ETag:invalid};
  const badRevision=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,fetcher:async()=>new Response('{}',{headers}),open:async()=>{opened=true}});
  await assert.rejects(badRevision.pull(passphrase),/reviewed revision/);assert.equal(opened,false);
 }
 const denied=makeSyncClient({endpoint:ENDPOINT,...pairing,...coach,pilotKey,maxBytes:1024,fetcher:async()=>{throw Error('must not fetch')},seal:async()=>('x'.repeat(1025))});
 await assert.rejects(denied.push(minimal,passphrase),e=>e.status===413);
 for(const endpoint of ['http://example.test','https://user:pass@example.test','https://example.test/?x=1','https://example.test/#x'])assert.throws(()=>makeSyncClient({endpoint,...pairing,...coach,pilotKey}));
});

test('D1 generation survives exact ciphertext replay with new ETag after deletion',async t=>{
 const {req}=await start(t);
 const p=makePairing(),payload=syntheticEnvelope(16);
 const a=await req(p,'PUT',createHeaders,payload),old=tagOf(a);
 assert.equal((await req(p,'DELETE',{'If-Match':old})).status,204);
 const b=await req(p,'PUT',createHeaders,payload),fresh=tagOf(b);
 assert.notEqual(fresh,old);
 assert.equal((await req(p,'PUT',updateHeaders(old),payload)).status,412);
 assert.equal((await req(p,'DELETE',{'If-Match':old})).status,412);
 assert.equal(tagOf(await req(p)),fresh);
});

test('pilot diagnostics classify intermediary transformations without leaking header or body values',async()=>{
 const {describeResponse}=await import('./pilot-diagnostics.mjs');
 const tag='"'+'c'.repeat(64)+'"', sensitive='synthetic-secret-never-log';
 for(const [value,expected] of [[tag,'strong'],['W/'+tag,'weak'],[sensitive,'other'],[null,'missing']]){
  const headers={'content-encoding':sensitive,'content-type':'application/json','cache-control':'no-store, no-transform','x-secret':sensitive,'retry-after':sensitive};
  if(value!==null)headers.etag=value;
  const report=describeResponse(1,'GET',new Response(sensitive,{status:200,headers}));
  assert.deepEqual(report,{request:1,method:'GET',status:200,etag:expected,encoding:'other',json:true,noTransform:true,retryAfter:true});
  assert(!JSON.stringify(report).includes(sensitive));assert(!JSON.stringify(report).includes(tag));
 }
});

test('reservation fault diagnostics require authenticated single-channel pilot opt-in; raw SQL errors never leave Worker',async()=>{
 const {describeFailure}=await import('./pilot-diagnostics.mjs');
 const p=makePairing(),generation=randomBytes(16).toString('hex'),sensitive='private-fake-SQL-error';
 const manifest={format:'guida-sync-manifest',version:2,salt:Buffer.alloc(16).toString('base64'),iv:Buffer.alloc(12).toString('base64'),ciphertextLength:24,hashes:[createHash('sha256').update('A'.repeat(24)).digest('hex')]};
 const url=ENDPOINT+'/v2/channels/'+p.channel+'/uploads/'+generation;
 const db={prepare:()=>({bind:()=>({run:async()=>({success:true})})}),batch:async()=>{throw new Error('D1_ERROR: CHECK constraint failed: '+sensitive);}};
 const env={DB:db,PILOT_KEY:pilotKey,SYNC_MODE:'pilot',SYNC_CHUNKED:'enabled',MAX_CHANNELS:'1',SYNC_DIAGNOSTICS:'enabled',ALLOWED_ORIGINS:ORIGIN};
 const req=(changes={},overrides={})=>worker.fetch(new Request(url,{method:'PUT',headers:{Authorization:'Bearer '+p.accessKey,'X-Guida-Pilot-Key':pilotKey,'X-Guida-Synthetic-Diagnostic':'1','If-None-Match':'*','Content-Type':'application/json',...changes},body:JSON.stringify(manifest)}),{...env,...overrides});
 const allowed=await req();
 assert.equal(allowed.status,503);
 assert.deepEqual(await describeFailure(allowed),{phase:'reserve-batch',fault:'constraint',unavailable:'relay-unavailable'});
 assert(!String(await allowed.text()).includes(sensitive));
 for(const [changes,overrides] of [[{}, {SYNC_DIAGNOSTICS:'disabled'}],[{}, {MAX_CHANNELS:'2'}],[{Origin:ORIGIN},{}],[{'X-Guida-Synthetic-Diagnostic':'0'},{}]]){
  const r=await req(changes,overrides);
  assert.equal(r.status,503);assert.equal(r.headers.get('X-Guida-Pilot-Failure'),null);
  assert.deepEqual(await describeFailure(r),{unavailable:'relay-unavailable'});
 }
 const unauthorized=await req({'X-Guida-Pilot-Key':wrongKey});
 assert.equal(unauthorized.status,403);assert.equal(unauthorized.headers.get('X-Guida-Pilot-Failure'),null);
 const readOnly=await req({}, {SYNC_MODE:'read-only'});
 assert.deepEqual(await describeFailure(readOnly),{unavailable:'read-only'});
 const quota=await req({}, {DB:{...db,batch:async()=>{throw new Error('D1_ERROR: daily row write limit exceeded '+sensitive);}}});
 assert.deepEqual(await describeFailure(quota),{phase:'reserve-batch',fault:'quota',unavailable:'relay-unavailable'});
 const unknown=new Response(JSON.stringify({error:sensitive}),{status:503,headers:{'X-Guida-Pilot-Failure':'reserve-batch:'+sensitive}});
 assert.deepEqual(await describeFailure(unknown),{});
 const large=new Response('x'.repeat(4096),{status:503});
 assert.deepEqual(await describeFailure(large),{});
});
