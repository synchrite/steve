// People and sleep. Click anybody in the house for a menu; click Steve's bed to nap or sleep until morning.
// Classic script. index.html calls HOME.click(x,y) before its own house clicks. Testing: HOME.menu('wife'), HOME.nap(true)
(function(){
'use strict';
let el=null;
const css=document.createElement('style');css.textContent=`#who{position:fixed;z-index:40;background:#1a1d28;border:4px solid #000;box-shadow:0 0 0 3px #3b3e48,6px 6px 0 3px #000;padding:12px;width:290px;font:12px/1.6 "Press Start 2P",monospace;color:#fff}
#who h4{margin:0 0 8px;font-size:13px;color:#ffd25a;font-weight:normal}#who .hb{height:10px;background:#0a0b10;border:2px solid #000;margin:0 0 10px}#who .hb i{display:block;height:100%;background:#ff7ab0}
#who button{display:block;width:100%;text-align:left;font:inherit;font-size:11px;background:#2f4a7a;color:#fff;border:3px solid #000;padding:8px;margin:5px 0;cursor:pointer}#who button:hover{background:#3f64a8}#who button:disabled{background:#2a2d36;color:#9aa0b0;cursor:default}#who button.x{background:#5a2a30;text-align:center}#who p{margin:4px 0 10px;color:#e8ecf4}`;document.head.appendChild(css);
const close=()=>{if(el){el.remove();el=null;}};
const her=()=>{const s=life().st;return s>=3?'Your wife':s===2?'Your fiancée':'Your girlfriend';};
const cd=k=>{const c=run.hcd||(run.hcd={});return Math.max(0,Math.ceil((c[k]||0)-run.clock));},used=(k,t)=>{(run.hcd||(run.hcd={}))[k]=run.clock+t;};
const talk=(who,t)=>{run.voice={who,t,life:4.5,at:who==='Kid'?run.kid:run.wife};};
function show(title,bar,text,items){close();el=document.createElement('div');el.id='who';const h=document.createElement('h4');h.textContent=title;el.appendChild(h);
 if(bar!=null){const b0=document.createElement('div');b0.className='hb';b0.innerHTML=`<i style="width:${clamp(bar,0,100)}%"></i>`;el.appendChild(b0);}
 if(text){const p=document.createElement('p');p.textContent=text;el.appendChild(p);}
 for(const [label,fn,off] of [...items,['Never mind',null]]){const q=document.createElement('button');q.textContent=label;if(!fn)q.className='x';if(off)q.disabled=true;q.onclick=()=>{close();if(fn)try{fn();}catch(e){console.warn('[home]',e);}};el.appendChild(q);}
 document.body.appendChild(el);const r=el.getBoundingClientRect(),m=pos;el.style.left=clamp(m.x+14,6,innerWidth-r.width-10)+'px';el.style.top=clamp(m.y-r.height/2,6,innerHeight-r.height-10)+'px';}
let pos={x:300,y:300};
addEventListener('pointerdown',e=>{pos={x:e.clientX,y:e.clientY};if(el&&!el.contains(e.target)){close();if(e.target===cv){e.stopPropagation();e.preventDefault();}}},true);
addEventListener('keydown',e=>{if(e.code==='Escape'&&el){close();e.stopPropagation();}},true);

// small conversations: a line, then three answers. 2 = lovely, 1 = fine, 0 = oops
const WIFE_TALK=[
 ['"Do you like the couch better with pillows?"',[['I like it with you on it',2],['All 41 of them?',1],['What couch',0]]],
 ['"What are you thinking about?"',[['You',2],['The storm circle',1],['Nothing. Literally nothing.',1]]],
 ['"My mom is calling later."',[['Tell her I said hi',2],['I will be in the garage',1],['Oh no',0]]],
 ['"I bought candles."',[['It smells amazing in here',2],['How many is some',1],['We have a candle wall now',0]]],
 ['"Did you notice anything different?"',[['Your hair! I love it',2],['...the lamp?',1],['Is this a test',0]]]];
const KID_TALK=[
 ['"Would you rather fight one big duck or a hundred little ones?"',[['One big duck. For honor.',2],['A hundred little ones',2],['Go do homework',0]]],
 ['"Can you show me the trick shot?"',[['Watch my thumbs',2],['After this match',1],['It is a secret',0]]],
 ['"I told my class you are a pro gamer."',[['Do not tell them my rank',2],['I kind of am',1],['You did WHAT',0]]],
 ['"Simba ate my homework. For real."',[['I believe you',2],['Show me the evidence',1],['Nice try',0]]]];
const ANS=[['"Hm."','"Wow. OK."'],['"Fair enough."','"I will allow it."'],['"Aww."','"Good answer."','"That is why I like you."']];
function chat(k){const wife=k==='wife',who=wife?her():'The kid',[q,a]=pick(wife?WIFE_TALK:KID_TALK);used(k+'talk',45);
 show(who,null,q,shuffle(a.slice()).map(([t,v])=>[t,()=>{say(t,3);later(1.2,()=>talk(wife?her():'Kid',pick(ANS[v]).replace(/"/g,'')));if(wife){addMood([-3,4,9][v],['Oops','A nice chat','A great chat'][v]);if(v)rel('Wife',v*2);}else{rel('Kid',[-1,2,4][v]);addFun(v*3,'Talked with the kid');}}]));}
const wait=(label,k)=>cd(k)?label+' (later)':label;
function wifeMenu(){const w=run.wife,help=!!w.job,j=run.board&&on('lot')&&run.board.find(q=>!q.done&&!q.who&&q.kind!=='hire');
 const it=[[wait('Talk','wifetalk'),()=>chat('wife'),cd('wifetalk')],[wait('Say something nice','wifenice'),()=>{used('wifenice',70);say(pick(['You look great today','You are my favorite person','Best. Roommate. Ever.']),3);addMood(6,'A compliment');rel('Wife',2);later(1,()=>talk(her(),pick(['What did you break?','Aww. Thank you.','I know.'])));},cd('wifenice')],[wait('Hug','wifehug'),()=>{const go=()=>{used('wifehug',90);addMood(8,'A big hug');addFun(4,'Hug');run.hug=2;jingle(1);if(inMatch())sendHome();};if(free())walkTo(w.x,go);else{used('wifehug',90);addMood(3,'Blew her a kiss');say('*blows a kiss*',3);}},cd('wifehug')],[wait('Give flowers ($15)','wifeflow'),()=>{used('wifeflow',200);run.cash-=15;addMood(16,'Flowers');rel('Wife',4);talk(her(),'Are these from OUR yard?');},cd('wifeflow')||run.cash<15]];
 if(!run.party.includes('Wife'))it.push(['Play a match with me',()=>{if(w.mood<45)return talk(her(),'Maybe when you do the dishes.');joinParty('Wife');}]);if(j)it.push(['Can you help with a job?',()=>askWife(j),help]);if(!run.power)it.push(['Ask nicely about the TV',()=>{walkTo(w.x,tryPower)||(!inMatch()&&tryPower());}]);show(her(),w.mood,w.mood>65?'She is in a great mood.':w.mood>35?'She is OK.':'She could use some attention.',it);}
function kidMenu(){const j=run.board&&on('lot')&&run.board.find(q=>!q.done&&!q.who&&q.kind!=='hire'),it=[[wait('Talk','kidtalk'),()=>chat('kid'),cd('kidtalk')],[wait('High five','kidfive'),()=>{used('kidfive',50);beep(900,.06);say('Up top!',2);rel('Kid',2);addFun(3,'High five');later(.8,()=>talk('Kid',pick(['Too slow!','Nice','Ow'])));},cd('kidfive')],[wait('Give allowance ($5)','kidpay'),()=>{used('kidpay',240);run.cash-=5;rel('Kid',6);talk('Kid','I am going to be RICH');},cd('kidpay')||run.cash<5]];
 if(!run.party.includes('Kid'))it.push(['Play a match with me',()=>joinParty('Kid')]);if(run.simba.st!=='outside'&&run.simba.st!=='sleep')it.push(['Go play with Simba',()=>{run.simba.st='kid';run.simba.t=25;run.lamb.st==='simba'||(run.lamb.st='floor');talk('Kid','Simbaaaa!');}]);if(j)it.push(['Can you help with a job?',()=>askKid(j),!!run.kid.job]);show('The kid',run.rel.Kid,'',it);}
function simbaMenu(){const s=run.simba;show('Simba',run.rel.Simba,s.tired>=SLEEPY()*.5?'Yawning a little.':'Tail is going.',[['Pet her',()=>{rel('Simba',2);addFun(3,'Petted Simba');s.tired+=.4;toast('*thump thump thump*','#c98f4e');}],['Bedtime, Simba',()=>simbaSleep()],['Throw the lamb',()=>{if(run.lamb.st!=='air'){run.lamb.x=60;run.lamb.y=FLOOR-20;throwLamb(180,-160);}}]]);}

// ---- sleep ----
const BED=284,night=()=>{const h=hourNow();return h>=20||h<6;};
function bedMenu(){const m=inMatch(),up=!free();show('Bed',null,m?'The match goes on without him while he naps.':night()?'It is late. Sleep skips to 7 in the morning.':'A short nap: more fun, better aim.',[[(up?'Get up and nap (1 ❤)':'Power nap'),()=>go(false)],['Sleep until 7am',()=>go(true),m]]);}
function go(full){if(!free())goAFK();walkTo(BED,()=>{run.nap={on:true,full,t:full?5:6};run.afk=true;toast(full?'💤 Good night, Steve':'💤 Power nap','#b0a0ff');if(run.simba.st==='roam'&&full)simbaSleep();});}
function wake(){const n=run.nap;run.nap=null;if(n.full){run.nightPlay=0;run.flash7=1;const m=gameMin(),skip=(t)=>{const b0=hourNow();run.clock+=((t-gameMin())%1440+1440)%1440;nightTick(b0,0);};if(m>=360)skip(359);skip(420);run.wife.mood=clamp(run.wife.mood+12,0,100);run.wife.st='idle';run.hearts=3;}
 run.tired=false;run.buffs=run.buffs.filter(q=>q.k!=='conf');run.buffs.push({k:'conf',name:'Rested',t:n.full?240:90});addFun(n.full?40:15,n.full?'Slept like a rock':'Power nap');say(pick(['Best nap ever','What year is it','I dreamed about loot']),3);sendHome();}
const _update=update;
update=function(dt){const r=_update.apply(this,arguments);if(run&&run.nap){run.nap.t-=dt;if(run.nap.t<=0)try{wake();}catch(e){run.nap=null;console.warn('[home]',e);}}return r;};
const _simbaClick=simbaClick;
simbaClick=function(){const s=run.simba;if(s.st==='roam'&&run.lamb.st!=='simba'&&s.tired<SLEEPY()&&!s.lapSleep)return simbaMenu();return _simbaClick.apply(this,arguments);};
window.HOME={click(bx,by){if(run.nap){if(!run.nap.full)run.nap.t=0;return true;}if(run.task||run.bath)return false;const w=run.wife,k=run.kid;
  if(on('girl')&&Math.abs(bx-(w.x+3))<11&&by>FLOOR-46&&by<FLOOR+6){wifeMenu();return true;}
  if(on('girl')&&!run.kidAway&&Math.abs(bx-(k.x+3))<10&&by>FLOOR-36&&by<FLOOR+6){kidMenu();return true;}
  if(bx>264&&bx<308&&by>204&&by<FLOOR+4){bedMenu();return true;}return false;},
 menu:k=>({wife:wifeMenu,kid:kidMenu,simba:simbaMenu,bed:bedMenu})[k](),nap:f=>go(!!f),close};
})();
