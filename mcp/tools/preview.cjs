// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const e=require('../src/engine.cjs');
const full=require('../data/catalog.json').rows.length===7020;
const items=(full?['18331','20543','20760','23075','18925']:['80000','80003','80005','80006','80008']).map(question_id=>{
 const structuredContent=e.choose({question_id});
 const grade=e.grade({question_id,answer:'VERO'});
 return {question:{structuredContent,content:[e.image(structuredContent.figure_id)]},grade}
});
const credits=!full?`<details><summary>Guida Community · Credits</summary>Independent exercises. Guida contributors and PhysyApps · CC BY-SA 4.0. Code under AGPL-3.0-or-later. See the accompanying source and notices/Image-credits.txt for the full credits. Figures 4143, 4151, 4057, 4105 and 4191 are fitted PNG adaptations.<pre>${fs.readFileSync("notices/Image-credits.txt","utf8").split("\n").filter(x=>/^\| (4143|4151|4057|4105|4191) \|/.test(x)).join("\n").replaceAll("&","&amp;").replaceAll("<","&lt;")}</pre></details>`:`<details><summary>About this preview and credits</summary>This five-question sample runs in your browser. The full connector grades with a separate tool. The video button opens YouTube and requires internet access. This practice material is independent of the licensing authority.

Based on <a href="https://github.com/pjgrandinetti/patente-b-for-americans/tree/5ed9026127ce31441d0663f7a88fb40526cbdfaf">Patente B for Americans</a> by Philip J. Grandinetti and PhysyApps. Adapted for bilingual practice by Guida contributors, 2026. Learning adaptations under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Source code under <a href="https://www.gnu.org/licenses/agpl-3.0.html">AGPL-3.0-or-later</a>. Original Italian bank and keys separately credited to the Ministry. Source and full notices accompany the Guida MCP distribution.

Road diagrams adapted from figures 4003, 4215 and 4451. The two sign vectorizations by F l a n k e r were fitted and exported to PNG. See <a href="https://commons.wikimedia.org/wiki/File:Italian_traffic_signs_-_intersezione_con_precedenza_a_destra.svg">4195</a> and <a href="https://commons.wikimedia.org/wiki/File:Italian_traffic_signs_-_curva_pericolosa_a_destra.svg">4057</a> under <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</details>`;
const doc=fs.readFileSync('ui/card.html','utf8').replace('<!--DEMO-CREDITS-->',credits)
 .replace('const demo=null; // DEMO-DATA',()=> 'const demo='+JSON.stringify(items).replaceAll('<','\\u003c')+';');
fs.writeFileSync('examples/Guida-Practice.html',doc);
