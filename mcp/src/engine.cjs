// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const {rows,sections,clips,dict,list,exam,originals}=JSON.parse(fs.readFileSync(path.join(root,'data','catalog.json'),'utf8'));
const index=(items,key)=>new Map(items.map(item=>[item[key],item]));
const questions=index(rows,'id'), bySection=index(sections,'section'),byChapter=index(clips,'chapter');
const topics=index(list,'topic'),groups=new Map(list.map(t=>[t.topic,rows.filter(q=>q.topic===t.topic)]));
const strip=x=>String(x??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const tokens=x=>strip(x).split(' ').filter(Boolean);
// Strip app-local note links but preserve the visible terms in plain-text feedback.
const plain=s=>s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\*\*?([^*\n]+)\*\*?/g,'$1');
const normAnswer=a=>({v:'VERO',vero:'VERO',true:'VERO',f:'FALSO',falso:'FALSO',false:'FALSO'})[String(a).trim().toLowerCase()];
const fail=message=>{throw new RangeError(message)};
const get=(map,id,kind)=>map.get(id)||fail('Unknown '+kind+' '+id+'. Choose an ID returned by Guida.');
const question=id=>get(questions,String(id),'question');
const header=t=>({topic_id:t.topic,it:t.it,en:t.en});
const mini=s=>({section_id:s.section,it:s.it,en:s.en});
const glossary=dict.map(w=>[w,strip(w.it),strip(w.en)]);
const title=t=>t.it+' '+t.en;
const lessonText=sections.map(s=>[s,strip(title(s)),strip(s.blocks.map(title).join(' ')),strip(s.labels.map(title).join(' '))]);
const videos=clips.map(c=>[c,strip(title(c)),strip(c.title_it+' '+c.title_en)]);
const promptText=new Map(rows.map(q=>[q.id,strip(title(q))]));
const matches=(str,parts)=>parts.every(x=>str.includes(x));
function search(records,query){
 const key=strip(query),parts=tokens(query);
 if(!key)fail('Use one or more Italian or English words.');
 return records.map(([value,...fields])=>{
  if(!matches(fields.join(' '),parts))return [value,0];
  const scores=fields.map((f,i)=>{
   let score=f===key?140:f.startsWith(key+' ')?100:(' '+f+' ').includes(' '+key+' ')?90:
      f.includes(key)?72:matches(f,parts)?60:0;
   return score-(i*12);
  });
  return [value,Math.max(1,...scores)];
 }).filter(pair=>pair[1]>0).sort((a,b)=>b[1]-a[1]).map(pair=>pair[0])
}
function topicList({topic_id}={}){
 if(!topic_id)return {course:'Guida Community 4.2 · Official A/B bank',official_questions:rows.filter(q=>q.official).length,practice_only:rows.filter(q=>!q.official).length,questions:rows.length,sections:sections.length,terms:dict.length,
  videos:new Set(clips.map(c=>c.lesson)).size,chapters:clips.length,topics:list.map(t=>({...header(t),questions:t.questions,sections:t.sections}))};
 const t=get(topics,topic_id,'topic');
 return {topic:header(t),sections:sections.filter(s=>s.topic===topic_id).map(mini)}
}
function choose({question_id,query,topic_id,chapter_id,exclude_ids=[],illustrated_only=false,mode='italian_first'}={}){
 if(question_id!==undefined && (query||topic_id||chapter_id||illustrated_only))fail('Use question_id by itself or select by filters.');
 if(mode==='exam' && question_id===undefined)fail('Supply a question_id from the exam paper.');
 if(chapter_id)get(byChapter,chapter_id,'chapter');
 const terms=query?tokens(query):[];
 if(query&&!terms.length)fail('Use Italian or English words.');
 let q=question_id===undefined?null:question(question_id);
 if(!q){
  const skip=new Set(exclude_ids.map(String));
  const options=(topic_id?groups.get(topic_id):rows).filter(item=>!skip.has(item.id)&&
   (!chapter_id||item.chapter===chapter_id)&&(!illustrated_only||item.figure)&&matches(promptText.get(item.id),terms));
  if(!options.length)fail('No unused question matched. Try a shorter search, clear one filter or restart this set.');
  q=options[Math.floor(Math.random()*options.length)];
 }
 if(mode==='exam'&&!q.official)fail('This is a practice-only exercise. Use an official exam ID.');
 const output={question_id:q.id,mode,it:q.it,figure_id:mode==='exam'?q.exam_figure:q.figure,choices:['VERO','FALSO']};
 if(mode!=='exam')output.topic=header(topics.get(q.topic));
 if(mode==='bilingual')output.en=q.en;
 return output
}
function grade({question_id,answer}){
 const row=question(question_id),pick=normAnswer(answer);
 if(!['VERO','FALSO'].includes(pick))fail('Answer VERO or FALSO.');
 return {question_id:row.id,submitted:pick,correct:row.key===pick,answer:row.key,
  it:row.it,en:row.en,explanation_it:plain(row.why_it),explanation_en:plain(row.why_en),
  related_section:mini(bySection.get(row.section)),video:byChapter.get(row.chapter)}
}
function video({question_id,chapter_id,lesson,query,limit=5}){
 if([question_id,chapter_id,lesson,query].filter(x=>x!=null).length>1)fail('Select one of question_id, chapter_id, lesson or query.');
 let items=question_id?[byChapter.get(question(question_id).chapter)]:chapter_id?[get(byChapter,chapter_id,'chapter')]:
  lesson?clips.filter(c=>c.lesson===lesson):query?search(videos,query).slice(0,limit):clips.filter(c=>c.chapter.endsWith('.1'));
 if(!items.length)fail('No matching chapter. Try one keyword in Italian or English.');
 return {chapters:items}
}
function vocab({query,limit=6}){
 const terms=search(glossary,query).slice(0,limit);
 if(!terms.length)fail('No matching term. Try the base Italian word or an English meaning.');
 return {terms}
}
function lesson({section_id,query,question_id}){
 if([section_id,query,question_id].filter(x=>x!=null).length!==1)fail('Select a section_id, a question_id or a search query.');
 const hits=query?search(lessonText,query):[get(bySection,section_id||question(question_id).section,'section')];
 if(!hits.length)fail('No matching section. Use list_topics or a shorter keyword.');
 const s=hits[0];
 return {...mini(s),topic:header(topics.get(s.topic)),blocks:s.blocks,
  figure_id:s.figure,labels:s.labels,video:byChapter.get(s.chapter),other_matches:hits.slice(1,5).map(mini)}
}
function illustration({question_id,section_id,original=false}){
 if(Boolean(question_id)===Boolean(section_id))fail('Select a question_id or a section_id.');
 const q=question_id?question(question_id):null;
 if(q?.figure)return {question_id:q.id,figure_id:original&&q.official?q.exam_figure:q.figure,kind:original&&q.official?'Original exam figure':'Study figure'};
 const s=get(bySection,section_id||q.section,'section');
 return {figure_id:s.figure,kind:q?'Related study diagram. This question has no exam figure.':'Study diagram',
  ...mini(s),labels:s.labels}
}
const approvedFigures=new Set([...rows.flatMap(q=>[q.figure,q.exam_figure]).filter(Boolean),...sections.map(s=>s.figure)]);
function image(id,original=false){
 if(!approvedFigures.has(id))fail('No matching illustration.');
 const f=original?(originals[id]||id):id;
 return {type:'image',mimeType:'image/png',data:fs.readFileSync(path.join(root,'data','art',f+'.png'),'base64')}
}
function shuffle(xs){
 const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
function mock(){
 const used=new Set();
 const extra=shuffle(list.filter(t=>t.safety)).slice(0,exam.count-list.length);
 const ids=shuffle([...list,...extra].map(t=>{
  const q=shuffle(groups.get(t.topic).filter(q=>q.official)).find(q=>!used.has(strip(q.it)));
  if(!q)fail('Try generating another exam.');
  used.add(strip(q.it));return q.id
 }));
 return {paper:ids.join(','),question_ids:ids,seconds:exam.seconds,max_errors:exam.max_errors,
  instructions:'Keep this paper. Call get_question with mode exam for each ID. Record V or F in order and - for a blank. Use a separate timer. Call grade_mock_exam only after submission. No phone progress is changed.'}
}
function gradeExam({paper,answers}){
 const ids=paper.split(',').map(s=>s.trim()),marks=answers.replace(/[ ,\n\t]/g,'').toUpperCase();
 if(ids.length!==exam.count||new Set(ids).size!==exam.count||!ids.every(id=>/^\d{5}$/.test(id)))fail('Provide the 30 different IDs from start_mock_exam, separated by commas.');
 if(!/^[VF-]{30}$/.test(marks))fail('Supply exactly 30 marks in order, V, F or - for blank.');
 const errors=[];
 ids.forEach((id,i)=>{
  const q=question(id),mark=normAnswer(marks[i]);
  if(!q.official)fail('This paper contains a practice-only question. Start a new official-bank mock.');
  if(mark!==q.key)errors.push({number:i+1,question_id:q.id,submitted:mark||'blank',answer:q.key,topic_id:q.topic});
 });
 return {questions:exam.count,correct:exam.count-errors.length,errors:errors.length,passed:errors.length<=exam.max_errors,
  max_errors:exam.max_errors,review:errors}
}
function review({attempts}){
 const tracks=new Map();
 for(const a of attempts){
  const q=question(a.question_id),r=grade(a);
  if(!tracks.has(q.topic))tracks.set(q.topic,{...header(topics.get(q.topic)),attempts:0,correct:0,missed:[]});
  const t=tracks.get(q.topic);t.attempts++;
  if(r.correct)t.correct++;else t.missed.push(q.id)
 }
 const ordered=[...tracks.values()].sort((a,b)=>a.correct/a.attempts-b.correct/b.attempts||b.missed.length-a.missed.length);
 const priority=ordered.filter(t=>t.missed.length).slice(0,3).map(t=>{
  const q=question(t.missed[0]);
  return {topic_id:t.topic_id,retry:q.id,section:mini(bySection.get(q.section)),video:byChapter.get(q.chapter)}
 });
 return {scope:'Only the supplied attempts, no access to your Android history.',topics:ordered,priority}
}
module.exports={topicList,choose,grade,video,vocab,lesson,illustration,image,mock,gradeExam,review};

