/* Guida · video lessons · AGPL-3.0-or-later.
   Local metadata for the Patente B Teoria Bilingue playlist. Only open a
   YouTube player following a click. Never put remote code in the study view. */
'use strict';
const playlistLink='https://www.youtube.com/playlist?list=PLeElMBPRBhOA';
let videos=[],videoQuery='',currentCue=0,videoIndex=null;
const androidVideo=()=>typeof GuidaAndroid!=='undefined'&&typeof GuidaAndroid.playVideo==='function';
const freshVideos=()=>({last:0,opened:{},watched:{},captions:'en'});
const videoNumber=code=>Math.floor(code/100);
function videoEntry(code){
 const n=videoNumber(code),v=videos[n-1],k=code%100,c=v?.chapters?.[k];
 return Number.isInteger(code)&&c?{n,v,k,c}:null
}
function restoreVideos(raw){
 const s=freshVideos();
 if(!raw||typeof raw!=='object')return s;
 videos.forEach((v,i)=>{
  const n=i+1,c=raw.opened?.[n];
  if(Number.isInteger(c)&&v.chapters[c])s.opened[n]=c;
  if(raw.watched?.[n]===true)s.watched[n]=true
 });
 if(Number.isInteger(raw.last)&&s.opened[raw.last]!=null)s.last=raw.last;
 if(['it','off'].includes(raw.captions))s.captions=raw.captions;
 return s
}
function videoTime(t){
 const hour=Math.floor(t/3600),min=Math.floor(t/60)%60;
 return (hour?hour+':'+String(min).padStart(2,'0'):min)+':'+String(t%60).padStart(2,'0')
}
function videoURL(code){
 const {v,c}=videoEntry(code);
 return 'https://www.youtube.com/watch?v='+v.id+'&t='+c[0]+'s'
}
function playerURL(code){
 const {v,c}=videoEntry(code),cc=S.video.captions;
 const subs=cc==='off'?'':'&cc_load_policy=1&cc_lang_pref='+cc;
 return 'https://www.youtube-nocookie.com/embed/'+v.id+'?playsinline=1&rel=0&autoplay=1&start='+c[0]+subs
}
function videoExternal(url,txt,cls=''){
 return `<a class="${cls}" href="${esc(url)}" ${androidVideo()?'':'target="_blank" rel="noopener"'}>${txt}${icon('external-link',15)}</a>`
}
const videoPlay=(size=17)=>`<span class="vid-play">${icon('play',size)}</span>`;
function videoLink(code,compact=false){
 const e=videoEntry(code);
 if(!e||S.exam)return '';
 const {n,c,k,v}=e,t=videoTime(c[0]),en=k?c[2]:v.en,it=k?c[1]:v.it;
 const label='Watch lesson '+n+' on YouTube · '+en+' · '+t;
 if(compact)return btn('watch:'+code,icon('play',16)+'Watch video · '+t,'text-btn vid-small',label);
 return btn('watch:'+code,videoPlay()+`<span class="vid-label"><small>YouTube · ${S.lang===1?'Lezione':'Lesson'} ${n} · ${t}</small><b>${S.lang===1?esc(it):esc(en)}</b>${S.lang===0?'<span lang="it">'+esc(it)+'</span>':''}</span>`+icon('chevron-right',18),'vid-related',label)
}
function courseTabs(){
 const tabs=['Road theory','Exam Italian','Numbers','Driving test','Videos','Scenarios'];
 return '<div class="seg subnav video-tabs">'+[0,4,1,2,3,5].map(i=>btn('learnTab:'+i,tabs[i],tab===i?'on':'','',`aria-pressed="${i===tab}"`)).join('')+'</div>'
}
function videoSearchKey(s){return simple(s).replace(/[^\p{L}\d]+/gu,' ').trim()}
function videoMatch(v,n,query){
 if(!query)return -1;
 if(/^\d+$/.test(query))return +query===n?-1:-2;
 const terms=query.split(' '),title=videoSearchKey(v.en+' '+v.it);
 const hit=s=>terms.every(t=>s.includes(t));
 const chapter=v.chapters.findIndex(c=>hit(videoSearchKey(c[1]+' '+c[2])));
 if(chapter>=0)return chapter;
 if(hit(title))return -1;
 const partial=v.chapters.findIndex(c=>hit(title+' '+videoSearchKey(c[1]+' '+c[2])));
 return partial<0?-2:partial
}
function videoRows(){
 const q=videoSearchKey(videoQuery),items=[];
 videos.forEach((v,i)=>{
  const n=i+1,match=videoMatch(v,n,q);
  if(match===-2)return;
  const done=!!S.video.watched[n],saved=S.video.opened[n]??0,k=match>=0?match:saved;
  const c=v.chapters[k];
  const info=match>=0?c[2]+' · '+videoTime(c[0]):saved?'Last chapter · '+videoTime(c[0]):v.chapters.length+' chapters';
  const lines=`<span class="vid-ordinal">${String(n).padStart(2,'0')}</span>
  <span class="vid-label"><b>${esc(v.en)}</b><span lang="it">${esc(v.it)}</span>
  <small>${done?icon('circle-check',14)+'Watched · ':''}${videoTime(v.duration)} · ${esc(info)}</small></span>${videoPlay(15)}`;
  items.push(btn('watch:'+(100*n+k),lines,'card vid-row'+(done?' vid-done':'')))
 });
 return items.length?items.join(''):'<p class="vid-none">No match. Try a word in Italian or English, or a lesson number.</p>'
}
function videoLibrary(){
 const n=S.video.last,v=videos[n-1],count=Object.keys(S.video.watched).length;
 const duration=videos.reduce((total,x)=>total+x.duration,0);
 const total=videos.reduce((total,x)=>total+x.chapters.length,0);
 const last=v?S.video.opened[n]:0;
 return `<section class="card vid-course"><div>
 <div class="vid-kicker">Patente B Teoria Bilingue</div>
 <h2>${videos.length} YouTube lessons</h2>
 <div class="vid-meta">Italian &amp; English · ${total} chapters · ${Math.floor(duration/3600)}h ${Math.floor(duration/60)%60}m</div>
 <div class="vid-meter">${bar(count/videos.length)}<small>${count} of ${videos.length} watched</small></div>
 </div><div class="vid-cta">
 ${v?btn('watch:'+(n*100+last),icon('play',16)+'Last opened · '+n+' · '+videoTime(v.chapters[last][0]),'primary'):btn('watch:100',icon('play',16)+'Start lesson 1','primary')}
 ${videoExternal(playlistLink,'YouTube playlist','vid-ext')}
 </div></section>
 <div class="vid-find"><label class="vid-search">${icon('search',19)}<input type="search" id="video-search" placeholder="Search in Italian or English" aria-label="Search videos and chapters" value="${esc(videoQuery)}"></label>
 <span>Videos stream on YouTube. Internet required.</span></div>
 <div class="vid-list" id="video-list">${videoRows()}</div>`
}
function refreshVideoList(){
 if(page===1&&tab===4&&$('#video-list')){
  const y=window.scrollY;
  const wrap=$('#app');wrap.innerHTML=learn();window.scrollTo(0,y)
 }
}
function videoControls(e){
 const {n,v}=e,cc=S.video.captions,done=!!S.video.watched[n];
 return `<div class="vid-bar">
 ${videoExternal(videoURL(currentCue),'YouTube','vid-ext vid-jump')}
 <label class="vid-lang" title="Preferred subtitles when available">CC<select id="video-subs" aria-label="Preferred YouTube captions">
 ${option('en','EN',cc)}${option('it','IT',cc)}${option('off','Auto',cc)}</select></label>
 ${btn('vidDone',icon(done?'circle-check':'check',16)+(done?'Watched':'Mark watched'),'vid-mark'+(done?' selected':''),'','aria-pressed="'+done+'"')}
 </div>`
}
function videoChapters(e){
 const {v,n,k}=e;
 return v.chapters.map(([t,it,en],j)=>btn('watch:'+(n*100+j),
  `<span class="vid-time">${videoTime(t)}</span><span class="vid-label"><b>${esc(en)}</b><span lang="it">${esc(it)}</span></span>`,
  'vid-part '+(j===k?'is-current':''),'',j===k?'aria-current="true"':'')).join('')
}
function touchVideo(code){
 const {n,k}=videoEntry(code);
 currentCue=code;S.video.last=n;S.video.opened[n]=k;save()
}
function mountVideo(){
 const {v,n,k,c}=videoEntry(currentCue),slot=$('#vid-frame'),box=$('#cinema');
 if(androidVideo()){
  GuidaAndroid.silence();
  if(GuidaAndroid.playVideo(n,k,S.video.captions)){
   box.classList.add('native-player');slot.replaceChildren();return
  }
  box.classList.remove('native-player')
 }else window.speechSynthesis?.cancel();
 if(androidVideo()||window.location?.protocol==='file:'||window.innerWidth<218||window.navigator?.onLine===false){
  slot.innerHTML=`<div class="vid-offline">${icon('cloud-off',26)}<span>${window.navigator?.onLine===false?'You’re offline. Reconnect to stream this chapter.':'Use YouTube for playback from this edition.'}</span>
  ${videoExternal(videoURL(currentCue),'Open at '+videoTime(c[0]),'vid-ext vid-jump')}${window.location?.protocol!=='file:'?btn('vidRetry','Retry','text-btn'):''}</div>`;
  return
 }
 const frame=document.createElement('iframe');
 frame.title='YouTube · '+v.en;
 frame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share';
 frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.src=playerURL(currentCue);
 slot.replaceChildren(frame)
}
function showVideo(code){
 const e=videoEntry(code);
 if(!e||S.exam)return;
 const {n,v,k}=e,box=$('#cinema'),prev=videoNumber(currentCue),init=!box.open||prev!==n;
 touchVideo(code);
 if(init){
  box.innerHTML=`<div class="vid-head">
  <span class="vid-label"><small>Lesson ${n} of ${videos.length} · ${videoTime(v.duration)}</small><b id="video-title">${esc(v.en)}</b></span>
  <button type="button" class="tool vid-close" data-act="vidClose" aria-label="Close video" autofocus>${icon('x',23)}</button></div>
  <section class="vid-main"><div id="vid-frame"></div><div id="vid-buttons">${videoControls(e)}</div></section>
  <div class="vid-parts"><div class="vid-part-head"><strong>Chapters</strong><span>Italiano · English</span></div>
  <div id="vid-parts">${videoChapters(e)}</div>
  <div class="vid-foot">${btn('vidQuiz:'+n,icon('layers',17)+'Practice lesson '+n,'outline')}
  ${n<videos.length?btn('watch:'+((n+1)*100),'Next lesson'+icon('arrow-right',16),'text-btn'):''}</div></div>`;
  box.oncancel=ev=>{ev.preventDefault();closeVideo()};
  if(!box.open)box.showModal();
  const part=$('.vid-part.is-current'),list=$('.vid-parts');
  list.scrollTop=Math.max(0,part.offsetTop-list.clientHeight*.35)
 }else{
  const parts=box.querySelectorAll('.vid-part');
  parts.forEach((part,i)=>{
   part.classList.toggle('is-current',i===k);
   if(i===k)part.setAttribute('aria-current','true');else part.removeAttribute('aria-current')
  });
  $('#vid-buttons').innerHTML=videoControls(e);
  parts[k]?.scrollIntoView({block:'nearest'})
 }
 mountVideo()
}
function closeVideo(refresh=true){
 if(!currentCue)return;
 if(androidVideo())GuidaAndroid.stopVideo();
 const box=$('#cinema');currentCue=0;
 if(box.open)box.close();
 box.classList.remove('native-player');box.oncancel=null;box.replaceChildren();
 if(refresh)refreshVideoList()
}
function lessonQuestions(n){
 if(!videoIndex){
  videoIndex=videos.map(()=>[]);
  for(let id of all){
   const q=bank[id],lesson=videoNumber(questionCue(q));
   videoIndex[lesson-1].push(id)
  }
 }
 return videoIndex[n-1]||[]
}
function launchVideoQuiz(n){
 if(!videos[n-1]||S.exam)return;
 const ids=lessonQuestions(n);
 if(ids.length)start('custom',ids,'Video '+n+' · '+videos[n-1].en)
}
function videoAction(action,arg){
 if(S.exam)return false;
 switch(action){
  case 'watch':showVideo(+arg);break;
  case 'vidClose':closeVideo();break;
  case 'vidRetry':if(currentCue)mountVideo();break;
  case 'vidDone':{
   const e=videoEntry(currentCue);if(!e)break;
   if(S.video.watched[e.n])delete S.video.watched[e.n];else S.video.watched[e.n]=true;
   save();$('#vid-buttons').innerHTML=videoControls(e);$('#vid-buttons button').focus({preventScroll:true});break
  }
  case 'vidQuiz':{
   closeVideo();
   const r=S.round;
   if(r&&r.i<r.ids.length&&Object.keys(r.answers).length){
    modal('Start a new round?',`<p>You will keep your answers and scores. The remaining questions in your current round will be replaced.</p><div class="buttons">${btn('close','Keep current round','outline')}${btn('vidStart:'+arg,'Practice this lesson','primary')}</div>`)
   }else launchVideoQuiz(+arg);
   break
  }
  case 'vidStart':launchVideoQuiz(+arg);break;
  default:return false
 }
 return true
}
document.addEventListener('input',ev=>{
 if(ev.target.id==='video-search'){
  videoQuery=ev.target.value;$('#video-list').innerHTML=videoRows()
 }
});
document.addEventListener('change',ev=>{
 if(ev.target.id==='video-subs'&&currentCue){
  S.video.captions=ev.target.value;save();mountVideo()
 }
});
document.addEventListener('click',ev=>{
 if(!currentCue)return;
 if(ev.target.closest('.vid-jump')){
  if(androidVideo())GuidaAndroid.stopVideo();
  else if($('#vid-frame iframe'))$('#vid-frame').innerHTML='<div class="vid-offline">'+btn('vidRetry','Play here','primary')+'</div>';
  if(androidVideo()){
   $('#cinema').classList.remove('native-player');
   $('#vid-frame').innerHTML='<div class="vid-offline">'+btn('vidRetry','Play here','primary')+'</div>'
  }
 }
 if(ev.target===$('#cinema')){
  const b=ev.target.getBoundingClientRect();
  if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)closeVideo()
 }
});
