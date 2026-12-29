// Guida video catalogue, routing, state migration and exam isolation.
// Node 20+, from either source root. No YouTube or device connection needed.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=fs.existsSync('dist/index.html')?'dist/':'app/src/main/assets/';
const read=f=>fs.readFileSync(root+f,'utf8'),load=f=>JSON.parse(read('data/'+f+'.json'));
const js=Array.from(read('index.html').matchAll(/<script src="([^"]+)"/g),m=>read(m[1]).replace(/\nlaunch\(\);\s*$/,'')).join('\n');
const code=`
setup({bank:load('bank'),words:load('words'),study:load('study'),figures:load('figures'),videos:load('videos')});S=fresh();newRound();
assert.equal(videos.length,31);
assert.equal(new Set(videos.map(v=>v.id)).size,31);
assert.equal(videos.flatMap(v=>v.chapters).length,265);
assert.equal(videos.reduce((s,v)=>s+v.duration,0),102040);
for(let [i,v] of videos.entries()){
 assert.match(v.id,/^[A-Za-z0-9_-]{11}$/);
 assert.equal(v.chapters[0][0],0);
 for(let [k,[time,it,en]] of v.chapters.entries()){
  const cue=(i+1)*100+k;
  assert(it&&en&&time>=0&&time<v.duration&&Number.isInteger(time));
  if(k)assert(time>v.chapters[k-1][0]);
  assert.equal(videoURL(cue),'https://www.youtube.com/watch?v='+v.id+'&t='+time+'s');
  assert(playerURL(cue).startsWith('https://www.youtube-nocookie.com/embed/'+v.id+'?'));
  assert(playerURL(cue).includes('&start='+time+'&'));
 }
}
assert.equal(videoURL(102),'https://www.youtube.com/watch?v=Nr2c-U2U1bo&t=453s');
assert.equal(videoMatch(videos[0],1,'corsie'),2);
assert.equal(videoMatch(videos[0],1,'lanes'),2);
assert(videoMatch(videos[0],1,'lane')===2);
assert.equal(videoMatch(videos[11],12,'12'),-1);
assert.equal(videoMatch(videos[30],31,'adas'),10);
assert.equal(videoMatch(videos[0],1,'inexistent'),-2);
assert.equal(questionCue(bank['18924']),203);
assert.equal(questionCue(bank['20756']),1102);
let count=0;
for(let [i,list] of lessons.entries()){
 assert.equal(sectionCues[i].length,list.length);
 for(let k=0;k<list.length;k++){
  const code=sectionCue(i,k);
  assert(videoEntry(code),'dead cue at '+i+'-'+k);
  topicId=i;section=k;assert(lesson().includes('data-act="watch:'+code+'"'));
  count++
 }
}
assert.equal(count,283);
tab=4;topicId=-1;
assert.equal((learn().match(/vid-ordinal/g)||[]).length,31);
assert(!learn().includes('<iframe'));
assert(!practice().includes('data-act="watch:'));
reply(false);
assert(practice().includes('data-act="watch:203"'));
const source=JSON.stringify(S.round);
touchVideo(102);S.video.watched[1]=true;S.video.captions='it';
assert(playerURL(102).endsWith('cc_lang_pref=it'));
const restored=restore(JSON.parse(JSON.stringify(S)));
assert.equal(restored.video.opened[1],2);
assert.equal(restored.video.watched[1],true);assert.equal(restored.video.captions,'it');
assert.equal(JSON.stringify(S.round),source);
assert.deepEqual(restoreVideos({last:1,opened:{1:-3,88:2},watched:{55:true},captions:'<bad>'}),freshVideos());
const old=JSON.parse(JSON.stringify(S));delete old.video;
assert.deepEqual(restore(old).video,freshVideos());
assert.equal(restore(old).scores['18924'].seen,1);
currentCue=0;beginExam();
assert(!exam().includes('data-act="watch:'));assert(!videoLink(102));showVideo(102);assert(!currentCue);
S.exam=null;
const ids=videos.map((v,i)=>lessonQuestions(i+1));
console.log('Questions per video',ids.map(a=>a.length).join(', '));
assert.equal(ids.flat().length,all.length);assert.equal(new Set(ids.flat()).size,all.length);
for(let n of all)assert(videoEntry(questionCue(bank[n])),n);
assert(ids.every(a=>a.length>0));
console.log('PASS • 31 videos, 265 timestamp links, 283 sections, all practice links, backups, exam isolation')
`;
vm.runInNewContext(js+'\n'+code,{load,assert,console,atob,btoa,window:{},document:{querySelector(){return {}},addEventListener(){}},GuidaAndroid:{saveProgress(){return true},screen(){}},setTimeout,clearTimeout});
