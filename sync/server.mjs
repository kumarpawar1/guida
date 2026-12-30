// SPDX-License-Identifier: AGPL-3.0-or-later
// Optional encrypted study relay. No government, account, identity or document data.
import { createServer } from 'node:http';
import { createHash, timingSafeEqual, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const ID=/^[a-f0-9]{32}$/, TOKEN=/^[a-f0-9]{64}$/, ETAG=/^"[a-f0-9]{64}"$/;
const digest=v=>createHash('sha256').update(v).digest('hex');
const exactBase64=(s,min,max)=>typeof s==='string'&&s.length<=Math.ceil(max/3)*4&&/^[A-Za-z0-9+/]+={0,2}$/.test(s)&&(()=>{const b=Buffer.from(s,'base64');return b.length>=min&&b.length<=max&&b.toString('base64')===s})();
export function validEnvelope(raw,maxBytes){
 return raw&&Object.keys(raw).sort().join(',')==='ciphertext,format,iterations,iv,kdf,salt,version'&&raw.format==='guida-study-encrypted'&&raw.version===1&&raw.kdf==='PBKDF2-SHA256'&&raw.iterations===600000&&exactBase64(raw.salt,16,16)&&exactBase64(raw.iv,12,12)&&exactBase64(raw.ciphertext,16,maxBytes);
}
const sameToken=(hash,token)=>timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(digest(token),'hex'));
const etag=(revision,payload,generation)=>'"'+digest((generation?generation+'\n':'')+revision+'\n'+payload)+'"';
const problem=(res,status,error)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify({error}));};
function boundedInt(value,min,max,name){const n=Number(value);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Invalid '+name);return n;}
async function readBody(req,limit){
 const size=req.headers['content-length'];if(size!==undefined&&(!/^\d+$/.test(size)||Number(size)>limit))throw Object.assign(Error('Payload too large'),{status:413});
 const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>limit){throw Object.assign(Error('Payload too large'),{status:413});}chunks.push(chunk)}
 let parsed;try{parsed=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}
 if(!validEnvelope(parsed,limit))throw Object.assign(Error('Invalid encrypted study envelope'),{status:400});
 return JSON.stringify(parsed);
}
export function createRelay({file,origins=[],maxBytes=5*1024*1024,maxChannels=64,rateLimit=90}={}){
 if(!file)throw Error('A private database path is required');
 maxBytes=boundedInt(maxBytes,1024,14*1024*1024,'payload limit');maxChannels=boundedInt(maxChannels,1,1000,'channel limit');rateLimit=boundedInt(rateLimit,5,10000,'rate limit');
 const allowed=new Set(origins.map(origin=>{const u=new URL(origin);if(u.origin!==origin||(!['https:','http:'].includes(u.protocol))||(u.protocol==='http:'&&!['127.0.0.1','localhost','[::1]'].includes(u.hostname)))throw Error('Invalid CORS origin');return origin;}));
 let path=file;if(path!==':memory:'){path=resolve(file);mkdirSync(dirname(path),{recursive:true,mode:0o700});}
 const old=process.umask(0o077);let db;try{db=new DatabaseSync(path);if(path!==':memory:')chmodSync(path,0o600)}finally{process.umask(old)}
 db.exec('PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS channels(id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, payload TEXT NOT NULL, revision INTEGER NOT NULL, updated INTEGER NOT NULL) STRICT;');
 // Existing relay databases retain valid ETags until replaced; new IDs receive
 // a fresh generation so old validators cannot replay after delete/recreate.
 if(!db.prepare('PRAGMA table_info(channels)').all().some(col=>col.name==='generation'))db.exec('ALTER TABLE channels ADD COLUMN generation TEXT');
 const get=db.prepare('SELECT * FROM channels WHERE id=?');const count=db.prepare('SELECT count(*) AS n FROM channels');const insert=db.prepare('INSERT INTO channels(id,token_hash,payload,revision,updated,generation) VALUES (?, ?, ?, 1, ?, ?)');const update=db.prepare('UPDATE channels SET payload=?,revision=revision+1,updated=? WHERE id=?');const del=db.prepare('DELETE FROM channels WHERE id=?');
 // In-memory bounded IP limiter. A reverse proxy must add its own limits;
 // forwarded headers are never trusted by this relay.
 const windows=new Map();let nextPrune=0;function permit(ip){const now=Date.now();if(now>nextPrune){for(const [k,v] of windows)if(v.until<=now)windows.delete(k);nextPrune=now+60000}let v=windows.get(ip);if(!v||v.until<=now){if(windows.size>=4096&&!windows.has(ip))return false;v={until:now+60000,n:0};windows.set(ip,v)}return ++v.n<=rateLimit}
 function reply(res,row,body){res.writeHead(200,{'Content-Type':'application/json','ETag':etag(row.revision,row.payload,row.generation),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body?row.payload:JSON.stringify({revision:row.revision}));}
 const server=createServer(async(req,res)=>{
  const origin=req.headers.origin;if(origin){if(!allowed.has(origin))return problem(res,403,'Origin not allowed');res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Expose-Headers','ETag');}
  if(!permit(req.socket.remoteAddress||'unknown'))return problem(res,429,'Rate limit exceeded');
  if(req.url==='/health'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end('{"status":"ok"}')}
  const match=/^\/v1\/channels\/([a-f0-9]{32})$/.exec(req.url||'');if(!match||!ID.test(match[1]))return problem(res,404,'Not found');const id=match[1];
  if(req.method==='OPTIONS'){if(!origin)return problem(res,400,'Origin required');res.writeHead(204,{'Access-Control-Allow-Methods':'GET,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type,If-Match,If-None-Match','Access-Control-Max-Age':'600'});return res.end()}
  const token=(req.headers.authorization||'').match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token||!TOKEN.test(token))return problem(res,401,'Missing authorization');
  try{
   if(req.method==='GET'){const row=get.get(id);if(!row||!sameToken(row.token_hash,token))return problem(res,404,'Not found');return reply(res,row,true)}
   if(req.method==='PUT'){
    const ifMatch=req.headers['if-match'],create=req.headers['if-none-match']==='*';
    if(create===Boolean(ifMatch)||(!create&&!ETAG.test(ifMatch||'')))return problem(res,428,'An explicit revision precondition is required');
    const before=get.get(id);if(before&&!sameToken(before.token_hash,token))return problem(res,404,'Not found');if(create&&before)return problem(res,412,'Revision conflict');if(!create&&!before)return problem(res,404,'Not found');
    if(!(req.headers['content-type']||'').startsWith('application/json'))return problem(res,415,'JSON required');
    const payload=await readBody(req,maxBytes);
    // Recheck identity and CAS in the transaction, after the asynchronous upload.
    db.exec('BEGIN IMMEDIATE');let row,fail;
    try{row=get.get(id);if(row&&!sameToken(row.token_hash,token))fail=[404,'Not found'];else if(create){if(row)fail=[412,'Revision conflict'];else if(count.get().n>=maxChannels)fail=[507,'Relay capacity reached'];else insert.run(id,digest(token),payload,Date.now(),randomBytes(32).toString('hex'))}else if(!row)fail=[404,'Not found'];else if(ifMatch!==etag(row.revision,row.payload,row.generation))fail=[412,'Revision conflict'];else update.run(payload,Date.now(),id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
    if(fail)return problem(res,...fail);return reply(res,get.get(id),false);
   }
   if(req.method==='DELETE'){
    const precondition=req.headers['if-match'];if(!ETAG.test(precondition||''))return problem(res,428,'An explicit revision precondition is required');db.exec('BEGIN IMMEDIATE');let fail;
    try{const row=get.get(id);if(!row||!sameToken(row.token_hash,token))fail=[404,'Not found'];else if(precondition!==etag(row.revision,row.payload,row.generation))fail=[412,'Revision conflict'];else del.run(id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
    if(fail)return problem(res,...fail);res.writeHead(204,{'Cache-Control':'no-store'});return res.end();
   }
   return problem(res,405,'Method not allowed');
  }catch(e){if(!res.headersSent&&!res.destroyed)problem(res,e.status||500,e.status?e.message:'Relay unavailable');else res.destroy();}
 });
 server.requestTimeout=20000;server.headersTimeout=10000;server.keepAliveTimeout=4000;server.maxHeadersCount=32;server.maxConnections=128;
 return {server,db,close:async()=>{if(server.listening)await new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()));db.close()}};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const relay=createRelay({file:process.env.GUIDA_SYNC_DB||'./private/study-sync.sqlite',origins:(process.env.GUIDA_SYNC_ORIGINS||'').split(',').filter(Boolean),maxBytes:process.env.GUIDA_SYNC_MAX_BYTES||5*1024*1024,maxChannels:process.env.GUIDA_SYNC_MAX_CHANNELS||64});
 const port=boundedInt(process.env.PORT||8787,1,65535,'port');const host=process.env.GUIDA_SYNC_HOST||'127.0.0.1';relay.server.listen(port,host,()=>console.log('Guida encrypted relay listening on '+host+':'+port));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>relay.close().then(()=>process.exit(0),()=>process.exit(1)));
}
