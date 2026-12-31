// SPDX-License-Identifier: AGPL-3.0-or-later
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {pilotV2Probe,PILOT_ORIGIN} from './live-v2.mjs';

const sql=name=>readFileSync(new URL('./migrations/'+name,import.meta.url),'utf8').replace(/^--[^\n]*$/gm,'').trim().split(/\n(?=ALTER |CREATE |INSERT )/);
async function start(t){
 const key=randomBytes(32).toString('hex'),mf=new Miniflare(convertV4MiniflareOptions({modules:[{type:'ESModule',path:fileURLToPath(new URL('./index.mjs',import.meta.url))},{type:'ESModule',path:fileURLToPath(new URL('./chunked.mjs',import.meta.url))}],modulesRoot:fileURLToPath(new URL('./',import.meta.url)),compatibilityDate:'2026-12-17',d1Databases:{DB:'guida-v2-live-rehearsal'},bindings:{PILOT_KEY:key,SYNC_MODE:'pilot',SYNC_CHUNKED:'enabled',MAX_CHANNELS:'1'}}));
 t.after(()=>mf.dispose());
 const db=await mf.getD1Database('DB');
 for(const migration of ['0001_channels.sql','0002_chunked.sql'])await db.batch(sql(migration).map(s=>db.prepare(s)));
 const fetchLocal=(url,init)=>{assert.equal(new URL(url).origin,PILOT_ORIGIN);return mf.dispatchFetch(url,init);};
 const empty=async()=>{
  for(const name of ['channels','sync_uploads','sync_chunks'])assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM '+name).first()).n,0);
  assert.deepEqual(await db.prepare('SELECT committed,reserved FROM sync_storage WHERE id=1').first(),{committed:0,reserved:0});
  assert.equal((await db.prepare('SELECT channels FROM occupancy WHERE id=1').first()).channels,0);
 };
 return {key,db,fetchLocal,empty};
}
test('live probe rehearses exact pinned destination locally and leaves zero rows',async t=>{
 const {key,fetchLocal,empty}=await start(t);
 const result=await pilotV2Probe({pilotKey:key,fetcher:fetchLocal});
 assert.equal(result.passed,true,JSON.stringify(result));
 assert.equal(result.cleanup.verifiedAbsent,true);
 assert.ok(result.envelopeBytes>=5242880-4&&result.envelopeBytes<=5242880);
 assert.ok(result.requests<70);
 assert.ok(result.checks>=20);
 t.diagnostic('Near-limit fixture: '+result.envelopeBytes+' bytes; '+result.requests+' requests; '+result.checks+' checks plus verified cleanup');
 assert.ok(!JSON.stringify(result).includes(key));
 assert.ok(!/[a-f0-9]{32}/.test(JSON.stringify(result)));
 await empty();
});
test('failed upload leaves no pending reservation',async t=>{
 const {key,fetchLocal,empty}=await start(t);let injected=false;
 const fetcher=async(url,init)=>{
  if(!injected&&init.method==='PUT'&&url.endsWith('/chunks/1')){injected=true;throw new Error('injected private exception');}
  return fetchLocal(url,init);
 };
 const result=await pilotV2Probe({pilotKey:key,fetcher});
 assert.equal(result.passed,false);
 assert.equal(result.cleanup.verifiedAbsent,true,JSON.stringify(result));
 assert.ok(!JSON.stringify(result).includes('injected private exception'));
 await empty();
});
test('ambiguous successful commit recovered through reviewed current revision',async t=>{
 const {key,fetchLocal,empty}=await start(t);let injected=false;
 const fetcher=async(url,init)=>{
  if(!injected&&init.method==='PUT'&&url.endsWith('/commit')){injected=true;const r=await fetchLocal(url,init);assert.equal(r.status,200);await r.text();throw new Error('lost commit response');}
  return fetchLocal(url,init);
 };
 const result=await pilotV2Probe({pilotKey:key,fetcher});
 assert.equal(result.passed,false);
 assert.equal(result.cleanup.verifiedAbsent,true,JSON.stringify(result));
 await empty();
});
test('lost reservation response is never mistaken for verified cleanup',async t=>{
 const {key,db,fetchLocal}=await start(t);let injected=false;
 const fetcher=async(url,init)=>{
  if(!injected&&init.method==='PUT'&&/\/uploads\/[a-f0-9]{32}$/.test(url)){injected=true;const r=await fetchLocal(url,init);assert.equal(r.status,201);await r.text();throw new Error('lost reservation');}
  return fetchLocal(url,init);
 };
 const result=await pilotV2Probe({pilotKey:key,fetcher});
 assert.equal(result.passed,false);
 assert.equal(result.cleanup.verifiedAbsent,false);
 assert.equal(result.cleanup.reservationsUncertain,true);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM sync_uploads').first()).n,1);
});
test('bad key fails before any network call',async()=>{
 let called=false;
 await assert.rejects(pilotV2Probe({pilotKey:'not-a-key',fetcher:()=>{called=true;}}),/protected synthetic key/);
 assert.equal(called,false);
});
