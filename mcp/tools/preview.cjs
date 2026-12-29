// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const e=require('../src/engine.cjs');
const full=require('../data/catalog.json').rows.some(q=>q.official);
const items=(full?['18331','20543','20760','23075','18925']:['80000','80003','80005','80006','80008']).map(question_id=>{
 const structuredContent=e.choose({question_id});
 const grade=e.grade({question_id,answer:'VERO'});
 return {question:{structuredContent,content:[e.image(structuredContent.figure_id)]},grade}
});
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const figureMap=JSON.parse(fs.readFileSync('notices/Figure-map.json','utf8'));
const provenance=JSON.parse(fs.readFileSync('notices/Figure-provenance.json','utf8'));
const official=JSON.parse(fs.readFileSync('notices/Official-source.json','utf8'));
const figureCredits=items.map(({question})=>{
 const key=figureMap[question.structuredContent.figure_id],source=provenance[key];
 return source?`<li>${escape(key)} — ${escape(source.author)} · ${escape(source.license)} · ${escape(source.source)}. Fitted and converted to PNG for the preview.</li>`:'';
}).join('');
const credits=`<details><summary>About this preview and credits</summary>This five-question sample runs in your browser. The full connector grades with a separate tool. The video button opens YouTube and requires internet access. Guida is independent of the licensing authority.
<p>${full?'Italian questions and answers from the Ministry’s A/B list, published '+escape(official.published)+'. <a href="'+escape(official.source)+'">Official source</a>.':'Original independent practice exercises.'} Based on <a href="https://github.com/pjgrandinetti/patente-b-for-americans/tree/5ed9026127ce31441d0663f7a88fb40526cbdfaf">Patente B for Americans</a> by Philip J. Grandinetti and PhysyApps. Adapted for bilingual practice by Guida contributors. Learning adaptations under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Code under <a href="https://www.gnu.org/licenses/agpl-3.0.html">AGPL-3.0-or-later</a>.</p><ul>${figureCredits}</ul>Source and complete per-figure notices accompany the MCP distribution.</details>`;
const doc=fs.readFileSync('ui/card.html','utf8').replace('<!--DEMO-CREDITS-->',credits)
 .replace('const demo=null; // DEMO-DATA',()=> 'const demo='+JSON.stringify(items).replaceAll('<','\\u003c')+';');
fs.writeFileSync('examples/Guida-Practice.html',doc);
