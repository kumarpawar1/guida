/* SPDX-License-Identifier: AGPL-3.0-or-later. Prevent stale-tab writes. */
'use strict';
function createStudyStore({storage,key,locks,onStatus=()=>{}}){
 let expected=null,loaded=false,mode='ready',queue=Promise.resolve();
 function status(next){if(mode!==next){mode=next;onStatus(mode)}return false}
 function load(){
  try{expected=storage.getItem(key);loaded=true;return expected}
  catch{status('failed');return null}
 }
 function check(){
  if(!loaded||mode!=='ready')return false;
  try{return storage.getItem(key)===expected||status('conflict')}
  catch{return status('failed')}
 }
 function commit(raw){
  if(!check())return false;
  try{if(raw!==expected){storage.setItem(key,raw);expected=raw}return true}
  catch{return status('failed')}
 }
 function save(raw){
  if(!loaded||mode!=='ready')return Promise.resolve(false);
  // Serialize writes from modern browser tabs under an origin-scoped Web Lock.
  // On older/file browsers retain snapshot checking and storage-event warnings.
  if(!locks?.request)return Promise.resolve(commit(raw));
  queue=queue.then(()=>locks.request('guida-study:'+key,()=>commit(raw))).catch(()=>status('failed'));
  return queue
 }
 return {load,check,save,flush:()=>queue,status:()=>mode}
}
if(typeof module!=='undefined'&&module.exports)module.exports=createStudyStore;
