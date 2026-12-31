/* SPDX-License-Identifier: AGPL-3.0-or-later. Synthetic bilingual Android pilot UI tests. */
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const modalEl=new EventTarget();modalEl.open=false;
let fields={},text='',transportConfig,pushed,downloaded={version:1,scores:{a:{seen:1}},deck:{},history:[],exam:null,round:{},days:{}};
let local={version:1,scores:{},deck:{},history:[],exam:null,round:{},days:{}},snapshot=JSON.stringify(local),commits=0;
const read=id=>fields[id],input=(id,value)=>read(id).value=value;
let permitted=false,privatePanel=false;
const window={isSecureContext:true};
const ctx=vm.createContext({
 window,document:{hidden:false,getElementById:id=>id==='modal'?modalEl:read(id)},crypto:{subtle:{}},
 S:local,storageOK:true,inputIssue:false,training:false,deckSession:null,pendingBackup:null,
 $:sel=>sel==='#modal'?modalEl:read(sel.slice(1)),esc:String,
 btn:(action,label)=>'<button data-act="'+action+'">'+label+'</button>',
 modal:(title,body)=>{
  text=title+' '+body;
  for(const field of Object.values(fields))field.isConnected=false;
  fields=Object.fromEntries([...body.matchAll(/id="(pilot-[^"]+)"/g)].map(([,id])=>[id,{value:'',checked:false,isConnected:true}]));
  modalEl.open=true;
 },
 closeModal:()=>{modalEl.open=false;modalEl.dispatchEvent(new Event('close'))},
 GuidaAndroidSync:{endpoint:()=>permitted?'https://synthetic.invalid.workers.dev':'',pause:()=>vm.runInContext('GuidaSyncPilot.pause()',ctx)},
 GuidaAndroid:{pilotScreen:secure=>privatePanel=secure,getProgress:()=>snapshot,replaceProgressForSync:(expected,value)=>{
  if(snapshot!==expected)return false;commits++;snapshot=value;return true;
 }},
 GuidaSyncTransport:{SyncConflict:class extends Error{},makePairing:()=>({channel:'a'.repeat(32),accessKey:'b'.repeat(64)}),
 makeSyncClient:config=>{transportConfig=config;return {pull:async()=>({etag:'"'+ 'c'.repeat(64)+'"',study:downloaded}),push:async study=>{pushed=study;return {etag:'"'+ 'd'.repeat(64)+'"'}},remove:async()=>{}}}},
 GuidaCoach:{seal(){},open(){}},restore:raw=>structuredClone(raw),
 confirm:()=>true,newRound(){},go(){},toast(){},Error
});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../ui/sync-pilot.js'),'utf8'),ctx);
const pilot=vm.runInContext('GuidaSyncPilot',ctx);
const settled=()=>new Promise(r=>setImmediate(r));
function fillCredentials(){pilot.action('new');input('pilot-invite','e'.repeat(64));}
function password(){input('pilot-pass','synthetic passphrase');}
(async()=>{
 assert.equal(pilot.enabled(),false);pilot.action('open');assert.equal(modalEl.open,false);
 permitted=true;pilot.action('open');assert.equal(privatePanel,true);assert.match(text,/solo su invito/);
 fillCredentials();pilot.action('connect');assert.equal(transportConfig,undefined);assert.equal(read('pilot-key').value,'');
 read('pilot-consent').checked=true;fillCredentials();pilot.action('connect');
 assert.equal(transportConfig.protocol,'chunked-v2');assert.equal(transportConfig.maxBytes,5*1024*1024);
 assert.equal(transportConfig.accessKey,'b'.repeat(64));assert.equal(read('pilot-key'),undefined);
 password();input('pilot-repeat','synthetic passphrase');pilot.action('push');await settled();
 assert.deepEqual(pushed,local);
 password();pilot.action('pull');await settled();assert.match(text,/Review cloud backup/);
 pilot.action('apply');await settled();assert.equal(commits,0);
 password();pilot.action('pull');await settled();assert.match(text,/Review cloud backup/);
 read('pilot-apply-confirm').checked=true;
 snapshot+=' ';pilot.action('apply');await settled();assert.equal(commits,0);
 snapshot=JSON.stringify(local);
 password();pilot.action('pull');await settled();read('pilot-apply-confirm').checked=true;
 pilot.action('apply');await settled();assert.equal(commits,1);assert.deepEqual(vm.runInContext('S',ctx),downloaded);
 assert.equal(privatePanel,false);assert.equal(modalEl.open,false);
 console.log('PASS synthetic Android pilot panel tests: disabled default, explicit consent, v2 pairing, foreground credentials, upload, review, stale storage rejection and compare-and-set restore');
})().catch(err=>{console.error(err);process.exitCode=1});
