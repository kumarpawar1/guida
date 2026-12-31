// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const bank=Object.fromEntries(Array.from({length:31},(_,i)=>[String(i+1),{official:i!==30,a:true}]));
const ctx=vm.createContext({bank,EXAM_SECONDS:1200,fresh:()=>({scores:{},days:{},stars:{},deck:{},lex:{},skills:{},drive:{},read:{},history:[],exam:null}),GuidaCoach:require('../shared/static/coach-core.js'),GuidaScenarios:[],skillKeys:[],DRIVE_CARDS:[],restoreVideos:()=>({}),restoreCourse:()=>null,memoryOK:()=>null});
vm.runInContext(fs.readFileSync(require.resolve('../shared/static/backup.js'),'utf8'),ctx);
const raw={version:1,scores:{},days:{'2026-01-01':3},mode:0,history:[]};
const ids=Object.keys(bank).slice(0,30),now=Date.now();
const active={ids,i:0,answers:{},start:now-1000};
function load(x){return ctx.restore({...raw,...x})}
assert.equal(load({exam:active}).exam.end,active.start+1200000);
const paused={...active,i:1,flags:{[ids[0]]:true},answers:{[ids[0]]:true}};
const resumed=load({exam:paused}).exam;
assert.deepEqual(JSON.parse(JSON.stringify(resumed)),{ids,i:1,flags:paused.flags,answers:paused.answers,start:paused.start,end:paused.start+1200000});
for(const exam of [{...active,start:now+86400000},{...active,ids:[...ids.slice(0,29),'31']},{...active,finished:now}]){
 const s=load({exam});assert.equal(s.exam,null);assert.equal(s.days['2026-01-01'],3);assert.equal(s.restoreNotice,true)
}
const complete={...active,finished:now};
const legacy={...complete,ids:[...ids.slice(0,29),'31']};
const s=load({history:[complete,legacy,{...complete,start:now-3600000},{...complete,finished:now+86400000},active]});
assert.equal(s.history.length,2);assert.equal(s.history[1].ids.at(-1),'31');assert.equal(s.restoreNotice,true);
console.log('PASS official-only bounded restored mocks, preserved legacy practice and study history');
