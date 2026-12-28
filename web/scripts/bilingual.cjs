/* SPDX-License-Identifier: AGPL-3.0-or-later. Exercise the exact program shipped in the app. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const load=f=>JSON.parse(read('data/'+f+'.json'));
const stub={open:false,close(){this.open=false},showModal(){this.open=true},classList:{add(){},remove(){},toggle(){}}};
const sandbox={load,assert,console,window:{scrollTo(){}},GuidaAndroid:{saveProgress(){return true},silence(){},screen(){}},document:{documentElement:stub,querySelector(){return stub},addEventListener(){}},localStorage:{setItem(){}},setTimeout(){},clearTimeout(){}};
const js=Array.from(read('index.html').matchAll(/<script src="([^"]+)"/g),m=>read(m[1]).replace(/\nlaunch\(\);\s*$/,'')).join('\n');
function trainingTests(){
 setup({bank:load('bank'),words:load('words'),study:load('study'),figures:load('figures'),videos:load('videos')});
 const copy=s=>JSON.parse(JSON.stringify(s)),restoreAll=()=>restore(copy(S));
 const q='18924',now=Date.now();
 S=fresh();newRound();assert.equal(S.mode,3);
 assert.equal(support(q),0);assert(practice().includes('Read both languages'));
 render();act('guideMode:3');reply(true);
 assert(S.round.answers[q].helped);assert.equal(book(q).solo,0);
 S.mode=3;assert.equal(support(q),1);assert(book(q).due<=now+DAY+2000);
 S.mode=3;newRound('custom',[q]);assert(practice().includes('Show English'));
 reply(true);assert.equal(book(q).solo,1);assert.equal(support(q),2);
 newRound('custom',[q]);assert(!practice().includes('Show English'));act('extraHelp');act('reveal');reply(true);
 assert.equal(book(q).solo,1);assert.equal(book(q).soloRun,0);
 newRound('custom',[q]);act('unsure');S=restoreAll();reply(true);assert.equal(book(q).solo,1);
 assert.equal(book(q).due-book(q).last,TEN_MIN);assert(book(q).weak);
 act('cause:it');S=restoreAll();assert.equal(subset('wording').length,1);assert(guideQueue().length>0);
 assert.equal(support(q),0);record(q,true,true);assert.equal(support(q),1);
 record(q,true,false);assert.equal(support(q),2);assert.equal(stats(all).mastered,0);
 record(q,true,false);assert.equal(stats(all).mastered,1);assert.equal(subset('wording').length,0);
 S=restoreAll();assert.equal(book(q).mem[6],7);
 S.mode=2;newRound('custom',[q]);reply(false);act('cause:rule');
 assert.equal(subset('rule').length,1);assert.equal(subset('gaps').length,1);
 let old={version:1,mode:0,goal:30,scores:{[q]:{seen:4,correct:3,run:2,solo:1,won:1,weak:false,due:123456}},days:{'2026-03-05':4},stars:{[q]:true},deck:{42:{run:1,due:4321}},round:{ids:[q],i:0,answers:{},helped:true}};
 S=restore(copy(old));assert.equal(S.mode,0);assert.equal(book(q).due,123456);assert.equal(book(q).soloRun,0);
 assert(S.stars[q]&&S.round.helped);assert.equal(S.deck[42].due,4321);assert.equal(S.days['2026-03-05'],4);
 record(q,true,false);S=restoreAll();assert.equal(book(q).seen,5);assert.equal(book(q).mem[6],1);
 let broken=copy(S);broken.scores[q].mem[1]=null;assert.throws(()=>restore(broken));
 assert.equal(pairedIds.length,50);assert.equal(new Set(pairedIds).size,50);
 let contexts=0;
 for(const id of pairedIds){
  assert.equal(pairInfo.get(pairInfo.get(id).other).other,id);
  assert(examplesOf(id).length>0);
  for(const entry of examplesOf(id)){
   const statement=bank[entry.n];assert(statement.a);
   assert.equal(normal(statement.it.slice(entry.from,entry.end)),normal(words[id].term));
   assert(sentenceHTML(entry,false).includes('missing words'));contexts++;
  }
  for(const task of ['gap','meaning'])for(let seed=0;seed<25;seed++){
   const choices=optionsFor({id,task,seed});
   assert.equal(new Set(choices).size,3);
   assert(choices.includes(id)&&choices.includes(pairInfo.get(id).other));
  }
 }
 assert.notEqual(cleanAnswer('puo'),cleanAnswer('può'));assert.equal(cleanAnswer(' PuÒ. '),cleanAnswer('puo\u0300'));
 assert.equal(cleanAnswer('L’auto'),cleanAnswer("l'auto"));
 const w=lookup.get('può'),v=lookup.get('deve');
 S=fresh();newRound();page=0;startDrill([w,v],'type','Write');assert.equal(page,2);assert(S.round.helped);
 assert(vocab().includes('production'));act('drillHint');S.course.draft='può';act('drillPause');S=restoreAll();
 assert.equal(page,0);act('resumeDrill');assert.equal(S.course.draft,'può');
 scoreDrill('write','Può');assert.equal(S.lex[w].hits,0);assert.equal(S.skills.type.tries,1);assert.equal(S.skills.type.hits,0);assert.equal(nextTask(w,'listen'),'gap');assert(S.lex[w].due<Date.now()+DAY+1);
 scoreDrill('write','wrong');assert.equal(S.lex[w].tries,1);
 act('drillNext');scoreDrill('write','può');assert.equal(S.course.cards.length,3);assert.equal(S.lex[v].hits,0);
 assert.equal(S.lex[v].due-S.lex[v].mem[3],TEN_MIN);
 act('drillNext');assert(courseCard().repeat);scoreDrill('write','deve');S=restoreAll();
 assert.equal(S.lex[v].tries,1);assert.equal(S.lex[v].hits,0);assert.equal(S.skills.type.tries,2);act('drillNext');assert(drillScreen().includes('Drill complete'));
 assert.equal(Object.keys(S.scores).length,0);act('drillEnd');
 assert.equal(new Set(optionsFor({id:lookup.get('il segnale raffigurato'),task:'gap',seed:105})).size,3);assert(!S.course);
 act('nav:2');startDrill([w],'listen');assert(vocab().includes('Play Italian'));act('audioText');
 assert.equal(courseCard().task,'type');scoreDrill('write','puo');assert(vocab().includes('Check the accent'));
 broken=copy(S);broken.course.cards[0].id=81231;assert.throws(()=>restore(broken));
 broken=copy(S);broken.course.results[0].picked=-1;assert.throws(()=>restore(broken));
 act('drillEnd');act('drillHub');act('dmode:gap');act('drill:1');
 assert.equal(courseCard().task,'gap');assert(vocab().includes('missing words'));assert(!vocab().includes('In context'));
 act('pick:'+courseCard().id);assert(vocab().includes('Watch the difference'));assert(vocab().includes('In context'));
 S=restoreAll();assert.equal(S.course.at,0);assert.equal(S.skills.gap.hits,1);assert.equal(nextTask(courseCard().id,'meaning'),'type');act('drillEnd');
 for(let i=0;i<5;i++){
  const [pool,label]=mixedSet(String(i));assert.equal(new Set(pool).size,10);
  startDrill(pool,'mixed',label);const scheduled=new Set();
  while(courseCard()){
   let card=courseCard();assert(drillScreen().length>100);
   if(!card.repeat)scheduled.add(card.id);
   act('drillSkip');act('drillNext');S=restoreAll()
  }
  assert.equal(scheduled.size,5);assert.equal(S.course.results.length,10);act('drillEnd')
 }
 const previous=S.lex[w].tries;S.deck[w]={run:0,due:0};rateWord(w,true,false,now,true);
 assert.equal(S.lex[w].tries,previous);assert.equal(S.deck[w].due,S.lex[w].due);
 let solo={},aided={},miss={};schedule(solo,3,now);schedule(aided,2,now);schedule(miss,1,now);
 assert(solo.due>aided.due&&aided.due>miss.due);assert.equal(miss.due,now+TEN_MIN);
 for(let i=0;i<180;i++){const t=solo.due;schedule(solo,[1,3,2,3,3,3][i%6],t);assert(solo.due-t<=120*DAY&&solo.due>t);memoryOK(solo.mem)}
 S=fresh();newRound();beginExam();page=3;const initial=exam();
 act('drillHub');act('unsure');act('guideMode:1');assert.equal(S.mode,3);
 assert(!S.round.unsure&&!S.course);assert(!/guideMode|data-act="hint:|data-act="reveal"|Practice these words|class="line english"/.test(initial));
 console.log('PASS guided fading, 25 pairs, '+contexts+' verified term occurrences, writing, listening fallback, retry limits, 5 sets, migration, adaptive scheduling, exam isolation.');
}
vm.runInNewContext(js+'\n('+trainingTests.toString()+')();',sandbox,{filename:'Guida.js'});
