const VERSION='2.1.0';
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
const S=Object.assign({best:0,coins:0,tokens:0,owned:['rookie'],skin:'rookie',inv:{shield:0,boost:0,magnet:0,revive:0,god:0},music:true,sfx:true,vol:.5},(()=>{try{return JSON.parse(localStorage.getItem('ws2')||'{}')}catch(e){return{}}})());
const save=()=>{try{localStorage.setItem('ws2',JSON.stringify(S))}catch(e){}};
const SK=[
{id:'rookie',n:'Rookie Rush',r:'Common',p:0,b:'#7a3dff',m:'#ff3d6e',d:'Fresh out of the web lab. Simple and reliable.',a:{}},
{id:'mint',n:'Mint Runner',r:'Common',p:300,b:'#14b88a',m:'#c8ffe9',d:'Cool-headed courier of the night shift.',a:{coin:.1}},
{id:'sun',n:'Sunset Glider',r:'Uncommon',p:900,b:'#ff7a3d',m:'#ffd866',d:'Catches every warm updraft.',a:{grav:.08}},
{id:'neon',n:'Neon Drifter',r:'Uncommon',p:1400,b:'#2b2f8f',m:'#35e0ff',d:'Glows bright enough to attract Silk Tokens.',a:{mag:1}},
{id:'shadow',n:'Shadow Weaver',r:'Rare',p:3500,b:'#20202c',m:'#9b6bff',d:'Starts each run with a protective web shield.',a:{shield:1}},
{id:'frost',n:'Frost Silk',r:'Rare',p:5000,b:'#4aa8ff',m:'#e9f6ff',d:'Icy threads: lighter fall and richer rewards.',a:{grav:.06,coin:.25}},
{id:'solar',n:'Solar Phantom',r:'Legendary',p:12000,b:'#ffb300',m:'#fff2b0',d:'Radiant armor with a shield and big coin bonus.',a:{shield:1,coin:.5}},
{id:'cosmic',n:'Cosmic Weaver',r:'Legendary',p:20000,b:'#4b1d8f',m:'#ff5ce1',d:'Spun from starlight: floaty, magnetic, lucrative.',a:{grav:.1,mag:1,coin:.4}}];
const IT=[
{id:'shield',n:'🛡 Web Shield',p:50,d:'Absorbs one hit. Auto-equips next run.'},
{id:'boost',n:'✨ Coin Surge',p:120,d:'Double Web-Coins for one run.'},
{id:'magnet',n:'🧲 Token Magnet',p:200,d:'Pulls Silk Tokens in for one run.'},
{id:'revive',n:'💖 Second Wind',p:400,d:'Auto-revives you once when you crash.'},
{id:'god',n:'⚡ Web Titan Mode',p:999,d:'10s of flight and total immunity. Tap ⚡ or press G.'}];
const sk=()=>SK.find(s=>s.id==S.skin),at=k=>sk().a[k]||0;
let state='load',score=0,frame=0,shake=0,held=false,R={},ac,master,step=0,mt;
const H={x:100,y:280,vy:0,rot:0},pipes=[],webs=[],parts=[],enemies=[],warns=[],stars=[];
for(let i=0;i<60;i++)stars.push([Math.random()*400,Math.random()*400,Math.random()*1.5+.5]);
// audio
function initAudio(){if(ac)return;ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=S.vol;master.connect(ac.destination)}
function tone(f,d,type='square',v=.15,slide=0,when=0){if(!ac)return;const o=ac.createOscillator(),gn=ac.createGain(),t=ac.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);gn.gain.setValueAtTime(v,t);gn.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gn);gn.connect(master);o.start(t);o.stop(t+d)}
function sfx(k){if(!S.sfx)return;initAudio();
if(k=='web'){tone(900,.12,'sawtooth',.12,-500);tone(300,.1,'square',.08,300,.03)}
if(k=='score'){tone(660,.08,'square',.12);tone(990,.14,'square',.12,0,.07)}
if(k=='die'){tone(300,.5,'sawtooth',.2,-250);tone(90,.6,'square',.2,-50,.1)}
if(k=='click')tone(500,.06,'triangle',.15);
if(k=='best')[523,659,784,1046].forEach((f,i)=>tone(f,.15,'square',.12,0,i*.1));
if(k=='warn'){tone(1200,.1,'square',.1);tone(1200,.1,'square',.1,0,.15)}
if(k=='token')tone(1400,.1,'triangle',.15,600);
if(k=='shield'){tone(200,.3,'sawtooth',.15,400)}
if(k=='buy'){tone(800,.08,'square',.1);tone(1200,.12,'square',.1,0,.08)}
if(k=='god')[300,450,600,900,1200].forEach((f,i)=>tone(f,.2,'sawtooth',.1,0,i*.06));
if(k=='no')tone(150,.2,'square',.12)}
const lead=[0,3,7,10,7,3,0,3,5,8,12,8,5,8,3,7],bass=[-24,-24,-19,-19,-21,-21,-17,-17];
function musicStep(){if(!ac||!S.music||state=='pause')return;const f=n=>220*Math.pow(2,n/12);tone(f(lead[step%16]+12),.16,'square',.05);if(step%2==0)tone(f(bass[(step>>1)%8]),.3,'triangle',.12);if(step%4==2)tone(2000,.03,'square',.02);step++}
function startMusic(){initAudio();if(!mt)mt=setInterval(musicStep,170)}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;$('toasts').appendChild(d);setTimeout(()=>d.remove(),2300)}
const hud=()=>{$('coins').textContent=S.coins;$('toks').textContent=S.tokens;$('bal').textContent='🪙 '+S.coins+'   💠 '+S.tokens;const n=S.inv.god;$('godBtn').style.display=n>0&&state=='play'&&!R.godT?'block':'none';$('godBtn').textContent='⚡ ×'+n}
// game
function reset(){score=0;$('score').textContent=0;H.y=280;H.vy=0;H.rot=0;pipes.length=webs.length=parts.length=enemies.length=warns.length=0;frame=0;
R={shield:at('shield')|0,mag:at('mag'),boost:0,godT:0,invT:0,c:0,t:0,bs:S.best,sp:240,msg:[]};
if(S.inv.shield>0){S.inv.shield--;R.shield++;R.msg.push('🛡 Shield')}if(S.inv.boost>0){S.inv.boost--;R.boost=1;R.msg.push('✨ Surge')}if(S.inv.magnet>0){S.inv.magnet--;R.mag=1;R.msg.push('🧲 Magnet')}
save();addPipe(420);addPipe(650);hud();if(R.msg.length)toast('Equipped: '+R.msg.join(' · '))}
function addPipe(x){const top=90+Math.random()*270;pipes.push({x,top,w:64,gap:Math.max(130,158-score*.6),done:false,tok:Math.random()<.4?{y:top+70,got:false}:null})}
const show=(id,on)=>$(id).classList.toggle('hide',!on);
function begin(){reset();state='play';show('ready',0);show('dead',0);show('paused',0);startMusic();flap()}
function flap(){if(state!='play'||R.godT)return;H.vy=-7.2;sfx('web');webs.push({ax:H.x+70+Math.random()*40,ay:20+Math.random()*60,life:14});for(let i=0;i<5;i++)parts.push({x:H.x+14,y:H.y,vx:Math.random()*2,vy:Math.random()*2-1,l:20,c:'#fff'})}
function safeY(){const p=pipes.find(p=>p.x+p.w>H.x-30);return p?p.top+p.gap/2:280}
function hurt(p){if(R.godT||R.invT>0||state!='play')return;
if(R.shield>0){R.shield--;R.invT=100;sfx('shield');shake=8;toast('🛡 Shield broke!');H.y=safeY();H.vy=0;return}
if(S.inv.revive>0){S.inv.revive--;save();R.invT=160;enemies.length=warns.length=0;H.y=safeY();H.vy=0;sfx('best');toast('💖 Second Wind! Revived');return}
die()}
function die(){state='dead';hud();sfx('die');shake=14;const nb=score>S.best;let bonus=0;if(nb){S.best=score;bonus=Math.round(50*(1+at('coin')));S.coins+=bonus;R.c+=bonus}save();hud();
for(let i=0;i<30;i++)parts.push({x:H.x,y:H.y,vx:Math.random()*8-4,vy:Math.random()*8-4,l:40,c:i%2?'#ff3d6e':'#35e0ff'});
setTimeout(()=>{$('fs').textContent=score;$('fb').textContent=S.best;$('fe').textContent='+'+R.c+' 🪙   +'+R.t+' 💠';show('dead',1);if(nb&&score>0){sfx('best');toast('🏆 New high score! +'+bonus+' 🪙')}},700)}
function pause(on){if(state=='play'&&on){state='pause';show('paused',1);hud()}else if(state=='pause'&&!on){state='play';show('paused',0);hud()}}
function useGod(){if(state!='play'||R.godT||S.inv.god<1)return;S.inv.god--;save();R.godT=600;sfx('god');toast('⚡ WEB TITAN! Hold to fly');hud()}
function warn(){const ys=[110,300,490],ln=['TOP','MIDDLE','LOW'],i=Math.random()*3|0;warns.push({y:ys[i],t:90});sfx('warn');toast('⚠ Drone incoming: '+ln[i])}
function update(){frame++;const sp=2.6+Math.min(2,score*.03);if(R.invT>0)R.invT--;
if(R.godT){R.godT--;H.vy+=held?-.55:.3;H.vy=Math.max(-5,Math.min(5,H.vy*.92));H.y=Math.max(25,Math.min(555,H.y+H.vy));if(!R.godT){toast('Titan mode ended');R.invT=90;hud()}}
else{H.vy+=.42*(1-at('grav'));H.y+=H.vy}
H.rot=Math.max(-.5,Math.min(1.2,H.vy*.08));
pipes.forEach(p=>{p.x-=sp;
if(!p.done&&p.x+p.w<H.x){p.done=true;score++;$('score').textContent=score;$('score').classList.remove('pop');void $('score').offsetWidth;$('score').classList.add('pop');sfx('score');
if(score>R.bs){const c=Math.round(10*(1+at('coin'))*(R.boost?2:1));S.coins+=c;R.c+=c;hud()}if(score%5==0)toast('🕸 '+score+' swings!')}
if(p.tok&&!p.tok.got){const tx=p.x+p.w/2;if(R.mag||at('mag')){const dx=H.x-tx,dy=H.y-p.tok.y;if(dx*dx+dy*dy<20000){p.tok.mx=(p.tok.mx||0)+dx*.08;p.tok.y+=dy*.08}}
const dx=H.x-tx-(p.tok.mx||0),dy=H.y-p.tok.y;if(dx*dx+dy*dy<576){p.tok.got=true;S.tokens+=5;R.t+=5;sfx('token');toast('💠 +5 Silk Tokens');hud();save()}}
if(!R.godT&&H.x+13>p.x&&H.x-13<p.x+p.w&&(H.y-13<p.top||H.y+13>p.top+p.gap))hurt(p)});
if(pipes[0].x<-80){pipes.shift();addPipe(pipes[pipes.length-1].x+230)}
if(!R.godT&&(H.y>570||H.y<-20)){hurt(null)}
if(score>=3&&--R.sp<=0&&warns.length<2){warn();R.sp=Math.max(120,260-score*3)}
warns.forEach(w=>{if(--w.t<=0){enemies.push({x:440,y:w.y,vx:-(5+Math.min(3,score*.04))})}});for(let i=warns.length-1;i>=0;i--)if(warns[i].t<=0)warns.splice(i,1);
enemies.forEach(e=>{e.x+=e.vx;if(!R.godT&&Math.abs(e.x-H.x)<28&&Math.abs(e.y-H.y)<20)hurt(null)});for(let i=enemies.length-1;i>=0;i--)if(enemies[i].x<-50)enemies.splice(i,1)}
// draw
const PAL=[[16,23,58,74,42,110],[60,25,70,255,120,70],[5,8,25,20,50,90]];let cur=PAL[0].slice();
function draw(){g.save();if(shake>0){g.translate(Math.random()*shake-shake/2,Math.random()*shake-shake/2);shake*=.88}
const t=PAL[(score/10|0)%3];for(let i=0;i<6;i++)cur[i]+=(t[i]-cur[i])*.02;
const gr=g.createLinearGradient(0,0,0,600);gr.addColorStop(0,`rgb(${cur[0]|0},${cur[1]|0},${cur[2]|0})`);gr.addColorStop(1,`rgb(${cur[3]|0},${cur[4]|0},${cur[5]|0})`);g.fillStyle=gr;g.fillRect(0,0,400,600);
g.fillStyle='#fff';stars.forEach(s=>{g.globalAlpha=.4+.4*Math.sin(frame*.05+s[0]);g.fillRect(s[0],s[1],s[2],s[2])});g.globalAlpha=1;
g.fillStyle='#00000040';for(let i=0;i<10;i++){const x=((i*60-frame*.5)%640+640)%640-60,h=80+(i*37%90);g.fillRect(x,560-h,50,h)}
pipes.forEach(p=>{tower(p.x,0,p.w,p.top,true);tower(p.x,p.top+p.gap,p.w,600-p.top-p.gap,false);
if(p.tok&&!p.tok.got){const x=p.x+p.w/2+(p.tok.mx||0);g.fillStyle='#35e0ff';g.beginPath();g.arc(x,p.tok.y,10+Math.sin(frame*.15)*1.5,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.fillStyle='#fff';g.font='bold 11px sans-serif';g.textAlign='center';g.fillText('5',x,p.tok.y+4)}});
g.fillStyle='#0a0c20';g.fillRect(0,580,400,20);
warns.forEach(w=>{const a=.25+.25*Math.sin(frame*.5);g.fillStyle=`rgba(255,45,77,${a})`;g.fillRect(0,w.y-24,400,48);g.fillStyle='#ff2d4d';g.beginPath();g.moveTo(372,w.y-20);g.lineTo(392,w.y+14);g.lineTo(352,w.y+14);g.fill();g.fillStyle='#fff';g.font='bold 22px sans-serif';g.textAlign='center';g.fillText('!',372,w.y+10)});
enemies.forEach(drone);
webs.forEach(w=>{g.strokeStyle='rgba(255,255,255,'+w.life/14+')';g.lineWidth=2;g.beginPath();g.moveTo(H.x+12,H.y+4);g.lineTo(w.ax,w.ay);g.stroke();w.life--});for(let i=webs.length-1;i>=0;i--)if(webs[i].life<=0)webs.splice(i,1);
parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.l--;g.globalAlpha=Math.max(0,p.l/30);g.fillStyle=p.c;g.fillRect(p.x,p.y,4,4)});g.globalAlpha=1;for(let i=parts.length-1;i>=0;i--)if(parts[i].l<=0)parts.splice(i,1);
hero();
if(R.godT){g.fillStyle='#ffb300';g.fillRect(100,8,R.godT/600*200,5)}
g.restore()}
function tower(x,y,w,h,top){g.fillStyle='#232a5c';g.fillRect(x,y,w,h);g.fillStyle='#35e0ff33';g.fillRect(x,top?y+h-6:y,w,6);g.fillStyle='#ffd86655';for(let yy=y+10;yy<y+h-10;yy+=22)for(let xx=x+8;xx<x+w-8;xx+=18)if(((xx*7+yy*3)|0)%5<2)g.fillRect(xx,yy,8,10)}
function drone(e){g.save();g.translate(e.x,e.y);g.fillStyle='#2a2f4d';g.beginPath();g.ellipse(0,0,22,12,0,0,7);g.fill();g.fillStyle='#ff2d4d';g.beginPath();g.arc(-9,0,5,0,7);g.fill();g.strokeStyle='#aab';g.lineWidth=3;const a=Math.sin(frame*1.5)*16;g.beginPath();g.moveTo(-a,-14);g.lineTo(a,-14);g.moveTo(0,-12);g.lineTo(0,-8);g.stroke();g.restore()}
function hero(){if(R.invT>0&&frame%6<3)return;const s=sk();g.save();g.translate(H.x,H.y);g.rotate(H.rot);
if(R.godT||s.r=='Legendary'){g.fillStyle=R.godT?'#ffb30055':s.m+'44';g.beginPath();g.arc(0,0,26+Math.sin(frame*.2)*3,0,7);g.fill()}
if(R.shield>0){g.strokeStyle='#35e0ff';g.lineWidth=3;g.beginPath();g.arc(0,0,24,0,7);g.stroke()}
g.fillStyle=s.b;g.beginPath();g.ellipse(0,6,10,14,0,0,7);g.fill();
g.fillStyle=s.m;g.beginPath();g.arc(0,-8,11,0,7);g.fill();
g.fillStyle='#fff';g.beginPath();g.ellipse(-4,-9,4,5.5,-.3,0,7);g.ellipse(5,-9,4,5.5,.3,0,7);g.fill();
g.fillStyle='#0b1020';g.fillRect(-5,-8,3,3);g.fillRect(4,-8,3,3);
g.strokeStyle='#35e0ff';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(6,2);g.lineTo(16,H.vy<0?-8:6);g.stroke();
g.fillStyle='#ffd866';g.fillRect(13,H.vy<0?-11:3,6,5);
g.strokeStyle=s.b;g.beginPath();g.moveTo(-6,12);g.lineTo(-10,H.vy<0?24:18);g.moveTo(5,14);g.lineTo(8,H.vy<0?26:20);g.stroke();g.restore()}
let last=0,acc=0;
function loop(t){const d=Math.min(50,t-last);last=t;acc+=d;while(acc>=16.67){acc-=16.67;if(state=='play')update();else if(state!='pause')frame++}
if(state=='ready'||state=='load'){H.y=280+Math.sin(frame*.08)*10;H.rot=0;R.godT=0;R.shield=0;R.invT=0}draw();requestAnimationFrame(loop)}
// panels
const panel=$('panel'),pb=$('pb');let pk='';
function openPanel(k){pk=k;side(false);if(state=='play')pause(true);$('pt').textContent={set:'⚙ Settings',skin:'🎭 Skins',shop:'🛒 Shop'}[k];render();panel.classList.add('open')}
function attrs(a){const o=[];if(a.grav)o.push('Fall −'+a.grav*100+'%');if(a.coin)o.push('Coins +'+a.coin*100+'%');if(a.mag)o.push('Token magnet');if(a.shield)o.push('Free shield');return o.join(' · ')||'No bonuses'}
function render(){let h='';
if(pk=='skin'){h+=`<div class="sm">🪙 ${S.coins} Web-Coins · earn more by beating your high score (10 🪙 per point beyond it)</div>`;
SK.forEach((s,i)=>{const own=S.owned.includes(s.id),eq=S.skin==s.id;h+=`<div class="card2 ${eq?'eq':''}" style="animation-delay:${i*40}ms"><div class="sw" style="background:linear-gradient(135deg,${s.m} 50%,${s.b} 50%)"></div><div><b>${s.n}</b><span class="rar ${s.r}">${s.r.toUpperCase()}</span><small>${s.d}</small><small style="color:var(--ac2)">${attrs(s.a)}</small></div><button class="buy ${eq?'off':''}" data-sk="${s.id}">${eq?'Equipped':own?'Equip':'🪙 '+s.p}</button></div>`})}
if(pk=='shop'){h+=`<div class="sm">💠 ${S.tokens} Silk Tokens · collect them in-game (5 each)</div>`;
IT.forEach((s,i)=>{h+=`<div class="card2" style="animation-delay:${i*40}ms"><div><b>${s.n}</b><small>${s.d}</small><small>Owned: ${S.inv[s.id]}</small></div><button class="buy ${S.tokens<s.p?'off':''}" data-it="${s.id}">💠 ${s.p}</button></div>`})}
if(pk=='set'){h+=`<div class="row">Game version<b>v${VERSION}</b></div><div class="row">Music<button class="buy" data-t="music">${S.music?'ON':'OFF'}</button></div><div class="row">Sound effects<button class="buy" data-t="sfx">${S.sfx?'ON':'OFF'}</button></div><div class="row">Volume<input type="range" min="0" max="1" step=".05" value="${S.vol}" id="vol"></div>
<details><summary>How do I play?</summary>Tap, click or press Space to fire a web and swing up. Fly through tower gaps. Hold to fly in Titan mode.</details>
<details><summary>What are the red warnings?</summary>A drone will fly in from that lane (top, middle or low) in about 1.5 seconds. Move away from it.</details>
<details><summary>How do I earn coins and tokens?</summary>Web-Coins come from every point beyond your high score plus a new-best bonus. Silk Tokens (💠) float in tower gaps: each gives 5.</details>
<details><summary>Do power-ups stack?</summary>Shield, Surge and Magnet are used automatically at the start of your next run. Second Wind triggers when you crash. Titan Mode is triggered with ⚡ or G.</details>
<div class="row">Reset high score<button class="buy" data-t="rb">Reset</button></div><div class="row">Erase all progress<button class="buy" data-t="ra">Erase</button></div>`}
pb.innerHTML=h;const v=$('vol');if(v)v.oninput=()=>{S.vol=+v.value;if(master)master.gain.value=S.vol;save()}}
pb.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.sk){const s=SK.find(x=>x.id==d.sk);if(S.owned.includes(s.id)){S.skin=s.id;sfx('click');toast('Equipped '+s.n)}else if(S.coins>=s.p){S.coins-=s.p;S.owned.push(s.id);S.skin=s.id;sfx('buy');toast('🎉 Unlocked '+s.n)}else{sfx('no');toast('Need '+(s.p-S.coins)+' more 🪙')}}
if(d.it){const s=IT.find(x=>x.id==d.it);if(S.tokens>=s.p){S.tokens-=s.p;S.inv[s.id]++;sfx('buy');toast('Bought '+s.n)}else{sfx('no');toast('Need '+(s.p-S.tokens)+' more 💠')}}
if(d.t=='music'){S.music=!S.music;toast('Music '+(S.music?'on':'off'))}if(d.t=='sfx'){S.sfx=!S.sfx;toast('Effects '+(S.sfx?'on':'off'))}
if(d.t=='rb'){S.best=0;toast('High score reset')}if(d.t=='ra'&&confirmTap(b)){localStorage.removeItem('ws2');location.reload()}
save();hud();render()};
let cT=0;function confirmTap(b){if(Date.now()-cT<2500)return true;cT=Date.now();toast('Tap Erase again to confirm');return false}
$('px').onclick=()=>{sfx('click');panel.classList.remove('open')};
// ui
cv.addEventListener('pointerdown',e=>{initAudio();held=true;flap()});addEventListener('pointerup',()=>held=false);
addEventListener('keydown',e=>{if(e.code=='Space'){e.preventDefault();held=true;if(state=='play')flap();else if(state=='ready'||state=='dead')begin()}if(e.code=='KeyP'||e.code=='Escape')pause(state=='play');if(e.code=='KeyG')useGod()});
addEventListener('keyup',e=>{if(e.code=='Space')held=false});
const side=o=>{$('side').classList.toggle('open',o);$('shade').classList.toggle('open',o);if(o&&state=='play')pause(true);hud()};
$('burger').onclick=()=>{sfx('click');side(!$('side').classList.contains('open'))};$('shade').onclick=()=>side(false);
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{sfx('click');openPanel(b.dataset.p)});
$('pauseBtn').onclick=()=>{sfx('click');pause(state=='play')};$('godBtn').onpointerdown=e=>{e.stopPropagation();useGod()};
$('startBtn').onclick=()=>{sfx('click');begin()};$('again').onclick=()=>{sfx('click');begin()};$('resumeBtn').onclick=()=>{sfx('click');pause(false)};
$('mResume').onclick=()=>{side(false);pause(false)};$('mRestart').onclick=()=>{side(false);begin();toast('Restarted')};
const msgs=['Spinning webs…','Building the skyline…','Tuning the soundtrack…','Ready!'];let pr=0;
const li=setInterval(()=>{pr+=Math.random()*18+8;if(pr>=100){pr=100;clearInterval(li);setTimeout(()=>{show('load',0);state='ready';show('ready',1);hud();toast('Welcome, swinger!')},400)}
$('lb').style.width=pr+'%';$('lt').textContent=msgs[Math.min(3,pr/26|0)]},250);
setInterval(()=>{$('bestR').textContent='BEST '+S.best},500);document.querySelectorAll('.vt').forEach(e=>e.textContent=VERSION);hud();requestAnimationFrame(loop);
