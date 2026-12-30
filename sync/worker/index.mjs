// SPDX-License-Identifier: AGPL-3.0-or-later
// Private encrypted pilot; never bind this Worker to ordinary PWA asset routes.
import {chunked,route as chunkRoute,CHANNELS as CHUNK_CHANNELS} from './chunked.mjs';
const MAX_BYTES = 768 * 1024, HARD_CHANNELS = 500;
const ID = /^[a-f0-9]{32}$/, TOKEN = /^[a-f0-9]{64}$/, ETAG = /^"[a-f0-9]{64}"$/;
const encoder = new TextEncoder();
const hex = bytes => Array.from(bytes, b=>b.toString(16).padStart(2,'0')).join('');
const hash = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))));
const newTag = () => '"'+hex(crypto.getRandomValues(new Uint8Array(32)))+'"';
function same(a,b){
 if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;
 let difference=0; for(let i=0;i<a.length;i++)difference|=a.charCodeAt(i)^b.charCodeAt(i); return difference===0;
}
// Validate canonical base64 without allocating a second copy of the ciphertext.
function base64(s,min,max){
 if(typeof s!=='string'||s.length%4||s.length>Math.ceil(max/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))return false;
 const padding=s.endsWith('==')?2:s.endsWith('=')?1:0;
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 if(padding && (alphabet.indexOf(s[s.length-padding-1]) & (padding===2?15:3))) return false;
 const n=s.length/4*3-padding;return n>=min&&n<=max;
}
export function validEnvelope(raw){
 return !!raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).sort().join(',')==='ciphertext,format,iterations,iv,kdf,salt,version'&&
 raw.format==='guida-study-encrypted'&&raw.version===1&&raw.kdf==='PBKDF2-SHA256'&&raw.iterations===600000&&
 base64(raw.salt,16,16)&&base64(raw.iv,12,12)&&base64(raw.ciphertext,16,MAX_BYTES);
}
class InputError extends Error{constructor(status,message){super(message);this.status=status;}}
async function boundedBody(req){
 const length=req.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BYTES))throw new InputError(413,'Encrypted backup exceeds cloud pilot limit; keep a local backup or use the independent relay');
 if(!req.body)throw new InputError(400,'JSON required');
 const reader=req.body.getReader(), chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;
  if(total>MAX_BYTES){await reader.cancel();throw new InputError(413,'Encrypted backup exceeds cloud pilot limit; keep a local backup or use the independent relay');}
  chunks.push(value);
 }}finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 let parsed;try{parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new InputError(400,'Invalid JSON');}
 if(!validEnvelope(parsed))throw new InputError(400,'Invalid encrypted study envelope');
 const payload=JSON.stringify(parsed);
 if(encoder.encode(payload).byteLength>MAX_BYTES)throw new InputError(413,'Encrypted backup exceeds cloud pilot limit');
 return payload;
}
// Best-effort bounded limiter per isolate. Provider hard quotas remain the ultimate
// limit (not a globally exact counter). A separate edge rate-limit rule may be added.
const windows=new Map();
let nextPrune=0;
function permit(key){
 const now=Date.now();
 if(now>=nextPrune){for(const [k,v] of windows)if(v.until<=now)windows.delete(k);nextPrune=now+60000;}
 let v=windows.get(key);
 if(!v||v.until<=now){if(windows.size>=4096&&!windows.has(key))return false;v={n:0,until:now+60000};windows.set(key,v);}
 return ++v.n<=90;
}
function corsOrigins(raw){
 return new Set(String(raw||'').split(',').filter(Boolean).filter(s=>{try{const u=new URL(s);return u.protocol==='https:'&&u.origin===s;}catch{return false;}}));
}
export default {async fetch(req,env){
 const headers=new Headers({'Cache-Control':'no-store, no-transform','Content-Type':'application/json','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Link':'<https://github.com/kumarpawar1/guida>; rel="source"'});
 const reply=(status,data,extra={})=>{const h=new Headers(headers);for(const [k,v] of Object.entries(extra))h.set(k,v);
  return new Response(data===null?null:typeof data==='string'?data:JSON.stringify(data),{status,headers:h});};
 const problem=(status,error,extra)=>reply(status,{error},extra);
 const origin=req.headers.get('Origin');
 if(origin){if(!corsOrigins(env.ALLOWED_ORIGINS).has(origin))return problem(403,'Origin not allowed');
  headers.set('Access-Control-Allow-Origin',origin);headers.set('Vary','Origin');headers.set('Access-Control-Expose-Headers','ETag, Retry-After');
 }
 const url=new URL(req.url);
 if(url.search||url.hash)return problem(404,'Not found');
 if(url.pathname==='/health'&&req.method==='GET')return reply(200,{status:'ok'});
 const v2=chunkRoute.exec(url.pathname);
 const match=v2||/^\/v1\/channels\/([a-f0-9]{32})$/.exec(url.pathname);
 if(!match||!ID.test(match[1]))return problem(404,'Not found');
 if(!['pilot','read-only'].includes(env.SYNC_MODE)||!TOKEN.test(env.PILOT_KEY||'')||!env.DB)return problem(503,'Cloud pilot disabled',{'Retry-After':'3600'});
 if(v2&&env.SYNC_CHUNKED!=='enabled')return problem(503,'Chunked pilot disabled',{'Retry-After':'3600'});
 if(req.method==='OPTIONS'){
  if(!origin)return problem(400,'Origin required');
  return reply(204,null,{'Access-Control-Allow-Methods':'GET,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type,If-Match,If-None-Match,X-Guida-Pilot-Key,X-Guida-Upload-Lease','Access-Control-Max-Age':'600'});
 }
 // Deny unauthenticated callers before D1/body work; even GET is invite-only.
 const pilot=req.headers.get('X-Guida-Pilot-Key')||'';
 if(!TOKEN.test(pilot)||!same(env.PILOT_KEY,pilot))return problem(403,'Pilot access required');
 const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('Authorization')||'')?.[1];
 if(!token)return problem(401,'Missing authorization');
 const id=match[1];
 const ip=req.headers.get('CF-Connecting-IP')||'unknown';
 if(!permit('ip:'+ip)||!permit('channel:'+id))return problem(429,'Rate limit exceeded',{'Retry-After':'60'});
 if(!['GET','PUT','DELETE'].includes(req.method))return problem(405,'Method not allowed');
 const db=env.DB;
 const configuredCap=Number(env.MAX_CHANNELS||HARD_CHANNELS);
 const cap=env.SYNC_CHUNKED==='enabled'?Math.min(configuredCap,CHUNK_CHANNELS):configuredCap;
 if(!Number.isSafeInteger(configuredCap)||configuredCap<1||configuredCap>HARD_CHANNELS)return problem(503,'Invalid pilot capacity');
 try{
  const tokenHash=await hash(token);
  if(v2)return await chunked({req,env,match,db,tokenHash,cap,reply,problem,newTag});
  const get=()=>db.prepare('SELECT revision,etag FROM channels WHERE id=? AND token_hash=?').bind(id,tokenHash).first();
  const conflict=async()=>await get()?problem(412,'Revision conflict'):problem(404,'Not found');
  if(req.method==='GET'){
   const row=await db.prepare('SELECT payload,etag FROM channels WHERE id=? AND token_hash=?').bind(id,tokenHash).first();
   return row?(row.payload?reply(200,row.payload,{'ETag':row.etag}):problem(409,'Use the chunked sync client')):problem(404,'Not found');
  }
  const ifMatch=req.headers.get('If-Match'), ifNone=req.headers.get('If-None-Match');
  if(req.method==='DELETE'){
   if(ifNone!==null||!ETAG.test(ifMatch||''))return problem(428,'An explicit revision precondition is required');
   const r=await db.prepare('DELETE FROM channels WHERE id=? AND token_hash=? AND etag=? RETURNING id').bind(id,tokenHash,ifMatch).first();
   return r?reply(204,null):await conflict();
  }
  if(env.SYNC_MODE==='read-only')return problem(503,'Cloud uploads temporarily paused',{'Retry-After':'3600'});
  const create=ifNone==='*';
  if((create&&ifMatch!==null)||(!create&&(ifNone!==null||!ETAG.test(ifMatch||''))))return problem(428,'An explicit revision precondition is required');
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))return problem(415,'JSON required');
  // Preflight owner check cheap; the decisive check is in the single atomic SQL statement.
  if(!create&&!await get())return problem(404,'Not found');
  const payload=await boundedBody(req);
  const tag=newTag();let r;
  if(create){
   r=await db.prepare('INSERT INTO channels(id,token_hash,payload,revision,etag,updated) SELECT ?,?,?,1,?,? WHERE (SELECT channels FROM occupancy WHERE id=1) < ? ON CONFLICT(id) DO NOTHING RETURNING revision,etag').bind(id,tokenHash,payload,tag,Date.now(),cap).first();
   if(!r){
    if(await get())return problem(412,'Revision conflict');
    // Never reveal if a guessed channel is owned by someone else.
    if(await db.prepare('SELECT 1 AS found FROM channels WHERE id=?').bind(id).first())return problem(404,'Not found');
    return problem(507,'Relay capacity reached');
   }
  }else{
   r=await db.prepare('UPDATE channels SET payload=?,revision=revision+1,etag=?,updated=? WHERE id=? AND token_hash=? AND etag=? AND payload<>\'\' RETURNING revision,etag').bind(payload,tag,Date.now(),id,tokenHash,ifMatch).first();
   if(!r)return await conflict();
  }
  return reply(200,{revision:r.revision},{'ETag':r.etag});
 }catch(e){
  if(e instanceof InputError)return problem(e.status,e.message);
  // D1 quota/full/unavailable and unknown database errors must not leak internals.
  return problem(503,'Cloud synchronization unavailable; local study is unchanged',{'Retry-After':'3600'});
 }
}};
