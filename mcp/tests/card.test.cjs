// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const db=require('../data/catalog.json'),full=db.rows.some(q=>q.official);
const sample=full?'18331':'80000', fixture=db.rows.find(q=>q.id===sample);
const clip=db.clips.find(c=>c.chapter===fixture.chapter);

const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {InMemoryTransport}=require('@modelcontextprotocol/sdk/inMemory.js');
const {makeServer,cardUri}=require('../src/tools.cjs');
function fakeDom(){
 const elements=new Map();
 function get(id){
  if(!elements.has(id))elements.set(id,{textContent:'',hidden:true,removeAttribute(k){delete this[k]},focus(){},classList:{add(){}}});
  return elements.get(id)
 }
 return {get,document:{getElementById:get,querySelectorAll:()=>[],body:get('body')},ResizeObserver:class{observe(){}}}
}
const settled=()=>new Promise(resolve=>setImmediate(resolve));
test('card handshake, translation, grading, timestamp, next and no help during exam',async()=>{
 const client=new Client({name:'guida-card-host',version:'1'},{capabilities:{}});
 const [a,b]=InMemoryTransport.createLinkedPair();const server=makeServer();
 await Promise.all([client.connect(a),server.connect(b)]);
 try{
  const {contents}=await client.readResource({uri:cardUri});
  const script=contents[0].text.split('<script>')[1].split('</script>')[0];
  const dom=fakeDom(),get=dom.get;
  let listen,opened,ready=false;const log=[];
  const message=data=>listen({data:{jsonrpc:'2.0',...data},source:parent});
  const parent={postMessage:async m=>{
   log.push(m.method);
   if(m.method==='ui/notifications/initialized'){ready=true;return}
   if(m.method==='ui/open-link')opened=m.params.url;
   const result=m.method==='tools/call'?await client.callTool(m.params):{};
   message({id:m.id,result});
  }};
  const context={...dom,parent,setTimeout,clearTimeout,window:{addEventListener:(name,f)=>listen=f}};
  vm.runInNewContext(script,context);
  await settled();assert.equal(ready,true);
  async function prompt(args){
   const params=await client.callTool({name:'get_question',arguments:args});
   message({method:'ui/notifications/tool-result',params})
  }
  await prompt({question_id:sample});
  assert.match(get('image').src,/^data:image\/png;base64,/);
  assert.equal(get('english').hidden,true);assert.equal(get('result').hidden,true);
  await get('translation').onclick();
  assert.match(get('english').textContent,full?/eight lanes/:/parking/);
  get('false').onclick();await settled();await settled();
  assert.equal(get('result').hidden,false);assert.equal(get('verdict').className,'miss');
  await get('video').onclick();assert.equal(opened,clip.url);
  await get('next').onclick();assert.notEqual(get('count').textContent,'#'+sample);assert.equal(get('result').hidden,true);
  await prompt({question_id:sample,mode:'exam'});
  assert.equal(get('translation').hidden,true);assert.equal(get('actions').hidden,true);
  assert.equal(get('exam').hidden,false);assert.ok(log.includes('ui/open-link'));
 }finally{await client.close();await server.close()}
});
test('offline five-question preview works without contacting a server',async()=>{
 const doc=fs.readFileSync(path.resolve(__dirname,'../examples/Guida-Practice.html'),'utf8');
 const dom=fakeDom(),get=dom.get;
 vm.runInNewContext(doc.split('<script>')[1].split('</script>')[0],{...dom,window:{scrollTo(){}}});
 for(const mark of ['true','false','false','true','true']){
  get(mark).onclick();await settled();assert.equal(get('verdict').className,'');
  await get('next').onclick()
 }
 assert.match(get('preview').textContent,/1 of 5.+0 correct/)
});
