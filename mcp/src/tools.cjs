// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {McpServer}=require('@modelcontextprotocol/sdk/server/mcp.js');
const {z}=require('zod');
const e=require('./engine.cjs');
const cardUri='ui://guida/practice-v1.html',mime='text/html;profile=mcp-app';
const html=fs.readFileSync(path.resolve(__dirname,'../ui/card.html'),'utf8');
const manual=fs.readFileSync(path.resolve(__dirname,'../skills/guida/SKILL.md'),'utf8');
const id=z.string().regex(/^\d{5}$/).describe('Guida five-digit question ID, as text.');
const topic=z.number().int().min(1).max(25).describe('One-based topic ID from list_topics.');
const part=z.string().regex(/^[1-9]\d?\.[1-9]\d?$/);
const chapter=part.describe('Video lesson.chapter, e.g. 1.3. Different from section_id.');
const section=part.describe('Study topic.section from list_topics, e.g. 16.3.');
const query=z.string().trim().min(1).max(100).describe('Short keyword or phrase in Italian or English.');
const answer=z.string().trim().regex(/^(?:vero|falso|v|f|true|false)$/i).describe('The learner’s actual answer. VERO or FALSO.');
const limit=z.number().int().min(1).max(15).optional();
const instructions='Use list_topics for course scope. Guida contains the official October 2026 A/B bank and 50 independent practice-only questions. Mock exams use official questions. Never request identifiers or government credentials. Guida is a bilingual Italian Patente B study aid. Use get_question, include its picture and wait for an answer. Use check_answer only after a response. Give a brief Italian explanation followed by simple English. Use exact returned links. Keep personal notes in the conversation. This practice server cannot read or change Android history. The data is a snapshot, not an official exam service.';
function makeServer(){
 const server=new McpServer({name:'guida-patente-b',version:'1.2.0',title:'Guida · Patente B'},{instructions});
 server.registerResource('guida-practice',cardUri,{mimeType:mime,description:'Interactive Italian true/false practice card.'},
   async uri=>({contents:[{uri:uri.href,mimeType:mime,text:html,_meta:{ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[]}}}}]}));
 server.registerResource('guida-study-guide','guida://course/guide',{mimeType:'text/markdown',description:'Tutor workflow, study modes and limitations.'},
   async uri=>({contents:[{uri:uri.href,mimeType:'text/markdown',text:manual}]}));
 function tool(name,title,description,shape,fn,{card=false,picture=false}={}){
  server.registerTool(name,{title,description,inputSchema:z.strictObject(shape),
    annotations:{title,readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},
    ...(card?{_meta:{ui:{resourceUri:cardUri},'openai/outputTemplate':cardUri}}:{})},
    async input=>{
     try{
      const data=fn(input);
      const content=[{type:'text',text:JSON.stringify(data)}];
      const result={structuredContent:data,content};
      if(picture&&data.figure_id)content.push(e.image(data.figure_id,!!input.original||input.mode==='exam'));
      if(card){
       const {question_id,exclude_ids=[],...filters}=input;
       result._meta={guida:{filters,exclude_ids}};
      }
      return result
     } catch(err){
      return {isError:true,content:[{type:'text',text:err instanceof RangeError?err.message:'Could not read the Guida course. Check the installed files.'}]}
     }
    });
 }
 tool('list_topics','Browse Guida','List the 25 Italian and English topics, or give one topic_id to list its lesson section IDs.',
  {topic_id:topic.optional()},e.topicList);
 tool('get_question','Practise Vero or Falso','Show one unanswered Italian Patente B question. Display its image when present. Wait for the learner. Use mode bilingual for English too. Use either an exact ID or filters. For a mock, provide its ID and mode exam.',
  {question_id:id.optional(),topic_id:topic.optional(),chapter_id:chapter.optional(),query:query.optional(),
   mode:z.enum(['italian_first','bilingual','exam']).optional(),illustrated_only:z.boolean().optional(),
   exclude_ids:z.array(id).max(100).optional()},e.choose,{card:true,picture:true});
 tool('check_answer','Check my answer','After a learner answers, mark against Guida’s key and give both explanations, a related section and the exact video timestamp. Do not send guesses on behalf of the learner.',
  {question_id:id,answer},e.grade);
 tool('show_illustration','View the figure','Use one question_id or section_id. Returns the question figure, or a labelled study diagram if no exam picture exists. Set original for the exam artwork where available. In a mock use get_question mode exam.',
  {question_id:id.optional(),section_id:section.optional(),original:z.boolean().optional()},e.illustration,{picture:true});
 tool('explain_concept','Study a concept','Get a bilingual lesson, labels, picture and relevant video. Give exactly one of section_id, question_id or query. Use the best matching section and check other_matches.',
  {section_id:section.optional(),question_id:id.optional(),query:query.optional()},e.lesson,{picture:true});
 tool('get_video_lesson','Find a video chapter','Return exact timestamped YouTube links by question, video chapter, lesson number or keyword. Use only one selector. With no selector, list all 31 videos. Videos remain on YouTube.',
  {question_id:id.optional(),chapter_id:chapter.optional(),lesson:z.number().int().min(1).max(31).optional(),
   query:query.optional(),limit},e.video);
 tool('review_vocabulary','Look up driving terms','Find Italian driving words and English translations. Use one term or short phrase. Create a brief recall exercise from matching pairs.',
  {query,limit},e.vocab);
 tool('start_mock_exam','Start a practice exam','Generate 30 question IDs and the Guida practice rules. Keep the returned paper in chat. Ask in order using get_question in exam mode. The learner manages the timer.',
  {},e.mock);
 tool('grade_mock_exam','Mark a practice exam','Only after submission, mark a full Guida practice paper. Blanks count as errors. Use the returned review list to study mistakes.',
  {paper:z.string().max(250).describe('Original comma-separated paper from start_mock_exam.'),
   answers:z.string().max(150).describe('30 marks in order, V or F or - for blank. Spaces and commas optional.')},e.gradeExam);
 tool('review_session','Review this session','Analyse up to 30 attempts explicitly supplied in this chat. Prioritize weaker topics and return a retry question, lesson and video for each. Cannot read device progress.',
  {attempts:z.array(z.strictObject({question_id:id,answer})).min(1).max(30)},e.review);
 require('./licence.cjs')(tool);
 require('./coach-tools.cjs')(tool);
 return server
}
module.exports={makeServer,cardUri};
