// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const db=require('../data/catalog.json'),full=db.rows.some(q=>q.official);
const sample=full?'18331':'80000', fixture=db.rows.find(q=>q.id===sample);
const clip=db.clips.find(c=>c.chapter===fixture.chapter);

const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {once}=require('node:events');
const {Client}=require('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport}=require('@modelcontextprotocol/sdk/client/stdio.js');
const {StreamableHTTPClientTransport}=require('@modelcontextprotocol/sdk/client/streamableHttp.js');
const {createHTTP}=require('../src/server.cjs');
const {cardUri}=require('../src/tools.cjs');
const binary=process.env.GUIDA_TEST_SERVER||path.resolve(__dirname,'../dist/server.cjs');
async function exercise(transport){
 const client=new Client({name:'guida-check',version:'1.0.0'},{capabilities:{}});
 const call=async(name,args={})=>client.callTool({name,arguments:args});
 const ok=async(...args)=>{const r=await call(...args);assert.ok(!r.isError,r.content?.[0]?.text);return r};
 try{
  await client.connect(transport);
  const {tools}=await client.listTools();
  assert.equal(tools.length,14);
  const journey=await ok("licence_journey",{stage:2,stay_evidence:"long"});assert(journey.structuredContent.items.permit);
  const desk=await ok("licence_desk",{subject:"fees"});assert.equal(desk.structuredContent.fees[1].cents,4240);
  const national=await ok("licence_desk",{subject:"directory",province:"TO"});assert.equal(national.structuredContent.directory.choice,"Torino");assert(!national.structuredContent.office);
  const other=await ok("licence_journey",{stage:8,location:"MB"});assert.equal(other.structuredContent.office_lookup.choice,null);
  assert.ok(tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.openWorldHint));
  assert.equal(tools.find(t=>t.name==='get_question')._meta.ui.resourceUri,cardUri);
  const {contents}=await client.readResource({uri:cardUri});
  assert.equal(contents[0].mimeType,'text/html;profile=mcp-app');
  assert.match(contents[0].text,/ui\/initialize/);
  assert.ok(!contents[0].text.includes('18331'));
  assert.equal((await ok('list_topics')).structuredContent.questions,db.rows.length);
  const id={question_id:sample};
  const card=await ok('get_question',id);
  assert.ok(card.structuredContent.it.includes(full?'otto corsie':'parcheggio'));
  assert.equal(card.content[1].mimeType,'image/png');
  assert.doesNotMatch(JSON.stringify(card),/explanation|why_it|"answer"|"key"|"correct"|"video"|"section"/);
  assert.equal(card.structuredContent.en,undefined);
  assert.match((await ok('get_question',{...id,mode:'bilingual'})).structuredContent.en,full?/lanes/:/parking/);
  const check=(await ok('check_answer',{...id,answer:'falso'})).structuredContent;
  assert.equal(check.correct,false);assert.equal(check.answer,'VERO');
  assert.equal(check.video.url,clip.url);
  assert.equal((await ok('get_video_lesson',id)).structuredContent.chapters[0].chapter,clip.chapter);
  assert.equal((await ok('show_illustration',{...id,original:true})).content[1].type,'image');
  assert.ok((await ok('explain_concept',id)).structuredContent.blocks.length);
  const scen=(await ok('driving_scenario',{scenario_id:'junction'})).structuredContent;assert.equal(scen.correct_choice,undefined);
  assert.equal((await ok('driving_scenario',{scenario_id:'junction',choice:1})).structuredContent.correct,true);
  const plan=(await ok('personalised_study_plan',{attempts:[{...id,answer:'VERO'}],count:5})).structuredContent;assert.equal(plan.recommended_question_ids.length,5);
  assert.equal((await ok('review_vocabulary',{query:'corsia'})).structuredContent.terms[0].en,'lane');
  const paper=(await ok('start_mock_exam')).structuredContent;
  const exam=(await ok('get_question',{question_id:paper.question_ids[0],mode:'exam'})).structuredContent;
  assert.equal(exam.topic,undefined);assert.equal(exam.en,undefined);
  assert.equal((await ok('grade_mock_exam',{paper:paper.paper,answers:'-'.repeat(30)})).structuredContent.errors,30);
  assert.equal((await ok('review_session',{attempts:[{...id,answer:'V'}]})).structuredContent.priority.length,0);
  for(const [name,args] of [['check_answer',{...id,answer:'maybe'}],['get_question',{...id,unexpected:'x'}],
   ['get_question',{question_id:'00000'}],['show_illustration',{section_id:'../data'}],['review_session',{attempts:[]}],
   ['get_question',{topic_id:999}],['grade_mock_exam',{paper:'bad',answers:'V'}]]){
   assert.equal((await call(name,args)).isError,true,name+JSON.stringify(args));
  }
 }finally{await client.close()}
}
test('real MCP client against bundled stdio server from a different working directory',async()=>{
 await exercise(new StdioClientTransport({command:process.execPath,args:[binary,'--stdio'],cwd:require('node:os').tmpdir()}))
});
test('real MCP client over stateless Streamable HTTP and origin checks',async()=>{
 assert.throws(()=>createHTTP({origin:'http://example.org'}));
 const server=createHTTP({origin:'https://guida.example.org'});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 try{
  await exercise(new StreamableHTTPClientTransport(new URL(base+'/mcp')));
  const status=async(p,options)=>{const r=await fetch(base+p,options);await r.text();return r.status};
  assert.equal(await status('/health'),200);
  assert.equal(await status('/health',{headers:{origin:'https://evil.invalid'}}),403);
  assert.equal(await status('/health',{headers:{origin:'https://guida.example.org'}}),200);
  assert.equal(await status('/mcp'),405);assert.equal(await status('/data/catalog.json'),404);
  assert.equal(await status('/mcp',{method:'POST',body:'{}'}),415);
  const json=body=>status('/mcp',{method:'POST',body,headers:{'Content-Type':'application/json'}});
  assert.equal(await json('{'),400);assert.equal(await json('x'.repeat(66000)),413);
  const hostStatus=host=>new Promise((resolve,reject)=>require('node:http').get(base+'/health',{headers:{host}},r=>{
   r.resume();resolve(r.statusCode)
  }).on('error',reject));
  assert.equal(await hostStatus('evil.invalid'),403);assert.equal(await hostStatus('guida.example.org'),200)
 }finally{server.closeAllConnections();server.close()}
});
