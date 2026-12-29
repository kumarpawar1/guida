// Run with node tests/licence.cjs. No files outside the source tree or network required.
// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const assert=require('node:assert/strict');
const F=require('../dist/flow.js'),db=require('../dist/data/journey.json');
const clone=v=>JSON.parse(JSON.stringify(v));
const now='2026-07-12',s=F.blank();
assert.equal(F.validate(db,db),db);
assert.equal(db.steps.length,19);
const pair=x=>Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==='string'&&y.length>0);
for(const [i,t] of db.steps.entries()){
 assert(t.id===i+1&&t.after.every(n=>n>0&&n<t.id));
 assert(t.actor&&t.status&&t.legal&&t.category&&t.jurisdiction&&F.valid(t.checked));
 assert(pair(t.title)&&pair(t.when)&&t.instructions.length>1&&t.instructions.every(pair));
 assert(t.documents.every(k=>db.items[k])&&t.sources.length&&t.sources.every(k=>db.sources[k].url.startsWith('https://')));
}
for(const src of Object.values(db.sources))assert.equal(new URL(src.url).protocol,'https:');
assert(!F.eligible(s));
s.p={age:'yes',nation:'other',res:'reg',stay:'long',place:'MI',city:'Milano',lic:'none',gear:'manual',medical:'ordinary'};
assert(F.eligible(s));
const docs=()=>F.plan(db,s)[1].documents;
assert(docs().includes('permit')&&!docs().includes('receipt'));
s.p.stay='renew';assert(docs().includes('receipt')&&docs().includes('previous')&&!docs().includes('permit'));
s.p.stay='';assert(!F.eligible(s));s.p.stay='valid';
s.p.lic='foreign';assert(!F.eligible(s));s.p.confirm='yes';assert(F.eligible(s));
s.p.lic='a';assert.equal(F.plan(db,s).length,16);assert.deepEqual(F.plan(db,s).find(a=>a.id===13).after,[9]);
s.p.age='no';assert(!F.eligible(s));s.p.age='yes';s.p.lic='none';
assert.equal(F.add('2024-01-31',1),'2024-02-29');assert.equal(F.add('2024-02-29',12),'2025-02-28');
assert(!F.valid('2026-02-29'));assert.equal(F.add('2026-12-31',0,1),'2027-01-01');
s.date={filed:'2026-01-31',visit:'2025-12-30',issue:'2026-05-01',license:'2026-06-02'};
assert.equal(F.dates(db,s).medical,'2026-03-30');s.p.medical='cml';assert.equal(F.dates(db,s).medical,'2026-06-30');
assert.equal(F.dates(db,s).slip,'2026-03-02');assert.equal(F.dates(db,s).permit,'2027-05-01');
assert.equal(F.dates(db,s).novice,'2029-06-02');
assert.equal(F.attempts(db,s,'written',now).until,'2026-07-31');
assert(!F.attempts(db,s,'written','2026-08-01').open);
assert(!F.allowed(db,s,'road','2026-05-31',now));
assert(F.allowed(db,s,'road','2026-06-01',now));
assert(!F.allowed(db,s,'road','2027-05-02',now));
s.written.push({date:'2026-02-28',pass:false});assert.equal(F.attempts(db,s,'written',now).count,1);
assert(!F.allowed(db,s,'written','2026-03-27',now));assert(F.allowed(db,s,'written','2026-03-28',now));
s.written.push({date:'2026-03-29',pass:false});assert(!F.attempts(db,s,'written',now).open);
s.road=['2026-06-01','2026-07-01','2026-08-01'].map(date=>({date,pass:false}));assert(!F.attempts(db,s,'road','2026-10-01').open);
s.regime='new';s.clearance=true;s.docs.pink=true;
const m=(module,d,minutes=120)=>({module,date:'2026-05-0'+d,minutes,regime:s.regime});
const privateDrive={date:'2026-05-08',minutes:30,kind:'private'};
assert(!F.logOK(db,s,privateDrive,false,now));assert(!F.logOK(db,s,m(1,1),true,now));assert(!F.logOK(db,s,m(0,1,25),true,now));
s.lessons.push(m(0,1));assert(!F.logOK(db,s,m(1,1,30),true,now));assert(!F.logOK(db,s,m(2,2),true,now));
for(const r of [m(1,2),m(1,3,60),m(2,4),m(3,5,60)]){assert(F.logOK(db,s,r,true,now));s.lessons.push(r)}
assert(F.validTraining(db,s));assert(!F.logOK(db,s,privateDrive,false,now));
s.docs.training=true;assert(F.logOK(db,s,privateDrive,false,now));
assert(!F.logOK(db,s,{...privateDrive,date:'2026-05-02'},false,now));
s.regime='legacy';assert(!F.trained(db,s));assert(F.logOK(db,s,privateDrive,false,now));s.lessons.push(m(0,1),m(1,2),m(2,3));assert(F.validTraining(db,s));
s.done[1]=true;assert(F.readiness(db,s,now)[0].done);s.done[2]=true;assert(!F.readiness(db,s,now)[1].done);
docs().forEach(k=>s.docs[k]=true);assert(F.readiness(db,s,now)[1].done);
s.expiry.id='2025-01-02';assert(!F.readiness(db,s,now)[1].done);
assert.equal(F.money('1,50'),150);assert.equal(F.money('2.221'),null);assert.equal(F.money('-25'),null);
assert.equal(F.costs(db,s).estimate,7440);assert.equal(F.costs(db,s).saving,null);
s.docs.apply=true;s.budget.package='500';s.budget.excluded='0';for(const k of F.variable)s.budget[k]={plan:'10'};
s.budget.photos.paid='12';s.budget.repeat.final=true;
const c=F.costs(db,s);assert.equal(c.estimate,15640);assert.equal(c.actual,5440);assert.equal(c.left,10200);assert.equal(c.saving,34360);
for(const change of [r=>r.fees[0].cents=-50,r=>r.sources.mit.url='https://invalid.invalid',r=>r.limits.wait=0,r=>r.steps[2].after=[],r=>r.steps[2].actor='other',r=>r.regimes.new.hours=[1],r=>r.steps.pop(),r=>r.limits.theory=365,r=>r.fees[0].cents=1,r=>r.fees[0].code='EVIL',r=>r.verified='2099-01-01',r=>r.reviewAfter='2099-01-01',r=>r.steps[0].instructions[0][0]='Unreviewed instructions',r=>r.sources.mit.url='https://www.mit.gov.it/unreviewed']){
 const x=clone(db);change(x);assert.throws(()=>F.validate(db,x))
}
assert.equal(F.validate(db,JSON.parse(JSON.stringify(db))),db);
const manipulated=clone(db);manipulated.fees[0].cents=1;
const recovered=F.restoreJourney(db,{schema:1,s:{p:{place:'MI',city:'Synthetic'},date:{filed:'2026-07-12'}},custom:manipulated});
assert.equal(recovered.rulesReview,true);assert.equal(recovered.s.p.city,'Synthetic');assert.equal(recovered.s.date.filed,'2026-07-12');
assert.equal(F.restoreJourney(db,{schema:1,s:{},custom:clone(db)}).rulesReview,false);
const fee=db.fees[0].id,oldSaved={schema:1,s:{docs:{[fee]:true},budget:{[fee]:{paid:'0.01',final:true}}},custom:manipulated};
const migrated=F.restoreJourney(db,oldSaved);
assert.equal(migrated.s.docs[fee],false);assert.equal(migrated.s.budget[fee].paid,'0.01');assert.equal(migrated.s.budget[fee].final,false);assert.equal(oldSaved.s.docs[fee],true);
assert.equal(F.costs(db,migrated.s).lines.find(x=>x.k===fee).left,db.fees[0].cents-1);
assert.equal(F.restoreJourney(db,{schema:1,s:{},rulesReview:true}).rulesReview,true);
console.log('PASS bilingual records, profiles, expired documents, fees, dates, resits, both programmes, private practice and imports');

