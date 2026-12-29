// SPDX-License-Identifier: AGPL-3.0-or-later
// Transport only: the existing study-state validator must run before applying a pull.
const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
export const makePairing=()=>({channel:hex(16),accessKey:hex(32)});
export class SyncConflict extends Error{constructor(){super('Study backup changed on another device; download and review both versions before replacing.');this.name='SyncConflict'}}
export function makeSyncClient({endpoint,channel,accessKey,seal,open,fetcher=fetch}){
 const url=new URL(endpoint);const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname);
 if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||(local&&url.protocol==='http:')))throw Error('A trusted HTTPS sync endpoint is required');
 if(!/^[a-f0-9]{32}$/.test(channel)||!/^[a-f0-9]{64}$/.test(accessKey)||typeof seal!=='function'||typeof open!=='function')throw Error('Invalid pairing or encryption helpers');
 const resource=url.href.replace(/\/$/,'')+'/v1/channels/'+channel;
 async function request(method,headers={},body){const res=await fetcher(resource,{method,headers:{Authorization:'Bearer '+accessKey,...headers},body,redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});if(res.status===412)throw new SyncConflict();if(!res.ok)throw Error('Sync unavailable ('+res.status+')');return res;}
 const revision=res=>{const value=res.headers.get('etag');if(!/^"[a-f0-9]{64}"$/.test(value||''))throw Error('Missing relay revision');return value;};
 function validRevision(value){if(!/^"[a-f0-9]{64}"$/.test(value||''))throw Error('A reviewed revision is required');return value;}
 return {async pull(passphrase){const res=await request('GET');const tag=revision(res);return {etag:tag,study:await open(await res.json(),passphrase)};},async push(study,passphrase,tag=null){const payload=await seal(study,passphrase);const res=await request('PUT',{'Content-Type':'application/json',...(tag===null?{'If-None-Match':'*'}:{'If-Match':validRevision(tag)})},payload);return {etag:revision(res)};},async remove(tag){await request('DELETE',{'If-Match':validRevision(tag)});}};
}
