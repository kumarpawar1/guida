/* Guida 3 · original interactive diagrams. SPDX-License-Identifier: AGPL-3.0-or-later
   Diagram units are schematic except the distance chart. Traffic keeps right.
   Cars point right at rotation 0. No fonts, remote images or network needed. */
'use strict';
const atlasArt=(()=>{
 const navy='#193b50',ink='#153346',road='#506479',ice='#c9e6ef',pale='#e6f4f4',w='#fff',mint='#bce6cf',green='#008976',gold='#ffbd48',red='#cb4440',blue='#3975cb',glass='#24465e',tyre='#142c40',skin='#eeb48a';
 const rect=(x,y,b,h,c,r=0,s='none',t=2)=>`<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${t}"/>`;
 const dot=(x,y,r,c,s='none',t=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${t}"/>`;
 const path=(d,c='none',s='none',t=3,dash='')=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${t}" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
 const line=(d,s=ink,t=4,dash='')=>path(d,'none',s,t,dash);
 const group=(str,x=0,y=0,z=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})">${str}</g>`;
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const text=(x,y,s,size=22,c=ink)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle" font-weight="730">${s}</text>`;
 const arrow=(x,y,l,a=0,c=w,t=6)=>group(line(`M0 0 H${l}m-12 -11 12 11-12 11`,c,t),x,y,1,a);
 const dim=(x,y,len,c=w)=>line(`M${x} ${y-8}v16m0-8h${len}m0-8v16`,c,3);
 const ground=(color=mint)=>rect(0,0,600,300,color);
 const svg=(content,box='0 0 600 300')=>`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="${box}" stroke-linecap="round" stroke-linejoin="round" font-family="DM, sans-serif">${content}</svg>`;
 function tree(x,y,z=1){
  return group(dot(3,5,20,'#88bf9b')+dot(0,0,19,'#398d71')+dot(-5,-6,13,'#6aba86')+dot(-9,-9,4,'#91d198'),x,y,z)
 }
 function car(x,y,c=green,z=1,a=0){
  return group(rect(-43,-20,90,48,'#294556',15)+rect(-45,-24,90,46,c,13,ink,2)+rect(-23,-21,48,40,glass,6)+
   path('M7-18 L17-15Q26 0 17 15L7 18Z',ice)+path('M-16-16Q-24 0-16 16L-10 13V-13Z',ice)+
   rect(-12,-16,20,31,c,4)+line('M-34-18v35M30-15v29','#ffffff65',2)+
   line('M-43-15v7m0 14v8','#ff7859',5)+line('M42-14v6m0 14v6','#fff4ba',5)+
   line('M16-21l-4-5M16 19l-4 5',ink,4)+rect(-46,-5,4,8,w,1),x,y,z,a)
 }
 function bike(x,y,a=0){
  return group(line('M-26 0h13M10 0h17',ink,8)+rect(-18,-7,36,14,gold,5,ink)+line('M12-10v20M-6-4L11-9M-6 4L11 9',ink,4)+dot(-4,0,8,w,ink),x,y,1,a)
 }
 function verge(){
  return ground()+many(7,i=>tree(30+90*i,18+i%2*4,.68))+many(6,i=>tree(65+95*i,278-i%2*3,.74))
 }
 const highway=(one=false)=>verge()+rect(0,43,600,214,road)+line('M0 54H600M0 246H600',w,3)+line('M-5 150h615',w,4,'27 21')+arrow(one?25:86,102,45,one?0:180,'#d7e3ed',4)+arrow(18,199,40,0,'#d7e3ed',4);
 const zebra=(x,y,rot=0)=>group(many(7,i=>rect(0,i*16,55,8,w,1)),x,y,1,rot);
 const status=(x,y,ok)=>dot(x,y,21,ok?green:red,w,3)+line(ok?`M${x-10} ${y}l7 7 14-15`:`M${x-7} ${y-7}l14 14m0-14-14 14`,w,5);
 const wash=(x,y,b,h)=>rect(x,y,b,h,'#ffce5460',4,'#ffeaa2',4);

 const clamp=t=>Math.max(0,Math.min(1,t));
 const ease=t=>clamp(t)**2*(3-2*clamp(t));
 const diagrams={};
 // The bottom carriageway has two eastbound lanes. The upper one is westbound.
 diagrams.road=(s)=>{
  const pieces=[rect(0,131,600,112,road),rect(0,190,600,53,road),rect(0,244,600,22,'#95a8ae'),rect(0,102,600,29,'#7ec294'),rect(0,268,600,32,'#d7d4be')];
  return ground('#d7d4be')+rect(0,18,600,83,road)+pieces.join('')+line('M0 26h600M0 94h600M0 136h600M0 240h600',w,3)+line('M0 188h600',w,3,'22 16')+line('M0 106h600M0 127h600','#f2ebce',3)+
   many(8,i=>tree(15+80*i,116,.42))+many(16,i=>line(`M${40*i} 270v30`,'#b4b6a6',2))+
   ([wash(2,136,596,104),wash(2,190,596,49),wash(2,245,596,19),wash(2,103,596,26),wash(2,269,596,29)][s]||'')+
   car(394,59,blue,.77,180)+car(110,60,w,.75,180)+car(245,162,w,.74)+car(80,214,blue,.75)+car(405,214,green,.75)+
   arrow(500,59,52,180)+arrow(330,161,45)+arrow(150,214,44)
 };
 diagrams.mark=(s)=>{
  return ground('#d3e2e8')+many(3,i=>group(rect(0,0,182,300,road)+line('M8 0v300M174 0v300',w,3)+
   line('M91 0v300',i===1?gold:w,5,i===2?'':'22 20')+car(132,182,[green,blue,w][i],.85,-90)+
   (i===1?line('M44 30l-11 60M35 90l-12 60','#9cabb7',4,'15 11'):'')+arrow(49,87,56,90)+
   (i===s?rect(4,4,174,292,'none',6,gold,6):''),9+200*i,0))
 };
 diagrams.bays=s=>ground('#d1e4df')+rect(0,30,600,228,road)+many(3,i=>group(line('M9 200V16H175v184',[w,blue,gold][i],8)+car(90,102,[blue,w,green][i],1.29,-90)+(i===s?wash(20,25,142,167):''),18+194*i,30));
 diagrams.gap=(s,p,opt)=>{
  let len=opt.wet?279:173;
  return highway()+car(484,103,blue,.9,180)+car(110,198,green)+car(200+len,198,gold)+dim(155,197,len,s===1?gold:w)+
   ([wash(60,163,99,69),wash(156,163,len-2,69),wash(151+len,163,99,69)][s]||'')+
   (opt.wet?many(42,i=>line(`M${(i*131)%610} ${(i*43)%277}l-9 17`,'#d4f4ff99',3)):'')
 };
 diagrams.compare=(s,p,o)=>{
  const isExit=o.name==='queue',isPass=o.name==='cut';
  return ground('#dcebe5')+many(2,i=>{
   const n=i?90:230;
   const lane=rect(0,0,600,138,road)+line('M0 10h600M0 128h600',w,3);
   const junction=rect(240,0,122,138,'#40566b')+line('M241 0v138M361 0v138',w,2,'10 8');
   const body=isExit?junction+car(i?300:167,67,green,.9)+car(418,67,gold,.9)+car(522,67,w,.9)+arrow(333,113,80,-90,'#f8cb62',4):
   isPass?car(149,85,gold,.82)+car(i?249:444,85,green,.82)+line(i?'M86 30H148C195 30 180 85 213 85':'M86 30H310C356 30 365 85 404 85',w,4,'10 10'):
   car(150,70,green,.85)+car(150+n,70,gold,.85)+dim(190,70,n-80,i?'#ff9887':w);
   return group(lane+body+status(42,69,!i)+(s===i?rect(3,3,594,132,'none',6,gold,5):''),0,3+156*i)
  })
 };
 diagrams.blind=(s,p)=>{
  const x=65+447*p;
  return highway(true)+path('M387 185L0 123V227L387 211Z','#8cdacb66')+path('M390 172L84 59H12V119L390 179Z','#99dee5b0')+path('M390 169L89 58H386Z','#f1b643bc')+
   line('M390 170L87 58M386 58L390 170','#ffdd87',3,'9 8')+car(374,201,green,1.15)+bike(x,100)+
   ([wash(42,161,212,59),wash(219,61,163,69),wash(x-33,79,66,42)][s]||'')
 };
 diagrams.junction=(s,p)=>{
  const a=ease((p-.05)/.43),b=ease((p-.51)/.47);
  return ground()+rect(0,62,600,176,road)+rect(208,0,184,300,road)+
   line('M0 70H204Q216 70 216 55V0M384 0V55Q384 70 400 70H600M0 230H201Q216 230 216 245V300M384 300V245Q384 230 399 230H600',w,3)+
   line('M0 150H204M396 150H600M300 0V54M300 246V300',w,3,'15 14')+
   many(4,i=>tree([116,471,115,470][i],i<2?32:269,1.14))+
   path('M342 275V0','none','#a6ecda',4,'8 10')+path('M526 111H0','none','#ffe29f',4,'8 10')+arrow(115,111,59,180,gold,5)+arrow(341,91,55,-90,'#a6ecda',5)+
   dot(342,111,28,'#ffdc7f55','#fbe3ad',3)+car(480-419*a,111,gold,.91,180)+car(342,265-237*b,green,.82,-90)
 };
 diagrams.pass=(s,p,o)=>{
  // Smooth lane changes with yaw derived from the tangent. Camera follows the slower car.
  const a=ease((p-.05)/.27),b=ease((p-.68)/.27),dy=98*(b-a);
  const deriv=t=>6*clamp(t)*(1-clamp(t));
  const yaw=Math.atan2(98*(deriv((p-.68)/.27)-deriv((p-.05)/.27)),.27*484)*180/Math.PI;
  return highway(true)+line('M51 199H83C152 199 153 101 213 101H385C455 101 454 199 524 199H570','#d1eddf',3,'7 10')+
   arrow(335,101,47,0,'#ffffff99',4)+car(300,199,gold,.86)+car(58+484*p,199+dy,green,.82,yaw*.48)+
   (p>.35&&p<.65?line('M300 131v39m-6-39h12m-12 39h12',gold,3):'')
 };
 diagrams.park=(s,p)=>{
  // Reverse in an S-curve into the gap below. Draw the front of the vehicle facing east.
  const t=clamp((p-.12)/.77),x=467-t*195,y=109+106*ease(t);
  return verge()+rect(0,35,600,236,road)+line('M0 46H600M0 260H600',w,3)+line('M0 165H600',w,3,'22 14')+
   line('M164 166V260M369 166V260M539 166V260',w,3)+car(80,214,blue,1.18)+car(454,214,gold,1.16)+
   line('M468 109C375 109 366 215 272 215','#f8eabd',4,'8 9')+
   arrow(53,110,66)+car(x,y,green,1.16,-Math.atan2(106*6*t*(1-t),195)*180/Math.PI)
 };
 diagrams.lane=(s,p)=>highway(true)+car(407,201,gold,.85)+car(80+p*425,201-100*ease((p-.18)/.57),green,.85,-17*Math.sin(Math.PI*clamp((p-.18)/.57)))+arrow(476,100,55);
 diagrams.distance=(s,p,o)=>{
  const speed=o.speed/3.6,r=speed*o.time,b=speed*speed/(2*o.decel),total=r+b;
  const scale=462/Math.max(80,total),off=62,t=p*(o.time+speed/o.decel),br=Math.max(0,t-o.time),pos=Math.min(t,o.time)*speed+br*speed-.5*o.decel*br*br;
  const x=off+r*scale,end=off+total*scale;
  return ground('#e6f1f0')+rect(0,74,600,95,road)+line('M0 86H600M0 157H600',w,3)+
   line(`M${off} 61V184M${x} 61V184M${end} 61V184`,'#899fa9',3,'6 6')+
   rect(off,185,r*scale,21,'#e9982e',3)+rect(x,185,b*scale,21,blue,3)+
   dim(off,232,total*scale,navy)+car(off+pos*scale,121,green,.79)+
   dot(43,38,10,'#e9982e')+text(110,46,r.toFixed(1)+' m',24)+dot(229,38,10,blue)+text(296,46,b.toFixed(1)+' m',24)+
   text(205,46,'+',26)+text(392,46,'=',27)+text(481,46,total.toFixed(1)+' m',26)+
   text(300,278,o.speed+' km/h   ·   '+o.time+' s   ·   '+o.decel+' m/s²',23)+
   (s===0?rect(20,13,160,50,'none',12,navy,3):s===1?rect(214,13,154,50,'none',12,navy,3):rect(406,13,160,50,'none',12,navy,3))
 };

 // Technical plates and side elevations.
 const wheel=(x,y,r=17)=>dot(x,y,r,tyre)+dot(x,y,r*.58,'#b4c6cf')+dot(x,y,r*.24,navy);
 function side(x,y,c=green,z=1){
  return group(path('M-80 17L-76-9L-53-16L-30-40Q-11-46 17-39L46-14L72-8Q81-5 80 17Z',c,ink,3)+
    path('M-42-15L-25-34L-9-35V-15ZM-4-35L15-33L36-15H-4Z',ice,ink,2)+line('M-7-11V12M50 0H63',ink,2)+
    rect(65,-5,13,9,'#ffecab',3)+rect(-79,-6,9,12,'#fc7565',3)+wheel(-48,17)+wheel(48,17),x,y,z)
 }
 function trailer(x,y,z=1){
  return group(rect(-86,-44,148,65,'#efb94f',6,ink,3)+line('M62 15H102M-76-29H53M-76-13H53M-76 3H53',ink,4)+wheel(-12,20,20)+dot(105,15,5,ink),x,y,z)
 }
 const human=(x,y,z=1,color=blue)=>group(dot(0,-37,14,skin,ink)+path('M-16-16Q0-25 16-16L20 18H-20Z',color,ink)+line('M-13 22L-18 50M13 22L18 50M-17-12L-33 10M17-12L33 10',ink,9),x,y,z);
 const light=(x,y,z=1,n=0)=>group(rect(-22,-55,44,110,ink,11)+many(3,i=>dot(0,-34+i*34,13,i===n?[red,gold,'#32da92'][i]:road)),x,y,z);
 const point=(x,y,c=ink)=>dot(x,y,7,w,c,4);
 diagrams.load=(s)=>ground(pale)+rect(0,218,600,82,'#a1b5b8')+rect(0,225,600,75,road)+line('M0 266H600',w,5,'46 37')+
   trailer(157,171,1.3)+side(402,175,green,1.35)+line('M292 191H298',ink,6)+
   many(3,i=>rect(71+i*50,65,46,49,'#df8950',4,ink,3)+line(`M${94+i*50} 67v44`,'#edc99f',9))+
   line('M80 66L73 181M208 65L219 181',navy,7)+
   ([wash(286,111,237,112),wash(229,161,78,56),wash(40,110,196,110),wash(60,58,162,58)][s]||'');
 diagrams.vehicle=(s)=>ground(pale)+rect(0,232,600,68,road)+side(300,152,'#85cbb6',2.45)+
  rect(390,133,78,35,navy,5)+many(4,i=>rect(394+18*i,138,12,23,gold,2))+
  line('M395 167L324 192H108',navy,8)+rect(69,182,89,20,'#99acb5',6,navy,3)+
  line('M297 108L335 130',ink,8)+line('M332 115L310 146',ink,11)+
  ([wash(133,145,98,93),wash(382,126,97,48),wash(64,171,101,39),wash(280,99,70,53)][s]||'');
 diagrams.tyre=(s)=>ground(pale)+rect(0,251,600,49,road)+
  rect(73,24,176,230,ink,46)+rect(86,28,150,219,road,34)+
  many(8,i=>line(`M86 ${48+i*25}l48 16M231 ${48+i*25}l-47 16M151 ${45+i*25}l17 11`,tyre,7))+
  line('M133 27V246M181 27V246',tyre,10)+wheel(426,138,114)+dot(426,138,80,'#3f5968')+dot(426,138,63,'#bad0d7')+
  many(6,i=>group(line('M0-15V-53',w,14),426,138,1,i*60))+dot(426,138,14,navy)+
  ([wash(79,35,164,203),dot(426,138,98,'none',gold,21),dot(426,138,65,'#fcaf3980',gold,5),wash(367,241,116,21)][s]||'');
 diagrams.seat=(s)=>ground(pale)+path('M50 260V133Q62 89 152 94H256L308 250Z',ice)+
  rect(149,23,95,90,navy,22)+rect(131,105,143,183,navy,28)+
  path('M158 267Q130 156 168 126L216 110Q267 103 279 150L292 227H380L426 270Z',green,ink,4)+
  dot(248,70,40,skin,ink,4)+path('M212 81Q186 19 246 23Q270 21 281 50L237 49L227 82Z',ink)+
  line('M133 105L271 213M272 217L160 237',gold,17)+rect(264,207,24,22,red,6,ink)+
  line('M430 127L469 71M451 99L595 150',navy,15)+
  path('M416 83C364 26 299 47 317 111Q348 197 417 132L438 105Z',w,blue,4)+
  ([wash(136,114,127,99),wash(151,202,142,50),wash(140,18,95,91),wash(311,45,128,121)][s]||'');
 diagrams.belt=s=>ground(pale)+many(2,i=>group(
  rect(-80,36,160,222,navy,35)+path('M-74 241V152Q-69 103 0 111Q67 105 74 152V241Z',blue)+
  dot(0,83,37,skin,ink)+line('M-34 75Q-31 31 26 57',ink,13)+
  line(i?'M-72 153L57 222H-60':'M-75 107L57 222H-60',gold,14)+rect(50,210,23,24,red,4,ink)+
  status(88,63,!i)+(s===i?rect(-124,19,248,255,'none',25,green,5):''),150+300*i,0));
 function helmet(x,y,z=1){
  return group(path('M-84 9C-100-106 82-105 83-1L88 53L8 61L-45 38L-73 37Z','#f0b646',ink,4)+
    path('M-27-33L77-28L85 11L7 9Z',glass,ink,4)+line('M9-21L21-5M31-20L41-6',ice,5)+
    path('M-47 39L-32 73H4L18 59', 'none',ink,9)+dot(-26,-23,10,ice,ink,4)+rect(43,26,33,10,ink,4)+
    line('M-56-34Q-37-58-5-58',w,5)+rect(-21,62,20,14,red,4,ink),x,y,z)
 }
 diagrams.helmet=s=>ground(pale)+helmet(300,150,1.76)+
  ([wash(155,35,104,161),wash(255,87,193,86),wash(233,244,98,49)][s]||'');
 diagrams.headlights=(s)=>{
  const mode=s===1||s===-1;
  return ground('#183b47')+rect(0,29,600,242,'#233c55')+line('M0 41H600M0 259H600','#94a6b0',3)+line('M0 150H600','#9daab4',3,'24 18')+
   path(mode?'M130 186L590 42V258L130 220Z':'M130 185L328 147 411 145 411 251 130 218Z','#ffe17b80')+
   car(98,201,green,1.2)+car(498,90,blue,.96,180)+
   line('M45 191v22','#ff9088',6)+(s===2?wash(20,162,43,78):'')+
   (s===-1?path('M130 185L328 147 411 145 411 251 130 218Z','#ffe17b90',w,2):'')+
   (mode?line('M180 199L458 91','#ffbd5b',3,'8 9'):'')
 };
 diagrams.stops=s=>ground('#e1efe9')+many(3,i=>group(rect(4,17,188,264,s===i?'#b8e3d8':'#f6fcf9',14,s===i?green:'#c6d8d5',4)+rect(7,179,182,58,road)+
   (i===0?light(161,91,.83)+line('M162 139v39',ink,4):i===1?human(142,112,.84):rect(120,54,49,51,blue,4)+text(145,91,'P',36,w)+line('M145 106v68',ink))+
   side(82,150,[gold,green,blue][i],.88)+line('M17 210h165',w,3,'17 16'),2+200*i,0));
 diagrams.track=(s)=>ground()+rect(0,42,600,216,road)+line('M0 53H600M0 247H600',w,3)+line('M0 149H289M490 149H600',w,3,'22 20')+many(15,i=>rect(350,i*22-5,115,13,'#9b795a',3))+
  line('M372 0V300M440 0V300',ink,12)+line('M372 0V300M440 0V300','#bfd5da',6)+rect(275,34,13,234,w)+line('M281 41V265',red,12,'23 18')+line('M222 151V245',w,6)+car(142,201,green)+dot(281,255,19,navy)+dot(281,255,13,red)+
  ([wash(87,161,146,75),wash(260,30,44,241),wash(342,9,134,281)][s]||'');
 diagrams.exit=(s)=>ground()+path('M131 167Q315 173 431 320H565Q450 120 305 114Z',road)+rect(0,20,600,161,road)+
   line('M0 29H600M0 172H130Q318 181 425 310M329 172Q434 165 548 311M335 172H600',w,3)+line('M0 100H600M149 172H325',w,4,'18 16')+
   arrow(495,140,51)+car(110,135,green,.78)+car(337,64,gold,.78)+car(393,220,blue,.71,30)+arrow(445,251,43,43)+
   ([wash(72,109,91,55),wash(290,35,100,60),wash(343,184,99,69)][s]||'');
 // Compact technical illustrations, drawn on a common 200 × 180 artboard.
 const plate=n=>Object.keys(figures).find(f=>f.split('/').pop().split('.')[0]===String(n));
 const sign=(num)=>{
  const src=plate(num);
  if(!src)return rect(35,40,130,96,w,12,road,3)+text(100,80,'Fig.',18,road)+text(100,113,String(num).split('_')[0],28,ink);
  return `<image href="${plateURL(src,S.original)}" x="16" y="12" width="168" height="156" preserveAspectRatio="xMidYMid meet"/>`
 };
 const rim=(x=100,y=90)=>dot(x,y,65,w,navy,6);
 const xmark=(x,y)=>line(`M${x-16} ${y-16}l32 32m0-32-32 32`,red,11);
 const paper=(c=green)=>rect(43,15,114,149,w,10,navy,5)+rect(59,34,68,15,c,4)+line('M59 66H139M59 85H139M59 104H114',road,5);
 const badge=(title,c=green)=>rect(13,40,174,103,w,11,ink,5)+rect(14,42,171,24,c,6)+dot(49,92,14,skin,navy,3)+path('M26 126Q45 89 71 126Z',navy)+text(116,116,title,34);
 const shield=(c=green)=>path('M100 14Q120 26 163 38L158 98Q151 138 100 163Q49 137 42 98L38 38Q82 27 100 14Z',c,ink,5);
 const clock=(c=green)=>rim()+many(12,i=>group(line('M0-50v6',navy,4),100,90,1,i*30))+line('M100 50V90L130 103',c,9)+dot(100,90,6,navy);
 const eye=()=>path('M13 91Q98-6 187 91Q98 180 13 91Z',w,ink,5)+dot(100,90,34,green,ink,4)+dot(100,90,16,ink)+dot(109,79,6,w);
 const ray=(c=gold)=>many(8,i=>group(line('M0-20v9',c,5),100,28,1,i*45));
 const truck=()=>rect(10,44,115,76,'#e3eff7',6,ink,4)+path('M128 69H164L186 97V120H128Z',green,ink,4)+path('M139 77H160L174 96H139Z',ice,ink,3)+wheel(38,121)+wheel(81,121)+wheel(160,121);
 const cycle=(motor=false)=>wheel(45,115,34)+wheel(157,115,34)+line('M45 115L83 67L109 115H45M109 115L136 63H82M157 115L129 43H150M84 67L78 48H62',green,7)+
  (motor?path('M30 61Q60 43 90 60L123 44L148 67L107 112H75L64 78Z',gold,navy,4):'');
 const hand=(x=95,y=95)=>group(path('M-36 58V26L-67-11Q-66-31-52-23L-31-9V-49Q-27-63-14-55V-67Q-6-82 4-68L6-74Q17-80 23-63L25-53Q39-58 41-45L43 0L32 32V59Z',green,ink,5)+line('M-17-48V-17M4-59V-21M24-44V-19',ink,4)+rect(-42,37,83,25,navy,6),x,y);
 const glassScreen=()=>path('M12 133L29 48Q103 27 173 48L190 133Z',ice,navy,6);
 const tyreIcon=()=>rect(47,16,106,144,navy,30)+many(5,i=>line(`M54 ${32+24*i}l29 14M146 ${32+24*i}l-29 14`,'#7f9cb0',7))+line('M95 19v136M107 19v136',ink,6);
 const clouds=()=>path('M46 81Q11 69 37 44Q46 25 72 33Q99-8 136 33Q177 23 177 59Q177 82 148 82Z','#9cb8cb',ink,5);
 const dial=()=>path('M24 128A79 79 0 1 1 176 128Z',w,navy,6)+many(7,i=>group(line('M0-51v10',i<5?navy:red,6),100,104,1,-90+30*i))+line('M100 104L140 79',red,8)+dot(100,104,10,ink);
 const doc=(label,c=green)=>paper(c)+rect(65,92,111,56,c,10)+text(121,130,label,30,w);
 const shade=()=>rect(9,136,182,11,'#c0d8d8',5);
 const parcel=()=>rect(40,42,120,105,'#df9959',5,navy,5)+rect(86,45,28,45,'#ffe2a6')+line('M51 130h30',navy,5);
 const hospital=()=>rect(25,55,150,99,w,12,navy,5)+line('M72 54V31H128V54',navy,8)+path('M88 73H112V93H132V117H112V137H88V117H68V93H88Z',green);
 const book=(x=100,y=90)=>group(path('M0-43Q-37-65-84-44V51Q-39 33 0 54Q40 35 84 51V-44Q47-64 0-43Z',w,ink,6)+line('M0-40V50M-62-23H-24M-62-4H-24M24-23H62M24-4H62',green,5),x,y);
 const flare=(x,y,c=gold)=>group(path('M0-32L9-13L30-22L19 0L31 21L9 15L0 33L-10 14L-32 22L-22 0L-32-21L-9-13Z',c,ink,4),x,y);
 const cone=()=>path('M47 135L86 21H112L152 135Z','#fb854c',navy,5)+path('M76 58H122L132 85H66Z',w)+rect(26,134,148,19,navy,4);

 const pics={
 triangle:()=>line('M22 146H178M65 136L33 163M133 136L165 163',ink,6)+path('M100 23L24 140H176Z',w,red,13)+path('M100 64L69 118H131Z','#ff8454'),
 handGrip:()=>line('M31 103H165',navy,23)+line('M47 61L134 49L166 84',road,10)+rect(151,65,21,52,red,4)+group(hand(),31,59,.65),
 power:()=>path('M110 10L45 103H92L72 170L160 67H119L145 10Z',gold,navy,5),
 brakeLever:()=>path('M13 135H180V107H119L66 44L43 52L69 107H13Z',navy,ink,4)+line('M47 48L89 97',road,15)+dot(105,115,7,ice),
 horse:()=>path('M41 154L51 89L34 44L71 55L119 29L112 57L165 106L141 133L100 105L86 153Z','#be845c',ink,6)+dot(103,71,6,ink)+line('M45 70L21 130',ink,9),
 check:()=>paper()+status(141,126,true),
 car:()=>shade()+side(100,103,green,1.08),truck,cycle,moto:()=>cycle(true),ped:()=>human(99,93,1.44),cargo:parcel,
 bus:()=>rect(10,44,180,79,gold,13,ink,5)+many(5,i=>rect(21+i*33,57,26,34,glass,4))+wheel(47,124)+wheel(154,124),
 tram:()=>rect(46,45,105,98,gold,10,navy,5)+rect(55,58,87,49,ice,6,navy,4)+line('M47 13H150M64 45L102 13L135 45M67 146L47 165M131 146L151 165',ink,5)+dot(68,125,8,w)+dot(130,125,8,w),
 quad:()=>rect(44,55,112,65,green,15,navy,5)+many(2,i=>rect(15+i*133,36,37,48,tyre,11)+rect(15+i*133,103,37,48,tyre,11))+rect(56,74,52,32,navy,11)+line('M121 60V121',gold,9)+rect(146,82,12,16,ice,3),
 tractor:()=>wheel(55,107,45)+wheel(156,124,27)+path('M19 54H47V24H98L111 73H170V95H96L72 52Z',green,navy,5)+path('M56 31H92L100 64H89L72 44H56Z',ice)+line('M132 64V34',ink,8),
 scooter:()=>wheel(48,139,15)+wheel(158,139,15)+line('M48 139H129L148 111L156 139M145 110L120 35H90',green,9),
 trailer:()=>trailer(90,99,.94),tow:()=>side(143,102,green,.61)+trailer(43,101,.52),towbar:()=>rect(0,51,59,80,gold,9,ink,4)+rect(148,39,58,96,green,10,ink,4)+line('M57 99H151',ink,10)+dot(100,98,17,ice,ink,6)+line('M61 114Q102 174 148 116',ink,4,'5 7'),
 load:()=>parcel()+line('M53 39V153M144 39V153',green,9)+rect(16,147,168,12,navy,4),
 dog:()=>path('M63 40L23 22L17 91L50 87Q46 159 99 157Q158 160 153 85L183 98L176 20L139 41Q111 10 63 40Z','#ce8b59',ink,5)+dot(78,75,7,ink)+dot(125,75,7,ink)+dot(102,116,29,'#ffe9cb')+dot(102,99,10,ink)+line('M102 107V119L88 128M102 119L115 127',ink,4),
 head:()=>group(helmet(100,88,.93)),vest:()=>path('M34 57L68 19Q98 88 132 19L166 57L148 92L163 160H37L52 92Z','#f1dc49',navy,5)+line('M54 102H146M46 132H154',w,12)+line('M100 58V158',navy,4),
 jacket:()=>path('M65 15L19 44L9 137L40 144L54 75L47 161H154L145 75L158 144L190 136L179 45L136 15L100 46Z',blue,ink,5)+line('M100 51V156M15 99L46 104M151 103L185 97',gold,9)+line('M31 51L60 34M140 34L171 51',ice,12),
 gloves:()=>hand(),boots:()=>path('M44 21H115L110 103L166 122Q190 137 171 150H27L40 114Z',navy,ink,5)+line('M47 49H111M45 77H105',gold,9)+line('M35 134H174',ice,5)+dot(86,110,12,road),
 belt:()=>rect(55,18,89,145,blue,23,ink,5)+dot(96,52,24,skin,navy,4)+path('M58 148V94Q97 61 136 94V148Z',w)+line('M44 69L129 139H54',gold,12)+rect(118,131,22,17,red,4),
 child:()=>rect(49,16,101,142,glass,29,ink,4)+dot(100,66,21,skin)+rect(72,90,56,55,ice,16)+line('M74 81L100 120L126 81M64 117H138',gold,8)+rect(86,111,28,21,red,6),
 adult:()=>human(68,89,1.3)+human(136,113,.83,green),pads:()=>shield(blue)+flare(100,90),
 crash:()=>side(44,110,green,.53)+'<g transform="translate(156 110) scale(-1 1)">'+side(0,0,gold,.53)+'</g>' +flare(100,89),
 done:()=>shield()+line('M67 85L92 111L138 60',w,13),clock,
 watch:()=>clock()+line('M98 13V4M83 3H114',ink,7),
 speed:dial,look:eye,mirror:()=>rect(21,40,158,84,ice,23,navy,8)+line('M86 46L61 115M111 45L134 117',w,5)+car(110,89,gold,.49,-90)+line('M75 132H129',navy,10),
 lane:()=>rect(14,9,172,162,road,9)+line('M29 12V168M169 12V168',w,4)+line('M99 10V170',w,5,'20 16')+arrow(136,127,83,-90)+arrow(62,127,83,-90),
 curve:()=>line('M50 180Q42 55 209 38',road,96)+line('M50 180Q42 55 209 38',w,4,'16 12')+car(85,139,green,.65,-62),
 bend:()=>side(100,108,blue,1.07)+arrow(99,34,67,0,red,7)+line('M34 151h132',navy,5,'12 10'),
 rail:()=>many(6,i=>line(`M50 ${24+i*26}H152`,'#b67e53',12))+line('M71 12V167M132 12V167',navy,9),
 junction:()=>rect(55,0,90,180,road)+rect(0,45,200,90,road)+car(121,144,green,.54,-90)+car(164,70,gold,.52,180),
 queue:()=>many(3,i=>car(100,30+i*60,[blue,gold,green][i],.91)),
 gap:()=>car(47,96,green,.78)+car(154,96,gold,.78)+dim(46,51,110,navy),
 signpost:()=>line('M96 35V156',navy,9)+path('M19 23H151L187 54L151 85H19Z',green,ink,4)+arrow(54,55,85),
 oncoming:()=>car(131,51,gold,1,180)+car(65,129,green)+arrow(71,51,42,180,navy)+arrow(130,129,46,0,navy),
 left:()=>line('M130 160V98Q130 53 73 53H39',navy,10)+arrow(89,53,54,180,navy,10)+car(131,124,green,.68,-90),
 passRight:()=>car(61,62,gold,.85,-110)+line('M67 169Q148 166 148 96V27',green,8)+arrow(148,75,45,-90,green,8),
 uturn:()=>line('M46 157V82A54 54 0 0 1 154 82V147',green,12)+arrow(154,96,54,90,green,9),
 reverse:()=>car(115,79,green,1.25)+arrow(157,134,124,180,navy,8),
 door:()=>car(98,97,blue,1.71)+path('M128 56L78 11L66 18L101 56Z',gold,navy,5)+bike(32,23),
 key:()=>dot(57,88,36,gold,ink,6)+dot(54,88,10,w,ink,5)+line('M97 88H174M146 88V110M167 88V116',ink,13),
 red:()=>light(100,90,1.43,0),amber:()=>light(100,90,1.43,1),go:()=>light(100,90,1.43,2),
 crossing:()=>rect(0,15,200,150,road,8)+zebra(70,36)+human(132,88,.87),
 horn:()=>path('M33 76H74L117 35V145L74 104H33Z',gold,navy,6)+line('M142 62Q169 90 142 118M159 40Q201 91 159 140',ink,6),
 whistle:()=>dot(62,97,41,green,ink,5)+path('M47 56H174V89L100 115L70 97Z',green,ink,5)+dot(59,97,19,ink)+line('M98 43V16M124 46L145 25',blue,6),
 officer:()=>human(103,97,1.27,navy)+path('M75 42L67 25Q100 8 139 25L129 42Z',w,ink,4)+line('M78 42H129M83 97L123 123',w,7)+dot(38,89,22,red,w,7)+line('M39 114L47 147',ink,7),
 stopsignal:()=>rect(30,81,143,18,w,7,ink,3)+dot(65,88,47,w,navy,4)+dot(65,88,35,red),
 beam:()=>path('M27 67L176 19V157L27 112Z','#ffd472')+rect(16,58,46,65,glass,14)+line('M74 89H167',w,5),
 reflect:()=>rect(133,29,38,124,red,8,ink,5)+arrow(24,62,92,0,navy,7)+arrow(120,119,92,180,'#d58b23',7),
 bulb:()=>dot(100,71,48,gold,ink,5)+rect(78,107,44,44,road,9,ink,4)+line('M84 120H117M84 134H117',w,4)+line('M94 103L77 69L100 80L121 69L106 101',ink,5),
 plate:()=>rect(14,55,172,68,w,8,ink,5)+rect(17,58,20,62,blue)+rect(163,58,20,62,blue)+text(100,98,'AA 123',29),
 night:()=>dot(103,88,62,navy)+dot(138,58,56,'#ecf5f4')+path('M127 38L135 57L155 66L135 75L127 94L119 75L99 66L119 57Z',gold),
 fog:()=>side(100,112,blue,.83)+many(4,i=>line(`M${15+i%2*20} ${49+26*i}h145`,'#9cb6c1',13)),
 rain:()=>clouds()+many(4,i=>line(`M${60+i*31} 99l-20 50`,blue,8)),
 snow:()=>many(6,i=>group(line('M0 0V-69M-17-52L0-33L17-52',blue,7),100,90,1,60*i)),
 wind:()=>line('M23 67H132Q191 64 169 34Q146 14 130 34M43 92H172M22 116H108Q149 118 129 149Q108 169 94 146',blue,9),
 water:()=>wheel(94,71,49)+many(2,i=>line(`M8 ${128+i*21}q21-19 45 0t45 0t45 0t45 0`,blue,7)),
 slope:()=>path('M14 68L189 132V155H14Z',road)+group(side(0,0,gold,.82),108,73,1,20),
 tunnel:()=>path('M17 151V95A83 77 0 1 1 183 95V151Z',road,ink,4)+path('M39 151V96A61 55 0 1 1 161 96V151Z',ink)+path('M58 153L86 99H112L142 153Z','#7e94a5')+line('M100 116v22',w,4),
 steering:()=>dot(100,90,64,'none',ink,15)+line('M43 78L100 100L158 78M100 93V150',ink,14)+dot(100,94,23,road,ink,4),
 tyre:tyreIcon,shock:()=>line('M100 20V160',navy,12)+line('M72 42L128 60L72 76L128 92L72 108L128 124L72 137',green,8)+line('M74 19H126M74 158H126',ink,10),
 wrench:()=>path('M109 65Q100 14 158 18L135 46L157 62L181 34Q196 91 140 94L61 158Q22 172 23 137Z',road,navy,6)+dot(47,140,8,ice),
 brake:()=>dot(100,90,63,'#acbdc6',navy,6)+dot(100,90,25,ice,ink,5)+many(8,i=>group(dot(0,-45,5,road),100,90,1,45*i))+path('M129 24Q191 69 151 148L121 117Q146 81 110 52Z',red,ink,5),
 pedal:()=>line('M112 15L92 100',ink,13)+rect(44,74,110,78,road,15,ink,5)+many(4,i=>line(`M${61+i*24} 92v43`,ice,5)),
 drift:()=>line('M83 164Q100 100 30 55M146 154Q156 80 96 24',road,8,'14 13')+car(114,66,blue,.95,-47),
 spring:()=>wheel(100,115,41)+line('M24 50H176M70 65H130',green,12),
 air:()=>path('M19 155V68Q30 19 95 18Q155 17 178 64V158Z',road)+dot(100,89,53,w,navy,4)+line('M100 92L137 65',red,7)+text(100,125,'bar',23),
 fuel:()=>rect(32,20,87,134,green,9,ink,5)+rect(46,36,59,48,ice,5,ink,4)+line('M115 82Q137 77 137 100V123A16 19 0 0 0 170 123V67L142 38M27 157H130',ink,9),
 exhaust:()=>rect(20,65,72,48,road,9,ink,4)+line('M87 89H133',ink,22)+dot(161,80,17,'#90a9b5')+dot(176,107,17,'#b1c6cb')+dot(183,54,12,'#b1c6cb'),
 wipe:()=>glassScreen()+line('M54 131L113 69M140 131L161 84',ink,8)+line('M62 90L142 55M126 94L182 70',navy,6),
 waste:()=>path('M46 54H154L139 160H61Z',green,ink,5)+line('M34 45H166M75 24H125',navy,13)+line('M84 78V137M117 78V137',ice,7),
 leaf:()=>path('M33 143Q5 24 171 20Q184 147 33 143Z',green,ink,6)+line('M21 160L135 51M98 91H134M67 111V71',mint,6),
 cone,fire:()=>path('M93 14Q96 51 59 72L55 52Q-4 153 100 164Q188 154 156 62L140 79Z',red,ink,4)+path('M100 78Q45 143 100 157Q155 147 100 78Z',gold),
 medical:hospital,call:()=>rect(46,9,108,162,ink,14)+rect(55,23,90,119,ice,5)+text(100,95,'112',40)+dot(100,156,6,w),
 phone:()=>rect(50,9,100,162,navy,13)+rect(58,26,84,113,w,5)+rect(73,51,58,37,green,7)+dot(100,154,6,ice)+dot(143,34,19,red)+text(143,43,'!',26,w),
 stophand:()=>hand()+xmark(154,122),position:()=>line('M19 142H182',navy,9)+dot(51,109,17,skin,ink)+line('M77 119H154L176 129',blue,19),
 bandage:()=>group(rect(-81,-27,162,54,'#f5cb91',24,ink,4)+rect(-27,-27,54,54,w,4,ink,4)+line('M-14 0H14M0-14V14',green,8),100,90,1,-35),
 sleep:()=>eye().replace(/<circle[^>]*>/g,'')+line('M26 92Q99 138 172 92',ink,8)+text(149,48,'Zz',36),
 alcohol:()=>path('M46 21H154Q171 106 100 106Q29 106 46 21Z',w,ink,5)+line('M100 108V149M73 151H127',ink,8)+path('M53 51H147Q142 96 100 96Q57 96 53 51Z',red),
 pill:()=>group(rect(-76,-32,152,64,w,32,ink,6)+path('M0-29H42A29 29 0 0 1 42 29H0Z',red),100,90,1,-36),
 meal:()=>rim()+dot(100,90,41,ice)+line('M19 28V149M12 32V62H26V32M179 35V146',ink,6),
 cert:()=>doc('✓'),warn:()=>doc('!',red),law:book,record:paper,
 money:()=>dot(100,89,65,gold,ink,5)+dot(100,89,51,'none','#d5892b',4)+text(98,116,'€',79),
 court:()=>path('M20 53L100 16L180 53Z',green,navy,5)+many(4,i=>rect(35+39*i,69,14,66,navy,4))+line('M24 148H176',ink,12),
 calendar:()=>rect(24,31,152,121,w,12,navy,5)+rect(26,35,148,34,green,6)+line('M64 18V44M132 18V44',ink,10)+many(6,i=>rect(50+i%3*40,82+Math.floor(i/3)*31,20,18,i===4?red:ice,3)),
 camera:()=>rect(20,50,160,103,navy,16)+rect(61,30,78,29,navy,7)+dot(100,103,36,ice,road,5)+dot(100,103,20,glass)+dot(110,94,6,w)+dot(155,74,7,gold),
 mass:()=>path('M56 65H144L172 151H28Z',road,ink,5)+dot(100,43,22,'none',ink,10)+text(100,128,'kg',44,w),
 track:()=>dim(25,118,150,navy)+line('M25 67H175',green,8)+many(7,i=>line(`M${25+i*25} 50v18`,navy,4)),
 mirrorCheck:()=>pics.mirror()+status(155,128,true)
 };
 function mini(key){
  if(/^\d/.test(key))return sign(key);
  if(key.startsWith('card:'))return badge(key.slice(5));
  if(key.startsWith('doc:'))return doc(key.slice(4));
  if(key.startsWith('num:'))return text(100,108,key.slice(4),42,navy);
  if(!Object.prototype.hasOwnProperty.call(pics,key))throw new Error('Missing component '+key);
  return pics[key]()
 }
 function strip(seq,sel){
  const n=seq.length,width=600/n;
  return ground('#dcebe9')+seq.map((u,i)=>group(rect(4,4,width-8,292,i===sel?w:'#f2f8f8',17,i===sel?green:'#c6d9d7',i===sel?5:1)+
    `<svg x="12" y="12" width="${width-24}" height="214" viewBox="0 0 200 180" overflow="hidden">${mini(u)}</svg>`,i*width,0)).join('')
 }
 function draw(d,i,p,o){
  return svg(d.pics?strip(d.pics,i):diagrams[d.kind](i,p,{...o,name:d.name||d.kind}))
 }
 return {draw,mini}
})();
