/* Guida Android integration. SPDX-License-Identifier: AGPL-3.0-or-later */
'use strict';

function guidaShortcut(key) {
 if (S.exam) {go(3);return}
 training=false;
 if (key==='words') {act('vtab:1');return}
 if (key==='lessons') {act('learnTab:0');return}
 if (key==='exam') {act('examHome')}
}
function guidaResume() {
 if (!S || tick() || currentCue) return;
 if (page===0 || page===4) {
  const pos=window.scrollY;
  render();
  window.scrollTo(0,pos);
 }
}
function guidaBack() {
 if(currentCue){closeVideo();return true}
 if($('#lightbox').open){dismissPlate();return true}
 const dialog=$('#modal');
 if (dialog.open) {closeModal();return true}
 if (S.exam) return false;
 if (training && page===2) {act('drillPause');return true}
 if (page===1 && (topicId>=0||driving>=0)) {act('learnTab:'+tab);return true}
 if (page===2 && deckSession) {act('vtab:1');return true}
 if (page===2 && search) {act('vtab:'+vtab);return true}
 if (page===3 && examReport>=0) {act('examHome');return true}
 if(page===5&&Journey.back())return true;
 if (page!==0) {go(0);return true}
 return false
}
function guidaImport() {
 const raw=GuidaAndroid.readImport();
 if (typeof raw==='string') importFile({size:raw.length,text:async()=>raw})
}
document.addEventListener('click',async ev=>{
 const link=ev.target.closest('a[href]');
 if (!link || link.origin!==location.origin) return;
 ev.preventDefault();
 try {
  const response=await fetch(link.href);
  if (!response.ok) throw Error();
  modal(link.textContent,`<pre class="notice">${esc(await response.text())}</pre>`,true)
 }catch{toast('Unable to open the notice.')}
});
