// SPDX-License-Identifier: AGPL-3.0-or-later
// Build-only. Load the verified, matching Guida sources and freeze their own
// question/lesson/chapter associations. No source executes at client request time.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const sharp=require('sharp'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
const assets=path.resolve(__dirname,'../../android/app/src/main/assets');
const read=name=>fs.readFileSync(path.join(assets,name),'utf8');
const edition=JSON.parse(read('data/edition.json'));
const load=name=>JSON.parse(read('data/'+name+'.json'));
const js=Array.from(read('index.html').matchAll(/<script src="([^"]+)"/g),m=>read(m[1]).replace(/\nlaunch\(\);\s*$/,'')).join('\n');
const out=vm.runInNewContext(js+'\n'+`
setup({bank:load('bank'),words:load('words'),study:load('study'),figures:load('figures'),videos:load('videos')});
S=fresh();
(()=>{
const imgs=Object.keys(figures), labels=imgs.map((x,i)=>'F'+(i+1)), img=x=>x?labels[imgs.indexOf(x)]:null;
const chapter=cue=>videoNumber(cue)+'.'+(cue%100+1);
const part=(t,k)=>(t+1)+'.'+(k+1);
const stripLinks=s=>s?.replace(/\\[([^\\]]+)\\]\\([^)]+\\)/g,'$1').trim();
const rows=all.map(n=>{
 const q=bank[n];return {id:n,topic:q.t+1,concept:String(q.base),section:part(q.t,sectionFor(q)),chapter:chapter(questionCue(q)),
 figure:img(q.img),exam_figure:img(q.examImg),official:q.official,it:q.it,en:q.en,key:q.a?'VERO':'FALSO',why_en:q.why,why_it:q.perche};
});
const sections=lessons.flatMap((list,t)=>list.map((s,k)=>{
 const d=atlasData.get(t,k),i=d.focus;
 const at=d.name==='distance'?[0,1/(1+50/3.6/6),1][i]:d.ticks?.[i]||0;
 return {section:part(t,k),topic:t+1,en:stripLinks(s.title),it:stripLinks(s.it)||'',chapter:chapter(sectionCue(t,k)),
 figure:'L'+part(t,k),labels:d.labels.map(([it,en])=>({it,en})),
 blocks:s.blocks.filter(b=>b.it||b.en).map(b=>({it:stripLinks(b.it),en:stripLinks(b.en)})),
 svg:atlasArt.draw(d,i,at,{speed:50,time:1,decel:6,wet:d.wet})};
}));
const clips=videos.flatMap((v,n)=>v.chapters.map(([t,it,en],i)=>({chapter:part(n,i),lesson:n+1,
 title_it:v.it,title_en:v.en,it,en,seconds:t,time:videoTime(t),url:videoURL((n+1)*100+i)})));
const dict=words.map(w=>({it:w.term,en:w.en,grammar:w.gram||undefined,note:w.note||undefined}));
const list=topics.map(t=>({topic:t.i+1,en:t.name,it:t.it,questions:t.ids.length,sections:lessons[t.i].length,
 safety:SAFETY_TOPICS.has(t.topic)}));
return ({rows,sections,clips,dict,list,figs:imgs.map((x,i)=>({original:figures[x],study:plateURL(x),name:labels[i],key:x})),
 exam:{seconds:EXAM_SECONDS,count:EXAM_QUESTION_COUNT,max_errors:EXAM_MAX_WRONG}})
})()
`,{load,atob,btoa,window:{},document:{querySelector(){return {}},addEventListener(){}},
 GuidaAndroid:{},setTimeout,clearTimeout,console},{timeout:65000});
const {figs,...db}=out;
assert.deepEqual([db.rows.length,db.clips.length,db.sections.length,db.dict.length,db.list.length,figs.length],[edition.officialQuestions+edition.additionalPractice,265,283,6214,25,imgsCount()]);
function imgsCount(){return Object.keys(load('figures')).length}
assert.equal(db.rows.filter(q=>q.official).length,7020);
assert.equal(db.rows.filter(q=>q.official&&q.exam_figure).length,3919);
const file=name=>'data/art/'+name+'.png';
fs.mkdirSync('data/art',{recursive:true});
const decode=uri=>Buffer.from(uri.split(',')[1],'base64');
async function raster(name,buf,size){
 const svg=buf.slice(0,512).toString().includes('<svg');
 const src=svg?Buffer.from(buf.toString().replace(/\s+xmlns:xlink="[^"]+"/g,'').replace('<svg ','<svg xmlns:xlink="http://www.w3.org/1999/xlink" ').replace('<svg xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xlink="http://www.w3.org/1999/xlink" ','<svg xmlns:xlink="http://www.w3.org/1999/xlink" ').replace(/<image href=/g,'<image xlink:href=')):buf;
 const im=sharp(src,{limitInputPixels:80e6}).resize(size,size,{fit:'inside',withoutEnlargement:!svg}).flatten({background:'white'});
 const info=await im.png({compressionLevel:7}).toFile(file(name));
 if(info.width<10||info.height<10)throw Error('Invalid dimensions '+name);
}
async function main(){
 db.originals={};
 for(const f of figs){
  await raster(f.name,decode(f.study),520);
  if(f.study!==f.original && !f.original.startsWith('data:image/svg')){
   await raster('O'+f.name,decode(f.original),520);db.originals[f.name]='O'+f.name;
  }
 }
 for(const s of db.sections){
  await raster(s.figure,Buffer.from(s.svg),780);delete s.svg
 }
 fs.writeFileSync('data/catalog.json',JSON.stringify(db));
 for(const n of ['Figure-provenance.json','Official-source.json'])fs.copyFileSync(path.join(assets,'legal',n),'notices/'+n);
 fs.writeFileSync('notices/Figure-map.json',JSON.stringify(Object.fromEntries(figs.map(f=>[f.name,f.key])),null,2));
 console.log('Prepared',db.rows.length,'questions,',db.sections.length,'study panels,',db.dict.length,'terms and',db.clips.length,'chapters');
}
main().catch(e=>{console.error(e);process.exitCode=1});
