// SPDX-License-Identifier: AGPL-3.0-or-later
// Deliberate, one-channel, synthetic-only live validation. No cloud admin token.
import {randomBytes} from 'node:crypto';
import {makePairing,makeSyncClient,SyncUnavailable,SyncConflict} from '../client.mjs';
import {describeResponse} from './pilot-diagnostics.mjs';
import coach from '../../shared/static/coach-core.js';
const endpoint='https://guida-study-pilot.kmrpawar88.workers.dev';
const origin='https://bd346a56.guida-migration-preview.pages.dev';
const secret=process.env.GUIDA_PILOT_KEY;
if(process.env.GUIDA_SYNTHETIC_LIVE_TEST!=='approved'||!/^[a-f0-9]{64}$/.test(secret||''))throw Error('Missing explicit synthetic-only approval or protected invite secret');
const p=makePairing(); const pass=randomBytes(32).toString('hex');
const url=endpoint+'/v1/channels/'+p.channel;
const envelopeHeaders={'Content-Type':'application/json'};
const original={version:1,scores:{'18924':{seen:2}},days:{'2026-12-30':2},mode:0,marker:'synthetic only'};
const next={...original,marker:'concurrent synthetic revision'};
let requests=0,passed=0;
class CheckFailure extends Error {constructor(label){super('Synthetic assertion failed');this.label=label;}}
function ok(label,condition){if(!condition)throw new CheckFailure(label);passed++;console.log('PASS '+label);}
async function fetcher(u,init={}){
 if(![endpoint+'/health',url].includes(u))throw Error('Unexpected request destination');
 const number=++requests;
 if(number>28)throw new CheckFailure('synthetic request budget exceeded');
 try{const response=await fetch(u,{...init,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
  console.log(JSON.stringify(describeResponse(number,init.method||'GET',response)));return response;
 }catch{console.error(JSON.stringify({request:number,event:'transport-failure'}));throw Error('Synthetic transport failed');}
}
function req(method,headers={},body){return fetcher(url,{method,headers:{Authorization:'Bearer '+p.accessKey,'X-Guida-Pilot-Key':secret,...headers},body});}
const client=makeSyncClient({endpoint,...p,...coach,pilotKey:secret,fetcher});
async function status(label,promise,expected){const r=await promise;ok(label+' HTTP '+r.status,r.status===expected);return r;}
let testFailure=false,stage='initial checks';
try{
 await status('health',fetcher(endpoint+'/health'),200);
 await status('no invite rejected',fetcher(url),403);
 await status('invalid bearer rejected',req('GET',{Authorization:'invalid'}),401);
 await status('unknown origin forbidden',req('GET',{Origin:'https://synthetic.invalid'}),403);
 const cors=await status('approved staging preflight',fetcher(url,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'PUT','Access-Control-Request-Headers':'authorization,content-type,if-match,x-guida-pilot-key'}}),204);
 ok('specific CORS allow origin and readable ETag',cors.headers.get('access-control-allow-origin')===origin&&cors.headers.get('access-control-expose-headers')?.includes('ETag'));
 await status('new channel missing',req('GET'),404);
 stage='encrypted create';
 const first=await client.push(original,pass);
 ok('encrypted creation has strong ETag',/^"[a-f0-9]{64}"$/.test(first.etag));
 stage='raw encrypted GET';
 const raw=await status('encrypted download from approved origin',req('GET',{Origin:origin}),200);
 ok('encrypted response remains non-transformable at edge',describeResponse(0,'GET',raw).noTransform);
 ok('actual permitted-origin GET exposes matching ETag',raw.headers.get('access-control-allow-origin')===origin&&raw.headers.get('access-control-expose-headers')?.includes('ETag')&&raw.headers.get('etag')===first.etag);
 const body=await raw.text();ok('server stores ciphertext not synthetic plaintext',!body.includes(original.marker)&&JSON.parse(body).format==='guida-study-encrypted');
 stage='paired client pull';
 const paired=makeSyncClient({endpoint,...p,...coach,pilotKey:secret,fetcher});
 const result=await paired.pull(pass);
 ok('paired revision equals create revision',result.etag===first.etag);
 ok('paired device successfully decrypts identical synthetic state',JSON.stringify(result.study)===JSON.stringify(original));
 stage='conditional writes and deletion';
 await status('foreign bearer cannot read',req('GET',{Authorization:'Bearer '+randomBytes(32).toString('hex')}),404);
 const payload=await coach.seal(next,pass);
 await status('update without ETag forbidden',req('PUT',envelopeHeaders,payload),428);
 const updateHeaders={...envelopeHeaders,'If-Match':first.etag};
 const settled=await Promise.allSettled([req('PUT',updateHeaders,payload),req('PUT',updateHeaders,payload)]);
 if(settled.some(result=>result.status!=='fulfilled'))throw Error('Concurrent transport ambiguous; cleanup checks actual revision');
 const updates=settled.map(result=>result.value);
 const statuses=updates.map(r=>r.status).sort((a,b)=>a-b).join(',');ok('concurrent conditional updates return 200 and 412 (actual '+statuses+')',statuses==='200,412');
 const fresh=updates.find(r=>r.status===200).headers.get('etag');
 ok('new opaque revision differs',/^"[a-f0-9]{64}"$/.test(fresh||'')&&fresh!==first.etag);
 await status('stale deletion denied',req('DELETE',{'If-Match':first.etag}),412);
 const oversized=JSON.stringify({...JSON.parse(payload),ciphertext:'A'.repeat(788000)});
 await status('oversized conditional write rejected',req('PUT',{...envelopeHeaders,'If-Match':fresh},oversized),413);
 const restored=await paired.pull(pass);
 ok('oversized and stale writes leave winning state intact',restored.etag===fresh&&JSON.stringify(restored.study)===JSON.stringify(next));
 await status('authorized delete',req('DELETE',{'If-Match':fresh}),204);
 await status('deleted channel cannot be read',req('GET'),404);
}catch(e){testFailure=true;console.error(JSON.stringify({event:'synthetic-failure',stage,category:e instanceof CheckFailure?'assertion':e instanceof SyncUnavailable?'sync-unavailable':e instanceof SyncConflict?'conflict':'unexpected',...(e instanceof CheckFailure?{check:e.label}:{}),...(e instanceof SyncUnavailable?{status:e.status}:{})}));}
finally{
 // A blind write is never repeated; query the exact synthetic channel and remove its actual revision.
 try{const r=await req('GET');if(r.status===200){const tag=r.headers.get('etag');if(!/^"[a-f0-9]{64}"$/.test(tag||''))throw new CheckFailure('cleanup requires a strong current ETag');const deletion=await req('DELETE',{'If-Match':tag});if(deletion.status!==204)throw Error('cleanup failed');}
 else if(r.status!==404)throw Error('cannot verify cleanup');
 const absent=await req('GET');if(absent.status!==404)throw Error('cleanup not confirmed');console.log('PASS synthetic channel absent; no test data retained in live row');
 }catch(e){testFailure=true;if(e instanceof CheckFailure)console.error(e.label);console.error('CLEANUP NOT VERIFIED: inspect pilot DB before closing; do not enable real users.');}
 console.log(JSON.stringify({passed,requests,completed:!testFailure}));
}
if(testFailure)process.exitCode=1;
