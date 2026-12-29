// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const {z}=require('zod'),C=require('./coach-core.js'),scenes=require('./scenarios.js'),db=require('../data/catalog.json');
const rows=db.rows.map(q=>({id:q.id,official:q.official,topic:q.topic,answer:q.key==='VERO',it:q.it,concept:q.concept}));
const index=new Map(rows.map(q=>[q.id,q]));
module.exports=function(tool){
 tool('personalised_study_plan','Plan targeted study / Piano di studio','Use only explicitly supplied learning attempts. The result is a study recommendation, not an exam-pass prediction. Does not read device progress or store personal data.',{
  attempts:z.array(z.strictObject({question_id:z.string().regex(/^\d{5}$/),answer:z.enum(['VERO','FALSO']),helped:z.boolean().optional(),guessed:z.boolean().optional(),cause:z.enum(C.causes).optional()})).max(150),
  count:z.number().int().min(1).max(30).optional()
 },({attempts,count=10})=>{
  const scores=Object.create(null),now=Date.now();
  for(const a of attempts){const q=index.get(a.question_id);if(!q)throw Error('Unknown question ID');if(!q.official)continue;
   const p=scores[q.id]||{seen:0,solo:0,won:0,soloRun:0,helpCount:0,guessCount:0,due:now};
   const ok=q.answer===(a.answer==='VERO');p.seen++;p.helpCount+=+!!a.helped;p.guessCount+=+!!a.guessed;
   if(!a.helped&&!a.guessed){p.solo++;p.won+=+ok}
   p.soloRun=ok&&!a.helped&&!a.guessed?p.soloRun+1:0;p.weak=!ok||!!a.guessed;p.cause=p.weak?a.cause||'guess':'';
   scores[q.id]=p;
  }
  const plan=C.plan(rows,scores,[],count,now),report=C.assess(rows,scores,[],now);
  return {evidence_scope:'Attempts supplied in this call only; no device history. No prediction of exam success.',official_attempts:report.total,topic_evidence:report.topics,recommended_question_ids:plan};
 });
 tool('driving_scenario','Illustrated driving decision / Scenario di guida','List simplified practice scenarios, retrieve one without an answer, or grade a learner-selected option after they answer. These exercises are not official questions or certified driving lessons.',{
  scenario_id:z.enum(scenes.map(x=>x.id)).optional(),choice:z.number().int().min(0).max(2).optional()
 },({scenario_id,choice})=>{
  if(!scenario_id){if(choice!==undefined)throw Error('Choose a scenario first');return {scenarios:scenes.map(({id,title})=>({id,title}))}}
  const q=scenes.find(q=>q.id===scenario_id),base={id:q.id,title:q.title,prompt:q.prompt,options:q.options,reference_question:q.ref,schematic:{layout:q.scene,vehicles:q.cars,sign:q.mark||null}};
  return choice===undefined?base:{...base,correct:choice===q.answer,correct_choice:q.answer,explanation:q.why};
 });
};
