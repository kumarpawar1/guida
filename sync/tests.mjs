// SPDX-License-Identifier: AGPL-3.0-or-later
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRelay,validEnvelope} from './server.mjs';
import {makePairing,makeSyncClient,SyncConflict} from './client.mjs';
import coach from '../shared/static/coach-core.js';

test('encrypted transfer, conflicts, authentication, deletion and limits',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'guida-relay-test-')),file=join(dir,'study.sqlite');
 const relay=createRelay({file,origins:['https://example.test'],maxBytes:4096,maxChannels:1});
 try{
  await new Promise(resolve=>relay.server.listen(0,'127.0.0.1',resolve));
  const endpoint='http://127.0.0.1:'+relay.server.address().port;
  const pairing=makePairing(),secret='synthetic-passphrase-only-test';
  const client=makeSyncClient({endpoint,...pairing,...coach}),other=makeSyncClient({endpoint,...pairing,...coach});
  const data={version:1,testMarker:'synthetic-secret-marker',scores:{'18924':{seen:1}}};
  const first=await client.push(data,secret);
  assert.match(first.etag,/^"[a-f0-9]{64}"$/);
  assert.deepEqual(await other.pull(secret),{etag:first.etag,study:data});
  await assert.rejects(other.pull('incorrect-password'));
  const stored=relay.db.prepare('select * from channels').get();
  assert.ok(validEnvelope(JSON.parse(stored.payload),4096));
  assert.doesNotMatch(JSON.stringify(stored),/synthetic-secret-marker|synthetic-passphrase/);
  assert.notEqual(stored.token_hash,pairing.accessKey);
  assert.equal(statSync(file).mode&0o777,0o600);
  const url=endpoint+'/v1/channels/'+pairing.channel;
  const headers={Authorization:'Bearer '+pairing.accessKey,'Content-Type':'application/json'};
  assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+'0'.repeat(64)}})).status,404);
  assert.equal((await fetch(url)).status,401);
  assert.equal((await fetch(url,{headers:{...headers,Origin:'https://unknown.test'}})).status,403);
  const preflight=await fetch(url,{method:'OPTIONS',headers:{Origin:'https://example.test'}});
  assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://example.test');
  assert.equal((await fetch(url,{method:'PUT',headers,body:stored.payload})).status,428);
  assert.equal((await fetch(url,{method:'PUT',headers:{...headers,'If-Match':first.etag},body:'{"plaintext":"no"}'})).status,400);
  assert.equal((await fetch(url,{method:'PUT',headers:{...headers,'If-Match':first.etag},body:'a'.repeat(4097)})).status,413);
  const second=await other.push({...data,scores:{}},secret,first.etag);
  assert.notEqual(first.etag,second.etag);
  await assert.rejects(client.push(data,secret,first.etag),SyncConflict);
  await assert.rejects(client.remove(first.etag),SyncConflict);
  assert.deepEqual((await client.pull(secret)).study,{...data,scores:{}});
  await assert.rejects(makeSyncClient({endpoint,...makePairing(),...coach}).push(data,secret),/507/);
  await client.remove(second.etag);
  assert.equal(relay.db.prepare('select count(*) AS n from channels').get().n,0);
  await assert.rejects(client.pull(secret),/404/);
  assert.throws(()=>makeSyncClient({endpoint:'http://example.test',...pairing,...coach}),/HTTPS/);
 }finally{await relay.close();rmSync(dir,{recursive:true,force:true})}
});
test('bounded rate limiting',async()=>{
 const relay=createRelay({file:':memory:',rateLimit:5});
 try{await new Promise(resolve=>relay.server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+relay.server.address().port+'/health';
 for(let i=0;i<5;i++)assert.equal((await fetch(url)).status,200);
 assert.equal((await fetch(url)).status,429);
 }finally{await relay.close()}
});
test('delete and recreate cannot accept a stale revision, even with exact ciphertext replay',async()=>{
 const relay=createRelay({file:':memory:'});
 try{
  await new Promise(resolve=>relay.server.listen(0,'127.0.0.1',resolve));
  const pair=makePairing(),url='http://127.0.0.1:'+relay.server.address().port+'/v1/channels/'+pair.channel;
  const payload=await coach.seal({version:1,scores:{}},'synthetic-passphrase-only-test');
  const headers={Authorization:'Bearer '+pair.accessKey,'Content-Type':'application/json'};
  const a=await fetch(url,{method:'PUT',headers:{...headers,'If-None-Match':'*'},body:payload});
  assert.equal(a.status,200);const old=a.headers.get('etag');
  assert.equal((await fetch(url,{method:'DELETE',headers:{...headers,'If-Match':old}})).status,204);
  const b=await fetch(url,{method:'PUT',headers:{...headers,'If-None-Match':'*'},body:payload});
  assert.equal(b.status,200);assert.notEqual(b.headers.get('etag'),old);
  assert.equal((await fetch(url,{method:'PUT',headers:{...headers,'If-Match':old},body:payload})).status,412);
 }finally{await relay.close()}
});
