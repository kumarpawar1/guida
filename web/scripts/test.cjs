/* SPDX-License-Identifier: AGPL-3.0-or-later. Run from repository root with node scripts/test.cjs. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const load=f=>JSON.parse(read('data/'+f+'.json'));
const sandbox={load,assert,console,atob,btoa,window:{},document:{querySelector(){return {}},addEventListener(){}},setTimeout,clearTimeout};
const js=Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>read(m[1]).replace(/\nlaunch\(\);\s*$/,'')).join('\n');
const tests=`
setup({bank:load('bank'),words:load('words'),study:load('study'),figures:load('figures'),videos:load('videos')});S=fresh();newRound();
assert.equal(all.length,load('edition').officialQuestions+load('edition').additionalPractice);assert.equal(topics.length,25);assert.equal(words.length,6214);
assert.equal(S.round.ids[0],'18924');assert.equal(tokens(bank['18924']).length,4);
assert.equal(contrast(bank['18924']),'18935');assert.ok(matchesFor(tokens(bank['18924'])[1].id).includes('18924'));
assert.equal(DRIVE_CARDS.length,105);
for(const n of all){const q=bank[n];assert(q.it&&q.en&&q.why&&q.perche);assert(!q.img||figures[q.img]);assert(lessons[q.t][sectionFor(q)]);tokens(q)}
assert(practice().includes('class="art '));S.mode=2;assert(!practice().includes('The sign shown'));S.mode=0;
reply(false);reply(true);assert.equal(book('18924').seen,1);assert.equal(subset('errors').length,1);assert(practice().includes('Incorrect'));
let t=book('18924').last;assert.equal(book('18924').due-t,600000);
record('18924',true,true,t);assert.ok(book('18924').due-t>0&&book('18924').due-t<=DAY);assert.equal(subset('errors').length,1);
record('18924',false,false,t);assert.equal(subset('gaps').length,1);
record('18924',true,false,t);record('18924',true,false,t);
assert.equal(subset('gaps').length,0);assert.equal(subset('errors').length,0);
const reload=()=>restore(JSON.parse(JSON.stringify(S)));S=reload();assert.equal(S.days[day()],5);
for(let tabNo=0;tabNo<4;tabNo++){tab=tabNo;assert(learn().length>150);vtab=tabNo;assert(vocab().length>150)}
for(let i=0;i<lessons.length;i++){topicId=i;for(section=0;section<lessons[i].length;section++)assert(lesson().length>200)}
for(const [i,t] of DRIVE_TOPICS.entries()){driving=i;shown=true;for(driveIndex=0;driveIndex<t.cards.length;driveIndex++)assert(drive().length>200)}
assert(progress().length>200);assert(exam().length>200);S=fresh();newRound();
for(let j=0;j<20;j++){
 beginExam();let ids=S.exam.ids;
 assert.equal(new Set(ids).size,30);assert(ids.every(n=>bank[n].official));assert.equal(new Set(ids.map(n=>bank[n].t)).size,25);
 assert.equal(new Set(ids.map(n=>bank[n].it)).size,30);
 assert(!ids.some(n=>S.history.some(h=>h.ids.includes(n))));assert.equal(S.exam.end-S.exam.start,1200000);
 for(let n of ids.slice(j===0?3:4))S.exam.answers[n]=bank[n].a;
 assert.equal(wrong(S.exam).length,j===0?3:4);assert(exam().includes('Domanda'));
 S=reload();finishExam();if(j===0)assert.equal(S.days[day()],27);examReport=0;assert(exam().includes(j===0?'Passed':'Keep practicing'));S=reload();
}
assert.throws(()=>restore({version:1,scores:{},days:{},mode:9}));
const legacy=restore({data:{progress:{L1:{1:{st:{'18924':{seen:4,correct:1}}}}}}});
assert.equal(restore({version:3,progress:{L1:{1:{st:{'18924':{seen:4,correct:1}}}}}}).scores['18924'].seen,4);
assert.equal(legacy.scores['18924'].correct,1);assert(!legacy.scores['99999']);
console.log('PASS',all.length,'questions,',words.length,'entries,',lessons.flat().length,'sections,',DRIVE_CARDS.length,'driving prompts, 20 exams, scheduling and restore.');
`;
vm.runInNewContext(js+tests,sandbox,{filename:'Guida.js'});
