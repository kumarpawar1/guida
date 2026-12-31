// SPDX-License-Identifier: AGPL-3.0-or-later
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {makePairing,makeSyncClient,SyncConflict} from '../client.mjs';
import coach from '../../shared/static/coach-core.js';
import {PART,LIMIT} from './chunked.mjs';
const gen=()=>randomBytes(16).toString('hex'), key=randomBytes(32).toString('hex'), ep='https://sync.example.test', password='Synthetic test only, never real data';
const leaseOf=async r=>({'X-Guida-Upload-Lease':(await r.json()).lease});
const create={'If-None-Match':'*'}, json={'Content-Type':'application/json'}, plain={'Content-Type':'text/plain'};
const sql=name=>readFileSync(new URL('./migrations/'+name,import.meta.url),'utf8').replace(/^--[^\n]*$/gm,'').trim().split(/\n(?=ALTER |CREATE |INSERT )/);
const digest=s=>createHash('sha256').update(s).digest('hex');
const manifest=pieces=>({format:'guida-sync-manifest',version:2,salt:Buffer.alloc(16).toString('base64'),iv:Buffer.alloc(12).toString('base64'),ciphertextLength:pieces.join('').length,hashes:pieces.map(digest)});
async function start(t,bindings={}){
 const mf=new Miniflare(convertV4MiniflareOptions({modules:[{type:'ESModule',path:fileURLToPath(new URL('./index.mjs',import.meta.url))},{type:'ESModule',path:fileURLToPath(new URL('./chunked.mjs',import.meta.url))}],modulesRoot:fileURLToPath(new URL('./',import.meta.url)),compatibilityDate:'2026-12-17',d1Databases:{DB:'guida-chunks'},bindings:{PILOT_KEY:key,SYNC_MODE:'pilot',SYNC_CHUNKED:'enabled',MAX_CHANNELS:'30',...bindings}}));
 t.after(()=>mf.dispose()); const db=await mf.getD1Database('DB');
 for(const migration of ['0001_channels.sql','0002_chunked.sql'])await db.batch(sql(migration).map(s=>db.prepare(s)));
 const fetcher=(url,init)=>mf.dispatchFetch(url,init);
 const client=(p,protocol='chunked-v2',fetchOverride=fetcher)=>makeSyncClient({endpoint:ep,...p,...coach,pilotKey:key,protocol,fetcher:fetchOverride});
 const path=p=>ep+'/v2/channels/'+p.channel;
 const req=(p,method='GET',suffix='',headers={},body)=>fetcher(path(p)+suffix,{method,headers:{Authorization:'Bearer '+p.accessKey,'X-Guida-Pilot-Key':key,...headers},body});
 const storage=()=>db.prepare('SELECT committed,reserved FROM sync_storage WHERE id=1').first();
 const rows=table=>db.prepare('SELECT COUNT(*) AS n FROM '+table).first().then(r=>r.n);
 return {db,client,fetcher,req,path,storage,rows};
}
test('real AES-GCM backup near 5 MiB round-trips, legacy clients cannot overwrite, delete cleans every row',async t=>{
 const {client,rows,storage,req}=await start(t),p=makePairing(),c=client(p);
 const study={version:1,synthetic:'a'.repeat(3931900)};
 const envelope=await coach.seal(study,password);assert(envelope.length>5*1024*1024-1024);assert(envelope.length<=LIMIT);
 const a=await c.push(study,password);
 assert.equal(await rows('sync_chunks'),20);assert.equal(await rows('sync_uploads'),0);
 assert.deepEqual(await storage(),{committed:envelope.length,reserved:0});
 assert.deepEqual(await c.pull(password),{study,etag:a.etag});
 await assert.rejects(client(p,'v1').pull(password),/409/);
 await assert.rejects(client(p,'v1').push({},password,a.etag),SyncConflict);
 await c.remove(a.etag);
 assert.deepEqual(await storage(),{committed:0,reserved:0});assert.equal(await rows('sync_chunks'),0);assert.equal(await rows('channels'),0);
 await assert.rejects(c.push({synthetic:'a'.repeat(4_000_000)},password),/413/);
 assert.equal(await rows('channels'),0);
});
test('atomic start and commit, authorization, digest, incomplete upload, stale generation and cleanup',async t=>{
 const {client,req,storage,rows,db}=await start(t,{MAX_CHANNELS:'1'});
 const p=makePairing(),q=makePairing(),c=client(p),g=gen(),path='/uploads/'+g,parts=['A'.repeat(PART),'A'.repeat(24)],m=JSON.stringify(manifest(parts));
 const first=await Promise.all([req(p,'PUT',path,{...json,...create},m),req(q,'PUT','/uploads/'+gen(),{...json,...create},m)]);
 assert.equal(first[0].status===201||first[1].status===201,true);
 assert.equal(first.filter(r=>r.status===201).length,1);assert.equal(first.filter(r=>r.status===507).length,1);
 // If the second pairing won, clear its disposable pending reservation.
 let reserved=first[0];if(reserved.status!==201){await db.prepare('DELETE FROM channels WHERE id=?').bind(q.channel).run();reserved=await req(p,'PUT',path,{...json,...create},m);assert.equal(reserved.status,201);}
 const lease=await leaseOf(reserved);
 assert.equal((await req(p)).status,404);
 assert.equal((await req({...p,accessKey:q.accessKey},'PUT',path+'/chunks/0',{...plain,...lease},parts[0])).status,404);
 assert.equal((await req(p,'PUT',path+'/commit',{...create,...lease})).status,412);
 assert.equal((await req(p,'PUT',path+'/chunks/0',{...plain,...lease},'B'.repeat(PART))).status,400);
 assert.equal((await req(p,'PUT',path+'/chunks/0',{...plain,...lease},parts[0])).status,201);
 assert.equal((await req(p,'PUT',path+'/chunks/0',{...plain,...lease},parts[0])).status,412);
 assert.equal((await req(p,'PUT',path+'/chunks/1',{...plain,...lease},parts[1])).status,201);
 const commits=await Promise.all([req(p,'PUT',path+'/commit',{...create,...lease}),req(p,'PUT',path+'/commit',{...create,...lease})]);
 assert.equal(commits.filter(r=>r.status===200).length,1);assert.equal(commits.filter(r=>r.status===412).length,1);
 const etag=commits.find(r=>r.status===200).headers.get('etag');
 assert.equal(await rows('sync_uploads'),0);assert.equal(await rows('sync_chunks'),2);
 const current=await req(p);assert.equal(current.headers.get('etag'),etag);assert.equal((await current.json()).generation,g);
 const download=await req(p,'GET','/generations/'+g+'/chunks/0',{'If-Match':etag});assert.equal(await download.text(),parts[0]);
 const newer=await c.push({synthetic:true},password,etag);assert.notEqual(newer.etag,etag);
 assert.equal(await rows('sync_chunks'),1);
 assert.equal((await req(p,'GET','/generations/'+g+'/chunks/0',{'If-Match':etag})).status,412);
 const newPath='/uploads/'+gen();const newStart=await req(p,'PUT',newPath,{...json,'If-Match':newer.etag},m);assert.equal(newStart.status,201);
 const oldLease=await leaseOf(newStart);assert.equal((await req(p,'DELETE',newPath,oldLease)).status,204);
 const reused=await req(p,'PUT',newPath,{...json,'If-Match':newer.etag},m);assert.equal(reused.status,201);const freshLease=await leaseOf(reused);
 assert.equal((await req(p,'DELETE',newPath,oldLease)).status,412);
 assert.equal((await req(p,'PUT',newPath+'/chunks/0',{...plain,...oldLease},parts[0])).status,412);
 assert.equal((await req(p,'PUT',newPath+'/commit',{'If-Match':newer.etag,...oldLease})).status,412);
 assert.equal((await req(p,'DELETE',newPath,freshLease)).status,204);
 assert.equal((await c.pull(password)).study.synthetic,true);assert.equal((await storage()).reserved,0);
 await c.remove(newer.etag);assert.deepEqual(await storage(),{committed:0,reserved:0});
});
test('legacy migration and explicit read-only/closed behavior; expired pending stage reclaims capacity',async t=>{
 const {client,req,db,rows,storage}=await start(t);
 const p=makePairing(),legacy=client(p,'v1'),v2=client(p),old=await legacy.push({old:true},password);
 assert.deepEqual(await v2.pull(password),{etag:old.etag,study:{old:true}});
 const pendingPath='/uploads/'+gen(), pendingManifest=JSON.stringify(manifest(['A'.repeat(24)]));
 const pendingLegacy=await req(p,'PUT',pendingPath,{...json,'If-Match':old.etag},pendingManifest);assert.equal(pendingLegacy.status,201);const pendingLease=await leaseOf(pendingLegacy);
 const changed=await legacy.push({old:'changed'},password,old.etag);
 assert.equal(await rows('sync_uploads'),0);assert.equal((await storage()).reserved,0);
 assert.equal((await req(p,'PUT',pendingPath+'/commit',{'If-Match':old.etag,...pendingLease})).status,412);
 const a=await v2.push({new:true},password,changed.etag);assert.deepEqual(await v2.pull(password),{etag:a.etag,study:{new:true}});
 const q=makePairing(),path='/uploads/'+gen(),m=JSON.stringify(manifest(['A'.repeat(24)]));
 const pending=await req(q,'PUT',path,{...json,...create},m);assert.equal(pending.status,201);const lease=await leaseOf(pending);
 await db.prepare('UPDATE sync_uploads SET expires=0 WHERE channel=?').bind(q.channel).run();
 assert.equal((await req(q,'PUT',path+'/chunks/0',{...plain,...lease},'A'.repeat(24))).status,412);
 const r=makePairing(),other='/uploads/'+gen();const replacement=await req(r,'PUT',other,{...json,...create},m);assert.equal(replacement.status,201);
 assert.equal((await db.prepare('SELECT COUNT(*) n FROM channels WHERE id=?').bind(q.channel).first()).n,0);
 assert.equal((await req(r,'DELETE',other,await leaseOf(replacement))).status,204);
 await v2.remove(a.etag);assert.equal(await rows('channels'),0);assert.deepEqual(await storage(),{committed:0,reserved:0});
});
test('closed, disabled and read-only version 2 deny writes before touching user data',async t=>{
 const p=makePairing(),path='/uploads/'+gen(),m=JSON.stringify(manifest(['A'.repeat(24)]));
 for(const flags of [{SYNC_MODE:'closed'},{SYNC_CHUNKED:'disabled'},{SYNC_MODE:'read-only'}]){
  const {req,rows}=await start(t,flags);
  assert.equal((await req(p,'PUT',path,{...json,...create},m)).status,503);
  assert.equal(await rows('channels'),0);
 }
});

test('logical capacity exhaustion is explicit and atomic for both new and existing channels',async t=>{
 const {client,req,db,storage,rows}=await start(t);
 const p=makePairing(),c=client(p),a=await c.push({synthetic:true},password);
 const before=await storage(),m=JSON.stringify(manifest(['A'.repeat(24)]));
 await db.prepare('UPDATE sync_storage SET committed=419430399 WHERE id=1').run();
 assert.equal((await req(p,'PUT','/uploads/'+gen(),{...json,'If-Match':a.etag},m)).status,507);
 assert.equal((await req(makePairing(),'PUT','/uploads/'+gen(),{...json,...create},m)).status,507);
 assert.equal(await rows('channels'),1);assert.equal(await rows('sync_uploads'),0);
 assert.deepEqual(await c.pull(password),{study:{synthetic:true},etag:a.etag});
 await db.prepare('UPDATE sync_storage SET committed=? WHERE id=1').bind(before.committed).run();
 await c.remove(a.etag);assert.deepEqual(await storage(),{committed:0,reserved:0});
});
test('a concurrent replacement during download cannot return mixed or partial study',async t=>{
 const {client,fetcher}=await start(t),p=makePairing(),c=client(p);
 const a=await c.push({synthetic:'a'.repeat(300000)},password);
 let replaced=false;
 const interleaved=client(p,'chunked-v2',async(url,init)=>{
  const response=await fetcher(url,init);
  if(!replaced&&init.method==='GET'&&url.endsWith(p.channel)){
   // Capture the delivered manifest before the interleaving writer. Miniflare's
   // remote response stream can expire under another dispatch; the actual client
   // must see the old reviewed manifest and then a conditional chunk conflict.
   assert.equal(response.status,200);
   const snapshot=await response.text();
   assert.equal(JSON.parse(snapshot).format,'guida-sync-manifest');
   const headers=new Headers(response.headers);
   replaced=true;await c.push({synthetic:'b'},password,a.etag);
   return new Response(snapshot,{status:200,headers});
  }
  return response;
 });
 await assert.rejects(interleaved.pull(password),SyncConflict);
 const current=await c.pull(password);assert.equal(current.study.synthetic,'b');await c.remove(current.etag);
});
