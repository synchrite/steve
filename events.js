// Couch Royale match events and bosses.
// Classic script, loaded after the main inline script. It wraps the game's global functions and never
// touches the main file: remove the <script> tag and the game is exactly as before.
// Testing: EVENTS.force('moon'), EVENTS.force('granny'), EVENTS.current(), EVENTS.list, EVENTS.bosses
(function(){
'use strict';
const warned={};
const safe=(k,f,d)=>{try{return f();}catch(e){if(!warned[k]){warned[k]=1;console.warn('[events] '+k,e);}return d;}};
const live=()=>!!(M&&M.phase==='play'&&!M.ended&&!M.spect);
const in3d=()=>!!(M.view3d&&useX()&&window.X3D&&X3D.project);
const cd=(s,k,dt,lo,hi)=>{if(s[k]==null)s[k]=rnd(lo,hi);s[k]-=dt;if(s[k]<=0){s[k]=rnd(lo,hi);return true;}return false;};
const zp=()=>{try{return typeof ZP==='number'?ZP:1;}catch(_){return 1;}};   // map zoom: world units to TV pixels
const spec=id=>SPEC.find(q=>q.id===id)||SPEC[0];
const vis=()=>M.enemies.filter(e=>!e.hidden);
const free=(x,y)=>x>12&&y>12&&x<MW-12&&y<MH-12&&solidAt(x,y)===0;
function spotNear(o,lo,hi){for(let i=0;i<14;i++){const a=rnd(0,6.28),r=rnd(lo,hi),x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r*.8;if(free(x,y)&&!inStorm({x,y}))return {x,y};}return {x:clamp(o.x+rnd(-lo,lo),14,MW-14),y:clamp(o.y+rnd(-lo,lo),14,MH-14)};}
// bags of bux are ordinary pickups, so autoplay, clicking and both views already understand them
if(!KITS.coin)KITS.coin={n:'a bag of bux',c:'#7fe8ff',i:'$'};
const coin=(x,y)=>{if(M.kits&&M.kits.length<70)M.kits.push({x:clamp(x,10,MW-10),y:clamp(y,10,MH-10),k:'coin'});};
const say2=(who,t,c)=>feed(who+': '+t,c||'#cfd3dd');
const ptxt=(o,s)=>M.fx.push({t:'txt',x1:o.x,y1:o.y,s,life:.6});
function nearClick(o,bx,by,r){if(in3d()){const q=X3D.project(o.x,o.y,4);return !!q&&Math.hypot(TX+q.x*TW-bx,TY+q.y*TH-by)<r;}const p=W2S(o.x,o.y);return Math.hypot(p.x-bx,p.y-by)<r;}
const world=(bx,by)=>in3d()&&X3D.pick?(X3D.pick((bx-TX)/TW,(by-TY)/TH)||S2W(bx,by)):S2W(bx,by);
function newFoe(o,x,y){const sk=pick(SKINS);let nm=(o&&o.name)||sk.n+ri(1,99);while(M.enemies.some(e=>e.name===nm))nm+=ri(1,9);
 return Object.assign({skin:sk,x,y,hp:100,sh:0,hidden:false,bush:null,home:{x,y},t:rnd(0,2),fire:rnd(.8,1.6),skill:rnd(.35,.55),flash:0,state:'idle',alert:9},o||{},{name:nm});}
function disc(p,r,fill,line){b.fillStyle=fill;b.beginPath();b.arc(p.x,p.y,Math.max(.5,r),0,7);b.fill();if(line){b.strokeStyle=line;b.lineWidth=1;b.stroke();}}
const reload=(s,id,dt)=>{if(!live())return;if(M.wpn){s.rl=1.1;return;}s.rl=(s.rl==null?0:s.rl)-dt;if(s.rl<=0){M.wpn={...spec(id)};s.rl=1.1;}};

// ================= events =================
// hooks: start(s) pre(dt,s,me,snap) post(dt,s,me,snap) dmg(d,s) hit(e,d,s,by) dead(e,s) click(bx,by,s)
//        under(P,t,s) over(P,t,s) (map space) screen(P,t,s) (TV space) hud(L,T,W2,H2,s) end(win,s)
const EV=[
{id:'moon',i:'🌙',n:'Moon Shoes',c:'#cfe0ff',d:'Low gravity. Everyone bounces, wings last forever. Shoot them at the top of a bounce for extra damage.',
 pre(dt,s){if(M.phase==='glide'&&M.glide<3.2)M.glide-=dt*.45;if(!live())return;M.flyCD=Math.min(M.flyCD,1);if(M.fly>(s.pf||0)+.3)M.fly*=1.7;s.pf=M.fly;},
 post(dt,s){for(const e of M.enemies)if(!e.hidden&&!e.boss){e.ph=e.ph||rnd(.1,6);e.jz=Math.abs(Math.sin(M.t*2.1+e.ph))*9;}if(cd(s,'q',dt,14,26)){const e=pick(vis());if(e)say2(e.name,pick(['i cant come down','this is so slow','weeeeee','my legs are over there']));}},
 dmg:d=>d*.8,hit:(e,d)=>(e.jz||0)>6?(ptxt(e,'AIRBORNE!'),d*1.7):d,
 under(P,t){for(const e of vis()){if(!(e.jz>1))continue;const p=P(e);R(p.x-3,p.y+4,7,1,'rgba(0,0,0,.35)');}}},

{id:'bux2',i:'💎',n:'Double Bux Hour',c:'#7fe8ff',d:'All bux count double. Bags of it are lying around, and everybody wants yours.',
 start(s){for(let i=0;i<16;i++){const a=rnd(0,6.28),r=rnd(30,290);coin(M.cx0+Math.cos(a)*r,M.cy0+Math.sin(a)*r);}},
 post(dt,s,me){if(!live())return;M.lull=(M.lull||0)+dt*.5;if(cd(s,'c',dt,4,7)){const q=spotNear(me,30,80);coin(q.x,q.y);}},
 dead(e){coin(e.x+3,e.y+2);},dmg:d=>d*1.1},

{id:'confused',i:'🤪',n:'Everybody Is Confused',c:'#ffd25a',d:'Nobody read the instructions. They mostly hit each other.',
 post(dt,s){for(const e of M.enemies)if(!e.noob&&!e.boss){e.noob=true;if(Math.random()<.5){e.beat=pick(BEATS);e.note=ri(0,5);}}
  if(live()&&cd(s,'ff',dt,.5,1.1)){const a=pick(vis().filter(e=>!e.boss));if(a){const z=vis().filter(e=>e!==a&&!e.boss&&dist(e,a)<70).sort((p,q)=>dist(p,a)-dist(q,a))[0];if(z){M.fx.push({t:'shot',x1:a.x,y1:a.y,x2:z.x,y2:z.y,life:.08,c:'#ffe08a'});hitEnemy(z,rnd(16,34),a);if(Math.random()<.25)say2(a.name,pick(['oops','sorry','which one is me','are we on the same team','i thought that was a tree']));}}}},
 dmg:d=>d*1.8},

{id:'sniper',i:'🎯',n:'Sniper Sunday',c:'#c8d0d8',d:'Long rifles for everyone, and yours reloads itself. A red line means somebody is lining up a shot on you.',
 pre(dt,s){reload(s,'sniper',dt);},
 post(dt,s,me){for(const e of M.enemies){if(e.hidden||e.boss||e.noob)continue;if(dist(e,me)<165)e.alert=Math.max(e.alert||0,1.5);if(e.fire>(e._f||0)+.3)e.fire*=2;e._f=e.fire;}},
 dmg:d=>d*1.75,
 hit:(e,d)=>e.state==='fight'&&e.fire<.8?(e.fire=1.6,ptxt(e,'SHOT FIRST!'),d*1.3):d,
 over(P,t){const m=P(M.squad[0]);for(const e of vis()){if(e.state!=='fight'||e.noob||e.boss||e.fire>.8)continue;const p=P(e);b.strokeStyle='rgba(255,40,40,'+(.75-e.fire*.6)+')';b.lineWidth=1;b.beginPath();b.moveTo(p.x,p.y);b.lineTo(m.x,m.y);b.stroke();}}},

{id:'snow',i:'❄️',n:'Snowball Fight',c:'#dff4ff',d:'Snow cannons only. Three hits freezes somebody solid. Click the snow off your TV.',
 start(s){s.sp=[];s.fl=Array.from({length:46},()=>[Math.random(),Math.random(),rnd(.5,1.4)]);},
 pre(dt,s){reload(s,'snow',dt);},
 post(dt,s,me,snap){for(const e of M.enemies)if(e.froz>0){e.froz-=dt;const q=snap&&snap.pos.get(e);if(q){e.x=q[0];e.y=q[1];}e.fire=Math.max(e.fire,.5);}for(const q of s.sp)q.t-=dt;s.sp=s.sp.filter(q=>q.t>0);},
 hit(e,d){if(e.boss)return d;e.snow=(e.snow||0)+1;if(e.snow>=3&&!(e.froz>0)){e.snow=0;e.froz=2.4;ptxt(e,'FROZEN!');beep(1500,.08,'triangle',.03);}return e.froz>0?d*1.35:d;},
 dmg(d,s){if(d>2&&s.sp.length<6&&Math.random()<.5)s.sp.push({x:rnd(TX+24,TX+TW-24),y:rnd(TY+22,TY+TH-34),r:rnd(9,17),t:5});return d*.95;},
 click(bx,by,s){const n=s.sp.length;s.sp=s.sp.filter(q=>Math.hypot(q.x-bx,q.y-by)>q.r);if(s.sp.length<n){beep(1700,.04,'sine',.02);M.fx.push({t:'ring',x1:world(bx,by).x,y1:world(bx,by).y,life:.3});}},
 over(P,t,s){for(const e of vis())if(e.froz>0){const p=P(e);disc({x:p.x+1,y:p.y+1},4.5,'#eaf6ff');disc({x:p.x+1,y:p.y-5},3.2,'#fff');R(p.x,p.y-6,1,1,'#111');R(p.x+2,p.y-6,1,1,'#111');R(p.x+1,p.y-5,3,1,'#ff8a2a');}},
 screen(P,t,s){for(const f of s.fl)R(TX+((f[0]*TW+Math.sin(t+f[1]*9)*6)%TW+TW)%TW,TY+(f[1]*TH+t*22*f[2])%TH,1,1,'#fff');
  for(const q of s.sp){const a=Math.min(1,q.t);b.globalAlpha=a*.96;disc(q,q.r,'#f4fbff');disc({x:q.x-q.r*.7,y:q.y+q.r*.4},q.r*.45,'#f4fbff');disc({x:q.x+q.r*.8,y:q.y-q.r*.3},q.r*.4,'#e2f1fb');R(q.x-1,q.y+q.r,2,q.r*(1-q.t/5)*1.3,'#e2f1fb');b.globalAlpha=1;}}},

{id:'dogs',i:'🐕',n:'Dog Park',c:'#c98f4e',d:'Someone left the gate open. Click a dog to make friends and it will bowl people over for you.',
 start(s){const N=['Biscuit','Mr. Pickles','Waffles','Colonel Barkley','Nugget','Toast','Meatball','Duchess'];s.dogs=N.map((n,i)=>({n,x:M.cx0+rnd(-120,120),y:M.cy0+rnd(-120,120),c:['#c98f4e','#f4f1e8','#5a3e28','#2a2a30','#d8b080','#e8c070','#8a5a2e','#cfcfd6'][i],t:0,bud:0,f:1}));},
 post(dt,s,me){if(!live())return;if(!s.near){s.near=1;s.dogs.forEach(g=>{const q=spotNear(me,40,110);g.x=q.x;g.y=q.y;});}
  for(const g of s.dogs){g.t-=dt;if(g.bud>0)g.bud-=dt;if(dist(g,me)>170){const q=spotNear(me,80,110);g.x=q.x;g.y=q.y;}
   if(!g.tg||g.t<=0||(g.tg!==me&&!M.enemies.includes(g.tg))){const es=vis().filter(e=>dist(e,g)<(g.bud>0?170:90)&&!e.boss).sort((a,c)=>dist(a,g)-dist(c,g));g.tg=g.bud>0?(es[0]||me):(Math.random()<.45||!es.length?me:pick(es));g.t=rnd(2,4);}
   const d=dist(g,g.tg),sp=g.rest>0?14:g.bud>0?62:44;if(g.rest>0){g.rest-=dt;g.x+=Math.cos(g.ra)*sp*dt;g.y+=Math.sin(g.ra)*sp*dt;continue;}
   g.f=g.tg.x<g.x?-1:1;if(d>6)moveTo(g,g.tg.x,g.tg.y,sp,dt);else{g.rest=rnd(1.2,2.4);g.ra=rnd(0,6.28);g.t=0;
    if(g.tg===me){if(!me.down){me.hp=Math.min(100,me.hp+5);ptxt(me,'*lick*');if(g.bud<=0&&Math.random()<.22&&run.drool&&run.drool.filter(q=>q.tv).length<3)run.drool.push({x:rnd(TX+40,TX+TW-40),y:rnd(TY+30,TY+TH-40),r:7,hp:.6,tv:true});}}
    else{g.tg.flinch=1;g.tg.fire=Math.max(g.tg.fire,1.2);if(g.bud>0){hitEnemy(g.tg,42,me);ptxt(g.tg,'BOWLED!');}else ptxt(g.tg,'*lick*');beep(420,.05,'square',.02);}}}},
 click(bx,by,s){const g=s.dogs.find(g=>nearClick(g,bx,by,10));if(g&&g.bud<=0){g.bud=22;g.tg=null;big(`${g.n.toUpperCase()} IS ON YOUR SIDE`,'#ffb060',1.2);feed(pick([`Steve: who's a good ${g.n}`,`${g.n}: *tail helicopter*`]),'#ffb060');beep(700,.06,'triangle',.04);}},
 dmg:d=>d*1.2,
 over(P,t,s){for(const g of s.dogs){const p=P(g),f=g.f||1,l=Math.floor(t*9+g.x)%2;R(p.x-4,p.y-1,8,4,g.c);R(p.x+(f>0?3:-6),p.y-4,4,4,g.c);R(p.x+(f>0?6:-6),p.y-3,1,1,'#111');R(p.x+(f>0?3:-3),p.y-5,1,2,'#3a2a1a');R(p.x-3,p.y+3,1,1+l,'#3a2a1a');R(p.x+2,p.y+3,1,2-l,'#3a2a1a');R(p.x+(f>0?-6:4),p.y-2-l,2,1,g.c);if(g.bud>0){R(p.x-2,p.y+1,5,1,'#ff5a7a');R(p.x-1,p.y-9,1,1,'#ff5a7a');R(p.x+1,p.y-9,1,1,'#ff5a7a');R(p.x-1,p.y-8,3,1,'#ff5a7a');R(p.x,p.y-7,1,1,'#ff5a7a');}}}},

{id:'speedy',i:'👟',n:'Speedy Shoes',c:'#7fe0a0',d:'Everybody moves at almost double speed. Nobody asked for this.',
 post(dt,s,me,snap){if(!live()||!snap)return;const push=(o,f)=>{const q=snap.pos.get(o);if(!q)return;const dx=o.x-q[0],dy=o.y-q[1];if(Math.hypot(dx,dy)>12||!dx&&!dy)return;const x=clamp(o.x+dx*f,10,MW-10),y=clamp(o.y+dy*f,10,MH-10);if(!M.fps||!o.me||solidAt(x,y)===0){o.x=x;o.y=y;}};
  M.squad.forEach(a=>{if(!a.down&&!a.out&&!(a.me&&M.ride))push(a,.75);});M.enemies.forEach(e=>push(e,.8));
  if(cd(s,'tr',dt,.12,.2)){M.fx.push({t:'dash',x1:me.x,y1:me.y,life:.3});const e=pick(vis());if(e)M.fx.push({t:'dash',x1:e.x,y1:e.y,life:.3});}},
 dmg:d=>d*1.05},

{id:'lootrain',i:'🎁',n:'Loot Rain',c:'#ff9ae0',d:'Supplies fall out of the sky all match. So do refrigerators. Watch the shadows.',
 start(s){s.f=[];},
 post(dt,s,me){if(!live())return;if(cd(s,'n',dt,.55,1.05)&&s.f.length<9){const e=pick(vis()),o=Math.random()<.3&&e?e:me,q=spotNear(o,6,85);s.f.push({...q,t:1.3,k:pick(['med','shield','shield','nade','nade','coin','coin','wpn','fridge','fridge',Math.random()<.4?'heli':'med'])});}
  for(const f of [...s.f]){f.t-=dt;if(f.t>0)continue;s.f.splice(s.f.indexOf(f),1);M.fx.push({t:'ring',x1:f.x,y1:f.y,life:.4});
   if(f.k==='fridge'){beep(70,.2,'sawtooth',.05);M.fx.push({t:'boom',x1:f.x,y1:f.y,life:.5});for(const e of vis())if(dist(e,f)<13){hitEnemy(e,90,me);feed(`A refrigerator landed on ${e.name}`,'#ffb060');}if(dist(me,f)<9&&!me.down){dmg(me,12);feed('Steve: who is throwing FRIDGES','#9fe07f');}coin(f.x+4,f.y);}
   else if(f.k==='wpn'){(M.drops||(M.drops=[])).push({x:f.x,y:f.y,w:pick(SPEC),life:22});}else if(M.kits.length<70)M.kits.push({x:f.x,y:f.y,k:f.k});}},
 dmg:d=>d*1.45,
 under(P,t,s){for(const f of s.f){const p=P(f);disc(p,(3+(1.3-f.t)*5)*zp(),f.k==='fridge'?'rgba(0,0,0,.5)':'rgba(0,0,0,.25)',f.k==='fridge'?'#ff5a5a':'#ffffff88');}},
 over(P,t,s){for(const f of s.f){const p=P(f),y=p.y-f.t*85;if(y<TY-14)continue;if(f.k==='fridge'){R(p.x-4,y-14,9,15,'#e8ecf0');R(p.x-4,y-8,9,1,'#9aa0a6');R(p.x+3,y-12,1,3,'#777');}else{R(p.x-5,y-13,11,3,'#ff9ae0');R(p.x-4,y-10,1,4,'#fff');R(p.x+4,y-10,1,4,'#fff');R(p.x-3,y-6,7,6,(KITS[f.k]||{c:'#ffc23a'}).c);}}}},

{id:'bighead',i:'🎈',n:'Big Head Mode',c:'#ffb27a',d:'Enormous heads. Half your hits are headshots now. Yours is enormous too.',
 post(dt,s,me,snap){if(snap)for(const e of M.enemies){const q=snap.pos.get(e);if(q&&!e.boss){e.x-=(e.x-q[0])*.28;e.y-=(e.y-q[1])*.28;}}},
 hit:(e,d)=>Math.random()<.5&&!e.boss?(ptxt(e,'BONK!'),beep(1300,.03,'square',.02),d*1.8):d,dmg:d=>d*1.35,
 over(P,t){for(const e of vis()){if(e.boss)continue;const p=P(e),k=e.skin||{},w=Math.round(Math.sin(t*5+e.x)*1.5),y=p.y-15-Math.round(e.jz||0);R(p.x-5+w,y,12,11,'#0006');R(p.x-5+w,y-1,12,11,e.flash>0?'#fff':k.h||'#e8b890');R(p.x-5+w,y-1,12,3,k.a||'#5a3e28');R(p.x-3+w,y+4,2,2,'#111');R(p.x+3+w,y+4,2,2,'#111');R(p.x-1+w,y+8,5,1,'#7a2a2a');}
  const m=M.squad[0];if(m&&!m.down&&!m.out){const p=P(m),y=p.y-16-(M.fly>0?3:0),w=Math.round(Math.sin(t*4)*1.5);b.fillStyle='rgba(210,235,255,.55)';b.fillRect(p.x-7+w,y-2,15,14);R(p.x-4+w,y+1,9,9,'#e8b890');R(p.x-4+w,y,9,3,'#5a3e28');R(p.x-2+w,y+5,1,2,'#111');R(p.x+2+w,y+5,1,2,'#111');R(p.x-5+w,y-1,3,1,'#fff');}}},

{id:'fog',i:'🌫️',n:'Fog Machine',c:'#b8c4cc',d:'Somebody left the fog machine on. Click anywhere to blow a hole in it.',
 start(s){s.h=[];},
 post(dt,s,me){for(const q of s.h)q.t-=dt;s.h=s.h.filter(q=>q.t>0);if(!live())return;for(const e of M.enemies){if(e.boss)continue;const d=dist(e,me),lit=s.h.some(q=>dist(q,e)<34);if(lit&&e.hidden)e.hidden=false;if(d>48&&!lit)e.fire=Math.max(e.fire,.45);}},
 click(bx,by,s){const w=world(bx,by);s.h.push({x:w.x,y:w.y,t:3.6});if(s.h.length>7)s.h.shift();},
 hit(e,d,s){return dist(e,M.squad[0])>62&&!s.h.some(q=>dist(q,e)<34)?d*.55:d;},dmg:d=>d*1.35,
 screen(P,t,s){const c=s.cv||(s.cv=document.createElement('canvas'));if(c.width!==TW){c.width=TW;c.height=TH;}const g=c.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,TW,TH);g.fillStyle='rgba(186,198,206,.9)';g.fillRect(0,0,TW,TH);
  for(let i=0;i<9;i++){g.fillStyle=i%2?'rgba(214,224,230,.35)':'rgba(150,164,174,.3)';g.beginPath();g.ellipse(((i*61+t*(9+i))%(TW+90))-45,(i*37)%TH,46,15,0,0,7);g.fill();}
  g.globalCompositeOperation='destination-out';const hole=(o,r,a)=>{const p=P(o),x=p.x-TX,y=p.y-TY,q=g.createRadialGradient(x,y,r*.35,x,y,r);q.addColorStop(0,'rgba(0,0,0,'+a+')');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
  hole(M.squad[0],62*zp(),1);for(const q of s.h)hole(q,42*zp()*Math.min(1,q.t/1.2+.35),Math.min(1,q.t));g.clearRect(TW-46,TH-46,46,46);b.drawImage(c,TX,TY);}},

{id:'goose',i:'🪿',n:'Golden Goose',c:'#ffc23a',d:'There is a golden goose on the loose. Click it. It is worth a fortune and it knows it.',
 start(s){s.left=2;s.wait=6;},
 post(dt,s,me){if(!live())return;const g=s.g;if(!g){s.wait-=dt;if(s.wait<=0&&s.left>0){s.left--;const q=spotNear(me,55,80);s.g={...q,hp:100,t:34,a:rnd(0,6.28),h:0,f:1};big('🪿 HONK! GOLDEN GOOSE!','#ffc23a',1.8);feed('The Golden Goose is here. CLICK IT!','#ffc23a');beep(330,.12,'sawtooth',.05);setTimeout(()=>beep(300,.18,'sawtooth',.05),140);}return;}
  g.t-=dt;if(g.h>0)g.h-=dt;const d=dist(g,me);if(cd(g,'tn',dt,.5,1.2)||d<30)g.a=d<46?Math.atan2(g.y-me.y,g.x-me.x)+rnd(-.8,.8):d>105?Math.atan2(me.y-g.y,me.x-g.x)+rnd(-.5,.5):rnd(0,6.28);
  const sp=(g.h>0?74:46)*dt,x=g.x+Math.cos(g.a)*sp,y=g.y+Math.sin(g.a)*sp;if(free(x,y)){g.x=x;g.y=y;g.f=Math.cos(g.a)<0?-1:1;}else g.a=rnd(0,6.28);
  if(cd(g,'dr',dt,1.6,3))coin(g.x,g.y);if(g.t<=0){s.g=null;s.wait=18;feed('The goose left. It took a jar of pickles with it.','#ffc23a');}},
 click(bx,by,s){const g=s.g;if(!g||!nearClick(g,bx,by,15))return;g.hp-=13;g.h=.6;g.a=rnd(0,6.28);ptxt(g,pick(['HONK','HONK!','*offended honk*']));addBux(8,'goose');beep(rnd(280,360),.07,'sawtooth',.04);if(g.hp<=0){s.g=null;s.wait=20;M.fx.push({t:'boom',x1:g.x,y1:g.y,life:.5},{t:'ring',x1:g.x,y1:g.y,life:.6});for(let i=0;i<5;i++)coin(g.x+rnd(-12,12),g.y+rnd(-10,10));addBux(300,'golden goose');addFun(6,'Golden Goose');big('GOOSE EGGED! +300 BUX','#ffc23a',2.2);feed('The goose drops everything and storms off','#ffc23a');jingle(3);goldGun();}},
 dmg:d=>d*1.05,
 over(P,t,s){const g=s.g;if(!g)return;const p=P(g),f=g.f,l=Math.floor(t*12)%2;disc({x:p.x,y:p.y-2},11+Math.sin(t*8)*1.5,'rgba(255,210,90,.28)');R(p.x-5,p.y-4,10,6,'#ffc23a');R(p.x-5,p.y-4,10,1,'#fff6a0');R(p.x+(f>0?4:-6),p.y-11,3,8,'#ffc23a');R(p.x+(f>0?4:-7),p.y-13,4,4,'#ffc23a');R(p.x+(f>0?8:-10),p.y-12,3,2,'#ff7a2a');R(p.x+(f>0?6:-5),p.y-12,1,1,'#111');R(p.x-2,p.y+2,1,2+l,'#ff7a2a');R(p.x+1,p.y+2,1,3-l,'#ff7a2a');R(p.x-8,p.y-18,17,2,'#000');R(p.x-8,p.y-18,17*g.hp/100,2,'#ffd25a');}},

{id:'concert',i:'🎸',n:'Rock Concert',c:'#ff5ae0',d:'Everybody fires together on the big beat. Click in time and you barely feel it.',
 start(s){s.B=.42;s.g=0;s.str=0;s.st=0;},
 pre(dt,s){if(!live())return;const st=Math.floor(M.t/s.B),nw=st!==s.st;s.st=st;const vol=nw&&st%4===0;if(nw){beep(st%4===0?72:st%2?230:120,.06,'triangle',st%4===0?.06:.025);}
  for(const e of M.enemies){if(e.hidden||e.boss||e.state!=='fight')continue;e.noob=false;if(vol)e.fire=0;else if(e.fire<.08)e.fire=.08;}},
 post(dt,s){if(s.g>0)s.g-=dt;if(s.pop>0)s.pop-=dt;for(const e of M.enemies)if(!e.hidden&&!e.boss)e.jz=Math.max(0,Math.sin(M.t/s.B*Math.PI*2))*3;},
 click(bx,by,s){const k=M.t/s.B,off=Math.abs(k-Math.round(k))*s.B;if(off<.13){s.g=.5;s.str++;s.pop=.35;s.word=s.str%8===0?`${s.str} IN A ROW`:'ON BEAT!';addBux(s.str>=8?4:2,'on beat');if(s.str%8===0){jingle(2);const f=vis().filter(e=>!e.boss&&dist(e,M.squad[0])<110)[0];if(f){hitEnemy(f,60,M.squad[0]);M.fx.push({t:'ring',x1:f.x,y1:f.y,life:.5});}}}else if(off>.17)s.str=0;},
 dmg:(d,s)=>d*(s.g>0?.25:1.6),
 screen(P,t,s){const x=TX+TW/2-26,y=TY+TH-19,k=(M.t/s.B)%4;R(x-3,y-3,58,13,'#000c');for(let i=0;i<4;i++){const onb=Math.floor(k)===i,r=onb?1-(k%1):0;R(x+i*14,y,9,7,i===0?(onb?'#ff5a5a':'#6a1a2a'):(onb?'#ff5ae0':'#4a1a4a'));if(r>.5)R(x+i*14+2,y+1,5,1,'#fff');}
  for(let i=0;i<4;i++){const a=t*1.4+i*1.6,lx=TX+30+i*80;b.fillStyle=['rgba(255,90,224,.10)','rgba(58,255,234,.10)','rgba(255,210,90,.10)','rgba(127,224,160,.10)'][i];b.beginPath();b.moveTo(lx,TY);b.lineTo(lx+Math.sin(a)*70-16,TY+TH);b.lineTo(lx+Math.sin(a)*70+16,TY+TH);b.fill();}},
 hud(L,T,W2,H2,s){if(s.pop>0)txt(s.word,L+W2/2,T+H2-78,'#ff9af0',9,'center');}}
];

// ================= bosses =================
// Two moves each, always with a wind-up. "stop" moves are answered by clicking the boss, "dodge" moves by clicking a safe spot.
const body=(x,y,o)=>{R(x-6,y+9,13,2,'rgba(0,0,0,.3)');R(x-3,y+4,3,6,o.legs);R(x+1,y+4,3,6,o.legs);R(x-3,y+9,3,2,o.shoe||'#222');R(x+1,y+9,3,2,o.shoe||'#222');R(x-5,y-5,11,10,o.top);R(x-7,y-4,2,7,o.arm||o.top);R(x+6,y-4,2,7,o.arm||o.top);R(x-3,y-13,8,8,o.skin||'#e8b890');R(x-1,y-10,1,2,'#111');R(x+3,y-10,1,2,'#111');};
const BOSS=[
{id:'dad',i:'🚜',n:'Lawn Dad',c:'#8ac040',land:['"Who is walking on my GRASS?"','"I just seeded this."'],down:'"...okay. That was a good shot. Tell your parents I said hi."',wpn:'mini',
 moves:[{k:'lane',n:'MOWER CHARGE',s:'"MOVE IT, SON."'},{k:'blast',n:'GRASS CLIPPINGS',s:'"Bagging is for amateurs."',num:3,r:20}],
 draw(x,y,t){body(x,y,{top:'#f4f4f4',legs:'#c8a878',shoe:'#fff'});R(x-4,y-15,10,3,'#2a6a3a');R(x+3,y-13,5,1,'#2a6a3a');R(x-2,y-10,7,2,'#111');R(x-1,y-7,5,1,'#5a3e28');const j=Math.floor(t*20)%2;R(x+8,y+2+j,12,6,'#c8202a');R(x+10,y-1+j,6,3,'#333');R(x+8,y+8,3,3,'#111');R(x+17,y+8,3,3,'#111');R(x+4,y-1,6,1,'#888');}},
{id:'granny',i:'👵',n:'Nana Kaboom',c:'#ff8ab0',land:['"You look thin, dear. Hold still."','"I brought a casserole and a rocket launcher."'],down:'"Well! You kids are getting so good. Call me."',wpn:'rocket',
 moves:[{k:'blast',n:'ROCKET KNITTING',s:'"Knit one, KABOOM two."',num:4,r:19},{k:'heal',n:'HARD CANDY BREAK',s:'"Let me just get a butterscotch."'}],
 draw(x,y,t){body(x,y,{top:'#d890b0',legs:'#6a5a9a',shoe:'#7a5a3a'});R(x-5,y+3,11,5,'#6a5a9a');R(x-4,y-15,10,4,'#d8d8de');R(x-1,y-18,5,4,'#d8d8de');R(x-2,y-10,3,2,'#ffd25a');R(x+2,y-10,3,2,'#ffd25a');R(x-1,y-10,1,1,'#111');R(x+3,y-10,1,1,'#111');R(x-9,y-8,24,4,'#4a5a3a');R(x+13,y-9,4,6,'#6a7a4a');R(x-10,y-9,2,6,'#2a3a1a');}},
{id:'cop',i:'🛴',n:'Captain Food Court',c:'#5ab0ff',land:['"This is a no-running zone!"','"I am authorized to use the whistle."'],down:'"I am going to need to file SO much paperwork."',wpn:'laser',
 moves:[{k:'lane',n:'SCOOTER PURSUIT',s:'"Top speed: nine miles an hour!"'},{k:'call',n:'CALLING FOR BACKUP',s:'*FWEEEEEET*'}],
 draw(x,y,t){R(x-9,y+7,20,2,'#444');R(x-9,y+8,4,4,'#111');R(x+8,y+8,4,4,'#111');R(x+10,y-6,1,14,'#888');R(x+7,y-7,6,1,'#222');body(x,y-2,{top:'#3a5a9a',legs:'#22304a'});R(x-4,y-18,10,3,'#22304a');R(x-5,y-15,12,1,'#111');R(x,y-17,2,2,'#ffd25a');R(x-1,y-9,6,1,'#4a2a1a');R(x-3,y-5,2,2,'#ffd25a');if(Math.floor(t*6)%2)R(x-10,y+3,2,3,'#ff3a3a');else R(x-10,y+3,2,3,'#3a6aff');}},
{id:'raccoon',i:'🦝',n:'A Normal Businessman',c:'#c8b088',land:['"Hello. I am a human adult with a job."','"I would like to do one business, please."'],down:'"Three raccoons run out of the coat in different directions."',wpn:'shotgun',
 moves:[{k:'steal',n:'HOSTILE TAKEOVER',s:'"Is anybody using this?"'},{k:'blast',n:'QUARTERLY TRASH',s:'"These are my reports."',num:3,r:18}],
 draw(x,y,t){const w=Math.round(Math.sin(t*7));R(x-6,y+9,13,2,'rgba(0,0,0,.3)');R(x-6,y-6,13,15,'#b89868');R(x,y-6,1,15,'#8a6a44');R(x-8,y-4,2,8,'#b89868');R(x+7,y-4,2,8,'#b89868');R(x-8,y+4,2,2,'#333');R(x+7,y+4,2,2,'#333');R(x-4+w,y-14,9,8,'#8a8a92');R(x-4+w,y-11,9,3,'#1a1a1e');R(x-2+w,y-10,1,1,'#fff');R(x+2+w,y-10,1,1,'#fff');R(x-1+w,y-8,3,2,'#e8e8ec');R(x+w,y-8,1,1,'#111');R(x-6+w,y-16,13,2,'#6a5038');R(x-3+w,y-20,7,4,'#6a5038');for(let i=0;i<4;i++)R(x-9-i*2,y+5-i,2,3,i%2?'#1a1a1e':'#8a8a92');R(x+9,y+4,6,5,'#4a3020');}},
{id:'gym',i:'💪',n:'Brad (Leg Day Skipper)',c:'#ffd25a',land:['"Do you even COUCH, bro?"','"Spot me while I destroy you."'],down:'"Respect, bro. That was, like, a full-body workout."',wpn:'bubble',
 moves:[{k:'blast',n:'BURPEE SLAM',s:'"AND ONE!"',num:1,r:36,own:1},{k:'heal',n:'PROTEIN SHAKE',s:'"Chocolate. Forty grams."'}],
 draw(x,y,t){R(x-6,y+9,13,2,'rgba(0,0,0,.3)');R(x-2,y+4,1,6,'#d89a70');R(x+2,y+4,1,6,'#d89a70');R(x-3,y+9,3,2,'#fff');R(x+2,y+9,3,2,'#fff');R(x-8,y-7,17,11,'#ffd25a');R(x-3,y+3,7,2,'#22304a');const f=Math.floor(t*3)%2;R(x-13,y-8-f*4,5,9,'#d89a70');R(x+9,y-8-(1-f)*4,5,9,'#d89a70');R(x-2,y-14,6,7,'#d89a70');R(x-3,y-15,8,2,'#e23b3b');R(x-1,y-12,1,2,'#111');R(x+2,y-12,1,2,'#111');R(x-1,y-9,4,1,'#fff');}}
];
const PROMPT={lane:'CLICK TO STOP IT',heal:'CLICK TO INTERRUPT',call:'CLICK TO INTERRUPT',steal:'CLICK TO PROTECT YOUR STUFF',blast:'CLICK A SAFE SPOT TO DODGE'};
const NEED={lane:3,heal:4,call:3,steal:3};
const bossOf=()=>M&&M.enemies&&M.enemies.find(e=>e.boss);
const bossHurt=n=>n*(1-.62*ENG());
function goldGun(id){const w=spec(id||pick(SPEC).id);M.wpn={...w,n:'Golden '+w.n,c:'#ffc23a',d:Math.round(w.d*1.6),ammo:w.ammo*3,gold:1};return M.wpn;}
function landBoss(id){if(!live()||bossOf())return false;const D=BOSS.find(q=>q.id===id)||pick(BOSS),me=M.squad[0],q=spotNear(me,58,82);
 const e=newFoe({name:D.n,skin:{b:D.c,h:'#e8b890',a:'#222',n:D.n},skill:.5,alert:999,fire:9,noob:false},q.x,q.y);
 e.boss={id:D.id,D,st:'land',t:1.1,cd:2.4,tank:6.5+Math.min(run.match,8)*.25,i:ri(0,1),lt:2,shown:100};e.name=D.n;M.enemies.push(e);M.bossSeen=D.id;
 big(`${D.i} ${D.n.toUpperCase()} HAS LANDED`,D.c,2.8);feed(`${D.n}: ${pick(D.land)}`,D.c);M.fx.push({t:'boom',x1:q.x,y1:q.y,life:.5},{t:'ring',x1:q.x,y1:q.y,life:.6});[110,98,82].forEach((f,i)=>setTimeout(()=>beep(f,.22,'sawtooth',.06),i*170));toast(`${D.i} BOSS: ${D.n} landed. Click it when it winds up!`,D.c);return true;}
function windUp(e,me){const B=e.boss,mv=B.D.moves[B.i++%B.D.moves.length];B.mv=mv;B.st='wind';B.t=B.T=mv.k==='blast'?1.5:1.75;B.need=NEED[mv.k]||0;B.auto=Math.random()<.32;B.cs=null;
 if(mv.k==='lane'){B.a=Math.atan2(me.y-e.y,me.x-e.x);B.len=Math.max(70,dist(e,me)+35);}
 if(mv.k==='blast'){B.cs=[];for(let i=0;i<mv.num;i++){const o=mv.own?e:me,a=i*2.4+rnd(0,1),r=i?rnd(20,40):0;B.cs.push({x:o.x+Math.cos(a)*r,y:o.y+Math.sin(a)*r,r:mv.r});}if(mv.own&&dist(e,me)>mv.r-8)B.cs[0]={x:(e.x+me.x)/2,y:(e.y+me.y)/2,r:mv.r+dist(e,me)/2-6};}
 big(`${mv.n}! ${PROMPT[mv.k]}`,'#ff8a5a',1.5);feed(`${B.D.n}: ${mv.s}`,B.D.c);beep(260,.12,'sawtooth',.05);setTimeout(()=>beep(340,.12,'sawtooth',.05),160);}
function stopped(e,why){const B=e.boss;B.st='stun';B.t=2.6;B.cs=null;big(why||'INTERRUPTED! DOUBLE DAMAGE!','#7fe0a0',1.5);jingle(2);addBux(15,'boss interrupt');M.fx.push({t:'ring',x1:e.x,y1:e.y,life:.6});}
function strike(e,me){const B=e.boss,mv=B.mv,all=M.squad.filter(a=>!a.down&&!a.out);B.st='idle';B.t=0;B.cd=rnd(2.6,3.8);
 if(mv.k==='lane'){if(B.auto&&ENG()<.2){stopped(e,'IT STALLED!');return;}B.st='charge';B.t=.75;B.hit=new Set();beep(90,.5,'sawtooth',.06);return;}
 if(mv.k==='blast'){let any=false;for(const c of B.cs||[]){M.fx.push({t:'boom',x1:c.x,y1:c.y,life:.5},{t:'nade',x1:c.x,y1:c.y,life:.6});for(const a of all)if(dist(a,c)<c.r&&!(a.me&&(B.auto&&ENG()<.2||any))){if(a.me)any=true;dmg(a,a.me?bossHurt(25):14);}for(const f of vis())if(f!==e&&dist(f,c)<c.r)hitEnemy(f,50,e);}B.cs=null;beep(60,.3,'sawtooth',.07);if(!any&&!me.down){ptxt(me,'DODGED!');addBux(10,'dodge');}return;}
 if(mv.k==='heal'){e.hp=Math.min(100,e.hp+18);ptxt(e,'+HEAL');feed(`${B.D.n} feels much better`,B.D.c);return;}
 if(mv.k==='call'){for(let i=0;i<2;i++){const q=spotNear(e,14,30);M.enemies.push(newFoe({name:pick(['Pretzel Stand Pete','Kiosk Kyle','Escalator Ellen','Smoothie Doug']),skin:{b:'#3a5a9a',h:'#e8b890',a:'#22304a',n:'Guard'},hp:70},q.x,q.y));}feed('Two mall guards jog over, out of breath','#5ab0ff');return;}
 if(mv.k==='steal'){if(M.wpn){B.loot=M.wpn;feed(`${B.D.n} "acquired" your ${M.wpn.n}`,B.D.c);M.wpn=null;}else if(M.med||M.shd){M.med=0;M.shd=0;feed(`${B.D.n} emptied your pockets`,B.D.c);}else{addBux(-20,'raccoon tax');feed(`${B.D.n} took 20 bux. For "taxes".`,B.D.c);}beep(500,.1,'square',.04);}}
function bossTick(e,dt,snap){const B=e.boss,me=M.squad[0],q=snap&&snap.pos.get(e);e.fire=Math.max(e.fire,3);e.hidden=false;e.alert=99;e.flinch=0;e.goof=null;e.jz=0;
 if(['land','wind','stun','charge'].includes(B.st)&&q){e.x=q[0];e.y=q[1];}
 if(me.down||me.out){B.st='idle';B.cs=null;B.cd=2;return;}
 B.t-=dt;
 if(B.st==='land'){if(B.t<=0)B.st='idle';}
 else if(B.st==='stun'){if(B.t<=0){B.st='idle';B.cd=rnd(1.6,2.6);}}
 else if(B.st==='wind'){B.rg=(B.rg||0)-dt;if(B.rg<=0){B.rg=.45;for(const c of B.cs||[{x:e.x,y:e.y}])M.fx.push({t:'ring',x1:c.x,y1:c.y,life:.35});}if(B.t<=0)strike(e,me);}
 else if(B.st==='charge'){e.x=clamp(e.x+Math.cos(B.a)*150*dt,14,MW-14);e.y=clamp(e.y+Math.sin(B.a)*150*dt,14,MH-14);M.fx.push({t:'dash',x1:e.x,y1:e.y,life:.3});for(const a of M.squad)if(!a.down&&!a.out&&!B.hit.has(a)&&dist(a,e)<12){B.hit.add(a);dmg(a,a.me?bossHurt(27):16);ptxt(a,'RUN OVER!');}for(const f of vis())if(f!==e&&!B.hit.has(f)&&dist(f,e)<11){B.hit.add(f);hitEnemy(f,60,e);}if(B.t<=0){B.st='idle';B.cd=rnd(2.6,3.8);}}
 else{B.cd-=dt;B.lt-=dt;if(dist(e,me)>62)moveTo(e,me.x,me.y,16,dt);if(B.lt<=0&&dist(e,me)<130){B.lt=rnd(1.7,2.5);M.fx.push({t:'shot',x1:e.x,y1:e.y,x2:me.x+rnd(-4,4),y2:me.y+rnd(-4,4),life:.08,c:B.D.c});if(Math.random()<.7)dmg(me,bossHurt(4.5));}if(B.cd<=0&&dist(e,me)<140)windUp(e,me);}}
function bossDown(e){const B=e.boss,mine=e.by&&(e.by.me||M.squad.includes(e.by));for(let i=0;i<5;i++)setTimeout(()=>safe('boom',()=>{if(M&&!M.ended){M.fx.push({t:'boom',x1:e.x+rnd(-14,14),y1:e.y+rnd(-12,12),life:.5});beep(90+i*30,.1,'sawtooth',.05);}}),i*130);
 feed(`${B.D.n}: ${B.D.down}`,B.D.c);if(!mine)return;const w=goldGun(B.D.wpn);addBux(250,'boss');addFun(6,'Boss beaten');for(let i=0;i<4;i++)coin(e.x+rnd(-14,14),e.y+rnd(-12,12));M.kits.push({x:e.x+6,y:e.y,k:'med'},{x:e.x-6,y:e.y,k:'shield'});
 big(`${B.D.i} BOSS DOWN! ${w.n.toUpperCase()}!`,'#ffc23a',2.8);jingle(3);try{const L=JSON.parse(localStorage.getItem('steveBosses')||'{}');L[B.id]=(L[B.id]||0)+1;localStorage.setItem('steveBosses',JSON.stringify(L));}catch(_){}tell('boss',{id:B.id,name:B.D.n});}
function tell(type,detail){try{window.dispatchEvent(new CustomEvent('couchroyale',{detail:{type,...detail}}));}catch(_){}}

// ================= wiring =================
let queued=null,queuedBoss=null,last=null;
const def=()=>M&&M.ev?M.ev.def:null;
const hook=(k,...a)=>{const d=def();return d&&d[k]?safe(d.id+'.'+k,()=>d[k](...a)):undefined;};
function begin(id,quiet){const d=EV.find(q=>q.id===id);if(!d||!M)return false;M.ev={id,def:d,s:{}};last=id;hook('start',M.ev.s);if(!quiet){big(`${d.i} ${d.n.toUpperCase()}`,d.c,3.6);feed(d.d,d.c);toast(`${d.i} Match event: ${d.n}. ${d.d}`,d.c);jingle(2);}return true;}

const _newMatch=newMatch;
newMatch=function(){const r=_newMatch.apply(this,arguments);safe('newMatch',()=>{const seasoned=(run.match||0)+(run._w0||0)>=3;let id=queued;queued=null;
  if(!id&&seasoned&&Math.random()<.6)id=pick(EV.filter(q=>q.id!==last)).id;if(id)begin(id);else last=null;
  M.bossPlan=queuedBoss||(seasoned&&Math.random()<.45?pick(BOSS).id:null);queuedBoss=null;M.bossAt=rnd(.52,.66);});return r;};

const _updateBR=updateBR;
updateBR=function(dt){const m=M,act=m&&m.phase!=='lobby'&&!m.ended;let snap=null;
 if(act&&(m.ev||m.bossPlan||bossOf()))safe('pre',()=>{snap={en:[...m.enemies],coins:(m.kits||[]).filter(k=>k.k==='coin'),pos:new Map()};for(const o of m.enemies)snap.pos.set(o,[o.x,o.y]);for(const o of m.squad)snap.pos.set(o,[o.x,o.y]);hook('pre',dt,m.ev&&m.ev.s,m.squad[0],snap);const z=bossOf();if(z)z.fire=Math.max(z.fire,3);});
 const r=_updateBR.apply(this,arguments);
 if(act&&M===m&&snap)safe('post',()=>{
  if(m.phase==='play'){for(const k of snap.coins)if(!m.kits.includes(k)){addBux(20,'bag of bux');beep(1400,.04,'square',.02);}
   for(const e of snap.en)if(!m.enemies.includes(e)){if(e.boss)bossDown(e);else if(e.by&&e.by.me)hook('dead',e,m.ev&&m.ev.s);}}
  if(m.ended)return;hook('post',dt,m.ev&&m.ev.s,m.squad[0],snap);
  if(!m.spect){const z=bossOf();if(z)bossTick(z,dt,snap);else if(m.bossPlan&&m.phase==='play'&&brT()>m.T*m.bossAt&&!m.squad[0].down&&!m.ride&&!m.mini){const id=m.bossPlan;m.bossPlan=null;landBoss(id);}}});
 return r;};

const _hitEnemy=hitEnemy;
hitEnemy=function(e,d,by){d=safe('hit',()=>{let x=d;const D=def();if(by&&by.me&&D&&D.hit){const y=D.hit(e,x,M.ev.s,by);if(typeof y==='number'&&isFinite(y))x=y;}
  if(e.boss){const B=e.boss;x=x/B.tank*(B.st==='stun'?2:1);if(M.fps&&by&&by.me&&B.st==='wind'&&B.need>0&&--B.need<=0)stopped(e);}return x;},d);return _hitEnemy.call(this,e,d,by);};

const _dmg=dmg;
dmg=function(a,d){const D=def();if(D&&D.dmg&&a&&a.me&&!(d<1&&inStorm(a)))d=safe('dmg',()=>{const y=D.dmg(d,M.ev.s);return isFinite(y)?y:d;},d);return _dmg.call(this,a,d);};

const _addBux=addBux;
addBux=function(n,why){if(n>0&&def()&&M.ev.id==='bux2'&&inMatch())n*=2;return _addBux.call(this,n,why);};

const _tvClick=tvClick;
tvClick=function(bx,by){if(live()&&!M.mini&&!M.squad[0].down)safe('click',()=>{if(hands()<.3)return;const e=bossOf(),me=M.squad[0];
  if(e&&e.boss.st==='wind'){const B=e.boss;if(B.need>0&&nearClick(e,bx,by,24)){B.need--;M.fx.push({t:'ring',x1:e.x,y1:e.y,life:.3});beep(700+(5-B.need)*120,.05,'square',.04);if(B.need<=0)stopped(e);}
   else if(B.mv.k==='blast'){const w=world(bx,by),d=dist(w,me)||1;if((B.cs||[]).every(c=>dist(w,c)>c.r)){for(let i=0;i<14;i++){const x=me.x+(w.x-me.x)/d*4,y=me.y+(w.y-me.y)/d*4;if(!free(x,y)||dist(w,me)<4)break;me.x=x;me.y=y;}M.way=null;M.fx.push({t:'dash',x1:me.x,y1:me.y,life:.4});beep(520,.08,'triangle',.04);}}}
  hook('click',bx,by,M.ev&&M.ev.s);});return _tvClick.apply(this,arguments);};

const _endMatch=endMatch;
endMatch=function(win){const m=M,had=m&&m.ev,r=_endMatch.apply(this,arguments);safe('end',()=>{if(had&&!m._evEnd){m._evEnd=1;hook('end',win,had.s);if(win){addBux(75,'event win');feed(`${had.def.n} bonus: +75 bux`,had.def.c);tell('event',{id:had.id,win:true});}}});return r;};

// ---------- drawing ----------
const clip=f=>{b.save();b.beginPath();b.rect(TX,TY,TW,TH);b.clip();try{f();}finally{b.restore();b.globalAlpha=1;b.lineWidth=1;}};
const _drawExtras=drawExtras;
drawExtras=function(P,t){const r=_drawExtras.apply(this,arguments);if(M&&(M.ev||bossOf()))safe('under',()=>clip(()=>{hook('under',P,t,M.ev&&M.ev.s);const e=bossOf();if(!e||e.boss.st!=='wind')return;const B=e.boss,k=1-B.t/B.T,p=P(e);
  if(B.mv.k==='lane'){b.strokeStyle='rgba(255,60,40,'+(.25+k*.35)+')';b.lineWidth=16*zp();const ln=B.len*zp();b.beginPath();b.moveTo(p.x,p.y);b.lineTo(p.x+Math.cos(B.a)*ln,p.y+Math.sin(B.a)*ln);b.stroke();b.lineWidth=1;b.strokeStyle='#ff5a3a';b.beginPath();b.moveTo(p.x,p.y);b.lineTo(p.x+Math.cos(B.a)*ln*k,p.y+Math.sin(B.a)*ln*k);b.stroke();}
  for(const c of B.cs||[]){const q=P(c);disc(q,c.r*zp(),'rgba(255,60,40,.22)','#ff5a3a');disc(q,c.r*k*zp(),'rgba(255,60,40,.32)');}}));return r;};
const overlay=t=>{if(M&&(M.ev||bossOf()))safe('over',()=>clip(()=>{const P=o=>W2S(o.x,o.y);hook('over',P,t,M.ev&&M.ev.s);const e=bossOf();if(!e)return;const B=e.boss,p=P(e),j=e.flash>0?ri(-1,1):0,x=Math.round(p.x)+j;let y=Math.round(p.y)-4;if(B.st==='land')y-=Math.round(B.t*60);
  B.D.draw(x,y,B.st==='stun'?0:t);if(B.st==='stun')for(let i=0;i<3;i++){const a=t*6+i*2.1;R(x+Math.cos(a)*9,y-20+Math.sin(a)*3,2,2,'#ffd25a');}
  if(B.st==='wind'){const k=B.t/B.T;b.strokeStyle='#ff5a3a';b.lineWidth=2;b.beginPath();b.arc(x,y-2,14+k*18,0,7);b.stroke();R(x-1,y-31,3,6,'#ff3a3a');R(x-1,y-23,3,3,'#ff3a3a');}}));};
const zoomed=typeof drawTopWorld==='function';
if(zoomed){const _dw=drawTopWorld;drawTopWorld=function(t){const r=_dw.apply(this,arguments);overlay(t);return r;};}
const _drawTopDown=drawTopDown;
drawTopDown=function(t){const r=_drawTopDown.apply(this,arguments);if(!zoomed)overlay(t);if(M&&M.ev&&M.ev.def.screen)safe('screen',()=>clip(()=>hook('screen',o=>W2S(o.x,o.y),t,M.ev.s)));return r;};
const _drawHUD=drawHUD;
drawHUD=function(){const r=_drawHUD.apply(this,arguments);safe('hud',()=>{if(!run||!run.power||!M||M.phase==='lobby'||M.ended)return;const L=TX*SC,T=TY*SC,W2=TW*SC,H2=TH*SC,d=def();
  if(d){txt(`${d.i} ${d.n.toUpperCase()}`,L+10,T+24+25*TXK,d.c,7);hook('hud',L,T,W2,H2,M.ev.s);}
  const e=bossOf();if(e&&M.phase==='play'){const B=e.boss,w=430,x=L+W2/2-w/2,y=T+92;B.shown+=(e.hp-B.shown)*.08;txt(`${B.D.i} ${B.D.n.toUpperCase()}`,L+W2/2,y-6,B.D.c,9,'center');ctx.fillStyle='#000';ctx.fillRect(x-3,y-1,w+6,16);ctx.fillStyle='#fff';ctx.fillRect(x,y+2,w*clamp(B.shown,0,100)/100,10);ctx.fillStyle=B.st==='stun'?'#7fe0a0':'#e23b3b';ctx.fillRect(x,y+2,w*clamp(e.hp,0,100)/100,10);
   if(B.st==='wind'&&Math.floor(performance.now()/160)%4)txt(B.need>0?`${PROMPT[B.mv.k]} ×${B.need}`:PROMPT[B.mv.k],L+W2/2,y+40,'#ffd25a',9,'center');else if(B.st==='stun')txt('STUNNED! DOUBLE DAMAGE',L+W2/2,y+40,'#7fe0a0',9,'center');}});return r;};

window.EVENTS={list:EV.map(e=>({id:e.id,name:e.n,desc:e.d})),bosses:BOSS.map(q=>({id:q.id,name:q.n})),
 current(){const e=bossOf();return {event:M&&M.ev?M.ev.id:null,boss:e?e.boss.id:null,planned:M&&M.bossPlan||null};},
 force(id){if(id==null){if(M)M.ev=null;queued=queuedBoss=null;return 'cleared';}
  if(BOSS.some(q=>q.id===id)){if(live()){const z=bossOf();if(z)M.enemies.splice(M.enemies.indexOf(z),1);return landBoss(id)?'landed':'no room';}queuedBoss=id;if(M&&M.phase!=='lobby'&&!M.ended){M.bossPlan=id;M.bossAt=0;}return 'queued';}
  if(!EV.some(q=>q.id===id))return 'unknown id';if(M&&M.phase!=='lobby'&&!M.ended){begin(id);return 'started';}queued=id;return 'queued';}};
})();
