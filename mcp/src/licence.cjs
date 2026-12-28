// Read-only extension for the Guida MCP server. SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const F=require('./flow.js'),db=require('../data/journey.json');
const {z}=require('zod');
const note='Bilingual pairs are [English, Italian]. Milan pilot. Verify with UMC before action. No access to personal records or official systems. No submissions or certifications. For the training transition check the implementing measure and the permit date with UMC.';
const base={version:db.version,last_review:db.verified,scope:note};
const refs=keys=>Object.fromEntries([...new Set(keys)].filter(k=>db.sources[k]).map(k=>[k,db.sources[k]]));
module.exports=function register(tool){
 tool('licence_journey','Plan the licence journey','Get the Italian category B private candidate plan, steps and official links. Use only non-identifying categories supplied by the learner. Omit theory only when the office has confirmed an exemption. Do not send names, permits, documents or credentials.',{
  stage:z.number().int().min(1).max(19).optional(),
  location:z.enum(['MI','other']).optional(),licence:z.enum(['none','am','a','eu','foreign','other']).optional(),
  stay_evidence:z.enum(['valid','long','renew','first','not_applicable']).optional(),
  confirmed_theory_exemption:z.boolean().optional(),support_info:z.boolean().optional()
 },input=>{
  const s=F.blank();
  s.p={place:input.location||'MI',lic:input.licence||'none',nation:input.stay_evidence&&input.stay_evidence!=='not_applicable'?'other':'',
   stay:input.stay_evidence,confirm:input.confirmed_theory_exemption&&input.licence==='a'?'yes':'',support:input.support_info?'yes':'no'};
  const list=F.plan(db,s),step=list.find(a=>a.id===input.stage);
  const assumptions='Default is first licence, Milan. Add stay evidence or exam support explicitly when applicable. Check recognition or exchange for existing foreign licences. Confirm local procedures outside Milan.';
  if(!input.stage)return {...base,assumptions,conversion_check:F.foreign(s),steps:list.map(({id,title,actor,after,optional,when})=>({id,title,actor,after,optional,when})),sources:refs(['mit','foreign','res','stay','process','directory'])};
  if(!step)return {...base,assumptions,omitted:'Theory exemption selected. Check office confirmation.',sources:refs(['mit','process'])};
  const items=Object.fromEntries(step.documents.map(k=>[k,db.items[k]]));
  return {...base,assumptions,step,items,public_fees:db.fees.filter(f=>step.fees.includes(f.id)),cost_note:'Other fee identifiers require individual quotes. Never invent a price.',limits:db.limits,
   ...(step.id===14||step.id===15?{conditional_programmes:db.regimes}:{}),
   sources:refs([...step.sources,...Object.values(items).map(x=>x.src),'directory'])}
 });
 tool('licence_desk','Milan office and charges','Look up bilingual procedures, published tariffs, form links and Milan desk details. Use these to explain or draft text. Never claim to submit, authenticate or make appointments.',{subject:z.enum(['milan','fees','forms','medical','driving'])},({subject})=>{
  const groups={milan:[8,9,11,13,17],fees:[4,7,17],forms:[2,6],medical:[3,4,5],driving:[14,15,16,19]};
  const steps=groups[subject].map(i=>db.steps[i-1]);
  return {...base,steps,office:db.offices.MI,fees:db.fees,fee_note:'Two separate N019 charges. Local or professional costs are additional. Recheck on PagoPA.',sources:refs([...steps.flatMap(x=>x.sources),'pay','payhelp','addressMI','contact','audio','dsa','docs'])}
 })
};
