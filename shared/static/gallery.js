/* Guida • AGPL-3.0-or-later. All artwork is loaded from the local bundle. */
'use strict';
const fittedPlates=new Map();
function plateURL(src,original=false){
 const base=figures[src],info=plateIndex[src];
 if(!info||!base||original)return base;
 if(info[0]>=0)return plateArt[info[0]]||base;
 if(!fittedPlates.has(src)){
  // Base64 is round-tripped as bytes. Only the ASCII viewport is modified.
  try{
   const bytes=atob(base.split(',')[1]);
   fittedPlates.set(src,'data:image/svg+xml;base64,'+btoa(fitPlate(bytes).svg))
  }catch{return base}
 }
 return fittedPlates.get(src)
}
function plateLanguage(src,lang){
 if(!src)return src;
 const other=src.replace(/-(it|en)\.svg$/,'-'+lang+'.svg');
 return figures[other]?other:src
}
function plateImage(src,alt,cls='',original=false){
 const uri=plateURL(src,original);
 return uri?`<img draggable="false" class="${esc(cls)}" alt="${esc(alt)}" data-plate="${esc(src)}" src="${uri}">`:''
}
function imageHTML(src,alt,cls){
 if(!src||!figures[src])return '';
 const card=plateImage(src,alt,cls,S.original||S.exam);
 if(!alt&&!cls)return card;
 return btn('extra:'+src,card+`<span class="mini-open">${icon('maximize-2',15)}</span>`,'study-art '+(cls?'compact':'lesson-art'),alt?'Enlarge · '+alt:'Enlarge figure')
}
function lessonPicture(block){
 const src=plateLanguage(block.img,S.lang===1?'it':'en');
 return imageHTML(src,S.lang===1?'Ingrandisci figura':block.caption||'Lesson figure','lesson-figure')
}
function questionImageSource(q,exam=false){return (exam||S.exam||S.original)?q.examImg:q.img}
function questionPlate(q,exam){
 const src=questionImageSource(q,exam);if(!src||!figures[src])return '';
 const original=!!(exam||S.exam||S.original),info=plateIndex[src]||[-1,1,1,'vector'];
 const scenic=!original&&!S.studio&&q.t<6&&/\/\d+\.svg$/.test(src);
 const layout=info[1]/info[2]>1.8?'wide':info[1]/info[2]<.82?'tall':info[3]==='junction'||info[3]==='lanes'?'detail':'standard';
 const style=scenic?'scenic':'plain '+layout;
 const picture=plateImage(src,'Figure for question '+q.n,'',original);
 const badge=`<span class="tool zoom" aria-hidden="true">${icon('maximize-2',18)}</span>`;
 return btn('zoom:'+q.n,(scenic?'<span class="pole"></span>':'')+picture+badge,'art '+style,'Enlarge figure')
}
function dismissPlate(){const d=$('#lightbox');if(d?.open)d.close()}
function openPlate(src,name='Study figure',timed=false,examSrc=null){
 if(!src||!figures[src])return;
 const box=$('#lightbox'),meta=plateIndex[src]||[-1,1,1],adapted=meta[0]>=0||!!(examSrc&&examSrc!==src);
 const pair=plateLanguage(src,'it')!==plateLanguage(src,'en');
 const locked=!!(timed||S.exam);
 let original=locked||!!S.original,current=src;
 const toggle=(key,caption)=>`<button type="button" data-plate-action="${key}" aria-pressed="false">${caption}</button>`;
 const choice=locked?'':adapted?toggle('study','Study diagram')+toggle('original','Original'):pair?toggle('it','Italiano')+toggle('en','English'):'';
 box.innerHTML=`<div class="plate-head"><h2 id="plateName">${esc(name)}</h2><button class="tool" aria-label="Close figure" data-plate-action="close" autofocus>${icon('x',23)}</button></div>
 ${choice?'<div class="plate-tab"><div class="seg">'+choice+'</div></div>':''}
 <div class="plate-stage" tabindex="0" aria-label="Figure. Use plus or minus to zoom and arrow keys to move."><img draggable="false" alt="${esc(name)}"></div>
 <div class="plate-controls"><button data-plate-action="out" aria-label="Zoom out">−</button><button data-plate-action="reset" title="Reset zoom" aria-label="Reset zoom"><span class="plate-percent" aria-live="polite">100%</span></button><button data-plate-action="in" aria-label="Zoom in">+</button></div>`;
 const stage=box.querySelector('.plate-stage'),picture=stage.querySelector('img');
 const grab=key=>box.querySelector('[data-plate-action="'+key+'"]');
 const percent=box.querySelector('.plate-percent');
 const pointers=new Map();
 let z=1,x=0,y=0,last=null,lastTap=null,dragged=false,anchor=null;
 const clamp=(n,m)=>Math.min(m,Math.max(-m,n));
 function paint(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  const ratio=picture.naturalWidth&&picture.naturalHeight?picture.naturalWidth/picture.naturalHeight:meta[1]/meta[2];
  const pw=Math.min(w-24,(h-24)*ratio)*z,ph=pw/ratio;
  x=clamp(x,Math.max(0,(pw-w)/2+12));y=clamp(y,Math.max(0,(ph-h)/2+12));
  picture.style.width=pw+'px';picture.style.height=ph+'px';
  picture.style.left=((w-pw)/2+x)+'px';picture.style.top=((h-ph)/2+y)+'px';
  percent.textContent=Math.round(z*100)+'%';
  grab('out').disabled=z<=1;grab('in').disabled=z>=6;
  stage.classList.toggle('magnified',z>1)
 }
 function reset(){z=1;x=y=0;paint()}
 function scale(value,px=0,py=0){
  const next=Math.max(1,Math.min(6,value)),ratio=next/z;
  x=px+(x-px)*ratio;y=py+(y-py)*ratio;z=next;
  paint()
 }
 function local(ev){
  const b=stage.getBoundingClientRect();
  return {x:ev.clientX-b.left-b.width/2,y:ev.clientY-b.top-b.height/2}
 }
 function loadPicture(){
  const key=adapted?(original?'original':'study'):current.endsWith('-it.svg')?'it':'en';
  box.querySelectorAll('.plate-tab button').forEach(el=>{
   const selected=key===el.dataset.plateAction;
   el.classList.toggle('on',selected);el.setAttribute('aria-pressed',String(selected))
  });
  picture.dataset.plate=current;
  picture.src=plateURL(original&&examSrc?examSrc:current,original);
  reset()
 }
 picture.onload=paint;
 box.onclick=ev=>{
  const key=ev.target.closest('[data-plate-action]')?.dataset.plateAction;
  if(!key)return;
  if(key==='close')dismissPlate();
  else if(key==='in'||key==='out')scale(z*(key==='in'?1.5:1/1.5));
  else if(key==='reset')reset();
  else if(!locked){
   if(key==='original'||key==='study')original=key==='original';
   else current=plateLanguage(src,key);
   loadPicture()
  }
 };
 box.onkeydown=ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
  switch(ev.key){
   case '+':case '=':scale(z*1.5);break;
   case '-':scale(z/1.5);break;
   case '0':reset();break;
   case 'ArrowLeft':x+=46;paint();break;
   case 'ArrowRight':x-=46;paint();break;
   case 'ArrowUp':y+=46;paint();break;
   case 'ArrowDown':y-=46;paint();break;
   default:return
  }
  ev.preventDefault();ev.stopPropagation()
 };
 stage.addEventListener('wheel',ev=>{
  ev.preventDefault();const p=local(ev);scale(z*Math.exp(-ev.deltaY*.002),p.x,p.y)
 },{passive:false});
 function midpoint(){
  const [a,b]=pointers.values();
  if(!b)return a;
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
 }
 stage.onpointerdown=ev=>{
  if(ev.button!==0||pointers.size>=2)return;
  stage.setPointerCapture(ev.pointerId);
  pointers.set(ev.pointerId,local(ev));last=midpoint();anchor=last;
  dragged=pointers.size>1;
  if(dragged)lastTap=null
 };
 stage.onpointermove=ev=>{
  if(!pointers.has(ev.pointerId))return;
  pointers.set(ev.pointerId,local(ev));const next=midpoint();
  if(Math.hypot(next.x-anchor.x,next.y-anchor.y)>5)dragged=true;
  x+=next.x-last.x;y+=next.y-last.y;
  if(last.d&&next.d)scale(z*next.d/last.d,next.x,next.y);else paint();
  last=next
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=ev=>{
  if(!pointers.delete(ev.pointerId))return;
  if(!dragged&&ev.type==='pointerup'){
   const now=Date.now(),p=local(ev);
   if(lastTap&&now-lastTap.when<340&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<32){
    z>1?reset():scale(2.4,p.x,p.y);lastTap=null
   }else lastTap={...p,when:now}
  }
  last=midpoint();anchor=last;dragged=true
 };
 const watcher=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;
 box.onclose=()=>{
  watcher?.disconnect();window.removeEventListener('resize',paint);
  box.onclick=box.onkeydown=box.onclose=null;box.replaceChildren()
 };
 box.showModal();watcher?.observe(stage);window.addEventListener('resize',paint);
 loadPicture()
}
// A decoder failure can never replace an exam question with a broken icon.
document.addEventListener('error',ev=>{
 const el=ev.target,src=el?.dataset?.plate;
 if(src&&figures?.[src]&&el.src!==figures[src]){
  el.src=figures[src];
  if(el.closest('#lightbox')){
   const tabs=$('#lightbox .plate-tab');
   if(tabs)tabs.textContent='Original figure'
  }
 }
},true);
