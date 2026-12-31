/* SPDX-License-Identifier: AGPL-3.0-or-later. No network via WebView; test-only native adapter. */
'use strict';
const GuidaAndroidSync=(()=>{
 let next=0,pending=null;
 const endpoint=()=>{try{return window.GuidaNativeSync?.endpoint()||''}catch{return ''}};
 function fetcher(resource,init){
  if(!endpoint()||pending||init?.signal?.aborted)return Promise.reject(Error('Transport unavailable'));
  const id=++next,headers=new Headers(init.headers);
  const known=['authorization','x-guida-pilot-key','x-guida-upload-lease','if-match','if-none-match','content-type'];
  if([...headers.keys()].some(n=>!known.includes(n))||!(typeof init.body==='string'||init.body==null))return Promise.reject(Error('Invalid native request'));
  return new Promise((resolve,reject)=>{
   function cancel(){
    if(pending?.id!==id)return;
    pending=null;init.signal?.removeEventListener('abort',cancel);
    try{window.GuidaNativeSync.cancel(id)}catch{}
    reject(Error('Transport unavailable or outcome uncertain'));
   }
   pending={id,resolve,reject,cancel,signal:init.signal};
   init.signal?.addEventListener('abort',cancel,{once:true});
   const header=name=>headers.get(name)||'';
   try{
    if(!window.GuidaNativeSync.request(id,String(resource),init.method,
       header('authorization'),header('x-guida-pilot-key'),header('x-guida-upload-lease'),header('if-match'),header('if-none-match'),header('content-type'),init.body||''))cancel();
   }catch{cancel()}
  });
 }
 // Native reply is bounded base64 JSON. All returned strings remain data, never markup.
 window.guidaPilotReply=(id,encoded)=>{
  const item=pending;if(!item||item.id!==id)return;
  pending=null;item.signal?.removeEventListener('abort',item.cancel);
  try{
   if(typeof encoded!=='string'||encoded.length>3*1024*1024)throw Error();
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   const headers=new Headers();
   if(value.etag)headers.set('ETag',value.etag);
   if(value.retry)headers.set('Retry-After',value.retry);
   item.resolve(new Response([204,205].includes(value.status)?null:value.body,{status:value.status,headers}));
  }catch{item.reject(Error('Transport unavailable'))}
 };
 function pause(){
  pending?.cancel();
  if(typeof GuidaSyncPilot!=='undefined')GuidaSyncPilot.pause();
 }
 window.addEventListener?.('pagehide',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 return {endpoint,fetcher,pause};
})();
