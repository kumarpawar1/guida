// SPDX-License-Identifier: AGPL-3.0-or-later
// Allowlisted, value-free diagnostics. Never emit request URLs, headers, bodies,
// credentials, raw exception messages or actual revision tags.
const strong=/^"[a-f0-9]{64}"$/;
const weak=/^W\/"[a-f0-9]{64}"$/;
const methods=new Set(['GET','PUT','DELETE','OPTIONS']);
const encodings=new Set(['gzip','br','zstd','deflate','identity']);
export function describeResponse(number,method,response){
 const tag=response.headers.get('etag');
 const encoding=response.headers.get('content-encoding');
 return {request:number,method:methods.has(method)?method:'other',status:response.status,
  etag:tag===null?'missing':strong.test(tag)?'strong':weak.test(tag)?'weak':'other',
  encoding:encoding===null?'absent':encodings.has(encoding)?encoding:'other',
  json:/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''),
  noTransform:/(?:^|,\s*)no-transform(?:,|$)/i.test(response.headers.get('cache-control')||''),
  retryAfter:response.headers.has('retry-after')};
}
// Consume only a bounded cloned 503 body. Emit fixed categories, never body text.
const phases=new Set(['preflight','reserve-expiry','reserve-owner','reserve-prepare','reserve-batch','reserve-result','stage-read','chunk-insert','commit']);
const faults=new Set(['schema','constraint','quota','binding','unavailable','other']);
const unavailable=new Map([['Cloud uploads temporarily paused','read-only'],['Cloud synchronization unavailable; local study is unchanged','relay-unavailable'],['Cloud pilot disabled','closed'],['Chunked pilot disabled','chunked-disabled']]);
export async function describeFailure(response){
 const result={};
 if(response.status!==503)return result;
 const [phase,fault,extra]=(response.headers.get('X-Guida-Pilot-Failure')||'').split(':');
 if(extra===undefined&&phases.has(phase)&&faults.has(fault)){result.phase=phase;result.fault=fault;}
 try{
  const reader=response.clone().body?.getReader();if(!reader)return result;
  const chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>2048){void reader.cancel().catch(()=>{});return result;}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
  const error=JSON.parse(new TextDecoder().decode(bytes))?.error;
  if(unavailable.has(error))result.unavailable=unavailable.get(error);
 }catch{/* Unknown body is deliberately omitted. */}
 return result;
}
