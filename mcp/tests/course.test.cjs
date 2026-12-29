// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path');
const e=require('../src/engine.cjs'),d=require('../data/catalog.json');
const {execFileSync}=require('node:child_process');
const groups=require('../../web/dist/data/bank.json');
const edition=require('../../web/dist/data/edition.json');
const full=edition.officialBank;
const bank=Object.fromEntries(groups.flatMap(g=>g.statements.map(s=>[s.number,{...s,topic:g.topic,figure:g.image}])));
const keys=Object.keys(require('../../web/dist/data/study.json').reviews);
const figures=require('../notices/Figure-map.json');
const index=new Map(d.rows.map(q=>[q.id,q]));
test('all prompts, keys, translations, section and chapter IDs match the course',()=>{
 const ids=new Set(d.sections.map(s=>s.section)),videos=new Set(d.clips.map(c=>c.chapter));
 assert.equal(index.size,edition.officialQuestions+edition.additionalPractice);
 assert.equal(d.rows.filter(q=>q.official&&q.exam_figure).length,3919);
 assert.equal(ids.size,283);
 assert.equal(videos.size,265);
 assert.equal(e.video({}).chapters.length,31);
 assert.equal(e.topicList().topics.length,25);
 assert.equal(e.topicList().terms,6214);
 for(const q of d.rows){
  const original=bank[q.id],input={question_id:q.id},ask=e.choose({...input,mode:'bilingual'});
  assert.equal(ask.it,original.italian_text);assert.equal(ask.en,original.english_translation);
  assert.deepEqual(Object.keys(ask).sort(),['choices','en','figure_id','it','mode','question_id','topic']);
  const graded=e.grade({...input,answer:original.answer==='VERO'?'v':'f'});
  assert.equal(graded.correct,true);
  assert.equal(e.grade({...input,answer:original.answer==='VERO'?'falso':'vero'}).correct,false);
  assert.ok(graded.explanation_it&&graded.explanation_en);
  assert.doesNotMatch(graded.explanation_en+graded.explanation_it,/notes:domandeb_images/);
  assert.ok(ids.has(graded.related_section.section_id));assert.ok(videos.has(graded.video.chapter));
  assert.deepEqual(e.video(input).chapters[0],graded.video);
  assert.equal(ask.topic.topic_id,keys.indexOf(original.topic)+1);
  assert.equal(figures[ask.figure_id]||null,original.figure||null);
  assert.equal(graded.answer,original.answer);
  assert.equal(q.why_it,original.explanation_it);assert.equal(q.why_en,original.explanation);
 }
 for(const v of d.clips){
  const url=new URL(v.url);assert.equal(url.origin,'https://www.youtube.com');
  assert.match(url.searchParams.get('v'),/^[a-zA-Z0-9_-]{11}$/);
  assert.equal(parseInt(url.searchParams.get('t')||0,10),v.seconds);
 }
});
test('all referenced figures and 283 lesson diagrams are readable PNGs',()=>{
 const ids=new Set(d.rows.flatMap(q=>[q.figure,q.exam_figure]).filter(Boolean));
 for(const s of d.sections){
  const item=e.lesson({section_id:s.section});assert.ok(item.video&&item.blocks.length&&item.labels.length);ids.add(s.figure)
 }
 for(const id of ids)for(const original of [false,true]){
  const buf=Buffer.from(e.image(id,original).data,'base64');
  assert.equal(buf.subarray(1,4).toString(),'PNG');assert.ok(buf.readUInt32BE(16)>=10&&buf.readUInt32BE(20)>=10)
 }
 assert.throws(()=>e.image('../data/catalog'),RangeError)
});
test('25 topics, no duplicate questions, blank answers and Guida pass boundary',()=>{
 for(let j=0;j<20;j++){
  const m=e.mock(),ids=m.question_ids;
  assert.equal(m.seconds,1200);assert.equal(m.max_errors,3);assert.equal(ids.length,30);
  assert.equal(new Set(ids.map(id=>index.get(id).it)).size,30);
  assert.ok(ids.every(id=>index.get(id).official));
  assert.equal(new Set(ids.map(id=>index.get(id).topic)).size,25);
  const keys=ids.map(id=>index.get(id).key[0]).join('');
  for(const n of [0,3,4,30]){
   const marks='-'.repeat(n)+keys.slice(n);
   const report=e.gradeExam({paper:m.paper,answers:marks});
   assert.equal(report.correct,30-n);assert.equal(report.passed,n<=3);
   assert.equal(report.review.length,n)
  }
  assert.throws(()=>e.gradeExam({paper:m.paper,answers:'V'.repeat(29)}),RangeError)
 }
});
test('search, lesson bookmarks, retry planning and miss handling',()=>{
 assert.equal(e.video({query:'corsie'}).chapters[0].seconds,453);
 assert.equal(e.video({chapter_id:'1.3'}).chapters[0].chapter,'1.3');
 assert.equal(e.vocab({query:'lane'}).terms[0].it,'corsia');
 assert.match(e.lesson({section_id:'16.3'}).en,/lanes/);
 assert.equal(e.review({attempts:[{question_id:(full?'18331':'80000'),answer:'falso'}]}).priority[0].retry,(full?'18331':'80000'));
 assert.throws(()=>e.lesson({query:'zx24333lane'}),RangeError);
 assert.throws(()=>e.video({lesson:1,query:'lane'}),RangeError);
 assert.throws(()=>e.choose({question_id:(full?'18331':'80000'),query:'corsia'}),RangeError);
 assert.throws(()=>e.choose({mode:'exam'}),RangeError);
 assert.equal(e.choose({chapter_id:full?'1.3':d.rows[0].chapter,illustrated_only:true}).figure_id.startsWith('F'),true);
 const q=d.rows.find(q=>!q.figure);
 assert.ok(e.illustration({question_id:q.id}).kind.includes('Related'))
});
