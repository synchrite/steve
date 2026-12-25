// The Couch Royale island and everything on it: 18 named places, vehicles, the train, supply crates, trampolines, doors,
// people to hire, capture points, the fridge vault, perks, building, the paper crown, and the fight feel (aim, hold to fire).
// Classic script. Wraps the game's global functions. Testing: WORLD.props(), WORLD.perk(), WORLD.goto(kind)
(function(){
'use strict';
const warned={},safe=(k,f,d)=>{try{return f();}catch(e){if(!warned[k]){warned[k]=1;console.warn('[world] '+k,e);}return d;}};
const live=()=>!!(M&&M.phase==='play'&&!M.ended&&!M.spect);
const ots=()=>viewMode()==='ots'&&useX()&&!!window.X3D;
const PI2=Math.PI*2;
const LSC=k=>{try{return localStorage.getItem(k);}catch(e){return null;}},SSC=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

// ================= the island =================
// name, kind of town, landmark, footprint, where it may go (ring 0 centre, 1 inner, 2 outer; biome)
const PLACES=[
 ['Couch Commons','suburb','couch',52,24,0,'','#3f7fb8'],['Laundry Landing','suburb','washers',52,18,1,'','#f1f3f6'],['Fort Cardboard','warehouse','castle',48,36,1,'','#c49a5a'],
 ['Snack Shack Shores','resort','icecream',18,18,2,'','#ff9ac0'],['Nap Valley','suburb','bed',38,48,1,'','#6a5ad0'],['Food Court Flats','warehouse','burger',36,36,1,'','#dc9a4c'],
 ['Parking Lot Paradise','warehouse','cone',24,24,2,'','#ff6a1f'],['Mini Golf Gulch','resort','windmill',18,18,2,'','#f2e8d4'],['Sofa Springs','resort','duck',28,32,1,'','#ffd02a'],
 ['Mildly Haunted Manor','suburb','manor',42,24,2,'','#5f5474'],["Grandma's Garden",'farm','gnome',20,18,2,'','#d8282a'],['Homework Heights','suburb','books',38,24,1,'','#c83a3a'],
 ['Rerun Ridge','suburb','tv',46,16,2,'','#7a4a2a'],['Mount Dishmore','suburb','dishes',28,28,2,'n','#a8d0ee'],['Frozen Aisle','warehouse','popsicles',38,16,2,'n','#ff5a7a'],
 ['Microwave Mesa','warehouse','microwave',42,26,2,'d','#dfe3e8'],['Drive-Thru Dunes','suburb','soda',22,22,2,'d','#e2303a'],['Porcelain Point','warehouse','toilet',28,36,2,'s','#f4f7fa']];
genMap=function(){
 const c=document.createElement('canvas');c.width=MW;c.height=MH;const g=c.getContext('2d',{willReadFrequently:true}),F=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x|0,y|0,w|0,h|0);};
 const cx0=MW/2,cy0=MH/2,isR=650,N=96,coast=[];for(let a=0;a<N;a++)coast.push(isR+42+Math.sin(a*.46)*26+Math.sin(a*1.31)*15+rnd(-8,8));
 const path=r=>{g.beginPath();for(let a=0;a<N;a++){const t=a/N*PI2;g.lineTo(cx0+Math.cos(t)*coast[a]*r,cy0+Math.sin(t)*coast[a]*r);}g.closePath();};
 const bio={snowY:cy0-isR*.6,dx:cx0+isR*.3,dy:cy0+isR*.28};
 F(0,0,MW,MH,'#2a6ab0');g.fillStyle='#3a8ad0';path(1.04);g.fill();g.fillStyle='#e0d098';path(1);g.fill();g.fillStyle='#4f9a3f';path(.96);g.fill();
 g.save();path(.96);g.clip();
 for(let i=0;i<13000;i++)F(Math.random()*MW,Math.random()*MH,2,2,Math.random()<.5?'#5aa848':'#47903a');
 for(let i=0;i<26;i++){g.fillStyle=i%2?'rgba(120,180,70,.22)':'rgba(50,110,50,.2)';g.beginPath();g.ellipse(rnd(200,MW-200),rnd(200,MH-200),rnd(40,120),rnd(30,80),rnd(0,3),0,7);g.fill();}
 g.fillStyle='#e8eef4';g.beginPath();g.moveTo(0,0);g.lineTo(MW,0);g.lineTo(MW,bio.snowY);for(let x=MW;x>=0;x-=20)g.lineTo(x,bio.snowY+Math.sin(x*.03)*12+rnd(-4,4));g.fill();for(let i=0;i<3200;i++)F(Math.random()*MW,Math.random()*(bio.snowY-6),2,2,'#cfd8e4');
 g.fillStyle='#d8b878';g.beginPath();g.moveTo(bio.dx,MH);for(let y=MH;y>bio.dy+60;y-=20)g.lineTo(bio.dx+Math.sin(y*.04)*10,y);g.lineTo(bio.dx+30,bio.dy+30);for(let x=bio.dx+40;x<MW;x+=20)g.lineTo(x,bio.dy+Math.sin(x*.04)*10);g.lineTo(MW,MH);g.fill();for(let i=0;i<2600;i++)F(rnd(bio.dx+12,MW),rnd(bio.dy+14,MH),2,1,'#c8a868');
 const sw={x:cx0-isR*.55,y:cy0+isR*.52};g.fillStyle='#4a6a3a';g.beginPath();g.ellipse(sw.x,sw.y,210,150,0,0,7);g.fill();for(let i=0;i<60;i++){g.fillStyle='#3a5a6a';g.beginPath();g.ellipse(sw.x+rnd(-170,170),sw.y+rnd(-110,110),rnd(6,18),rnd(4,10),0,0,7);g.fill();}
 g.restore();
 const solids=[],mtn={x:cx0+rnd(-50,50),y:cy0-isR*.36};for(let r=90;r>0;r-=6){g.fillStyle=r>48?'#6a7a5a':r>30?'#8a8a80':r>14?'#b0b0a8':'#f4f4f4';g.beginPath();g.ellipse(mtn.x,mtn.y,r*1.3,r,0,0,7);g.fill();}
 const lake={x:cx0+rnd(-60,60),y:cy0+110};
 g.strokeStyle='#3a8ad0';g.lineWidth=11;g.beginPath();g.moveTo(mtn.x,mtn.y+40);g.bezierCurveTo(cx0-160,cy0-40,cx0-90,cy0+40,lake.x,lake.y);g.bezierCurveTo(cx0+90,cy0+260,cx0-40,cy0+420,cx0+30,MH-60);g.stroke();
 for(let r=38;r>0;r-=2){g.fillStyle=r>34?'#d8c890':'#3a8ad0';g.beginPath();g.ellipse(lake.x,lake.y,r*1.4,r,0,0,7);g.fill();}
 // towns: one in the middle, a ring of six, a ring of eleven; snow, desert and swamp places go where they belong
 const pois=[],a1=rnd(0,1),inner=shuffle(PLACES.filter(p=>p[5]===1)),outer=PLACES.filter(p=>p[5]===2),slot=Array.from({length:outer.length},(_,i)=>i/outer.length*PI2-Math.PI/2+.12),put=(p,x,y)=>pois.push({x,y,name:p[0],kind:p[1],lm:p[2],lw:p[3],ld:p[4],c:p[7]});
 put(PLACES[0],cx0+rnd(-30,30)-(lake.x>cx0?70:-70),cy0+6);inner.forEach((p,i)=>{let a=a1+i/inner.length*PI2,r=isR*.43;const x=cx0+Math.cos(a)*r;let y=cy0+Math.sin(a)*r;if(Math.hypot((x-mtn.x)/1.3,y-mtn.y)<130)a+=.45;put(p,cx0+Math.cos(a)*r,cy0+Math.sin(a)*r);});
 const inB=(b,a)=>{const x=cx0+Math.cos(a)*isR*.79,y=cy0+Math.sin(a)*isR*.79;return b==='n'?y<bio.snowY-10:b==='d'?x>bio.dx+40&&y>bio.dy+40:Math.hypot((x-sw.x)/210,(y-sw.y)/150)<1.05;};
 for(const p of [...outer.filter(q=>q[6]),...shuffle(outer.filter(q=>!q[6]))]){let i=p[6]?slot.findIndex(a=>inB(p[6],a)):0;if(i<0)i=0;const a=slot.splice(i,1)[0];put(p,cx0+Math.cos(a)*isR*.79,cy0+Math.sin(a)*isR*.79);}
 // hills in the gaps
 const hills=[],railR=isR*.61;for(let i=0;i<260&&hills.length<20;i++){const a=rnd(0,PI2),d=rnd(110,isR*.92),r=rnd(38,72),x=cx0+Math.cos(a)*d,y=cy0+Math.sin(a)*d;if(Math.abs(d-railR)<r+8||pois.some(p=>Math.hypot(p.x-x,p.y-y)<r+72)||Math.hypot(x-lake.x,y-lake.y)<r+60||Math.hypot(x-mtn.x,y-mtn.y)<r+110||hills.some(h=>Math.hypot(h.x-x,h.y-y)<(h.r+r)*.8))continue;hills.push({x,y,r,h:rnd(9,24)});g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.arc(x,y,r*.7,0,7);g.fill();g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.arc(x-3,y-3,r*.4,0,7);g.fill();}
 // railway
 g.strokeStyle='#8a7a5a';g.lineWidth=10;g.beginPath();g.arc(cx0,cy0,railR,0,7);g.stroke();g.strokeStyle='#5a4a3a';g.lineWidth=1;g.beginPath();g.arc(cx0,cy0,railR-3,0,7);g.arc(cx0,cy0,railR+3,0,7);g.stroke();
 for(const p of pois){const {x,y}=p,w=p.lw,d=p.ld;
  if(p.kind==='suburb'){F(x-66,y-46,132,92,'#7aa860');F(x-66,y+15,132,7,'#8a8a8c');F(x-66,y-19,132,5,'#a09a90');}
  else if(p.kind==='warehouse'){F(x-66,y-46,132,92,'#8a8a80');for(let i=0;i<8;i++)F(x-60+i*16,y+15,1,13,'#e8e0a0');}
  else if(p.kind==='farm'){for(let r=0;r<9;r++)F(x-64,y-46+r*10,128,7,r%2?'#c8a850':'#a88a3a');}
  else{F(x-66,y-46,132,92,'#d8c890');g.fillStyle='#4ac0e0';g.beginPath();g.ellipse(x,y-6,w/2+11,d/2+8,0,0,7);g.fill();}
  solids.push([Math.round(x-w/2),Math.round(y-6-d/2),w,d,4,p.lm]);F(x-w/2,y-6-d/2,w,d,'#22242c');F(x-w/2+1,y-5-d/2,w-2,d-2,p.c);F(x-w/2+1,y-5-d/2,w-2,3,'rgba(255,255,255,.45)');
  const free=(bx,by,bw,bh)=>!solids.some(q=>bx<q[0]+q[2]+6&&bx+bw+6>q[0]&&by<q[1]+q[3]+6&&by+bh+6>q[1]);
  const spots=[[-62,-44],[-38,-44],[24,-44],[48,-44],[-62,28],[-38,28],[-14,28],[10,28],[34,28],[-62,-8],[48,-8]];let n=0;
  for(const [dx,dy] of spots){const W=p.kind==='warehouse',bw=W?24:p.kind==='farm'?24:16,bh=W?30:p.kind==='farm'?20:14,bx=Math.round(x+dx),by=Math.round(y+dy);if(n>=(W?4:p.kind==='farm'?2:p.kind==='resort'?4:8)||bx+bw>x+70||!free(bx,by,bw,bh)||(W&&(dx===-38||dx===10)))continue;n++;solids.push([bx,by,bw,bh,W?3:2]);
   if(W){F(bx,by,bw,bh,'#a0a4aa');F(bx,by,bw,3,'#6a6e74');F(bx+6,by+bh-8,12,8,'#4a4e54');}else if(p.kind==='farm'){F(bx,by,bw,bh,'#a02a2a');F(bx,by,bw,5,'#6a1a1a');}else{F(bx,by,bw,bh,pick(['#c9b38f','#a8b8c8','#d8c0a0']));F(bx,by,bw,5,pick(['#8a3a2a','#4a5a7a','#6a4a3a']));F(bx+6,by+9,4,5,'#5a3a22');}}}
 const road=pts=>{g.strokeStyle='#5a5a60';g.lineWidth=9;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.strokeStyle='#e8d36a';g.lineWidth=1;g.setLineDash([6,6]);g.stroke();g.setLineDash([]);};
 const ring=l=>[...l].sort((p,q)=>Math.atan2(p.y-cy0,p.x-cx0)-Math.atan2(q.y-cy0,q.x-cx0)),I=ring(pois.slice(1,1+inner.length)),O=ring(pois.slice(1+inner.length)),S=p=>[p.x,p.y+18.5];
 for(const R1 of [I,O])for(let i=0;i<R1.length;i++){const p=R1[i],q=R1[(i+1)%R1.length],mx=(p.x+q.x)/2,my=(p.y+q.y)/2+18;const k=R1===O?1.06:1.04;road([S(p),[cx0+(mx-cx0)*k,cy0+(my-cy0)*k],S(q)]);}
 for(const p of I){road([S(p),S(O.slice().sort((a,b)=>dist(a,p)-dist(b,p))[0])]);}road([S(I[0]),S(pois[0]),S(I[3%I.length])]);
 // the towns' own ground again where a road ran under a building
 for(const q of solids){if(!q[5])continue;const p=pois.find(z=>z.lm===q[5]);F(q[0],q[1],q[2],q[3],p.c);F(q[0],q[1],q[2],3,'rgba(255,255,255,.45)');}
 const roads=pois.map(p=>({x:p.x+rnd(-40,40),y:p.y+20})),trees=[],bushes=[];
 for(let i=0;i<1900;i++){const x=rnd(16,MW-16),y=rnd(16,MH-16),dc=Math.hypot(x-cx0,y-cy0);if(dc>isR-6||Math.abs(dc-railR)<13||pois.some(p=>Math.abs(p.x-x)<76&&Math.abs(p.y-y)<56)||Math.hypot((x-lake.x)/1.4,y-lake.y)<46||Math.hypot((x-mtn.x)/1.3,y-mtn.y)<62)continue;
  const d=g.getImageData(x|0,y|0,1,1).data;if(d[2]>d[0]+35&&d[2]>d[1]+5||Math.abs(d[0]-0x5a)<6&&Math.abs(d[1]-0x5a)<6)continue;
  if(x>bio.dx&&y>bio.dy){if(Math.random()<.3){g.fillStyle='#3a8a4a';g.fillRect(x,y-6,3,10);}continue;}
  if(Math.random()<.62){trees.push({x,y});g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x+2,y+4,7,4,0,0,7);g.fill();g.fillStyle=y<bio.snowY?'#2a5040':'#24603a';g.beginPath();g.arc(x,y,7,0,7);g.fill();g.fillStyle='#2f7a48';g.beginPath();g.arc(x-2,y-2,4,0,7);g.fill();}else bushes.push({x,y,r:6});}
 pois.forEach(p=>{for(let i=0;i<3;i++)bushes.push({x:p.x+rnd(-80,80),y:p.y+(Math.random()<.5?-58:58)+rnd(-5,5),r:6});});
 mapC=c;return {pois,trees,bushes,lake,roads,solids,mtn,cx0,cy0,isR,hills,bio,railR};
};

// ================= what is lying around =================
const NPCS=[
 {id:'gary',n:'Gary, Bodyguard',c:'#22304a',c2:'#ffffff',say:['"I do weddings, mostly."','"I have a certificate."']},
 {id:'barb',n:'Bounty Barb',c:'#8a5a30',c2:'#ffc23a',st:1,say:['"I got a name. You got thumbs."','"Bring me back a receipt."']},
 {id:'ron',n:'Rumor Ron',c:'#5a7a4a',c2:'#e8d8a0',st:2,say:['"You did not hear this from me. My name is Ron."','"I saw a crate. Or a cloud."']},
 {id:'doug',n:'Discount Doug',c:'#e0a020',c2:'#e23b3b',say:['"Everything must go. So must I, at six."','"Slightly used shields!"']},
 {id:'phyllis',n:'Psychic Phyllis',c:'#8a3ad0',c2:'#ff9ae0',st:4,hair:'#d8d8de',say:['"I see... a controller... and chips."','"The spirits say aim higher."']}];
const LBL={crate:'CARE PACKAGE',slush:'SLUSHIE BARREL',tramp:'TRAMPOLINE',door:'SUSPICIOUS DOOR',grill:'GRILL (HEALS)',bench:'DUCT TAPE BENCH',truck:'SECOND CHANCE TRUCK',flag:'CLAIM THE CUSHION',vault:'THE BIG FRIDGE',npc:''};
const EXTRA=[
 {id:'tshirt',n:'T-Shirt Cannon',c:'#ff6ab0',d:44,rng:140,shots:2,ammo:8,px:['.......','ccc####','ccc####','.#.....','.......']},
 {id:'plunger',n:'Plunger Launcher',c:'#c8502a',d:62,rng:150,shots:1,ammo:7,px:['cc.....','cc#####','cc#####','...#...','.......']},
 {id:'leaf',n:'Leaf Blower',c:'#8ac040',d:18,rng:75,shots:6,ammo:8,px:['...cc..','######.','##cc###','..#....','.......']},
 {id:'chicken',n:'Rubber Chicken',c:'#ffe27a',d:120,rng:40,shots:1,ammo:9,px:['cc.....','ccc.cc.','.ccccc.','..ccc..','..#.#..']}];
for(const w of EXTRA)if(!SPEC.some(q=>q.id===w.id))SPEC.push(w);
if(!KITS.mats)KITS.mats={n:'a stack of cardboard',c:'#c49a5a',i:'▤'};
const freeAt=(x,y)=>x>14&&y>14&&x<MW-14&&y<MH-14&&solidAt(x,y)===0&&solidAt(x+5,y)===0&&solidAt(x-5,y)===0&&solidAt(x,y+5)===0&&solidAt(x,y-5)===0;
const settle=(o,r=46)=>{if(freeAt(o.x,o.y))return o;for(let i=0;i<60;i++){const a=rnd(0,PI2),d=8+r*i/60,x=o.x+Math.cos(a)*d,y=o.y+Math.sin(a)*d;if(freeAt(x,y)){o.x=x;o.y=y;break;}}return o;};
const anywhere=(k=.9)=>{for(let i=0;i<30;i++){const a=rnd(0,PI2),d=Math.sqrt(Math.random())*M.isR*k,x=M.cx0+Math.cos(a)*d,y=M.cy0+Math.sin(a)*d;if(freeAt(x,y))return {x,y};}return {x:M.cx0,y:M.cy0+60};};
const by=(p,dx,dy)=>settle({x:p.x+dx+rnd(-6,6),y:p.y+dy+rnd(-4,4)});
function populate(){const P=M.pois,pr=M.props=[],add=(k,q,o)=>pr.push(Object.assign({k,x:q.x,y:q.y},o));
 for(const l of [M.chests,M.rares,M.vends,M.kits,M.arcades,M.glambs,M.enemies])for(const o of l||[])if(!o.hidden)settle(o);if(M.coaster)settle(M.coaster,70);
 for(const e of M.enemies)e.home={x:e.x,y:e.y};
 for(const p of P)M.chests.push({...by(p,-52,14),open:false},{...by(p,54,14),open:false});for(let i=0;i<16;i++)M.chests.push({...anywhere(),open:false});
 for(let i=0;i<9;i++)M.rares.push({...anywhere(),tier:Math.random()<.65?3:4,taken:false});
 for(let i=0;i<46;i++)M.kits.push({...anywhere(),k:pick(['med','shield','shield','nade','mats','mats','heli','chute'])});for(let i=0;i<4;i++)M.glambs.push({...anywhere(),taken:false});
 const q=shuffle(P.slice());P.forEach((p,i)=>{if(i%2)add('slush',by(p,30,20));if(i%3===0)add('grill',by(p,-28,22));if(i%3===1)add('bench',by(p,20,22));if(i%4===2)add('truck',by(p,-4,58));if(i%2===0)add('tramp',by(p,62,-4));});
 for(let i=0;i<12;i++)add(i%2?'tramp':'slush',anywhere());
 for(let i=0;i<4;i++){const a={...by(q[i],-34,56)},b2={...by(q[q.length-1-i],34,56)},A={k:'door',x:a.x,y:a.y,to:b2},B={k:'door',x:b2.x,y:b2.y,to:a};pr.push(A,B);}
 q.slice(0,5).forEach((p,i)=>add('npc',by(p,6,52),{...NPCS[i],used:false}));q.slice(5,8).forEach(p=>add('flag',by(p,-60,-2),{cap:0}));const cold=P.find(p=>p.lm==='popsicles')||q[0];add('vault',by(cold,0,54));
 M.train={r:M.railR,a:rnd(0,PI2),cars:[{},{},{},{}]};
 M.critters=[];for(let i=0;i<14;i++)M.critters.push({k:'chicken',...anywhere(),a:0,t:0});for(let i=0;i<7;i++)M.critters.push({k:'goose',...anywhere(),a:0,t:0});for(const p of P)if(p.kind==='farm'||p.lm==='gnome')for(let i=0;i<5;i++)M.critters.push({k:'cow',...by(p,rnd(-60,60),62),a:rnd(0,6),t:0});
 M.cars=[];const V=[['car','#c8202a'],['car','#e8e8e8'],['cart','#e23b3b'],['mower','#c8202a'],['sofa','#8a4ac0'],['sofa','#3a8a5a'],['car','#2d5fa8'],['mower','#3a9a4a'],['cart','#3a8ae8']];M.roads.forEach((rd,i)=>{const [v,col]=V[i%V.length];M.cars.push({...settle({x:rd.x,y:rd.y}),v,col});});for(let i=0;i<6;i++){const [v,col]=pick(V);M.cars.push({...anywhere(),v,col});}
 M.crates=0;M.crateT=rnd(20,32);M.perks={};M.perkN=0;M.crown=LSC('steveCrown')==='1';}
const CARN={car:'a car',cart:'a shopping cart',mower:'a riding mower',sofa:'the Getaway Couch'};

const _newMatch=newMatch;
newMatch=function(){const r=_newMatch.apply(this,arguments);safe('populate',()=>{populate();if(M.crown)later(3,()=>M&&M.crown&&feed('Steve is wearing the Paper Crown. Everybody can see it.','#ffd25a'));});return r;};

// walking: slide around buildings instead of going through them
const _moveTo=moveTo;
moveTo=function(o,tx,ty,sp,dt){if(!M||!M.grid||M.phase!=='play')return _moveTo(o,tx,ty,sp,dt);const me=o.me;if(me&&perk('socks'))sp*=1.2;
 if((me&&(M.fly>0||M.ride))||solidAt(o.x,o.y)>0||o.ghost>0){if(o.ghost>0)o.ghost-=dt;return _moveTo(o,tx,ty,sp,dt);}
 const dx=tx-o.x,dy=ty-o.y,d=Math.hypot(dx,dy);if(d<1)return true;const st=Math.min(d,sp*dt),a0=Math.atan2(dy,dx),pr=Math.max(st,5);const ok=a=>{const x=o.x+Math.cos(a)*pr,y=o.y+Math.sin(a)*pr;return solidAt(x,y)===0;};
 let a=null;if(ok(a0)){a=a0;if(o.side&&(o.sideT=(o.sideT||0)-dt)<=0)o.side=0;}
 else{if(!o.side){o.side=Math.random()<.5?1:-1;for(const k of [.5,1,1.5]){if(ok(a0+k)){o.side=1;break;}if(ok(a0-k)){o.side=-1;break;}}}o.sideT=.6;o.stuck=(o.stuck||0)+dt;if(o.stuck>4){o.stuck=0;o.ghost=1.2;}for(const k of [.45,.9,1.35,1.8,2.3,2.8]){if(ok(a0+k*o.side)){a=a0+k*o.side;break;}}}
 if(a===a0)o.stuck=Math.max(0,(o.stuck||0)-dt*.5);if(a==null){o.side=-(o.side||1);o.vx=dx/d;o.vy=dy/d;return false;}o.x+=Math.cos(a)*st;o.y+=Math.sin(a)*st;o.vx=Math.cos(a);o.vy=Math.sin(a);return d-st<3;};

// ================= perks: pick one of three when the storm moves =================
const PERKS=[['strong','💪','Dad Strength','+25% damage'],['rubber','🛡','Rubber Skin','-20% damage taken'],['snack','🌭','Snack Break','Heal 25 on every elim'],['socks','🧦','Double Socks','Run 20% faster'],['coupon','🎟','Coupon Clipper','+50% bux from elims'],['knees','🦵','Bouncy Knees','Wings come back twice as fast'],['tape','📦','Tape Everything','Free cardboard, more walls'],['lucky','🍀','Lucky Underwear','Dodge 1 shot in 6'],['chew','📢','Loud Chewing','Every 6th hit goes boom'],['nap','💤','Micro Nap','Heal slowly all match'],['pockets','🎒','Cargo Shorts','Kits come in pairs'],['vision','👓','Dad Glasses','See people in bushes']];
const perk=k=>!!(M&&M.perks&&M.perks[k]);
function offerPerk(){if(!live()||M.perkPick)return;const o=shuffle(PERKS.filter(p=>!M.perks[p[0]])).slice(0,3);if(o.length)M.perkPick={o,t:10};}
function takePerk(p,auto){if(!M||!M.perkPick)return;M.perkPick=null;M.perks[p[0]]=1;big(`${p[1]} ${p[2].toUpperCase()}!`,'#ffd25a',1.5);feed(`${auto?'Steve picked':'You picked'} ${p[2]}: ${p[3]}`,'#ffd25a');jingle(2);if(p[0]==='vision')M.enemies.forEach(e=>e.hidden=false);if(p[0]==='tape')M.mats=(M.mats||0)+60;}

// ================= things Steve decides to do =================
const inside=o=>Math.hypot(o.x-M.storm.cx,o.y-M.storm.cy)<Math.min(M.storm.r,M.storm.to+50)*.85;
const T={crate:.7,slush:.5,tramp:.05,door:.3,grill:3,bench:1.2,truck:3.5,flag:4.5,vault:2.5,npc:1.6,drive:.05,train:.05};
function wants(p,me){switch(p.k){case 'crate':return !p.used&&!(p.h>1)?6:0;case 'slush':return !p.used&&(me.sh<35||me.hp<80)?4:0;case 'grill':return me.hp<65?4:0;case 'bench':return !p.used&&M.gun<4&&(M.mats||0)>=30?3:0;case 'truck':return M.squad.some(a=>a.out&&!a.me)?9:0;case 'flag':return !p.used?1.8:0;case 'vault':return !p.used&&M.magnet?9:0;case 'npc':return !p.used?1.8:0;case 'door':return M.t-(M.doorT||-60)>50?.5:0;case 'tramp':return M.t-(M.trT||-30)>24?.9:0;}return 0;}
const _pickAct=pickAct;
pickAct=function(me){return safe('pick',()=>{const o=[];for(const p of M.props||[]){const d=dist(p,me);if(d>170||!inside(p))continue;const w=wants(p,me);if(w)o.push([w*(1.25-d/170),{k:p.k,o:p,t:T[p.k]}]);}
  if(!M.car&&dist(me,M.storm)>120){const c=M.cars.filter(c=>dist(c,me)<80&&!c.done&&inside(c)).sort((a,z)=>dist(a,me)-dist(z,me))[0];if(c)o.push([1.6,{k:'drive',o:c,t:.05}]);}
  const tr=trainAt(1);if(tr&&!M.rodeTrain&&dist(tr,me)<70)o.push([2.5,{k:'train',o:tr,t:.05}]);
  const sum=o.reduce((a,x)=>a+x[0],0);if(sum&&Math.random()<sum/(sum+3.4)){let x=Math.random()*sum;for(const [w,a] of o){x-=w;if(x<=0)return a;}}return null;})||_pickAct.apply(this,arguments);};
const trainAt=i=>{const t=M&&M.train;if(!t)return null;const a=t.a-i*12.4/t.r;return {x:M.cx0+Math.cos(a)*t.r,y:M.cy0+Math.sin(a)*t.r};};
const _actStart=actStart;
actStart=function(a){const me=M.squad[0];if(!T[a.k])return _actStart.apply(this,arguments);safe('start',()=>{const o=a.o;
 if(a.k==='grill')feed(pick(['Steve: ooh, a hot dog','Steve: nobody move, I am eating']),'#9fe07f');
 if(a.k==='flag')feed('Steve: this cushion is MINE','#9fe07f');
 if(a.k==='truck')feed('Second Chance Truck: *cheerful music*','#ff9ac8');
 if(a.k==='npc'){o.hop=2;feed(`${o.n}: ${pick(o.say)}`,'#ffd25a');}
 if(a.k==='vault')feed('Steve: *puts the magnet on the fridge*','#9fe07f');});};
const _actReward=actReward;
actReward=function(a){const me=M.squad[0],o=a.o;if(!T[a.k])return _actReward.apply(this,arguments);safe('reward',()=>{switch(a.k){
 case 'crate':openCrate(o,me);break;
 case 'slush':drink(o,me);break;
 case 'tramp':bounce(o,me);break;
 case 'door':useDoor(o,me);break;
 case 'grill':me.hp=Math.min(100,me.hp+45);feed('Steve ate a hot dog in the middle of a war (+45 health)','#7fe0a0');beep(700,.06);break;
 case 'bench':if((M.mats||0)>=30&&M.gun<4){M.mats-=30;M.gun++;o.used=true;big(`TAPED TWO GUNS TOGETHER: ${GUNS[M.gun].n.toUpperCase()}`,GUNS[M.gun].c,1.6);jingle(2);}break;
 case 'truck':{const z=M.squad.find(q=>q.out&&!q.me);if(z){z.out=z.down=false;z.hp=70;z.sh=25;z.x=me.x+8;z.y=me.y+6;big(`${z.name.toUpperCase()} IS BACK!`,'#ff9ac8',1.8);feed(`${z.name}: I got sprinkles`,'#ff9ac8');jingle(3);}break;}
 case 'flag':o.used=true;o.cap=1;addBux(40,'cushion');M.enemies.forEach(e=>{if(dist(e,o)<260)e.hidden=false;});M.shd=Math.min(3,(M.shd||0)+1);big('CUSHION CLAIMED! ENEMIES REVEALED','#5a9ad2',1.6);jingle(2);break;
 case 'vault':o.used=true;M.magnet=false;big('THE BIG FRIDGE IS OPEN!','#ffc23a',2.2);feed('Inside: guns, snacks, and one very old lasagna','#ffc23a');M.gun=4;for(let i=0;i<9;i++)M.kits.push({...settle({x:o.x+rnd(-20,20),y:o.y+rnd(6,24)}),k:pick(['med','shield','nade','coin','coin','coin'])});M.wpn={...pick(SPEC.filter(w=>w.d>60))};M.wpn.ammo*=2;M.wpn.n='Leftover '+M.wpn.n;addBux(200,'fridge');jingle(3);break;
 case 'npc':deal(o,me);break;
 case 'drive':drive(o,me);break;
 case 'train':M.rodeTrain=true;M.ride={k:'train',t:0};big('ALL ABOARD! CHOO CHOO','#ffd25a',1.5);feed('Steve: I have a ticket. I do not have a ticket.','#9fe07f');beep(520,.3,'triangle',.05);setTimeout(()=>beep(440,.4,'triangle',.05),260);break;}});};
function openCrate(o,me){if(o.used)return;o.used=o.gone=true;const w=pick(SPEC);M.wpn={...w,ammo:Math.round(w.ammo*1.5)};M.gun=Math.max(M.gun,Math.min(4,M.gun+1));me.sh=50;M.nades=(M.nades||0)+2;big(`CARE PACKAGE: ${w.n.toUpperCase()}`,w.c,1.8);feed('The note says: "Eat something. Love, Mom"','#ff8ab8');addBux(25,'care package');jingle(2);M.fx.push({t:'ring',x1:o.x,y1:o.y,life:.6});}
function drink(o,me){if(o.used)return;o.used=true;me.sh=Math.min(50,me.sh+35);me.hp=Math.min(100,me.hp+15);feed(pick(['Steve drank a barrel of slushie (+35 shield)','BRAIN FREEZE. Worth it (+35 shield)']),'#3ad0ff');beep(900,.08,'triangle',.04);M.fx.push({t:'ring',x1:o.x,y1:o.y,life:.5});}
function bounce(o,me){o.hop=1;M.trT=M.t;const q=M.focus&&M.enemies.includes(M.focus)&&dist(M.focus,me)>50?M.focus:M.storm,a=Math.atan2((q.cy??q.y)-me.y,(q.cx??q.x)-me.x)+rnd(-.4,.4),d=rnd(80,130);const to=settle({x:clamp(me.x+Math.cos(a)*d,30,MW-30),y:clamp(me.y+Math.sin(a)*d,30,MH-30)});M.ride={k:'chute',t:0,from:{x:me.x,y:me.y},to};big('BOING!','#3a8ae8',1);beep(260,.08,'sine',.06);setTimeout(()=>beep(620,.12,'sine',.05),70);}
function useDoor(o,me){M.doorT=M.t;M.fx.push({t:'ring',x1:me.x,y1:me.y,life:.6});me.x=o.to.x+7;me.y=o.to.y+7;settle(me);M.squad.forEach((a,i)=>{if(!a.me&&!a.down&&!a.out){a.x=me.x+i*5;a.y=me.y+5;}});M.way=null;M.act=null;M.fx.push({t:'ring',x1:me.x,y1:me.y,life:.6});big('WRONG DOOR','#c27aff',1.2);feed(pick(['Steve: ...this is not my house','Steve: that door had a DIFFERENT outside']),'#9fe07f');beep(300,.2,'sine',.05);setTimeout(()=>beep(900,.2,'sine',.05),120);}
function deal(o,me){if(o.used)return;const pay=n=>{if(LOCK.bux<n){feed(`${o.n}: "Come back with ${n} bux, champ."`,'#ffb060');return false;}addBux(-n,o.n);return true;};
 if(o.id==='gary'){if(!pay(40))return;o.used=o.gone=true;const s=mkS('Gary','#22304a',.62);s.x=me.x-8;s.y=me.y+6;M.squad.push(s);big('GARY IS HIRED (-40 BUX)','#7fb2ff',1.6);feed('Gary: I will be behind you. Emotionally too.','#7fb2ff');}
 else if(o.id==='barb'){const c=M.enemies.filter(e=>!e.boss&&!e.hidden).sort((a,b2)=>dist(a,me)-dist(b2,me))[ri(0,3)];if(!c)return;o.used=true;M.bounty=c;M.focus=c;big(`WANTED: ${c.name.toUpperCase()}`,'#ffb03a',1.8);feed(`Bounty Barb: 120 bux for ${c.name}. No questions. OK, one question. How are you?`,'#ffb03a');}
 else if(o.id==='ron'){o.used=true;M.enemies.forEach(e=>{if(dist(e,me)<330)e.hidden=false;});const c=dropCrate(me);feed('Rumor Ron: a crate is coming down right over THERE. Told you.','#ffd25a');if(c)M.act=null;}
 else if(o.id==='doug'){if(!pay(25))return;o.used=true;M.shd=3;M.med=3;M.nades=(M.nades||0)+3;big('FILLED YOUR POCKETS (-25 BUX)','#e0a020',1.5);}
 else{o.used=true;feed(pick(['Psychic Phyllis: "You will win, or you will not."','Psychic Phyllis: "I see a dog. The dog has opinions."']),'#ff9ae0');offerPerk();}jingle(1);}
function drive(c,me){M.car=c;c.done=true;me.x=c.x;me.y=c.y;const z=M.storm,a=rnd(0,PI2),r=Math.min(z.to,z.r)*rnd(.1,.45);const p=settle({x:clamp(z.cx+Math.cos(a)*r,30,MW-30),y:clamp(z.cy+Math.sin(a)*r,30,MH-30)});M.way={x:p.x,y:p.y};M.driveT=0;big(`${c.v==='sofa'?'THE GETAWAY COUCH':'BEEP BEEP'}!`,'#ffd25a',1.2);feed(`Steve borrowed ${CARN[c.v]||'a car'}`,'#9aa0b0');beep(330,.12,'square',.05);setTimeout(()=>beep(330,.2,'square',.05),170);}
function dropCrate(at){const q=at?settle({x:clamp(at.x+rnd(-55,55),30,MW-30),y:clamp(at.y+rnd(-50,50),30,MH-30)}):anywhere(.6);if(inStorm(q))return null;const c={k:'crate',x:q.x,y:q.y,h:75};M.props.push(c);return c;}

// ================= every tick =================
const _rideTick=rideTick;
rideTick=function(dt,me){if(M.ride.k!=='train')return _rideTick.apply(this,arguments);const r=M.ride;r.t+=dt;const p=trainAt(1);me.vx=p.x-me.x;me.vy=p.y-me.y;me.x=p.x;me.y=p.y;if(r.t>7||(r.t>2&&inStorm({x:M.cx0+Math.cos(M.train.a+.14)*M.train.r,y:M.cy0+Math.sin(M.train.a+.14)*M.train.r}))){M.ride=null;M.fly=1.5;M.jumpT=1;feed('Steve jumped off the train like in the movies. He landed like in real life.','#9fe07f');}M.cam.x+=(me.x-M.cam.x)*Math.min(1,dt*5);M.cam.y+=(me.y-M.cam.y)*Math.min(1,dt*5);};
function tick(dt){const me=M.squad[0];if(M.train)M.train.a+=dt*46/M.train.r;
 if(!live())return;
 if(M.stage!==M._ps){if(M._ps!=null&&M.stage>0&&(M.perkN||0)<3){M.perkN++;offerPerk();}M._ps=M.stage;}
 if(M.perkPick){M.perkPick.t-=dt;if(M.perkPick.t<=0)takePerk(pick(M.perkPick.o),true);}
 M.crateT-=dt;if(M.crateT<=0&&M.crates<3){M.crates++;M.crateT=rnd(38,56);const c=dropCrate(Math.random()<.75?me:null);if(c){big('CARE PACKAGE INCOMING!','#ff8ab8',1.5);feed('A care package is floating down. It has a bow on it.','#ff8ab8');beep(880,.1,'triangle',.04);}}
 for(const p of M.props){if(p.h>0){p.h=Math.max(0,p.h-dt*13);if(p.h===0)M.fx.push({t:'ring',x1:p.x,y1:p.y,life:.6});}if(p.hop>0)p.hop-=dt;const d=dist(p,me);if(me.down||M.ride)continue;
  if(p.k==='flag'&&!p.used)p.cap=M.act&&M.act.o===p&&M.act.started?clamp(1-M.act.t/T.flag,0,1):Math.max(0,p.cap-dt*.2);
  // walking into something by hand works too
  if((M.fps||M.manualT>0)&&d<9&&!p.used&&!(p.h>1)&&!(p.cd>M.t)){p.cd=M.t+6;actStart({k:p.k,o:p,t:0});actReward({k:p.k,o:p,t:0});}}
 // driving: rams people, times out
 if(M.car){M.driveT=(M.driveT||0)+dt;for(const e of M.enemies)if(!e.hidden&&dist(e,me)<8&&!(e.rammed>M.t)){e.rammed=M.t+1;hitEnemy(e,65,me);e.flinch=.8;M.fx.push({t:'boom',x1:e.x,y1:e.y,life:.4});big('HONK!','#ffd25a',.8);beep(300,.1,'square',.05);}
  if(M.driveT>13||me.down||M.fps){M.car=null;if(M.way&&!M.fps)M.way=null;}}
 // people drop in by parachute, get in each other's way, and put up walls
 for(const e of M.enemies){if(!e.w0){e.w0=1;if(M.t-(M.landT||0)>1.5&&!e.boss)e.dropT=1.3;}if(e.dropT>0){e.dropT-=dt;e.fire=Math.max(e.fire,.4);}}
 M.ffT=(M.ffT||0)-dt;if(M.ffT<=0){M.ffT=rnd(.14,.32);const v=M.enemies.filter(e=>!e.hidden&&!e.boss&&!(e.dropT>0)&&dist(e,me)<260),a=pick(v);if(a){const z=v.filter(e=>e!==a&&dist(e,a)<130).sort((p,q)=>dist(p,a)-dist(q,a))[0];if(z&&losOK(a,z)){M.fx.push({t:'shot',x1:a.x,y1:a.y,x2:z.x+rnd(-2,2),y2:z.y+rnd(-2,2),life:.08,c:'#ffe08a'});if(Math.random()<.65)hitEnemy(z,rnd(32,58),a);z.alert=2;}}}
 if(M.walls)for(const w of [...M.walls])if(w.ttl!=null&&(w.ttl-=dt)<=0)M.walls.splice(M.walls.indexOf(w),1);
 // cardboard fort when it gets bad; cardboard comes from trees he passes
 M.fortCD=(M.fortCD||0)-dt;if(!me.down&&M.tgt&&M.fortCD<=0&&me.hp<62&&(M.mats||0)>=20&&!M.fps&&hands()>.3){M.fortCD=perk('tape')?6:11;M.mats-=20;fort(me,M.tgt,3);feed(pick(['Steve: *builds a fort out of boxes*','Steve: FORT TIME']),'#9fe07f');}
 M.chopT=(M.chopT||0)-dt;if(M.chopT<=0){M.chopT=.8;if(!M.tgt&&!M.ride&&!(M.fly>0)&&!M.car&&(M.mats||0)<120){const tr=M.trees.find(q=>Math.abs(q.x-me.x)<11&&Math.abs(q.y-me.y)<11);if(tr){M.mats=(M.mats||0)+6;M.swingT=.3;M.fx.push({t:'chip',x1:tr.x,y1:tr.y,life:.4});}}if(perk('tape'))M.mats=Math.min(150,(M.mats||0)+3);}
 if(perk('nap')&&!me.down)me.hp=Math.min(100,me.hp+1.6*dt);if(perk('knees')&&M.flyCD>0)M.flyCD-=dt;if(perk('vision')&&Math.random()<dt)M.enemies.forEach(e=>{if(e.hidden&&dist(e,me)<150)e.hidden=false;});
 // animals
 for(const c of M.critters){if(Math.abs(c.x-me.x)>220||Math.abs(c.y-me.y)>220)continue;c.t-=dt;const d=dist(c,me);let sp=0;
  if(c.k==='goose'&&d<48&&!me.down&&!(c.calm>M.t)){if(!c.mad){c.mad=7;feed('A goose has chosen violence. HONK.','#ffffff');beep(320,.12,'sawtooth',.05);}c.mad-=dt;if(c.mad<=0){c.mad=0;c.calm=M.t+25;}c.a=Math.atan2(me.y-c.y,me.x-c.x);sp=33;if(d<6){dmg(me,3);c.calm=M.t+8;c.mad=0;M.fx.push({t:'txt',x1:me.x,y1:me.y,s:'PECK',life:.6});}}
  else if(c.k==='chicken'&&d<20){c.a=Math.atan2(c.y-me.y,c.x-me.x);sp=30;if(d<6&&M.flyCD<=0&&!M.tgt&&!me.down){M.fly=3.5;M.flyCD=8;c.t=0;c.x+=30;feed('Steve grabbed a chicken. The chicken can fly now. So can Steve.','#e8c890');}}
  else{if(c.t<=0){c.t=rnd(1.5,4);c.go=Math.random()<.5;c.a=rnd(0,PI2);}sp=c.go?(c.k==='cow'?4:9):0;}
  c.mv=sp>0;if(sp){const x=c.x+Math.cos(c.a)*sp*dt,y=c.y+Math.sin(c.a)*sp*dt;if(solidAt(x,y)===0){c.x=x;c.y=y;}else c.a+=2;}}
 // hold the button to keep firing
 if(mouse.down&&inTV(mouse.bx,mouse.by)&&ots()&&!M.mini&&!M.fps&&!M.perkPick&&!run.task&&!run.drag){M.holdT=(M.holdT==null?.35:M.holdT)-dt;if(M.holdT<=0){M.holdT=.17;M.held=1;tvClick(mouse.bx,mouse.by);M.held=0;}}else M.holdT=null;}
function fort(o,f,n){const a=Math.atan2(f.y-o.y,f.x-o.x);M.walls=M.walls||[];for(let i=0;i<n;i++){const k=a+(i-(n-1)/2)*.85,x=o.x+Math.cos(k)*8,y=o.y+Math.sin(k)*8,px=-Math.sin(k)*4.2,py=Math.cos(k)*4.2;M.walls.push({x1:x-px,y1:y-py,x2:x+px,y2:y+py,hp:55,max:55,a:k,ttl:7});}while(M.walls.length>26)M.walls.shift();beep(240,.05,'square',.04);beep(320,.05,'square',.03);}
const _updateBR=updateBR;
updateBR=function(dt){const m=M,n0=m&&m.enemies?m.enemies.length:0,k0=m?m.kills||0:0,b0=m&&m.bounty,bo=m&&m.enemies&&m.enemies.find(e=>e.boss),ens=m&&m.phase==='play'?m.enemies.slice():null;const r=_updateBR.apply(this,arguments);
 if(m&&M===m&&m.props&&!m.ended)safe('tick',()=>{
  if(ens)for(const e of ens)if(!m.enemies.includes(e)&&!(e.by&&(e.by.me||m.squad.includes(e.by))))m.okills=(m.okills||0)+1;
  if((m.kills||0)>k0){const me=m.squad[0];m.elimT=.45;if(perk('snack')&&!me.down){me.hp=Math.min(100,me.hp+25);}if(perk('coupon'))addBux(12,'coupon');}
  if(b0&&!m.enemies.includes(b0)){m.bounty=null;if(b0.by&&b0.by.me){addBux(120,'bounty');big('BOUNTY COLLECTED! +120 BUX','#ffb03a',1.7);jingle(3);}else feed('Somebody else got your bounty. Barb is disappointed, not mad.','#ffb03a');}
  if(bo&&!m.enemies.includes(bo)&&bo.by&&(bo.by.me||m.squad.includes(bo.by))){m.magnet=true;feed('The boss dropped a FRIDGE MAGNET. Find the Big Fridge!','#ffc23a');}
  if(m.elimT>0)m.elimT-=dt;tick(dt);});return r;};
const _kitTick=kitTick;
kitTick=function(dt,me){const had=(M.kits||[]).filter(k=>dist(k,me)<7);const a=[M.med,M.shd,M.nades];const r=_kitTick.apply(this,arguments);for(const k of had)if(!M.kits.includes(k)){if(k.k==='mats')M.mats=(M.mats||0)+25;else if(perk('pockets')){if(k.k==='med')M.med=Math.min(4,M.med+1);if(k.k==='shield')M.shd=Math.min(4,M.shd+1);}}return r;};
// the crown: win one and you wear it into the next match
const _endMatch=endMatch;
endMatch=function(win){const m=M,had=m&&m.crown,first=m&&!m._cr;const r=_endMatch.apply(this,arguments);if(first)safe('crown',()=>{m._cr=1;SSC('steveCrown',win?'1':'0');if(win&&had){addBux(100,'crown defended');feed('Paper Crown defended! +100 bux','#ffd25a');}else if(win)feed('You won the Paper Crown. Wear it next match!','#ffd25a');else if(had)feed('Someone took your Paper Crown. It still smells like fries.','#ff9a7a');});return r;};

// ================= shooting =================
// 1 click = a real burst. Aiming at somebody makes it a guaranteed hit; the head doubles it.
function under(bx,by2){if(!ots()||!M.view3d)return null;let best=null,bd=1e9;for(const e of M.enemies){if(e.hidden)continue;const up=(e.jz||0)*1.5,f=X3D.project(e.x,e.y,up),h=X3D.project(e.x,e.y,10.5*(e.scale||(e.boss?1.9:1))+up);if(!f||!h)continue;const y0=TY+h.y*TH,y1=TY+f.y*TH,H=Math.max(9,y1-y0),x=TX+(f.x+h.x)/2*TW,w=Math.max(5,H*.34);if(Math.abs(bx-x)<w&&by2>y0-3&&by2<y1+3){const d=dist(e,M.squad[0]);if(d<bd){bd=d;best={e,head:by2<y0+H*.3};}}}return best;}
const _tvClick=tvClick;
tvClick=function(bx,by2){if(!live()||!ots()||M.fps)return _tvClick.apply(this,arguments);
 return safe('aim',()=>{const me=M.squad[0];if(!me.down&&!M.mini&&hands()>=.3){
   for(const q of M._chev||[])if(Math.hypot(q.x-bx,q.y-by2)<9){M.focus=q.e;break;}
   const u=under(bx,by2);if(u&&dist(u.e,me)<190){M.focus=u.e;M.way=null;M.act=null;const d=GUNS[M.gun].d*(u.head?1.5:.75)*(M.held?.6:1);M.fx.push({t:'shot',x1:me.x,y1:me.y,x2:u.e.x,y2:u.e.y,life:.08,c:IT(LOCK.wrap).c});hitEnemy(u.e,d,me);M.fx.push({t:'txt',x1:u.e.x,y1:u.e.y,s:u.head?'HEADSHOT!':String(Math.round(d*2)),life:.55,hs:u.head});if(u.head){beep(1500,.05,'square',.03);M.heads=(M.heads||0)+1;}M.hitM=.18;run.flow=Math.min(100,run.flow+1.5);}
   else if(!M.held&&!M.tgt)for(const p of M.props){if(p.gone||p.used||p.h>1||dist(p,me)>230)continue;const c=X3D.project(p.x,p.y,4);if(c&&Math.hypot(TX+c.x*TW-bx,TY+c.y*TH-by2)<11){M.act={k:p.k,o:p,t:T[p.k]};M.way=null;M.focus=null;feed('Steve: going to the '+(p.n||LBL[p.k]).toLowerCase(),'#9fe07f');M.fx.push({t:'ping',x1:p.x,y1:p.y,life:.6});break;}}
   if(!M.held&&!M.car&&!M.tgt)for(const c of M.cars){const q=dist(c,me)<150&&X3D.project(c.x,c.y,3);if(q&&Math.hypot(TX+q.x*TW-bx,TY+q.y*TH-by2)<11){M.act={k:'drive',o:c,t:.05};M.way=null;M.focus=null;break;}}
   for(const c of M.critters)if(c.mad>0){const q=X3D.project(c.x,c.y,2);if(q&&Math.hypot(TX+q.x*TW-bx,TY+q.y*TH-by2)<9){c.mad=0;c.calm=M.t+30;c.x+=rnd(-20,20);feed('The goose respects you now.','#ffffff');}}}
  return 1;}),_tvClick.apply(this,arguments);};
const _hitEnemy=hitEnemy;
hitEnemy=function(e,d,by2){if(by2&&by2.me){if(ENG()>.2&&!M.fps)d*=2.8;if(perk('strong'))d*=1.25;if(perk('chew')&&(M.chewN=(M.chewN||0)+1)%6===0){M.fx.push({t:'boom',x1:e.x,y1:e.y,life:.4});for(const z of M.enemies)if(z!==e&&!z.hidden&&dist(z,e)<18)_hitEnemy(z,35,by2);d+=20;}
   if(!e.boss&&!e.noob&&!e.walled&&e.hp<75&&d<e.hp&&Math.random()<.16){e.walled=1;fort(e,M.squad[0],1);d*=.4;M.fx.push({t:'txt',x1:e.x,y1:e.y,s:'WALL!',life:.5});}}
 return _hitEnemy.call(this,e,d,by2);};
const _dmg=dmg;
dmg=function(a,d){if(a&&a.me&&d>1&&ENG()<=.3&&!(M&&M.fps))d*=BAL.idle??.52;// left alone he should usually win, not always
 if(a&&a.me&&M&&M.perks&&d>1){if(perk('rubber'))d*=.8;if(perk('lucky')&&Math.random()<.167){M.fx.push({t:'txt',x1:a.x,y1:a.y,s:'NOPE',life:.5});return;}}return _dmg.call(this,a,d);};
// by hand in the shoulder view, W is always "forward" as seen on screen; the overhead map keeps up = up
const _mapKeys=mapKeys;
mapKeys=function(){const k=_mapKeys.apply(this,arguments);if(!k||!ots()||!M||!(M.phase==='play'||M.phase==='glide')||X3D.yaw()==null)return k;const a=X3D.yaw(),f=-k.y,r=k.x;return {x:Math.cos(a)*f-Math.sin(a)*r,y:Math.sin(a)*f+Math.cos(a)*r};};

// ================= on the screen =================
const _drawTopWorld=drawTopWorld;
drawTopWorld=function(t){const r=_drawTopWorld.apply(this,arguments);safe('map',()=>{if(!M.props)return;const P=o=>W2S(o.x,o.y),on2=p=>p.x>TX-12&&p.x<TX+TW+12&&p.y>TY-12&&p.y<TY+TH+12;b.save();b.beginPath();b.rect(TX,TY,TW,TH);b.clip();
 const T0=M.train;if(T0)T0.cars.forEach((_,i)=>{const p=P(trainAt(i));if(on2(p))R(p.x-5,p.y-4,10,8,i?'#2f6ad0':'#c82a2a');});
 for(const o of M.props){if(o.gone)continue;const p=P(o);if(!on2(p))continue;const y=p.y-(o.h||0)*.6;
  if(o.k==='crate'){R(p.x-3,p.y+2,7,2,'rgba(0,0,0,.3)');R(p.x-4,y-3,8,6,'#e8b0c8');R(p.x-1,y-3,2,6,'#ff5a9a');if(o.h>0)R(p.x-3,y-13,7,8,'#ff8ab8');}
  else if(o.k==='slush'){R(p.x-2,p.y-4,5,7,o.used?'#5a7a8a':'#3ad0ff');R(p.x-2,p.y-2,5,1,'#fff');}else if(o.k==='tramp'){R(p.x-5,p.y-3,10,6,'#3a8ae8');R(p.x-4,p.y-2,8,4,'#22242c');}
  else if(o.k==='door'){R(p.x-3,p.y-9,7,12,'#f4f1e8');R(p.x-2,p.y-8,5,11,'#8a3ad0');R(p.x+1,p.y-3,1,1,'#ffd25a');}else if(o.k==='grill'){R(p.x-3,p.y-3,7,4,'#2a2d36');R(p.x-2,p.y-4,5,1,'#c8502a');}
  else if(o.k==='bench'){R(p.x-5,p.y-2,10,4,'#9a6a3a');R(p.x-2,p.y-4,3,2,'#aeb4bc');}else if(o.k==='truck'){R(p.x-9,p.y-6,18,10,'#f6f0f4');R(p.x-9,p.y,18,2,'#ff9ac8');R(p.x+5,p.y-5,4,3,'#9ad8f4');}
  else if(o.k==='flag'){R(p.x,p.y-12,1,14,'#c8ccd2');R(p.x+1,p.y-4-8*o.cap,6,5,'#5a9ad2');}else if(o.k==='vault'){R(p.x-5,p.y-14,10,17,'#e8eef4');R(p.x-5,p.y-8,10,1,'#8a9098');}
  else if(o.k==='npc'){R(p.x-6,p.y-12,13,4,'#ff6a4a');topGuy(p.x-2,p.y-2,o.c,{hair:o.hair||'#5a3e28'});}}
 for(const c of M.critters){const p=P(c);if(on2(p)){if(c.k==='cow'){R(p.x-4,p.y-2,8,4,'#f6f3ee');R(p.x-2,p.y-2,3,2,'#2a2a30');}else{R(p.x-1,p.y-1,4,3,c.k==='goose'?'#fff':'#e8c890');R(p.x+2,p.y-3,2,2,c.k==='goose'?'#fff':'#e23b3b');}}}
 b.restore();});return r;};
let cur='';
const _drawHUD=drawHUD;
drawHUD=function(){const r=_drawHUD.apply(this,arguments);safe('hud',()=>{M&&(M._chev=[]);if(!run||!run.power||!M||!M.props||M.phase==='lobby'||M.ended)return;const L=TX*SC,Tp=TY*SC,W2=TW*SC,H2=TH*SC,me=M.squad[0],v3=M.view3d&&M.view3d.keep&&useX();
 const L0=TXK,taken=[[L,Tp,L+W2*.36,Tp+34+52*L0],[L+W2*.62,Tp,L+W2,Tp+30+36*L0],[L+W2-150,Tp+H2-160,L+W2,Tp+H2],[L,Tp+H2-62,L+W2*.3,Tp+H2]];if(M.msgs[0])taken.push([L+W2*.2,Tp+H2*.37-26,L+W2*.8,Tp+H2*.37+8]);if(M.perkPick)taken.push([L,Tp,L+W2,Tp+H2*.2+90]);
 const lab=(s,x,y,c,sz)=>{const w=s.length*sz*L0*.55,h=sz*L0*1.2,q=[x-w,y-h,x+w,y+3];if(q[0]<L||q[2]>L+W2||taken.some(z=>q[0]<z[2]&&q[2]>z[0]&&q[1]<z[3]&&q[3]>z[1]))return false;taken.push(q);txt(s,x,y,c,sz,'center');return true;};
 const at=(o,up)=>{const c=X3D.project(o.x,o.y,up);return c&&c.x>.02&&c.x<.98&&c.y>.08&&c.y<.95?{x:L+c.x*W2,y:Tp+c.y*H2}:null;};
 if(v3&&M.phase==='play'&&!M.fps){
  let n=0;for(const p of M.pois){const d=dist(p,me);if(d<70||d>330||n>2)continue;const c=at(p,54);if(c&&!M.tgt&&lab(p.name.toUpperCase(),c.x,c.y,'#ffffff',7))n++;}
  const o=M.act&&!M.act.done&&M.act.o&&M.act.o.k?M.act.o:M.props.filter(p=>!p.gone&&!p.used&&dist(p,me)<55).sort((a,z)=>dist(a,me)-dist(z,me))[0];if(o){const c=at(o,(o.k==='vault'||o.k==='truck'||o.k==='npc'?18:12)+(o.h||0));if(c&&!M.tgt)lab(o.n?o.n.toUpperCase():LBL[o.k]||'',c.x,c.y,'#ffd25a',7);}
  for(const f of [...M.fx].reverse())if(f.t==='txt'){const c=X3D.project(f.x1,f.y1,11+(.6-f.life)*12);if(c)lab(f.s,L+c.x*W2,Tp+c.y*H2,f.s==='miss'?'#cccccc':f.hs?'#ff5a5a':'#fff36a',f.hs?11:9);}
  // who is shooting from outside the picture
  for(const e of M.enemies){if(e.hidden||e.state!=='fight'||dist(e,me)>90)continue;const c=X3D.project(e.x,e.y,5);if(c&&c.x>.02&&c.x<.98)continue;let a=Math.atan2(e.y-me.y,e.x-me.x)-X3D.yaw();a=Math.atan2(Math.sin(a),Math.cos(a));const rt=a>0,y=Tp+H2*.5+M._chev.filter(q=>q.rt===rt).length*30,x=rt?L+W2-26:L+26;if(M._chev.length>5)break;M._chev.push({x:x/SC,y:y/SC,e,rt});ctx.fillStyle='#000';ctx.beginPath();const s=rt?1:-1;ctx.moveTo(x+s*16,y);ctx.lineTo(x-s*10,y-14);ctx.lineTo(x-s*10,y+14);ctx.fill();ctx.fillStyle='#ff4a3a';ctx.beginPath();ctx.moveTo(x+s*11,y);ctx.lineTo(x-s*7,y-9);ctx.lineTo(x-s*7,y+9);ctx.fill();}}
 const pk=Object.keys(M.perks||{}).map(k=>PERKS.find(p=>p[0]===k)[1]);if(M.magnet)pk.push('🧲');if(pk.length||M.bounty)txt(pk.join(' ')+(M.bounty?' WANTED: '+M.bounty.name:''),L+10,Tp+24+37*L0,'#ffb03a',7);
 if(M.perkPick){const q=M.perkPick,w=232,h=64,g=14,x0=L+W2/2-(w*3+g*2)/2,y0=Tp+H2*.2;ctx.fillStyle='rgba(8,10,18,.72)';ctx.fillRect(x0-12,y0-30,w*3+g*2+24,h+44);txt(`PICK A PERK · ${Math.ceil(q.t)}`,L+W2/2,y0-10,'#ffd25a',9,'center');
  q.o.forEach((p,i)=>{const x=x0+i*(w+g);ctx.fillStyle='#000';ctx.fillRect(x-3,y0-3,w+6,h+6);ctx.fillStyle=['#2f6ab0','#7a3ab0','#2f8f50'][i];ctx.fillRect(x,y0,w,h);txt(`${p[1]} ${p[2]}`,x+w/2,y0+26,'#fff',8,'center');ctx.font=`11px ${FONT}`;ctx.textAlign='center';ctx.fillStyle='#ffe9a0';ctx.fillText(p[3],x+w/2,y0+50,w-10);ctx.textAlign='left';hits.push({x,y:y0,w,h,fn:()=>takePerk(p)});});}
 // crosshair
 let want='';if(v3&&ots()&&M.phase==='play'&&!M.mini&&!M.perkPick&&inTV(mouse.bx,mouse.by)&&!hits.some(h=>mouse.x>=h.x&&mouse.x<=h.x+h.w&&mouse.y>=h.y&&mouse.y<=h.y+h.h)){want='none';const u=under(mouse.bx,mouse.by),x=mouse.x,y=mouse.y,k=(mouse.down?13:9)+(M.kick||0);ctx.lineCap='butt';for(const [c,w] of [['#000',6],[u?(u.head?'#ffd25a':'#ff4a3a'):'#ffffff',3]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(const [a,z] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(x+a*k,y+z*k);ctx.lineTo(x+a*(k+11),y+z*(k+11));}ctx.stroke();}if(M.hitM>0){M.hitM-=1/60;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();for(const [a,z] of [[1,1],[-1,1],[1,-1],[-1,-1]]){ctx.moveTo(x+a*5,y+z*5);ctx.lineTo(x+a*12,y+z*12);}ctx.stroke();}M.look=clamp((mouse.bx-TX-TW/2)/(TW/2),-1,1);}else if(M)M.look=0;
 if(want!==cur){cur=want;cv.style.cursor=want;}});
 if(cur&&(!M||M.phase!=='play'||M.ended||mode!=='play')){cur='';cv.style.cursor='';}return r;};

window.WORLD={places:PLACES.map(p=>p[0]),perk:offerPerk,crate:()=>dropCrate(M.squad[0]),props:()=>M&&M.props?M.props.reduce((a,p)=>(a[p.k]=(a[p.k]||0)+1,a),{}):null,
 goto(k){const p=(M.props||[]).find(q=>q.k===k&&!q.used)||M.pois.find(q=>q.name===k||q.lm===k);if(!p)return null;const me=M.squad[0];me.x=p.x+14;me.y=p.y+(p.lm?60:14);settle(me);M.act=null;M.way=null;return [p.x|0,p.y|0];},kinds:Object.keys(T),act(k,o){const a={k,o:o||M.props.find(q=>q.k===k)||M.cars[0],t:0};actStart(a);actReward(a);}};
})();
