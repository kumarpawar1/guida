/* Guida · video lessons · AGPL-3.0-or-later.
   Local metadata for the Patente B Teoria Bilingue playlist. Only open a
   YouTube player following a click. Never put remote code in the study view. */
'use strict';
const playlistLink='https://www.youtube.com/playlist?list=PLeElMBPRBhOA';
let videos=[],videoQuery='',currentCue=0,videoIndex=null;
const androidVideo=()=>typeof GuidaAndroid!=='undefined'&&typeof GuidaAndroid.openVideo==='function';
const freshVideos=()=>({last:0,opened:{},watched:{},captions:'en',player:'youtube'});
const videoNumber=code=>Math.floor(code/100);
function videoEntry(code){
 const n=videoNumber(code),v=videos[n-1],k=code%100,c=v?.chapters?.[k];
 return Number.isInteger(code)&&c?{n,v,k,c}:null
}
function restoreVideos(raw){
 const s=freshVideos();
 if(!raw||typeof raw!=='object')return s;
 // Previous releases may have saved inApp=true. Never revive that video surface.
 if(raw.player==='browser')s.player='browser';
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
function videoChoices(){
 return ['youtube','browser'].map(mode=>btn('vidMode:'+mode,mode==='browser'?'Browser':'YouTube',
   S.video.player===mode?'on':'','','aria-pressed="'+(mode===S.video.player)+'"')).join('')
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
 <div class="vid-kicker">Patente B Teoria Bilingue <span class="vid-version">Guida 5.0.1</span></div>
 <h2>${videos.length} YouTube lessons</h2>
 <div class="vid-meta">Italian &amp; English · ${total} chapters · ${Math.floor(duration/3600)}h ${Math.floor(duration/60)%60}m</div>
 <div class="vid-meter">${bar(count/videos.length)}<small>${count} of ${videos.length} watched</small></div>
 </div><div class="vid-cta">
 ${v?btn('watch:'+(n*100+last),icon('play',16)+'Last opened · '+n+' · '+videoTime(v.chapters[last][0]),'primary'):btn('watch:100',icon('play',16)+'Start lesson 1','primary')}
 ${btn('vidPlaylist','YouTube playlist'+icon('external-link',15),'vid-ext')}
 </div></section>
 <div class="vid-pref"><span>Open videos in</span>
 <div id="video-mode" role="group" aria-label="Default video player">${videoChoices()}</div></div>
 <div class="vid-find"><label class="vid-search">${icon('search',19)}<input type="search" id="video-search" placeholder="Search in Italian or English" aria-label="Search videos and chapters" value="${esc(videoQuery)}"></label>
 <span>Internet required. Use Back to return to your chapter.</span></div>
 <div class="vid-list" id="video-list">${videoRows()}</div>`
}
function refreshVideoList(){
 if(page===1&&tab===4&&$('#video-list')){
  const y=window.scrollY;
  const wrap=$('#app');wrap.innerHTML=learn();window.scrollTo(0,y)
 }
}
// Guida never renders the movie or a dimmed overlay. The selected chapter
// remains on screen when the learner comes back from the external player.
let videoSession=0,videoRoute='youtube',videoFocus=null;
function videoControls({n,c}){
 const done=!!S.video.watched[n],time=videoTime(c[0]),browser=videoRoute==='browser';
 return `<div class="vid-actions">
 ${btn('vidOut',icon('play',15)+'YouTube',browser?'outline':'primary','Open in YouTube at '+time)}
 ${btn('vidBrowser','Browser'+icon('external-link',15),browser?'primary':'outline','Open in browser at '+time)}
 </div>
 <div class="vid-bar">
 <span class="vid-at">${icon('play',14)} ${time}</span>
 ${btn('vidDone',icon(done?'circle-check':'check',16)+(done?'Watched':'Mark watched'),'vid-mark'+(done?' selected':''),'','aria-pressed="'+done+'"')}
 </div>`
}
function guidaVideoFailure(token){
 if(token!==videoSession||!currentCue||S.exam)return;
 ++videoSession;
 $('#vid-status').textContent=videoRoute==='browser'?
  'No browser could open this chapter. Try YouTube or copy the link.':
  'No app could open this chapter. Copy the link to watch it on another device.';
 $('#vid-copy').innerHTML=`<input type="text" readonly aria-label="YouTube chapter link" value="${esc(videoURL(currentCue))}">`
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
function openChapter(route=videoRoute){
 const entry=videoEntry(currentCue);
 if(!entry||S.exam)return;
 const token=++videoSession;
 videoRoute=route;
 $('#vid-buttons').innerHTML=videoControls(entry);
 $('#vid-status').textContent=route==='browser'?'Choose a chapter to open it in your browser.':'Choose a chapter to open it in YouTube.';
 $('#vid-copy').innerHTML='';
 try{
  GuidaAndroid.silence();
  if(GuidaAndroid.openVideo(entry.n,entry.k,route==='browser',token))return
 }catch{}
 guidaVideoFailure(token)
}
function studyInert(value){
 for(const id of ['#head','#app','#foot'])$(id).inert=value
}
function showVideo(code){
 const e=videoEntry(code);
 if(!e||S.exam)return;
 const {n,v,k}=e,box=$('#cinema'),prev=videoNumber(currentCue),init=!prev||prev!==n;
 if(!prev){
  videoRoute=S.video.player;
  videoFocus=document.activeElement;
  studyInert(true)
 }
 touchVideo(code);
 if(init){
  box.innerHTML=`<div class="vid-head">
  <span class="vid-label"><small>Lesson ${n} of ${videos.length} · ${videoTime(v.duration)}</small><b id="video-title">${esc(v.en)}</b></span>
  <button type="button" class="tool vid-close" data-act="vidClose" aria-label="Close chapters">${icon('x',23)}</button></div>
  <div class="vid-main"><div id="vid-buttons"></div>
  <div id="vid-status" role="status"></div><div id="vid-copy"></div></div>
  <div class="vid-parts"><div class="vid-part-head"><strong>Chapters</strong><span>Italiano · English</span></div>
  <div id="vid-parts">${videoChapters(e)}</div>
  <div class="vid-foot">${btn('vidQuiz:'+n,icon('layers',17)+'Practice lesson '+n,'outline')}
  ${n<videos.length?btn('watch:'+((n+1)*100),'Next lesson'+icon('arrow-right',16),'text-btn'):''}</div></div>`;
  box.hidden=false;
  $('.vid-close').focus({preventScroll:true})
 }else{
  const parts=box.querySelectorAll('.vid-part');
  parts.forEach((part,i)=>{
   part.classList.toggle('is-current',i===k);
   if(i===k)part.setAttribute('aria-current','true');else part.removeAttribute('aria-current')
  });
 }
 openChapter();
 const part=$('.vid-part.is-current'),list=$('.vid-parts');
 if(part&&list){
  if(init)list.scrollTop=Math.max(0,part.offsetTop-list.clientHeight*.35);
  else part.scrollIntoView({block:'nearest'})
 }
}
function closeVideo(refresh=true){
 if(!currentCue)return;
 ++videoSession;
 currentCue=0;
 const box=$('#cinema');
 box.hidden=true;
 box.replaceChildren();
 studyInert(false);
 if(refresh){
  refreshVideoList();
  const focus=videoFocus?.isConnected?videoFocus:$('.vid-cta button');
  focus?.focus({preventScroll:true})
 }
 videoFocus=null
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
  case 'vidOut':openChapter('youtube');break;
  case 'vidBrowser':openChapter('browser');break;
  case 'vidPlaylist':GuidaAndroid.openPlaylist(S.video.player==='browser');break;
  case 'vidMode':{
   if(arg!=='browser'&&arg!=='youtube')break;
   S.video.player=arg;save();
   $('#video-mode').innerHTML=videoChoices();
   $('[data-act="vidMode:'+arg+'"]').focus({preventScroll:true});
   break
  }
  case 'vidDone':{
   const e=videoEntry(currentCue);if(!e)break;
   if(S.video.watched[e.n])delete S.video.watched[e.n];else S.video.watched[e.n]=true;
   save();$('#vid-buttons').innerHTML=videoControls(e);$('#vid-buttons .vid-mark').focus({preventScroll:true});break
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
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&currentCue){ev.preventDefault();closeVideo()}
});
