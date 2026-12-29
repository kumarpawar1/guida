// Guida 3 · verify the actual lesson HTML, frame states and quiz transitions.
// Run from the project root using Node 20 or newer. No downloads required.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=fs.existsSync('dist/index.html')?'dist/':'app/src/main/assets/';
const read=f=>fs.readFileSync(root+f,'utf8'),load=f=>JSON.parse(read('data/'+f+'.json'));
const js=Array.from(read('index.html').matchAll(/<script src="([^"]+)"/g),m=>read(m[1]).replace(/\nlaunch\(\);\s*$/,'')).join('\n');
function testAtlas(){
 setup({bank:load('bank'),words:load('words'),study:load('study'),figures:load('figures'),videos:load('videos')});
 S=fresh();newRound();const copy=JSON.stringify(S);
 let total=0,bare=0,stages=0,art=new Set(),motion=new Set(),terms=new Set();
 const valid=x=>{assert(x);assert(!/NaN|undefined|Infinity|<script|onerror=|javascript:/.test(x.replace(/data:image[^" ]+/g,'')),'Bad HTML at '+topicId+'.'+section)};
 assert.equal(atlasData.plan.length,lessons.length);
 for(let [i,t] of lessons.entries()){
  topicId=i;assert.equal(atlasData.plan[i].length,t.length);
  for(let k=0;k<t.length;k++){
   section=k;
   let d=atlasData.get(i,k),m=atlas.model(d),N=d.labels.length;
   assert(N>=2&&N<=5);assert.equal(d.ticks?.length||d.pts.length,N);
   assert(m.i>=0&&m.i<N);assert(d.labels.every(l=>l.length===2&&l[0]&&l[1]));
   assert.equal(new Set(d.labels.map(l=>l[0])).size,N);
   if(d.pts)for(let [x,y] of d.pts)assert(x>0&&x<600&&y>0&&y<300);
   d.labels.forEach(l=>terms.add(l[0]));
   if(d.ticks)motion.add(d.name);
   art.add(atlasData.plan[i][k]);
   total++;if(!t[k].blocks.some(b=>b.img)){assert(d.hint||d.steps,'No teaching note '+d.key);bare++}
   for(let lang of [0,1,2]){
    S.lang=lang;
    const h=lesson();assert(h.includes('data-scene="'+i+'.'+k+'"'));assert(h.includes('data-act="watch:'+sectionCue(i,k)+'"'));
    const chunk=atlas.body(m);valid(chunk);assert(chunk.includes('data-vx="quiz"'));
    assert.equal((chunk.match(/data-vx="pick-/g)||[]).length,N)
   }
   S.lang=0;
   for(let j=0;j<N;j++){
    m.i=j;m.t=atlas.at(m,j);if(d.ticks)assert.equal(atlas.phase(m),j);
    valid(atlas.body(m));stages++
   }
   atlas.recall(m);assert.equal(new Set(m.quiz.order).size,N);
   for(let j=0;j<N;j++){
    const a=m.quiz.order[j];valid(atlas.body(m));
    if(!d.ticks)assert.equal(atlas.body(m).includes('data-vx="pick-'),false);
    atlas.answer(m,(a+1)%N);assert(!m.quiz.solved);assert(atlas.body(m).includes('Try again.'));
    atlas.answer(m,a);assert(m.quiz.solved);m.i=a;valid(atlas.body(m));
    if(j<N-1){m.quiz.n++;atlas.nextPrompt(m)}
   }
   assert.equal(m.quiz.missed.size,N)
  }
 }
 assert.equal(total,283);assert.equal(bare,load('edition').edition==='community'?194:193);assert.equal(motion.size,6);
 assert.equal(JSON.stringify(S),copy);
 const chart=atlasData.get(8,5);
 assert(atlasArt.draw(chart,0,0,{speed:90,time:1,decel:5}).includes('87.5 m'));
 assert(atlasArt.draw(chart,2,1,{speed:90,time:2,decel:5}).includes('112.5 m'));
 assert(atlas.shelf().includes('data-vx="jump-0"'));
 beginExam();assert.equal(atlas.lessonBlock(8,5),'');assert.equal(atlas.shelf(),'');assert(!exam().includes('data-vx'));
 console.log('PASS',total,'sections in three modes,',bare,'previously unillustrated,',art.size,'distinct layouts or sets,',terms.size,'Italian labels,',stages,'selectable details,',motion.size,'motion diagrams. No progress changes. Timed exams isolated.')
}
vm.runInNewContext(js+'\n('+testAtlas.toString()+')()',{
 load,assert,console,atob,btoa,TextEncoder,TextDecoder,window:{addEventListener(){},scrollTo(){}},navigator:{},document:{addEventListener(){},querySelector(){return {open:false,close(){}}}},setTimeout:()=>0,clearTimeout(){},localStorage:{getItem(){return null},setItem(){}}});
