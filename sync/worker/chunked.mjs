// SPDX-License-Identifier: AGPL-3.0-or-later
// V2: only encrypted base64 chunks, immutable generations, atomic pointer CAS.
export const PART=262144, LIMIT=5242880, CHANNELS=30;
const TAG=/^"[a-f0-9]{64}"$/, HASH=/^[a-f0-9]{64}$/;
const encoder=new TextEncoder(), prefix={format:'guida-study-encrypted',version:1,kdf:'PBKDF2-SHA256',iterations:600000};
const encodeHex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async s=>encodeHex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
class Invalid extends Error{constructor(status,message){super(message);this.status=status;}}
function base64(s,bytes){
 if(typeof s!=='string'||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))return false;
 const padding=s.endsWith('==')?2:s.endsWith('=')?1:0;
 if(padding&&('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.indexOf(s[s.length-padding-1])&(padding===2?15:3)))return false;
 return bytes===undefined||s.length/4*3-padding===bytes;
}
function manifestInfo(m){
 if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).sort().join(',')!=='ciphertextLength,format,hashes,iv,salt,version'||
  m.format!=='guida-sync-manifest'||m.version!==2||!base64(m.salt,16)||!base64(m.iv,12)||!Number.isSafeInteger(m.ciphertextLength)||m.ciphertextLength<24||m.ciphertextLength%4||
  !Array.isArray(m.hashes)||m.hashes.length!==Math.ceil(m.ciphertextLength/PART)||m.hashes.length>20||m.hashes.some(h=>typeof h!=='string'||!HASH.test(h)))throw new Invalid(400,'Invalid encrypted manifest');
 const bytes=JSON.stringify({...prefix,salt:m.salt,iv:m.iv,ciphertext:''}).length+m.ciphertextLength;
 if(bytes>LIMIT)throw new Invalid(413,'Encrypted backup exceeds sync limit; keep a local backup');
 return bytes;
}
async function body(req,limit){
 const declared=req.headers.get('Content-Length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>limit))throw new Invalid(413,'Request exceeds limit');
 if(!req.body)throw new Invalid(400,'Body required');
 const reader=req.body.getReader(), chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new Invalid(413,'Request exceeds limit');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw new Invalid(400,'Invalid encoding');}
}
export const route=/^\/v2\/channels\/([a-f0-9]{32})(?:\/(uploads|generations)\/([a-f0-9]{32})(?:\/(commit|chunks\/(?:[0-9]|1[0-9])))?)?$/;
export async function chunked({req,env,match,db,tokenHash,cap,reply,problem,newTag}){
 const [,id,section,generation,action]=match, method=req.method;
 const q=(sql,...params)=>db.prepare(sql).bind(...params);
 const own=()=>q('SELECT kind,etag,revision,generation FROM channels WHERE id=? AND token_hash=?',id,tokenHash).first();
 const lease=req.headers.get('X-Guida-Upload-Lease');
 const stage=()=>q('SELECT u.*,c.kind,c.etag AS current_etag FROM sync_uploads u JOIN channels c ON c.id=u.channel WHERE u.channel=? AND u.generation=? AND u.lease=? AND c.token_hash=?',id,generation,lease,tokenHash).first();
 const conflict=async()=>await own()?problem(412,'Revision conflict or expired upload'):problem(404,'Not found');
 const tag=req.headers.get('If-Match'), none=req.headers.get('If-None-Match');
 const create=none==='*', conditional=()=> (create&&tag===null)||(!create&&none===null&&TAG.test(tag||''));
 const now=Date.now();
 let phase='preflight';
 // This diagnostic is restricted to the protected single-channel operator
 // probe. Raw exceptions, SQL, and identifiers never leave the Worker.
 const diagnostic=env.SYNC_MODE==='pilot'&&env.SYNC_DIAGNOSTICS==='enabled'&&cap===1&&req.headers.get('X-Guida-Synthetic-Diagnostic')==='1'&&!req.headers.has('Origin');
 try{
  if(!section&&method==='GET'){
   const r=await q('SELECT kind,payload,manifest,generation,etag FROM channels WHERE id=? AND token_hash=?',id,tokenHash).first();
   if(!r||r.kind==='pending')return problem(404,'Not found');
   return reply(200,r.kind==='legacy'?r.payload:JSON.stringify({...JSON.parse(r.manifest),generation:r.generation}),{'ETag':r.etag});
  }
  if(!section&&method==='DELETE'){
   if(none!==null||!TAG.test(tag||''))return problem(428,'An explicit revision precondition is required');
   const r=await q("DELETE FROM channels WHERE id=? AND token_hash=? AND etag=? AND kind<>'pending' RETURNING id",id,tokenHash,tag).first();
   return r?reply(204,null):await conflict();
  }
  if(section==='generations'&&action?.startsWith('chunks/')&&method==='GET'){
   if(none!==null||!TAG.test(tag||''))return problem(428,'An explicit revision precondition is required');
   const ordinal=Number(action.slice(7));
   const r=await q("SELECT p.data FROM sync_chunks p JOIN channels c ON c.id=p.channel AND c.generation=p.generation WHERE c.id=? AND c.token_hash=? AND c.etag=? AND c.kind='chunked' AND p.generation=? AND p.ordinal=?",id,tokenHash,tag,generation,ordinal).first();
   return r?reply(200,r.data,{'Content-Type':'text/plain; charset=utf-8','ETag':tag}):await conflict();
  }
  if(section==='uploads'&&!action&&method==='DELETE'){
   if(!TAG.test(lease||''))return problem(428,'Upload lease required');
   const r=await q('DELETE FROM sync_uploads WHERE channel=? AND generation=? AND lease=? AND EXISTS(SELECT 1 FROM channels WHERE id=? AND token_hash=?) RETURNING generation',id,generation,lease,id,tokenHash).first();
   return r?reply(204,null):await conflict();
  }
  if(section!=='uploads'||method!=='PUT')return problem(405,'Method not allowed');
  if(env.SYNC_MODE==='read-only')return problem(503,'Cloud uploads temporarily paused',{'Retry-After':'3600'});
  if(!action){
   if(!conditional())return problem(428,'An explicit revision precondition is required');
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))return problem(415,'JSON required');
   if(!create&&!await own())return problem(404,'Not found');
   let m;try{m=JSON.parse(await body(req,4096));}catch(e){if(e instanceof Invalid)throw e;throw new Invalid(400,'Invalid manifest JSON');}
   const bytes=manifestInfo(m), serialized=JSON.stringify(m), expires=now+1800000;
   // Bounded expiry cleanup; no background scans, no deletion of committed generations.
   phase='reserve-expiry';
   await q('DELETE FROM sync_uploads WHERE channel IN(SELECT channel FROM sync_uploads WHERE expires<=? ORDER BY expires LIMIT 2)',now).run();
   phase='reserve-owner';
   await q('DELETE FROM sync_uploads WHERE channel=? AND expires<=? AND EXISTS(SELECT 1 FROM channels WHERE id=? AND token_hash=?)',id,now,id,tokenHash).run();
   phase='reserve-prepare';
   const base=create?newTag():tag, issuedLease=newTag(), statements=[];
   if(create)statements.push(q("INSERT INTO channels(id,token_hash,payload,revision,etag,updated,kind) SELECT ?,?,'',1,?,?,'pending' WHERE (SELECT channels FROM occupancy WHERE id=1) < ? AND (SELECT committed+reserved FROM sync_storage WHERE id=1)+?<=419430400 ON CONFLICT(id) DO NOTHING",id,tokenHash,base,now,Math.min(cap,CHANNELS),bytes));
   statements.push(q("INSERT INTO sync_uploads(channel,generation,lease,base_etag,manifest,bytes,ciphertext_bytes,parts,expires) SELECT id,?,?,?,?,?,?,?,? FROM channels WHERE id=? AND token_hash=? AND etag=? AND kind "+(create?"='pending'":"<>'pending'")+" AND (SELECT channels FROM occupancy WHERE id=1)<=? AND (SELECT committed+reserved FROM sync_storage WHERE id=1)+?<=419430400 AND (generation IS NULL OR generation<>?) ON CONFLICT(channel) DO NOTHING RETURNING generation",generation,issuedLease,base,serialized,bytes,m.ciphertextLength,m.hashes.length,expires,id,tokenHash,base,Math.min(cap,CHANNELS),bytes,generation));
   if(create)statements.push(q("DELETE FROM channels WHERE id=? AND token_hash=? AND etag=? AND kind='pending' AND NOT EXISTS(SELECT 1 FROM sync_uploads WHERE channel=?)",id,tokenHash,base,id));
   phase='reserve-batch';
   const results=await db.batch(statements);
   if(results[create?1:0].results?.length)return reply(201,{generation,lease:issuedLease});
   phase='reserve-result';
   const r=await own();
   if(r){
    if(!create&&r.kind!=='pending'&&r.etag===tag&&r.generation!==generation){
     const space=await q('SELECT o.channels,s.committed+s.reserved AS used,EXISTS(SELECT 1 FROM sync_uploads WHERE channel=?) AS staged FROM occupancy o CROSS JOIN sync_storage s WHERE o.id=1 AND s.id=1',id).first();
     if(!space.staged&&(space.channels>Math.min(cap,CHANNELS)||space.used+bytes>419430400))return problem(507,'Relay capacity reached');
    }
    return problem(412,'Revision conflict or upload already active');
   }
   if(await q('SELECT 1 AS found FROM channels WHERE id=?',id).first())return problem(404,'Not found');
   return problem(create?507:404,create?'Relay capacity reached':'Not found');
  }
  if(!TAG.test(lease||''))return problem(428,'Upload lease required');
  phase='stage-read';
  const u=await stage();
  if(!u||u.current_etag!==u.base_etag||u.expires<=now)return await conflict();
  if(action.startsWith('chunks/')){
   if(!/^text\/plain(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))return problem(415,'Plain ciphertext required');
   const ordinal=Number(action.slice(7));
   if(ordinal>=u.parts)return problem(400,'Chunk index out of range');
   const expected=Math.min(PART,u.ciphertext_bytes-ordinal*PART), piece=await body(req,PART);
   if(piece.length!==expected||!base64(piece)||(ordinal<u.parts-1&&piece.includes('='))||await digest(piece)!==JSON.parse(u.manifest).hashes[ordinal])return problem(400,'Invalid ciphertext chunk');
   phase='chunk-insert';
   const r=await q('INSERT INTO sync_chunks(channel,generation,ordinal,bytes,data) SELECT u.channel,u.generation,?,?,? FROM sync_uploads u JOIN channels c ON c.id=u.channel WHERE u.channel=? AND u.generation=? AND u.base_etag=? AND u.lease=? AND u.expires>? AND c.token_hash=? AND c.etag=u.base_etag ON CONFLICT DO NOTHING RETURNING ordinal',ordinal,expected,piece,id,generation,u.base_etag,u.lease,Date.now(),tokenHash).first();
   return r?reply(201,{ordinal}):await conflict();
  }
  if(action==='commit'){
   if(!conditional())return problem(428,'An explicit revision precondition is required');
   if((create!==(u.kind==='pending'))||(!create&&tag!==u.base_etag)||(req.body&&await body(req,0)!==''))return problem(400,'Invalid commit precondition or body');
   phase='commit';
   const r=await q("UPDATE channels SET kind='chunked',generation=?,manifest=?,backup_bytes=?,payload='',revision=CASE WHEN kind='pending' THEN 1 ELSE revision+1 END,etag=?,updated=? WHERE id=? AND token_hash=? AND etag=? AND EXISTS(SELECT 1 FROM sync_uploads u WHERE u.channel=channels.id AND u.generation=? AND u.base_etag=channels.etag AND u.lease=? AND u.expires>? AND u.parts=(SELECT COUNT(*) FROM sync_chunks WHERE channel=u.channel AND generation=u.generation) AND u.ciphertext_bytes=(SELECT COALESCE(SUM(bytes),0) FROM sync_chunks WHERE channel=u.channel AND generation=u.generation)) RETURNING revision,etag",generation,u.manifest,u.bytes,newTag(),Date.now(),id,tokenHash,u.base_etag,generation,u.lease,Date.now()).first();
   return r?reply(200,{revision:r.revision},{'ETag':r.etag}):await conflict();
  }
  return problem(405,'Method not allowed');
 }catch(e){
  if(e instanceof Invalid)return problem(e.status,e.message);
  if(!diagnostic)throw e;
  const message=String(e?.message||'').slice(0,2000);
  const fault=/no such (?:table|column)|has no column/i.test(message)?'schema':
   /constraint|foreign key/i.test(message)?'constraint':
   /quota|daily(?: row (?:read|write))? limit|account storage limit|too many|database or disk is full/i.test(message)?'quota':
   /bind|parameter/i.test(message)?'binding':
   /timeout|timed out|unavailable|overloaded/i.test(message)?'unavailable':'other';
  return problem(503,'Cloud synchronization unavailable; local study is unchanged',{'Retry-After':'3600','X-Guida-Pilot-Failure':phase+':'+fault});
 }
}
