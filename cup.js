// The Couch Cup: four rounds from the living room to the Grand Final, each with a rival, one piece of help from home,
// and story in between. Winning the final is the ending. Classic script, wraps the game's globals.
// Testing: CUP.set(n), CUP.card(), CUP.go('kid'), CUP.end(true|false), CUP.finale()
(function(){
'use strict';
const KEY='steveCup',load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){return null;}};
const st=()=>run.cup||(run.cup=Object.assign({r:0,told:-1,tries:0,titles:0},DEV()?{}:load()||{}));
const save=()=>{try{if(!DEV())localStorage.setItem(KEY,JSON.stringify(run.cup));}catch(e){}};
const R4=[
 {n:'Living Room Open',i:'🛋',need:12,top:10,goal:'Finish in the top 10',hard:1.05,bux:150,rv:{n:'Cousin Kyle',sk:{n:'Kyle',b:'#5ab04a',h:'#e8b890',a:'#f4d63a'},tank:2.2,hi:'I am using the guest controller. It drifts. I drift too.',see:'Cousin Kyle: found you! wait which button',out:'Cousin Kyle: tell your mom I said hi',lose:'gg cuz. can i still stay for dinner'},
  win:'A folding table, a bowl of chips, and a trophy made from a soda can. The trophy is still sticky.'},
 {n:'County Fair Classic',i:'🐄',need:35,top:3,goal:'Finish in the top 3',hard:1.15,bux:300,rv:{n:'Brenda (Feed Store)',sk:{n:'Brenda',b:'#c27ad0',h:'#e8b890',a:'#ffffff'},tank:3,hi:'I have judged the pie contest for 22 years. I have never given a ten. See you on the island.',see:'Brenda: I am taking points off for that',out:'Brenda: that is a nine. A NINE.',lose:'Ten out of ten. Do not tell anybody I said that.'},
  win:'They set up a TV in the livestock barn. The cows watched the whole thing. One of them mooed at the good parts.'},
 {n:'Regional Rumble',i:'🏟',need:65,top:1,goal:'Win the match',hard:1.25,bux:600,rv:{n:'Todd Prime',sk:{n:'Todd',b:'#1a1a22',h:'#e8b890',a:'#3ad0ff'},tank:3.6,hi:'Bro. I have TWO monitors and a sponsor. It is an energy drink. It is legal in most states.',see:'Todd Prime: smash that follow button',out:'Todd Prime: my chair was at the wrong angle',lose:'my lawyer says i have to say congratulations'},
  win:'Held in a mall food court. The crowd was 40 people and one very loud smoothie machine.'},
 {n:'King of the Couch: Grand Final',i:'👑',need:95,top:1,goal:'Win it all',hard:1.4,bux:2000,rv:{n:'Grandpa Lou',sk:{n:'Lou',b:'#7a5a3a',h:'#e8b890',a:'#e8e8e8'},tank:4.5,hi:'I have held this title since 1987. Different game. Same couch. Bring a snack, son.',see:'Grandpa Lou: there you are, sonny',out:'Grandpa Lou: well I will be. Good game, kid.',lose:'You earned it. The crown itches. You get used to it.'},win:''}];
const rnd4=()=>{const c=st();return c.r<4?{...R4[c.r],k:c.r}:{...R4[3],k:3,n:'Title Defense',rv:pick(R4).rv,bux:800};};
const champ=()=>st().r>=4;
function ready(){if(!run||!run.power||run.phase!=='lobby')return false;const c=st();if(champ())return true;return (run.unl||0)>=2&&run.king>=R4[c.r].need-.01&&(c.r<3||allOn());}
const cupOn=()=>!!(M&&M.cup&&!M.ended&&inMatch());

// ---------------------------------------------------------------- help from home: pick one
function helps(){const w=run.wife,o=[];
 if(on('girl'))o.push({id:'her',i:'💞',t:`${PN()} on the couch`,d:'She points at people. +20% damage.',no:w.mood<45?'She is a bit annoyed. Talk to her first (click her).':''});
 if(on('girl')&&!run.kidAway)o.push({id:'kid',i:'🧒',t:'The kid as coach',d:'He knows where the good guns are. Start with a blue one.',no:run.rel.Kid<30?'He is sulking. Try a high five.':''});
 if(on('dog'))o.push({id:'dog',i:'🐕',t:'Simba on your feet',d:'Lucky dog. Saves you once when you would go down.',no:run.simba.st==='outside'?'She is outside. Let her in first.':''});
 o.push({id:'mom',i:'🥪',t:"Mom's sandwich",d:'Full shield and 3 med kits.',no:''});return o;}
const css=document.createElement('style');css.textContent=`#cup{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(5,6,12,.78);font-family:"Press Start 2P",monospace}#cup.on{display:flex}
#cup .cc{background:#1a1d28;color:#fff;border:5px solid #000;box-shadow:0 0 0 4px #ffc23a,10px 10px 0 4px #000;padding:20px 24px;width:min(860px,94vw);max-height:94vh;overflow:auto;font-size:13px;line-height:1.7;box-sizing:border-box}
#cup h2{margin:0 0 4px;font-size:20px;color:#ffd25a;font-weight:normal}#cup .sub{color:#9fe0ff;margin-bottom:12px}#cup .vs{display:flex;gap:16px;align-items:center;background:#0c0d12;border:3px solid #000;padding:12px;margin:10px 0}#cup .vs canvas{width:96px;height:120px;image-rendering:pixelated;flex:0 0 auto}#cup .vs b{color:#ff8a7a;font-weight:normal}
#cup .hp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 14px}#cup button{font:inherit;color:#fff;border:3px solid #000;cursor:pointer;padding:10px 12px;background:#2f4a7a;text-align:left}#cup button:hover:not(:disabled){background:#3f64a8}#cup button:disabled{background:#2a2d36;color:#aab0c0;cursor:default}#cup button small{display:block;font-size:10px;line-height:1.6;color:#e8ecf4;margin-top:4px}#cup button:disabled small{color:#ffb060}
#cup button.x{background:#3a4052;text-align:center}#cup button.g{background:#2f8f50;text-align:center;font-size:16px;padding:14px 24px}#cup .pip{display:flex;gap:6px;margin:0 0 12px}#cup .pip i{flex:1;font-style:normal;text-align:center;background:#2a2d36;border:2px solid #000;padding:5px 0}#cup .pip i.w{background:#2f8f50}#cup .pip i.n{background:#b07a10}
#cup .sc{display:block;width:100%;image-rendering:pixelated;border:4px solid #000;margin-bottom:12px;box-sizing:border-box}#cup .st{min-height:88px}#cup .gr{display:grid;grid-template-columns:1fr auto;gap:4px 20px;color:#cfd3dd}#cup .gr b{color:#ffd25a;font-weight:normal}@media(max-height:560px){#cup .cc{font-size:10px;padding:10px 14px}#cup .st{min-height:0}#cup .sc{width:60%;margin:0 auto 8px}#cup .vs canvas{width:48px;height:60px}}`;document.head.appendChild(css);
let el=null;const box=h=>{if(!el){el=document.createElement('div');el.id='cup';document.body.appendChild(el);}el.innerHTML=`<div class="cc">${h}</div>`;el.classList.add('on');return el.firstChild;},shut=()=>{if(el)el.classList.remove('on');};
const isOpen=()=>!!(el&&el.classList.contains('on'));
const pips=()=>`<div class="pip">${R4.map((r,i)=>`<i class="${i<st().r?'w':i===st().r?'n':''}">${i<st().r?'✔':r.i}</i>`).join('')}</div>`;
// rival portraits, drawn in the same chunky style as the house
function face(c,rv){const g=c.getContext('2d'),F=(x,y,w,h,q)=>{g.fillStyle=q;g.fillRect(x,y,w,h);},s=rv.sk,n=s.n;c.width=32;c.height=40;F(0,0,32,40,'#2a3a5a');F(0,30,32,10,'#1e2a44');
 F(6,27,20,13,s.b);F(6,27,20,2,s.a);F(13,24,6,4,'#c89878');F(9,8,14,17,s.h);F(9,22,14,3,'#d8a07a');F(12,14,2,3,'#111');F(18,14,2,3,'#111');F(15,17,2,3,'#d8a07a');
 if(n==='Kyle'){F(8,5,16,5,'#3a9a4a');F(20,9,8,2,'#2a7a3a');F(13,21,6,2,'#fff');}
 else if(n==='Brenda'){F(7,4,18,6,'#c9a24a');F(6,7,4,13,'#c9a24a');F(22,7,4,8,'#c9a24a');F(10,13,5,5,'#2a2a30');F(17,13,5,5,'#2a2a30');F(11,14,3,3,'#9ad8f4');F(18,14,3,3,'#9ad8f4');F(13,21,6,1,'#a02040');F(24,26,6,9,'#fff');F(25,28,4,1,'#888');F(25,31,4,1,'#888');}
 else if(n==='Todd'){F(8,4,16,5,'#1a1a22');F(9,2,3,4,'#3ad0ff');F(15,2,3,4,'#3ad0ff');F(20,2,3,4,'#3ad0ff');F(6,9,3,9,'#3ad0ff');F(23,9,3,9,'#3ad0ff');F(9,13,14,4,'#111');F(10,14,12,1,'#3ad0ff');F(12,21,8,2,'#fff');}
 else{F(8,6,16,3,'#e8e8e8');F(7,8,3,8,'#e8e8e8');F(22,8,3,8,'#e8e8e8');F(11,19,10,3,'#e8e8e8');F(11,12,4,1,'#e8e8e8');F(17,12,4,1,'#e8e8e8');F(8,2,16,4,'#ffc23a');F(8,0,3,3,'#ffc23a');F(14,0,3,3,'#ffc23a');F(21,0,3,3,'#ffc23a');}}
function card(){if(!ready())return;const r=rnd4();const c=box(`<h2>${r.i} THE COUCH CUP</h2><div class="sub">${champ()?'':'Round '+(r.k+1)+' of 4 · '}${r.n}</div>${pips()}<div class="vs"><canvas></canvas><div><b>${r.rv.n}</b><br>"${r.rv.hi}"</div></div><div>🎯 ${r.goal} &nbsp; 💎 ${r.bux}</div><div style="margin-top:12px;color:#ffd25a">Who is helping from home? Pick one to start.</div><div class="hp"></div><button class="x">Not yet</button>`);
 face(c.querySelector('canvas'),r.rv);const hp=c.querySelector('.hp');for(const o of helps()){const q=document.createElement('button');q.innerHTML=`${o.i} ${o.t}<small>${o.no||o.d}</small>`;q.disabled=!!o.no;q.onclick=()=>{shut();go(o.id);};hp.appendChild(q);}c.querySelector('.x').onclick=shut;}
let next=null;
function go(id){const r=rnd4();next={r,h:id};const k=run.match;endLobby();if(run.match===k)next=null;}

// ---------------------------------------------------------------- the match
const _newMatch=newMatch;
newMatch=function(){const r=_newMatch.apply(this,arguments);const n=next;next=null;if(n)try{setup(n);}catch(e){console.warn('[cup]',e);}return r;};
function setup(n){const me=M.squad[0],r=n.r;M.cup={r,h:n.h,rv:0,cheer:9};M.ev=null;M.bossPlan=null;M.msgs=[];st().tries++;save();
 if(n.h==='mom'){me.sh=50;M.med=3;}if(n.h==='kid')M.gun=Math.max(M.gun,2);if(n.h==='dog')M.cup.save=1;
 big(`${r.i} ${r.n.toUpperCase()}`,'#ffd25a',3);feed(`Cup match: ${r.goal.toLowerCase()}`,'#ffd25a');toast(`🏆 Cup match: ${r.n}. ${r.goal}. Watch out for ${r.rv.n}.`,'#ffd25a');}
const CHEER={her:['Behind you! No, the other behind you!','That one! Get that one!','I have no idea what is happening. GO STEVE!'],kid:['Use the big one!','He is totally lagging','Do the trick shot!'],dog:['WOOF'],mom:['Are you eating the sandwich?','Sit up straight, honey']};
function landRival(){const c=M.cup,me=M.squad[0],rv=c.r.rv;let x,y;for(let i=0;i<40;i++){const a=rnd(0,6.28),d=rnd(60,85);x=clamp(me.x+Math.cos(a)*d,20,MW-20);y=clamp(me.y+Math.sin(a)*d,20,MH-20);if(solidAt(x,y)===0&&!inStorm({x,y}))break;}
 const e={skin:rv.sk,name:rv.n,x,y,hp:100,sh:50,hidden:false,bush:null,home:{x,y},t:1,fire:2,skill:.62+c.r.k*.05,flash:0,state:'idle',alert:99,rival:rv,scale:1.3,w0:1,dropT:1.6};M.enemies.push(e);c.e=e;c.rv=1;M.focus=e;M.way=null;big(`${rv.n.toUpperCase()} IS HERE!`,'#ff8a7a',2.4);feed(rv.see,'#ff8a7a');jingle(2);}
const _updateBR=updateBR;
updateBR=function(dt){const m=M,r=_updateBR.apply(this,arguments);if(m&&m===M&&m.cup&&!m.ended&&m.phase==='play'&&!m.spect)try{const c=m.cup,me=m.squad[0];
  if(!c.rv&&brT()>m.T*.42&&!me.down&&!m.ride&&!m.mini)landRival();
  if(c.rv===1){if(!m.enemies.includes(c.e)){c.rv=2;const mine=c.e.by&&(c.e.by.me||m.squad.includes(c.e.by));if(mine){addBux(100,'rival');big(`${c.r.rv.n.toUpperCase()} IS OUT!`,'#7fe0a0',2.2);jingle(3);}feed(c.r.rv.out,'#ff8a7a');}else c.e.alert=9;}
  c.cheer-=dt;if(c.cheer<=0){c.cheer=rnd(12,20);const w=c.h==='her'?run.wife:c.h==='kid'?run.kid:null;if(c.h==='dog')toast('🐕 Simba: *supportive thump*','#c98f4e');else run.voice={who:c.h==='mom'?'Mom':'',t:pick(CHEER[c.h]),life:3.5,at:w};}
 }catch(e){console.warn('[cup]',e);m.cup.cheer=99;}return r;};
// everybody gathers by the couch for a cup match
const _update=update;
update=function(dt){const r=_update.apply(this,arguments);if(run&&cupOn()){const w=run.wife,k=run.kid,all=M.cup.r.k===3;if(on('girl')&&!w.job&&run.stove.st!=='boiling'&&(all||M.cup.h==='her')){w.tx=74;w.st='walk';w.t=4;}if(!run.kidAway&&!k.job&&(all||M.cup.h==='kid')){k.st='wander';k.tx=92;k.t=5;}}return r;};
const _hitEnemy=hitEnemy;
hitEnemy=function(e,d,by){if(M&&M.cup){if(e.rival){if(!(by&&(by.me||M.squad.includes(by))))return;d/=e.rival.tank;}if(by&&by.me&&M.cup.h==='her')d*=1.2;}return _hitEnemy.call(this,e,d,by);};
const _dmg=dmg;
dmg=function(a,d){if(M&&M.cup&&a&&a.me&&!M.ended){d*=M.cup.r.hard*(ENG()>.3?[1,1.2,2.5,5][M.cup.r.k]:1);const r=_dmg.call(this,a,d);if(M.cup.save&&a.hp<=12){M.cup.save=0;a.hp=70;a.sh=30;a.down=false;a.bleed=0;big('LUCKY DOG!','#c98f4e',1.8);feed('Simba wagged so hard that Steve stood back up','#c98f4e');jingle(2);}return r;}return _dmg.apply(this,arguments);};

// ---------------------------------------------------------------- results
const _endMatch=endMatch;
endMatch=function(win){const m=M,c=m&&m.cup,first=c&&!m.ended,r=_endMatch.apply(this,arguments);if(first)try{result(c,win?1:m.place);}catch(e){console.warn('[cup]',e);}return r;};
const STORY=[
 [2,{icon:'👵',from:'Mom',fam:true,msg:'Kyle told everyone at church you beat him. I told them it was top 10. Still proud.',replies:[['thanks mom ❤',2],['church knows??',1]],react:()=>'The pastor wants a rematch',onReply:v=>{rel('Mom',v*3);}}],
 [2,{icon:'🐄',from:'Brenda (Feed Store)',msg:'Whole town is talking about it. All 212 of us. Your feed order is ready, and there is a ribbon in the bag.',replies:[['A ribbon??',2],['I did not order feed',1]],react:()=>'Blue one. It was meant for a pig, but he withdrew.',onReply:()=>{addFun(6,'Blue ribbon');}}],
 [2,{icon:'📺',from:'Channel 6 News',msg:'We are doing a story on local car dealer Steve "The Couch" from the Regional. Can we film at the lot?',replies:[['Yes! Mention the lot',2],['Only my good side',1]],react:()=>'Great. We will be there Tuesday. Or whenever that van sells.',onReply:v=>{run.lot=Math.min(100,run.lot+v*12);addCash(v*75,'TV story brought buyers');}}]];
function result(c,place){const s=st(),r=c.r,won=place<=r.top;c.done=1;
 later(4.5,()=>{if(won){addBux(r.bux,'cup');s.tries=0;if(champ()){s.titles++;save();toast(`👑 Title defended! That is ${s.titles} in a row-ish.`,'#ffd25a');return after(r,place,true);}
   s.r++;s.told=-1;prog().sp+=2;save();if(s.r>=4){s.titles=1;save();return finale();}after(r,place,true);const x=STORY[r.k];if(x)later(x[0]+6,()=>{const o={...x[1]};text(o);});}
  else{save();after(r,place,false);}});}
function after(r,place,won){const c=box(won?`<h2>🏆 ${champ()?'STILL THE KING':'YOU ARE THROUGH!'}</h2><div class="sub">${r.n} · you finished #${place}</div>${pips()}<div class="vs"><canvas></canvas><div><b>${r.rv.n}</b><br>"${r.rv.lose}"</div></div><p>${r.win}</p><p style="color:#7fe0a0">+${r.bux} 💎${champ()?'':' and +2 skill points'}</p>${st().r<4?`<p>Next: ${R4[st().r].i} ${R4[st().r].n}. You need the crown meter at ${R4[st().r].need}%.</p>`:''}<button class="g">CONTINUE ▶</button>`
  :`<h2>SO CLOSE</h2><div class="sub">${r.n} · you finished #${place}. The goal: ${r.goal.toLowerCase()}.</div><div class="vs"><canvas></canvas><div><b>${r.rv.n}</b><br>"${pick(['Same time tomorrow?','You had me worried for a second.','That was closer than I will admit.'])}"</div></div><p>No harm done. The rematch is open whenever you are.</p><p style="color:#9fe0ff">Tip: ${pick(['click right on people to always hit, and on the head for double','hold the button down to keep firing','try different help from home','a nap first makes Steve aim better'])}.</p><button class="g">OK</button>`);
 face(c.querySelector('canvas'),r.rv);c.querySelector('.g').onclick=shut;jingle(won?3:1);}

// ---------------------------------------------------------------- the ending
const HB=new Image();HB.src='assets/classic/house_bg.png';
function scene(c,k,t){c.width=228;c.height=128;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const F=(x,y,w,h,q)=>{g.fillStyle=q;g.fillRect(x,y,w,h);},S=(n,x,y,fl)=>{const im=CAST[n];if(!im)return;const w=im.naturalWidth,h=im.naturalHeight;g.save();g.translate(x,y);if(fl)g.scale(-1,1);g.drawImage(im,-w/2,-h);g.restore();},bg=sx=>{if(HB.naturalWidth)g.drawImage(HB,sx,14,228,130,0,-2,228,130);},crown=(x,y)=>{F(x-7,y,14,4,'#ffc23a');F(x-7,y-4,3,5,'#ffc23a');F(x-1,y-5,3,6,'#ffc23a');F(x+5,y-4,3,5,'#ffc23a');},hop=q=>Math.round(Math.abs(Math.sin(t*5+q))*5);
 const conf=()=>{for(let i=0;i<46;i++){const x=(i*53+Math.sin(t+i)*8)%228,y=(i*37+t*(24+i%5*7))%128;F(x,y,2,2,['#ffd25a','#ff5a7a','#5ab0ff','#7fe0a0'][i%4]);}};
 if(k===0){bg(0);F(122,54,60,36,Math.floor(t*4)%2?'#ffd25a':'#ffe9a0');g.fillStyle='#3a2a10';g.font='bold 9px monospace';g.textAlign='center';g.fillText('WINNER',152,75);if(!run.kidAway)S('kid',118,126-hop(1));S('wife',92,126-hop(2));S('steve_walk',62,126-hop(0));S('simba_stand',172,127-hop(3),true);conf();}
 else if(k===1){bg(0);S('steve_walk',86,126);g.fillStyle='#000';F(150,66,20,34,'#7a5a3a');F(150,100,8,26,'#4a4a52');F(162,100,8,26,'#4a4a52');F(152,48,16,18,'#e8b890');F(151,46,18,5,'#e8e8e8');F(150,50,3,9,'#e8e8e8');F(155,55,2,3,'#111');F(162,55,2,3,'#111');F(154,60,10,3,'#e8e8e8');F(136,74,16,5,'#7a5a3a');const u=clamp(t*.5,0,1);crown(134-u*48+0,72-u*13);S('simba_sit',196,127,true);}
 else if(k===2){bg(762);F(0,40,228,14,'#fff');g.fillStyle='#c02020';g.font='bold 8px monospace';g.textAlign='center';g.fillText('HOME OF THE COUCH KING',114,50);S('pizza_driver',150,122);S('burglar_tall',182,122,true);S('steve_walk',44,122);crown(44,57);F(172,56,24,10,'#fff36a');g.fillStyle='#111';g.font='bold 7px monospace';g.fillText('SORRY',184,64);}
 else{bg(0);F(0,0,228,128,'rgba(12,14,50,.45)');S('steve_couch',54,106);crown(51,63);S('simba_sleep',150,126);S('wife',104,126);if(!run.kidAway)S('kid',128,126);F(122,54,60,36,'rgba(120,180,255,'+(.35+Math.sin(t*3)*.08)+')');g.fillStyle='#fff';g.font='bold 8px monospace';g.textAlign='left';g.fillText('z'.repeat(1+Math.floor(t*2)%3),166,104);}}
function lines(){const L=life().st,h='his '+PN().toLowerCase(),H=h[0].toUpperCase()+h.slice(1);return [
 ['THE LIVING ROOM GOES WILD','Steve wins the Grand Final from the same couch where it all started. '+(run.kidAway?`${H} screams so loud that Simba joins in.`:`${H} screams, the kid screams, and Simba screams, which is new.`)],
 ['THE CROWN CHANGES HANDS','Grandpa Lou drives over in person. "Thirty-nine years," he says, and hands Steve a paper crown from a burger place. "Do not get it wet." Then he stays for pizza.'],
 ['THE LOT HAS NEVER BEEN BUSIER',`Everybody wants to buy a car from the Couch King. ${run.stops?'Even the burglars come back, to apologize. One of them needs a minivan.':'Even the pizza guy trades in his scooter.'}`],
 ['LATER THAT NIGHT',[`"So," says ${h}, "now that you are famous... my lease is up soon."`,`"So," says ${h}, "Mister King. The trash still goes out on Tuesday."`,`"So," says ${h}, "the cake is going to be shaped like a couch. I already ordered it."`,`"So," says your wife, "does the King do dishes?" The King does dishes.`][L]+' Steve is asleep before he can answer. One more game tomorrow.']];}
function finale(){run.crowned=true;run.king=100;saveStory();let i=0,t0=performance.now();const c=box('<canvas class="sc"></canvas><h2></h2><div class="st"></div><button class="g"></button>'),cv2=c.querySelector('.sc'),L=lines();
 const upd=()=>{c.querySelector('h2').textContent=i<4?L[i][0]:'👑 KING OF THE COUCH';c.querySelector('.g').textContent=i<4?'NEXT ▶':'KEEP PLAYING ▶';c.querySelector('.st').innerHTML=i<4?L[i][1]:`<div class="gr"><span>Days</span><b>${run.day}</b><span>Matches won</span><b>${(run._w0||0)+run.wins}</b><span>Cars sold this run</span><b>${run.sales}</b><span>Burglars stopped</span><b>${run.stops}</b><span>${PN()}</span><b>${Math.round(run.wife.mood)}% happy</b><span>Simba</span><b>good dog</b></div><p>A game about one couch and everybody on it. The title defense opens whenever you like.</p>`;t0=performance.now();};
 c.querySelector('.g').onclick=()=>{jingle(i===3?3:1);if(i>=4){clearInterval(iv);shut();saveStory();return;}i++;upd();};upd();jingle(3);const iv=setInterval(()=>{if(!isOpen()||!cv2.isConnected)return clearInterval(iv);try{scene(cv2,i<4?i:0,(performance.now()-t0)/1000);}catch(e){console.warn('[cup]',e);clearInterval(iv);}},60);}
// the crown meter no longer ends the game by itself: it opens the rounds
kingWin=function(){if(champ())return;run.king=99;if(run._full)return;run._full=1;toast('👑 The crown meter is full. Win the Grand Final to be King of the Couch.','#ffd25a');};

// ---------------------------------------------------------------- lobby button and invitation
const _drawHUD=drawHUD;
drawHUD=function(){const r=_drawHUD.apply(this,arguments);try{if(!run||run.phase!=='lobby'||!run.power||run.recap)return r;const c=st(),y=(TY+TH*.62)*SC+76,x=(TX+TW/2)*SC-170;
  if(ready())btn(champ()?'👑 DEFEND THE TITLE':`🏆 CUP ROUND ${c.r+1}: ${R4[c.r].n.split(':')[0].toUpperCase()}`,x,y,340,28,'#b07a10',card);
  else if((run.unl||0)>=2&&c.r<4)txt(`🏆 CUP ROUND ${c.r+1} OPENS AT 👑 ${R4[c.r].need}%`,(TX+TW/2)*SC,y+16,'#ffd25a',7,'center');}catch(e){console.warn('[cup]',e);}return r;};
setInterval(()=>{try{if(!ready()||champ()||isOpen())return;const c=st();if(c.told===c.r)return;c.told=c.r;save();const q=R4[c.r];toast(`🏆 You are invited: ${q.n}! ${c.r?'':'Win four rounds to become King of the Couch. '}Press the gold button on the TV.`,'#ffd25a');jingle(2);later(3,()=>text({icon:'🎮',from:q.rv.n,msg:q.rv.hi,replies:[['Bring it',1],['Good luck!',1]],react:()=>pick(['heh','See you there.','We will see.']),onReply:()=>{}}));}catch(e){}},1500);
window.CUP={state:()=>st(),set(n){st().r=n;st().told=-1;},card,go,scene,end(w){if(cupOn())endMatch(w);},finale,ready,isOpen};
})();
