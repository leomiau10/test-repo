/* Tiko y los Pompis: motor del juego (Three.js r128). */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
if(!window.THREE){$('loadP').textContent='No se pudo cargar el motor 3D. Comprueba la conexión y recarga la página.';return}
const LEVELS=window.TIKO_LEVELS,WORLDS=window.TIKO_WORLDS,TH=window.TIKO_THEMES;
const V3=THREE.Vector3,PI=Math.PI,TAU=PI*2,STEP=1/120;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,angD=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const hd=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),v3=a=>new V3(a[0],a[1],a[2]);
const coarse=matchMedia('(pointer:coarse)').matches,reduceM=matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
// Valores de afinado de la spec
const C={maxV:7.5,acc:41.7,dec:62.5,air:.6,gUp:34,gDown:52,jumpV:13,cutV:9,maxFall:22,coy:.11,buf:.15,spinT:.35,spinR:1.9,spinCd:.45,inv:1.5,stompV:25,RAD:.42,H:1.35};

/* ---------- guardado ---------- */
const SK='tiko-pompis-v1';
const save={v:1,pompis:{},gems:{},notes:{},done:{},bosses:{},lives:4,maxHearts:3,bank:0,opt:{music:true,sfx:true,help:false,soft:reduceM}};
let canSave=true;
try{const s=JSON.parse(localStorage.getItem(SK)||'null');if(s&&s.v===1){const o=save.opt;Object.assign(save,s);save.opt=Object.assign(o,s.opt||{})}}catch(e){canSave=false}
const store=()=>{if(!canSave)return;try{localStorage.setItem(SK,JSON.stringify(save))}catch(e){canSave=false}};
const pompCount=id=>(save.pompis[id]||[]).filter(Boolean).length;
const totalPompis=()=>Object.keys(save.pompis).reduce((n,k)=>n+pompCount(k),0);
const normalLevels=w=>WORLDS[w].levels.filter(id=>!LEVELS[id].boss);
const maxPompis=()=>WORLDS.reduce((n,w,i)=>n+normalLevels(i).length*6,0);
const worldOpen=i=>totalPompis()>=WORLDS[i].need;
const levelOpen=id=>{const d=LEVELS[id];if(!worldOpen(d.world))return false;return !d.boss||normalLevels(d.world).every(x=>save.done[x])};
const hasProgress=()=>Object.keys(save.done).length>0||totalPompis()>0;
function resetSave(){for(const k of['pompis','gems','notes','done','bosses'])save[k]={};save.lives=4;save.maxHearts=3;save.bank=0;store()}

/* ---------- render ---------- */
const cv=$('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene();S.background=new THREE.Color(0x8fdcf2);
const cam=new THREE.PerspectiveCamera(60,1,.1,420);
const hemi=new THREE.HemisphereLight(0xffffff,0x445533,.8);S.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0cc,.95);sun.castShadow=true;
const SMS=2048;sun.shadow.mapSize.set(SMS,SMS);
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:120});sun.shadow.bias=-.0006;
S.add(sun,sun.target);
const lantern=new THREE.PointLight(0xffc77a,0,14,1.3);S.add(lantern);

const MC={};
const mat=(c,o)=>{const k=c+'|'+(o?JSON.stringify(o):'');return MC[k]||(MC[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,flatShading:true},o||{})))};
const sm=(c,o)=>mat(c,Object.assign({flatShading:false,roughness:.55},o||{}));
const GC={};
const geo=(k,f)=>{let g=GC[k];if(!g){g=GC[k]=f();g.userData.keep=true}return g};
const sph=(r,w=14,h=10)=>geo('s'+r+'_'+w+'_'+h,()=>new THREE.SphereGeometry(r,w,h));
const ico=(r,d=0)=>geo('i'+r+'_'+d,()=>new THREE.IcosahedronGeometry(r,d));
const bx=(w,h,d)=>geo('b'+w+'_'+h+'_'+d,()=>new THREE.BoxGeometry(w,h,d));
const cyl=(a,b,h,s=12)=>geo('c'+a+'_'+b+'_'+h+'_'+s,()=>new THREE.CylinderGeometry(a,b,h,s));
const cone=(r,h,s=10)=>geo('k'+r+'_'+h+'_'+s,()=>new THREE.ConeGeometry(r,h,s));
const tor=(r,t,a=8,b=24)=>geo('t'+r+'_'+t+'_'+a+'_'+b,()=>new THREE.TorusGeometry(r,t,a,b));
let W=new THREE.Group();S.add(W);
function mk(g,m,x,y,z,p,sh){const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=o.receiveShadow=sh!==false;(p||W).add(o);return o}
function grp(x,y,z,p){const g=new THREE.Group();g.position.set(x||0,y||0,z||0);(p||W).add(g);return g}
function clearWorld(){S.remove(W);W.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose();if(o.material&&o.material.userData&&o.material.userData.own){if(o.material.map)o.material.map.dispose();o.material.dispose()}});W=new THREE.Group();S.add(W)}
/* modelos hechos en Blender (models.glb); si no cargan, se usan los modelos simples */
const AS={};let hasA=false;
function loadAssets(){return new Promise(res=>{if(!THREE.GLTFLoader){res();return}const t=setTimeout(res,15000);
  const ok=g=>{g.scene.children.slice().forEach(o=>{o.position.set(0,0,0);AS[o.name]=o});
    g.scene.traverse(o=>{if(o.isMesh){o.geometry.userData.keep=true;o.castShadow=o.receiveShadow=true}});hasA=true;clearTimeout(t);res()},bad=()=>{clearTimeout(t);res()},ld=new THREE.GLTFLoader();
  if(window.TIKO_MODELS)ld.parse(window.TIKO_MODELS,'',ok,bad);else ld.load('models.json',ok,undefined,bad)})}
function inst(n,over,p){const c=AS[n].clone(true);if(over)c.traverse(o=>{if(o.isMesh&&over[o.material.name])o.material=over[o.material.name]});if(p!==false)(p||W).add(c);return c}
const nd=(o,n)=>o.getObjectByName(n);
const ag=n=>{let g=null;AS[n].traverse(o=>{if(!g&&o.isMesh)g=o.geometry});return g};
const INVIS=new THREE.MeshBasicMaterial({visible:false});
const shade=(c,f)=>{const k=new THREE.Color(c);k.multiplyScalar(f);return k.getHex()};
const mWhite=sm(0xffffff),mBlack=sm(0x1a1f33,{roughness:.3}),mGold=mat(0xffc93c,{metalness:.4,roughness:.35,emissive:0x6a4a00,emissiveIntensity:.3}),mBar=mat(0x6d7a8c,{metalness:.5,roughness:.4});
function eyes(p,sx,y,z,r){for(const s of[-1,1]){mk(sph(r),mWhite,s*sx,y,z,p,false);mk(sph(r*.5),mBlack,s*sx,y+r*.1,z+r*.75,p,false)}}
let crateM=null;
function crateMat(){if(crateM)return crateM;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#d09a5a';x.fillRect(0,0,64,64);x.strokeStyle='#8a5a2e';x.lineWidth=7;x.strokeRect(4,4,56,56);x.beginPath();x.moveTo(8,8);x.lineTo(56,56);x.moveTo(56,8);x.lineTo(8,56);x.stroke();crateM=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.8});return crateM}

/* ---------- Tiko ---------- */
const P=grp(0,0,0,S);let PB,head,lids=[],arms,tail,feet;
function buildTiko(){
if(hasA){const t=inst('tiko',null,P);PB=nd(t,'tk_pb');head=nd(t,'tk_head');tail=nd(t,'tk_tail');arms=[nd(t,'tk_armL'),nd(t,'tk_armR')];feet=[nd(t,'tk_footL'),nd(t,'tk_footR')];lids=[nd(t,'tk_lidL'),nd(t,'tk_lidR')];return}
PB=grp(0,0,0,P);
const tG=sm(0x2b2833),tBelly=sm(0xf2b322),tY=sm(0x6b3e1e),tPink=sm(0x8e1a22);
mk(sph(.46,16,12),tG,0,.74,0,PB).scale.set(1,1.06,.95);
mk(sph(.35,16,12),tBelly,0,.7,.19,PB).scale.set(.9,1,.6);
head=grp(0,1.38,.04,PB);
mk(sph(.43,16,12),tG,0,0,0,head);
mk(sph(.28,16,12),tG,0,-.1,.32,head).scale.set(1.25,.8,1);
for(const s of[-1,1]){mk(sph(.16,14,10),sm(0xf08c10),s*.17,.2,.2,head,false);mk(sph(.08,10,8),mBlack,s*.18,.22,.33,head,false);mk(sph(.025,6,4),mWhite,s*.15,.26,.39,head,false);
  const l=mk(sph(.172,14,10),tG,s*.17,.2,.2,head,false);lids.push(l);mk(sph(.07,8,6),tPink,s*.3,-.08,.3,head,false);mk(cone(.07,.35,8),mGold,s*.2,.45,-.08,head).rotation.z=-s*.35;mk(cone(.045,.26,8),sm(0xfff1d4),s*.15,-.38,.5,head).rotation.x=PI}
arms=[-1,1].map(s=>{const a=grp(s*.43,.92,.05,PB);mk(sph(.11,10,8),tG,0,-.18,0,a);return a});
mk(bx(.56,.6,.3),tY,0,.84,-.42,PB);mk(bx(.4,.2,.08),sm(0x93602f),0,.72,-.6,PB);
tail=grp(0,0,0,PB);[[.22,.45,-.6],[.16,.36,-.9],[.11,.3,-1.12]].forEach(t=>mk(sph(t[0],12,8),tG,0,t[1],t[2],tail));
feet=[-1,1].map(s=>{const f=mk(sph(.15,10,8),tG,s*.2,.08,.06,P);f.scale.set(1,.6,1.4);return f});
}
const blob=mk(new THREE.CircleGeometry(.5,20),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}),0,0,0,S,false);blob.rotation.x=-PI/2;
const pl={p:new V3(),v:new V3(),face:PI,ground:null,coy:0,buf:0,spinReq:0,stompReq:0,spin:0,spinCd:0,slow:0,airSpin:false,stomp:false,stompHold:0,jumped:false,inv:0,lock:0,hang:null,hangT:0,relT:0,hearts:3,safe:new V3(),sq:0,cele:0,idle:0,blink:2};

/* ---------- partículas ---------- */
const parts=[],pGeo=bx(.14,.14,.14),pMat={};
function burst(pos,c,n=10,f=4,up=3,sz=1){pMat[c]=pMat[c]||new THREE.MeshBasicMaterial({color:c});for(let i=0;i<n;i++){let q=parts.find(q=>!q.on);if(!q){if(parts.length>240)return;q={m:mk(pGeo,pMat[c],0,0,0,S,false),v:new V3()};parts.push(q)}
  q.on=true;q.m.visible=true;q.m.material=pMat[c];q.m.position.copy(pos);const a=rnd()*TAU,s=f*(.3+rnd()*.7);q.v.set(Math.cos(a)*s,up*(.5+rnd()),Math.sin(a)*s);q.l=q.l0=.5+rnd()*.4;q.sz=sz}}
function updParts(dt){for(const q of parts){if(!q.on)continue;q.l-=dt;if(q.l<=0){q.on=false;q.m.visible=false;continue}q.v.y-=14*dt;q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=dt*7;q.m.rotation.y+=dt*5;q.m.scale.setScalar(q.sz*Math.max(.05,q.l/q.l0))}}

/* ---------- sonido y música (Web Audio, sin archivos) ---------- */
let AC=null,mG=null,sG=null,NB=null;
function initAudio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();const m=AC.createGain();m.gain.value=.9;m.connect(AC.destination);mG=AC.createGain();sG=AC.createGain();mG.connect(m);sG.connect(m)}catch(e){AC=null}}
  if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});vol()}
function vol(){if(!AC)return;mG.gain.value=save.opt.music?.3:0;sG.gain.value=save.opt.sfx?1:0}
const hz=m=>440*Math.pow(2,(m-69)/12);
function tone(f0,f1,d,type,v,dl,dest,at){if(!AC)return;const t=at!=null?at:AC.currentTime+(dl||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(v||.06,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(dest||sG);o.start(t);o.stop(t+d+.05)}
function noise(d,v,dl,f){if(!AC)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=NB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=AC.currentTime+(dl||0),s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;b.type='bandpass';b.frequency.value=f||1000;g.gain.setValueAtTime(v||.1,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(b);b.connect(g);g.connect(sG);s.start(t);s.stop(t+d+.05)}
const SFX={
  jump:()=>tone(280,620,.15,'square',.05),land:()=>noise(.08,.06,0,400),
  spin:()=>{noise(.22,.06,0,1800);tone(520,200,.22,'triangle',.03)},stomp:()=>{tone(160,60,.25,'square',.08);noise(.25,.12,0,300)},whoosh:()=>noise(.15,.05,0,2500),
  gem:()=>{tone(1200,1600,.08,'triangle',.06);tone(1600,2200,.1,'triangle',.05,.06)},
  note:i=>{const m=[72,74,76,79,84][i]||84;tone(hz(m),0,.35,'triangle',.09);tone(hz(m+12),0,.25,'sine',.04)},
  melody:()=>[72,74,76,79,84,79,84].forEach((m,i)=>tone(hz(m),0,.28,'triangle',.08,i*.14)),
  free:()=>[523,659,784,1047].forEach((f,i)=>tone(f,0,.18,'triangle',.08,i*.1)),
  hurt:()=>tone(320,90,.35,'square',.08),pop:()=>tone(700,120,.18,'triangle',.08),boing:()=>tone(200,500,.15,'square',.06),clink:()=>tone(1400,900,.1,'square',.04),
  crate:()=>{noise(.2,.12,0,700);tone(220,110,.12,'square',.04)},bell:()=>[0,.12].forEach(d=>{tone(988,0,.9,'sine',.07,d);tone(1976,0,.5,'sine',.02,d)}),
  heart:()=>tone(660,990,.2,'triangle',.07),life:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,0,.12,'square',.05,i*.07)),
  splash:()=>noise(.4,.12,0,600),sizzle:()=>noise(.3,.08,0,3000),switch:()=>{tone(400,800,.12,'square',.05);tone(800,1200,.15,'square',.04,.1)},
  geyser:()=>noise(.5,.1,0,900),rope:()=>tone(300,350,.08,'triangle',.05),buzz:()=>tone(180,200,.5,'sawtooth',.03),screech:()=>tone(1200,700,.35,'sawtooth',.035),
  tele:()=>tone(500,0,.12,'square',.05),thud:()=>{tone(120,40,.4,'square',.1);noise(.4,.15,0,200)},
  bossHit:()=>{tone(900,200,.3,'square',.08);noise(.2,.1,0,1500)},bossDie:()=>[784,659,523,392,523,659,784,1047].forEach((f,i)=>tone(f,0,.15,'square',.06,i*.09)),
  win:()=>[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,0,.22,'triangle',.09,i*.13)),lose:()=>[392,330,262].forEach((f,i)=>tone(f,0,.25,'triangle',.08,i*.18))
};
const SONGS=[
  {bpm:116,w:'square',mel:[72,0,76,79,0,76,72,0,74,0,77,81,0,77,74,0,76,0,79,84,0,79,76,0,74,76,77,79,77,76,74,0],bass:[48,0,55,0,48,0,55,0,50,0,57,0,50,0,57,0,52,0,59,0,52,0,59,0,55,0,50,0,55,0,43,0]},
  {bpm:108,w:'triangle',mel:[69,0,72,74,0,76,74,72,69,0,67,69,0,0,64,0,69,0,72,74,0,76,79,76,74,0,72,74,0,72,69,0],bass:[45,0,45,52,0,45,52,0,43,0,43,50,0,43,50,0,41,0,41,48,0,41,48,0,40,0,40,47,0,40,47,0]},
  {bpm:104,w:'sawtooth',mel:[62,0,65,0,69,0,68,0,67,0,65,0,62,0,0,0,62,0,65,0,69,0,72,0,70,0,69,0,65,0,67,0],bass:[38,38,0,38,41,0,38,0,36,36,0,36,40,0,36,0,34,34,0,34,38,0,34,0,33,33,0,33,37,0,33,0]},
  {bpm:136,w:'square',mel:[64,0,67,71,76,0,74,71,72,0,71,67,69,0,71,0,64,0,67,71,76,0,79,78,76,0,74,71,72,0,74,0],bass:[40,0,40,0,40,0,40,0,36,0,36,0,38,0,38,0,40,0,40,0,40,0,40,0,36,0,36,0,35,0,35,0]}
];
let song=null,songK='',step=0,nextT=0;
function playSong(i,fast){const k=i+(fast?'f':'');if(songK===k)return;songK=k;song=Object.assign({},SONGS[i]);if(fast)song.bpm*=1.15;step=0;nextT=AC?AC.currentTime+.08:0}
setInterval(()=>{if(!AC||!song||AC.state!=='running')return;const sp=60/song.bpm/2;if(nextT<AC.currentTime)nextT=AC.currentTime+.02;
  while(nextT<AC.currentTime+.2){const m=song.mel[step%song.mel.length],b=song.bass[step%song.bass.length];if(m)tone(hz(m),0,sp*.9,song.w,song.w==='sawtooth'?.025:.04,0,mG,nextT);if(b)tone(hz(b),0,sp*1.7,'triangle',.09,0,mG,nextT);if(step%4===0)tone(90,45,.08,'sine',.12,0,mG,nextT);nextT+=sp;step++}},50);

/* ---------- entrada ---------- */
const K={},inp={mx:0,mz:0,mag:0,jumpHeld:false,camRate:0};
let jx=0,jy=0,tJump=false;const gp={};
const camS={yaw:0,pit:.38,dist:8,manual:9,run:0,fy:0,fyT:0,look:new V3(),la:new V3(),shake:0,center:0};
let camSnap=true,mode='load';
addEventListener('keydown',e=>{const k=e.key.toLowerCase();
  if(mode==='play'&&[' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  K[k]=true;if(e.repeat)return;
  if(mode==='play'){if(k===' ')pl.buf=C.buf;if(k==='j'||k==='k'||k==='shift')pl.spinReq=.1;if(k==='c'||k==='l')pl.stompReq=.1;if(k==='r')camS.center=.25;if(k==='escape'||k==='p')pauseGame()}
  else if(mode==='pause'&&(k==='escape'||k==='p'))resumeGame();
  else if(mode==='panel'&&k==='escape')closePanel()});
addEventListener('keyup',e=>{K[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{for(const k in K)K[k]=false;if(mode==='play')pauseGame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pauseGame()});
let drag=null,lx=0,ly=0;
cv.addEventListener('pointerdown',e=>{if(drag!==null)return;drag=e.pointerId;lx=e.clientX;ly=e.clientY;try{cv.setPointerCapture(drag)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==drag)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;if(dx||dy){camS.yaw-=dx*.008;camS.pit=clamp(camS.pit+dy*.005,.12,1.05);camS.manual=0}});
const cup=e=>{if(e.pointerId===drag)drag=null};cv.addEventListener('pointerup',cup);cv.addEventListener('pointercancel',cup);
const joy=$('joy'),knob=$('knob');let jid=null;
function jmv(e){const r=joy.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const m=r.width/2-12,d=Math.hypot(x,y);if(d>m){x*=m/d;y*=m/d}jx=x/m;jy=y/m;knob.style.transform=`translate(${x}px,${y}px)`}
joy.addEventListener('pointerdown',e=>{jid=e.pointerId;try{joy.setPointerCapture(jid)}catch(_){}jmv(e)});
joy.addEventListener('pointermove',e=>{if(e.pointerId===jid)jmv(e)});
const jup=e=>{if(e.pointerId===jid){jid=null;jx=jy=0;knob.style.transform=''}};joy.addEventListener('pointerup',jup);joy.addEventListener('pointercancel',jup);
$('bj').addEventListener('pointerdown',e=>{e.preventDefault();tJump=true;if(mode==='play')pl.buf=C.buf});
['pointerup','pointercancel','pointerleave'].forEach(v=>$('bj').addEventListener(v,()=>tJump=false));
$('bs').addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='play')pl.spinReq=.1});
$('bb').addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='play')pl.stompReq=.1});
function pollPad(){const pads=navigator.getGamepads?navigator.getGamepads():[];let g=null;for(const x of pads||[])if(x){g=x;break}
  if(!g){gp.ax=gp.ay=gp.rx=0;gp.a=false;return}const dz=v=>Math.abs(v)<.18?0:v;gp.ax=dz(g.axes[0]||0);gp.ay=dz(g.axes[1]||0);gp.rx=dz(g.axes[2]||0);
  const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed),now={a:b(0),b:b(1),x:b(2),y:b(3),rb:b(5),st:b(9)},pr=k=>now[k]&&!gp['p'+k];
  if(mode==='play'){if(pr('a'))pl.buf=C.buf;if(pr('x')||pr('y'))pl.spinReq=.1;if(pr('b'))pl.stompReq=.1;if(pr('rb'))camS.center=.25;if(pr('st'))pauseGame()}else if(mode==='pause'&&pr('st'))resumeGame();
  for(const k in now)gp['p'+k]=now[k];gp.a=now.a}
function readInput(){let f=0,r=0;if(K.w||K.arrowup)f++;if(K.s||K.arrowdown)f--;if(K.d||K.arrowright)r++;if(K.a||K.arrowleft)r--;f-=jy+(gp.ay||0);r+=jx+(gp.ax||0);
  let m=Math.hypot(f,r);if(m>1){f/=m;r/=m;m=1}const y=camS.yaw;inp.mx=-Math.sin(y)*f+Math.cos(y)*r;inp.mz=-Math.cos(y)*f-Math.sin(y)*r;inp.mag=m;
  inp.jumpHeld=!!(K[' ']||tJump||gp.a);inp.camRate=(K.q?1:0)-(K.e?1:0)-(gp.rx||0)}

/* ---------- nivel ---------- */
let LV=null;
const act=s=>!s.off&&(!s.tag||LV.tags[s.tag]);
const inside=(s,x,z,p)=>s.k==='c'?(x-s.x)**2+(z-s.z)**2<(s.r+p)**2:Math.abs(x-s.x)<s.w/2+p&&Math.abs(z-s.z)<s.d/2+p;
function groundAt(x,z,y){let b=null;for(const s of LV.solids)if(act(s)&&s.top<=y+.05&&inside(s,x,z,0)&&(b===null||s.top>b))b=s.top;return b}
const POMC=[0xffd84d,0xff9ec7,0x9fe3ff,0xc6f27a,0xffb36b],GEMC=[0xff4d6d,0x3ddc84,0x3db5ff,0xb36bff,0xffd23d];
function pompi(c,p){if(hasA)return inst('pompi',{pompi_fur:mat(c,{roughness:.9,flatShading:false})},p);const g=grp(0,0,0,p);mk(ico(.36,1),mat(c),0,0,0,g);for(const s of[-1,1]){mk(sph(.09,10,8),mWhite,s*.13,.08,.3,g,false);mk(sph(.045,8,6),mBlack,s*.13,.08,.38,g,false);mk(bx(.12,.08,.16),mat(0xff8a3d),s*.14,-.34,.08,g)}return g}
function gemMat(c){return mat(c,{emissive:c,emissiveIntensity:.35,roughness:.2,metalness:.1})}
function addGem(x,y,z,o){o=o||{};const c=GEMC[LV.gems.length%5],m=mk(hasA?ag('gem'):geo('gem',()=>new THREE.OctahedronGeometry(.28,0)),gemMat(c),x,y,z,W,false);m.castShadow=true;
  const g={m,y,taken:false,bonus:!!o.bonus,fly:o.fly||null,life:o.life||0,wait:o.wait||0,i:LV.gems.length};LV.gems.push(g);if(!g.bonus&&o.count!==false)LV.gemTotal++;return g}
function label(a,b,col){const c=document.createElement('canvas');c.width=512;c.height=150;const x=c.getContext('2d');x.fillStyle='rgba(18,38,70,.78)';
  const r=36;x.beginPath();x.moveTo(r,0);x.lineTo(512-r,0);x.quadraticCurveTo(512,0,512,r);x.lineTo(512,150-r);x.quadraticCurveTo(512,150,512-r,150);x.lineTo(r,150);x.quadraticCurveTo(0,150,0,150-r);x.lineTo(0,r);x.quadraticCurveTo(0,0,r,0);x.fill();
  x.textAlign='center';const fit=(t,w,sz,y,c)=>{let f=sz;do{x.font=`${w} ${f}px "Baloo 2", system-ui, sans-serif`;f-=2}while(x.measureText(t).width>470&&f>14);x.fillStyle=c;x.fillText(t,256,y)};fit(a,800,46,64,'#fff');fit(b,700,36,118,col);
  const m=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true});m.userData.own=true;const s=new THREE.Sprite(m);s.scale.set(4.4,1.3,1);return s}

/* modelos de enemigos */
function mBeetle(e){if(hasA){const g=inst('beetle');e.g=g;e.b=nd(g,'beetle_b');e.r=.6;e.h=.9;return}const g=grp(),b=grp(0,0,0,g);mk(geo('dome55',()=>new THREE.SphereGeometry(.55,16,10,0,TAU,0,PI/2)),mat(0xe0463a),0,.25,0,b);mk(cyl(.56,.5,.2,16),mat(0x3b2a4a),0,.2,0,b);
  [[.25,.25],[-.2,.15],[0,-.3]].forEach(s=>mk(sph(.1,8,6),mat(0xffe1d9),s[0],.68,s[1],b).scale.y=.4);eyes(b,.18,.45,.45,.13);
  for(let j=0;j<4;j++)mk(bx(.1,.2,.1),mat(0x3b2a4a),j%2?.3:-.3,.08,j<2?.2:-.2,b);e.g=g;e.b=b;e.r=.6;e.h=.9}
function mCrab(e,s){if(hasA){const g=inst('crab');e.g=g;e.b=nd(g,'crab_b');e.b.scale.setScalar(s);e.claws=[nd(g,'crab_clawL'),nd(g,'crab_clawR')];e.eyes=nd(g,'crab_eyes');e.r=.7*s;e.h=1*s;e.s0=s;return}const g=grp(),b=grp(0,0,0,g);b.scale.setScalar(s);const red=mat(0xff6a3d);mk(sph(.5,14,10),red,0,.45,0,b).scale.set(1.25,.7,1);
  e.claws=[-1,1].map(k=>{const c=grp(k*.7,.5,.35,b);mk(sph(.22,10,8),red,0,0,0,c).scale.set(1,.7,1.2);mk(bx(.12,.1,.3),red,k*-.05,.05,.25,c);return c});
  e.eyes=grp(0,.75,.25,b);eyes(e.eyes,.15,.2,0,.1);mk(cyl(.03,.03,.25,4),red,-.15,.05,0,e.eyes);mk(cyl(.03,.03,.25,4),red,.15,.05,0,e.eyes);
  for(let i=0;i<6;i++){const k=i<3?-1:1,l=mk(bx(.35,.07,.07),red,k*.7,.25,(i%3-1)*.25,b);l.rotation.z=k*.6}e.g=g;e.b=b;e.r=.7*s;e.h=1*s;e.s0=s}
function mBee(e){if(hasA){const g=inst('bee');e.g=g;e.b=nd(g,'bee_b');e.wings=[nd(g,'bee_wL'),nd(g,'bee_wR')];e.r=.5;e.h=.8;return}const g=grp(),b=grp(0,0,0,g);const y=mat(0xffd23d),k=mat(0x2a2030);mk(sph(.38,12,10),y,0,0,0,b).scale.set(1,1,1.25);for(const z of[-.12,.12])mk(tor(.37,.06,6,16),k,0,0,z,b);
  mk(sph(.26,12,10),y,0,.08,.42,b);eyes(b,.12,.12,.6,.09);mk(cone(.08,.25,6),k,0,0,-.55,b).rotation.x=-PI/2;
  e.wings=[-1,1].map(s=>mk(bx(.5,.02,.28),mat(0xdff6ff,{transparent:true,opacity:.6}),s*.35,.32,0,b,false));e.g=g;e.b=b;e.r=.5;e.h=.8}
function mMonkey(e){if(hasA){const g=inst('monkey');e.g=g;e.b=nd(g,'monkey_b');e.arm=nd(g,'monkey_arm');e.r=.55;e.h=1.4;return}const g=grp(),b=grp(0,0,0,g);const br=mat(0x8a5a32),fc=mat(0xf0c89a);mk(sph(.45,12,10),br,0,.5,0,b);mk(sph(.36,12,10),br,0,1.1,0,b);mk(sph(.24,10,8),fc,0,1.02,.22,b).scale.set(1.2,.9,.8);
  for(const s of[-1,1])mk(sph(.13,8,6),fc,s*.37,1.18,0,b);eyes(b,.11,1.2,.28,.08);e.arm=grp(.38,.75,0,b);mk(cyl(.07,.07,.5,6),br,0,.25,0,e.arm);mk(sph(.1,8,6),br,0,.5,0,e.arm);
  mk(cyl(.06,.04,.8,6),br,0,.3,-.45,b).rotation.x=1;e.g=g;e.b=b;e.r=.55;e.h=1.4}
function mSlug(e){if(hasA){const g=inst('slug');e.g=g;e.b=nd(g,'slug_b');e.r=.55;e.h=.8;return}const g=grp(),b=grp(0,0,0,g);const o=mat(0xff7a2a,{emissive:0xff4a00,emissiveIntensity:.5});mk(sph(.4,14,10),o,0,.3,0,b).scale.set(.9,.7,1.6);mk(sph(.3,12,8),o,0,.45,.45,b);
  for(const s of[-1,1]){mk(cyl(.035,.035,.35,4),o,s*.12,.75,.5,b);mk(sph(.08,8,6),mWhite,s*.12,.93,.5,b);mk(sph(.04,6,4),mBlack,s*.12,.94,.56,b)}e.g=g;e.b=b;e.r=.55;e.h=.8}
function mBat(e){if(hasA){const g=inst('bat');e.g=g;e.b=nd(g,'bat_b');e.wings=[nd(g,'bat_wL'),nd(g,'bat_wR')];e.r=.45;e.h=.7;return}const g=grp(),b=grp(0,0,0,g);const p=mat(0x4a3a5a);mk(sph(.3,12,10),p,0,0,0,b);for(const s of[-1,1]){mk(cone(.1,.25,4),p,s*.15,.3,0,b);mk(sph(.06,6,4),mat(0xff3a3a,{emissive:0xff0000,emissiveIntensity:1}),s*.11,.05,.26,b,false)}
  e.wings=[-1,1].map(s=>{const w=grp(s*.25,0,0,b);mk(bx(.6,.04,.4),p,s*.3,0,0,w);return w});e.g=g;e.b=b;e.r=.45;e.h=.7}

/* constructor de niveles */
function makeL(){
  const th=LV.th;
  const M={grass:mat(th.grass),dirt:mat(th.dirt),stone:mat(th.stone),wood:mat(th.wood),sand:mat(th.sand),rock:mat(th.rock),moss:mat(th.moss),cloud:mat(0xffffff,{roughness:1}),leaf0:mat(th.leaf[0]),leaf1:mat(th.leaf[1])};
  const col=m=>{LV.colliders.push(m);return m};
  const sol=s=>{LV.solids.push(s);if(s.tag){s.root.visible=false;s.root.scale.setScalar(.01)}else if(s.cm)s.cm.forEach(col);return s};
  const ent=(type,o)=>{const e=Object.assign({type,alive:true,die:0,t:rnd()*6,st:type==='bat'?'sleep':type==='bee'?'fly':'',tm:0,cd:1+rnd(),hide:0,tk:0,ft:0,ang:rnd()*TAU,pos:new V3()},o);
    ET[type].make(e);if(e.pa)e.pos.copy(e.pa);else if(e.home)e.pos.copy(e.home);else if(e.c)e.pos.set(e.c.x+e.r,e.c.y,e.c.z);e.g.position.copy(e.pos);LV.enemies.push(e);return e};
  const L={
    isle(x,z,r,top,style,o){style=style||'grass';o=o||{};const g=grp(x,0,z),H=top+4;
      const bm=style==='grass'?M.dirt:style==='stone'?M.stone:style==='rock'?M.rock:style==='wood'?M.wood:M.cloud;
      let body;if(hasA&&(style==='grass'||style==='stone'||style==='rock')){body=mk(ag('isle_body'),bm,0,top,0,g);body.scale.set(r,H,r);body.rotation.y=rnd()*TAU}else body=mk(new THREE.CylinderGeometry(r,r*1.1,H,style==='wood'?12:22),bm,0,top-H/2,0,g);
      if(style==='grass'){if(hasA){const c=mk(ag('isle_grass'),M.grass,0,top,0,g);c.scale.set(r,1,r);c.rotation.y=rnd()*TAU}else mk(new THREE.CylinderGeometry(r+.15,r+.05,.45,22),M.grass,0,top-.2,0,g)}
      if(style==='stone')mk(new THREE.CylinderGeometry(r+.05,r,.25,18),M.moss,0,top-.1,0,g);
      if(style==='wood')mk(new THREE.CylinderGeometry(r*.92,r*.92,.06,12),mat(0xe8c08a),0,top+.01,0,g);
      if(style==='cloud'){const n=Math.round(r*2.2);for(let i=0;i<n;i++){const a=i/n*TAU;mk(ico(.9+rnd()*.5,1),M.cloud,Math.cos(a)*r,top-.6-rnd()*.4,Math.sin(a)*r,g,false)}}
      if(th.sea==='water'){if(r>3&&style==='grass')mk(new THREE.CylinderGeometry(r+.9,r+1.4,.6,24),M.sand,0,LV.seaY-.05,0,g,false);const f=mk(new THREE.TorusGeometry(r+(r>3&&style==='grass'?1.4:.2),.11,6,32),mWhite,0,LV.seaY+.05,0,g,false);f.rotation.x=PI/2;LV.foam.push(f)}
      if(th.sea==='lava'){const f=mk(new THREE.TorusGeometry(r+.15,.18,6,28),mat(0xffb03a,{emissive:0xff7a1a,emissiveIntensity:1}),0,LV.seaY+.05,0,g,false);f.rotation.x=PI/2}
      if(style==='grass'&&r>3)L.flowers(x,z,r,top);
      return sol({k:'c',x,z,r,top,bot:-4,root:g,cm:[body],tag:o.tag||null})},
    disc(x,z,r,top,o){o=o||{};const g=grp(x,0,z);const plat=mk(new THREE.CylinderGeometry(r,r*.9,.7,18),M.wood,0,top-.35,0,g);mk(new THREE.CylinderGeometry(r+.1,r+.05,.18,18),M.grass,0,top-.05,0,g);const cm=[plat];
      if(!o.tag){const tH=top+4;cm.push(mk(new THREE.CylinderGeometry(r*.22,r*.32,tH,8),mat(0x6b4a2b),0,top-.7-tH/2,0,g));for(let i=0;i<6;i++){const a=i/6*TAU;mk(ico(r*.3+.2,0),i%2?M.leaf0:M.leaf1,Math.cos(a)*r*.85,top-.85,Math.sin(a)*r*.85,g,false)}}
      return sol({k:'c',x,z,r,top,bot:top-.7,root:g,cm,tag:o.tag||null})},
    column(x,z){const g=grp(x,0,z);const c=mk(cyl(.7,.85,5,10),mat(0xf4f0ff),0,2.5,0,g);mk(cyl(.95,.95,.35,10),mGold,0,5.1,0,g);return sol({k:'c',x,z,r:.8,top:5.3,bot:-4,root:g,cm:[c]})},
    block(x,y,z,w,h,d,o){o=o||{};let m=o.c?mat(o.c):(M[o.m||'wood']||M.wood);if(o.m==='grass')m=M.dirt;
      const mesh=mk(new THREE.BoxGeometry(w,h,d),m,x,y,z);
      if(o.m==='grass')mk(bx(1,1,1),M.grass,0,h/2-.15,0,mesh).scale.set(w+.2,.4,d+.2);
      if(o.sink){const v=mat(0xffa03a,{emissive:0xff6a00,emissiveIntensity:1});mk(bx(1,1,1),v,0,h/2+.01,0,mesh,false).scale.set(w*.75,.02,.08);mk(bx(1,1,1),v,0,h/2+.01,0,mesh,false).scale.set(.08,.02,d*.7)}
      const s=sol({k:'b',x,y,z,w,h,d,top:y+h/2,bot:y-h/2,mesh,root:mesh,cm:o.crate?[]:[mesh],tag:o.tag||null,move:o.move||null,sink:!!o.sink,fall:!!o.fall,vy:0,gone:0,base:[x,y,z],dx:0,dy:0,dz:0,sy:0,st:0,idle:0,stood:false,crate:o.crate||null});
      if(s.move||s.sink||s.fall)LV.movers.push(s);return s},
    planks(x0,z0,x1,z1,top,n,w){w=w||2.2;const alongX=Math.abs(x1-x0)>Math.abs(z1-z0),len=alongX?Math.abs(x1-x0):Math.abs(z1-z0),gap=.22,pk=(len-gap*(n-1))/n;
      for(let i=0;i<n;i++){const t=(pk/2+i*(pk+gap))/len;L.block(lerp(x0,x1,t),top-.18,lerp(z0,z1,t),alongX?pk:w,.36,alongX?w:pk,{c:i%2?th.wood:shade(th.wood,.88)})}},
    gem(x,y,z){return addGem(x,y,z)},
    line(a,b,n){for(let i=0;i<n;i++){const t=n>1?i/(n-1):.5;addGem(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))}},
    ring(x,y,z,r,n){for(let i=0;i<n;i++){const a=i/n*TAU;addGem(x+Math.cos(a)*r,y,z+Math.sin(a)*r)}},
    arc(a,b,h,n){for(let i=1;i<=n;i++){const t=i/(n+1);addGem(lerp(a[0],b[0],t),lerp(a[1],b[1],t)+.8+4*h*t*(1-t),lerp(a[2],b[2],t))}},
    key(x,y,z){const g=grp(x,y,z);const m=mat(0xffc93c,{metalness:.6,roughness:.3,emissive:0x8a6000,emissiveIntensity:.5});mk(tor(.2,.06,8,18),m,0,.25,0,g);mk(cyl(.05,.05,.55,6),m,0,-.15,0,g);mk(bx(.18,.07,.06),m,.09,-.35,0,g);mk(bx(.14,.07,.06),m,.07,-.2,0,g);LV.keys.push({g,y,taken:false})},
    lockcage(x,y,z){const c=L.cage(x,y,z);c.locked=true;if(!c.broken){const lm=mat(0xffc93c,{metalness:.6,roughness:.3});c.lock=grp(0,.7,.82,c.g);mk(bx(.4,.34,.14),lm,0,0,0,c.lock);mk(tor(.12,.04,6,12,PI),lm,0,.17,0,c.lock);c.g.traverse(o=>{if(o.isMesh&&(o.material===mBar||o.material.name==='metal'))o.material=lm})}return c},
    cage(x,y,z){const i=LV.cages.length,c={i,g:grp(x,y,z),broken:false,rt:0,done:false};
      if(hasA){const m=inst('cage',null,c.g);m.rotation.y=Math.atan2(-x,-z);c.cage=nd(m,'cage_top')}else{c.cage=grp(0,0,0,c.g);
      mk(cyl(.75,.8,.18,16),mat(0xc58b4e),0,.09,0,c.g);mk(cone(.85,.5,16),mat(0xc58b4e),0,1.55,0,c.cage);
      for(let j=0;j<10;j++){const a=j/10*TAU;mk(cyl(.04,.04,1.2,5),mBar,Math.cos(a)*.66,.75,Math.sin(a)*.66,c.cage)}}
      c.pom=pompi(POMC[i%5],c.g);c.pom.position.y=.55;
      if((save.pompis[LV.id]||[])[i]){c.broken=c.done=true;c.cage.visible=false;c.pom.visible=false;c.saved=true}
      LV.cages.push(c);return c},
    note(x,y,z){if(hasA){const g=inst('note');g.position.set(x,y,z);LV.notes.push({g,y,taken:false});return}const g=grp(x,y,z);mk(sph(.17,12,8),mGold,0,0,0,g).scale.set(1.2,.9,.9);mk(cyl(.035,.035,.62,6),mGold,.17,.3,0,g);mk(bx(.22,.08,.06),mGold,.27,.58,0,g).rotation.z=-.5;LV.notes.push({g,y,taken:false})},
    bell(x,y,z){if(hasA){const g=inst('bell');g.position.set(x,y,z);LV.bells.push({g,b:nd(g,'bell_b'),pos:new V3(x,y,z),rung:false,sw:0});return}const g=grp(x,y,z);mk(cyl(.08,.1,2,6),mat(0x8a5a32),0,1,0,g);mk(bx(.9,.1,.1),mat(0x8a5a32),.35,1.95,0,g);const b=grp(.7,1.85,0,g);mk(cyl(.12,.32,.45,12),mGold,0,-.25,0,b);mk(sph(.07,8,6),mGold,0,-.5,0,b);LV.bells.push({g,b,pos:new V3(x,y,z),rung:false,sw:0})},
    heart(x,y,z){if(hasA){const g=inst('heart');g.position.set(x,y,z);g.scale.setScalar(1.3);LV.hearts.push({g,y,taken:false});return}const g=grp(x,y,z);const m=mat(0xff4d6d,{emissive:0xff2040,emissiveIntensity:.3});mk(sph(.17),m,-.11,.08,0,g);mk(sph(.17),m,.11,.08,0,g);mk(cone(.24,.36,12),m,0,-.14,0,g).rotation.z=PI;LV.hearts.push({g,y,taken:false})},
    crate(x,y,z,content){content=content||'gems';const s=L.block(x,y+.5,z,1,1,1,{crate:content});if(hasA){s.mesh.material=INVIS;s.mesh.castShadow=false;inst('crate',null,s.mesh).rotation.y=(rnd()*4|0)*PI/2}else s.mesh.material=crateMat();if(content==='gems')LV.gemTotal+=3;LV.crates.push(s);return s},
    goal(x,y,z,ry,hidden){const g=grp(x,y+1.7,z);g.rotation.y=ry||0;let petals=[];
      if(hasA){const m=inst('goal',null,g);for(let i=0;i<10;i++)petals.push(nd(m,'goal_p'+i))}else{mk(tor(1.4,.22,8,32),M.leaf0,0,0,0,g);for(let i=0;i<10;i++){const a=i/10*TAU;petals.push(mk(sph(.42,10,8),mat(0xff6b4a),Math.cos(a)*1.85,Math.sin(a)*1.85,0,g))}}
      const dm=new THREE.MeshBasicMaterial({color:0xffd23d,transparent:true,opacity:.8,side:THREE.DoubleSide});dm.userData.own=true;const disc=mk(new THREE.CircleGeometry(1.25,32),dm,0,0,0,g,false);if(!hasA)mk(cyl(.15,.2,1.8,6),M.grass,0,-2.4,0,g);
      g.visible=!hidden;LV.goal={g,disc,petals,pos:new V3(x,y,z),on:!hidden}},
    tree(x,y,z,s){const g=grp(x,y,z);g.scale.setScalar(s||1);if(hasA){inst('tree',{leaf0:M.leaf0,leaf1:M.leaf1},g).rotation.y=rnd()*TAU;const c=mk(cyl(.25,.3,2.4,6),M.leaf0,0,1.2,0,g);c.visible=false;col(c);return}col(mk(cyl(.18,.28,2.4,7),mat(0x8a5a32),0,1.2,0,g));mk(ico(1.2,0),M.leaf0,0,2.8,0,g);mk(ico(.85,0),M.leaf1,.6,3.5,.2,g)},
    palm(x,y,z,s){const g=grp(x,y,z);g.scale.setScalar(s||1);if(hasA){inst('palm',{leaf0:M.leaf0},g).rotation.y=rnd()*TAU;const c=mk(cyl(.22,.25,3.2,6),M.leaf0,.2,1.6,0,g);c.visible=false;col(c);return}const tr=mk(cyl(.15,.24,3.2,7),mat(0x9a6a3c),0,1.6,0,g);tr.rotation.z=.12;col(tr);
      for(let i=0;i<6;i++){const a=i/6*TAU,l=mk(bx(1.9,.08,.5),M.leaf0,Math.cos(a)*.85+.2,3.15,Math.sin(a)*.85,g);l.rotation.y=-a;l.rotation.z=-.35}mk(sph(.16),mat(0x7a4e2a),.25,3,.1,g)},
    trunk(x,z,y,r){r=r||.35;const h=y+4;col(mk(new THREE.CylinderGeometry(r,r*1.3,h,8),mat(0x6b4a2b),x,y-h/2,z))},
    rock(x,y,z,s){s=s||1;if(hasA){const m=mk(ag('rock'),M.rock,x,y+s*.35,z);m.scale.setScalar(s);m.rotation.y=rnd()*TAU;col(m);return}col(mk(new THREE.DodecahedronGeometry(s,0),M.rock,x,y+s*.4,z))},
    crystal(x,y,z,c,s){c=c||0x7af0ff;s=s||1;const m=mat(c,{emissive:c,emissiveIntensity:.8,roughness:.3}),g=grp(x,y,z);if(hasA){const k=inst('crystal',{crystal:m,rock:M.rock},g);k.scale.setScalar(s);k.rotation.y=rnd()*TAU;return}for(let i=0;i<3;i++){const k=mk(cone(.25*s,1.4*s*(1-i*.2),5),m,(i-1)*.3*s,.6*s,(i%2)*.2*s,g,false);k.rotation.z=(i-1)*.35}},
    flowers(x,z,r,top){const fc=[0xff6b4a,0xffd84d,0xff9ec7,0xffffff,0x9b7bff];for(let i=0;i<10;i++){const a=rnd()*TAU,d=1+rnd()*(r-1.6),fx=x+Math.cos(a)*d,fz=z+Math.sin(a)*d;mk(cyl(.03,.03,.3,4),M.grass,fx,top+.15,fz,W,false);mk(ico(.1,0),mat(fc[i%5]),fx,top+.33,fz,W,false)}},
    house(x,y,z){L.block(x,y+1,z,3,2,3,{c:0xf3dc9a});const r=mk(cone(2.5,1.6,4),mat(0xff6b4a),x,y+2.8,z);r.rotation.y=PI/4;mk(bx(.8,1.3,.1),mat(0x8a5a32),x,y+.65,z+1.52)},
    hint(x,z,r,kb,tc){LV.hints.push({x,z,r,t:coarse?(tc||kb):kb,shown:false})},
    beetle(a,b,sp){ent('beetle',{pa:v3(a),pb:v3(b),sp:sp||1.1})},
    crab(a,b){ent('crab',{pa:v3(a),pb:v3(b),sp:.9})},
    bee(x,y,z,r){ent('bee',{c:new V3(x,y,z),r:r||3})},
    monkey(x,y,z){ent('monkey',{home:new V3(x,y,z)})},
    slug(a,b){ent('slug',{pa:v3(a),pb:v3(b),sp:.55})},
    bat(x,y,z){ent('bat',{home:new V3(x,y,z)})},
    log(a,b,o){o=o||{};const A=v3(a),B=v3(b),d=B.clone().sub(A),len=d.length();d.normalize();const g=grp(A.x,A.y+.5,A.z);g.rotation.y=Math.atan2(d.x,d.z);
      const Lw=o.len||7.4,m=mk(new THREE.CylinderGeometry(.5,.5,Lw,10),mat(0x7a5232),0,0,0,g);m.rotation.z=PI/2;mk(new THREE.CylinderGeometry(.42,.42,Lw+.04,10),mat(0xd9b37a),0,0,0,m,false);
      LV.logs.push({A,dir:d,len,L:Lw,speed:o.speed||4,t:-(o.delay||0),g,m,pos:A.clone()})},
    rope(a,b){const A=v3(a),B=v3(b),d=B.clone().sub(A),len=d.length();const m=mk(new THREE.CylinderGeometry(.07,.07,len,6),mat(0x5a8a2a),(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,W,false);m.quaternion.setFromUnitVectors(new V3(0,1,0),d.clone().normalize());
      for(let k=1;k<len;k+=1.3)mk(ico(.16,0),M.leaf1,lerp(A.x,B.x,k/len),A.y+.05,lerp(A.z,B.z,k/len),W,false);
      for(const E of[A,B]){mk(cyl(.2,.26,E.y+4.4,7),mat(0x6b4a2b),E.x,(E.y+.4-4)/2,E.z,W);mk(ico(.9,0),M.leaf0,E.x,E.y+.8,E.z,W)}
      LV.ropes.push({a:A,b:B,len,dir:new V3(d.x,0,d.z).normalize()})},
    sw(x,y,z,tag){const g=grp(x,y,z);mk(cyl(.75,.85,.2,16),mat(0x6b6b7a),0,.1,0,g);const btn=mk(cyl(.55,.6,.25,16),mat(0xff4d6d,{emissive:0xff2040,emissiveIntensity:.3}),0,.3,0,g);LV.switches.push({g,btn,pos:new V3(x,y,z),tag,on:false,hinted:false})},
    geyser(x,y,z,power,ph){const g=grp(x,y,z);mk(tor(.7,.22,6,16),M.rock,0,.1,0,g).rotation.x=PI/2;mk(new THREE.CircleGeometry(.6,16),mat(0x2a1a1a),0,.04,0,g).rotation.x=-PI/2;
      const cm=new THREE.MeshBasicMaterial({color:0xfff2d8,transparent:true,opacity:.65});cm.userData.own=true;const c=mk(new THREE.CylinderGeometry(.45,.7,1,10,1,true),cm,0,.5,0,g,false);c.visible=false;
      LV.geysers.push({g,col:c,pos:new V3(x,y,z),power:power||20,ph:ph||0})},
    portal(i,x,y,z){const w=WORLDS[i],open=worldOpen(i),g=grp(x,y,z);g.rotation.y=Math.atan2(-x,8-z);const f=grp(0,2,0,g);
      if(hasA){const pc=open?w.c:0x8a8f9a;inst('goal',{petal:mat(pc,{flatShading:false,roughness:.6}),petal2:mat(new THREE.Color(pc).lerp(new THREE.Color(0xffffff),.45).getHex(),{flatShading:false,roughness:.6})},f).scale.setScalar(.92)}
      else{mk(tor(1.3,.2,8,32),mat(w.c),0,0,0,f);for(let k=0;k<8;k++){const a=k/8*TAU;mk(sph(.36,10,8),mat(open?w.c:0x8a8f9a),Math.cos(a)*1.7,Math.sin(a)*1.7,0,f)}}
      const dm=new THREE.MeshBasicMaterial({color:open?0xffd23d:0x6a7080,transparent:true,opacity:.8,side:THREE.DoubleSide});dm.userData.own=true;mk(new THREE.CircleGeometry(1.15,28),dm,0,0,0,f,false);if(!hasA)mk(cyl(.15,.2,1.2,6),M.grass,0,.6,0,g);
      const lv=normalLevels(i),got=lv.reduce((n,id)=>n+pompCount(id),0);
      const lb=label(i<3?`Mundo ${i+1}: ${w.name}`:w.name,open?(lv.length?`Pompis ${got} de ${lv.length*6}`:'Batalla final'):`Necesitas ${w.need} Pompis`,open?'#ffd23d':'#ff9a8a');lb.position.set(0,4.6,0);g.add(lb);
      LV.portals.push({i,g,f,pos:new V3(x,y,z),open,inside:false})},
    shroom(x,y,z,pw){const g=grp(x,y,z);mk(cyl(.28,.36,.7,10),mat(0xfff2d8),0,.35,0,g);const cap=grp(0,.7,0,g);const cm=mat(0xff4d8a,{roughness:.5,flatShading:false});mk(sph(.85,18,10),cm,0,0,0,cap).scale.set(1,.5,1);
      for(let i=0;i<6;i++){const a=i/6*TAU;mk(sph(.13,8,6),mWhite,Math.cos(a)*.55,.3,Math.sin(a)*.55,cap,false)}mk(sph(.16,8,6),mWhite,0,.43,0,cap,false);col(mk(cyl(.3,.3,.7,8),INVIS,0,.35,0,g,false));LV.shrooms.push({g,cap,pos:new V3(x,y,z),top:y+1.1,pw:pw||20,sq:0})},
    boss(type){LV.boss=makeBoss(type)}
  };
  return L;
}

function build(id){
  clearWorld();seed=7+id.length*31+id.charCodeAt(0);
  const def=LEVELS[id],th=TH[def.theme];
  LV={id,def,th,hub:id==='hub',boss:null,solids:[],movers:[],colliders:[],gems:[],cages:[],notes:[],bells:[],hearts:[],crates:[],enemies:[],logs:[],ropes:[],switches:[],geysers:[],hints:[],fires:[],shots:[],eggs:[],portals:[],foam:[],clouds:[],anims:[],tags:{},goal:null,gemTotal:0,gemsGot:0,carry:0,shrooms:[],keys:[],hasKey:false,notesGot:0,pompNew:0,kills:0,t:0,time:0,seaY:-.6,respawn:v3(def.start),hc:0,hs:0};
  S.background.setHex(th.sky);S.fog=new THREE.Fog(th.sky,th.fog[0],th.fog[1]);
  hemi.color.setHex(th.hemi[0]);hemi.groundColor.setHex(th.hemi[1]);hemi.intensity=th.hemi[2];sun.color.setHex(th.sun[0]);sun.intensity=th.sun[1];lantern.intensity=th.dark?1.7:0;
  const L=makeL();LV.L=L;def.build(L);
  let sm_;if(th.sea==='lava')sm_=mat(th.seaC,{emissive:th.seaC,emissiveIntensity:th.dark?.45:.7,roughness:.7,flatShading:false});
  else if(th.sea==='cloud')sm_=mat(0xf4f7ff,{roughness:1,flatShading:false});else sm_=mat(th.seaC,{roughness:.35,transparent:true,opacity:.92,flatShading:false});
  const sea=mk(geo('sea',()=>new THREE.PlaneGeometry(700,700)),sm_,0,LV.seaY,0,W,false);sea.rotation.x=-PI/2;sea.receiveShadow=true;LV.sea=sea;
  let cx=0,cz=0;LV.solids.forEach(s=>{cx+=s.x;cz+=s.z});cx/=LV.solids.length||1;cz/=LV.solids.length||1;
  if(th.sea==='cloud')for(let i=0;i<40;i++){const a=rnd()*TAU,d=16+rnd()*60;mk(ico(2+rnd()*3,1),mat(0xffffff,{roughness:1}),Math.cos(a)*d,-1.5-rnd()*2,Math.sin(a)*d,W,false)}
  if(!th.dark){for(let i=0;i<14;i++){const g=grp(cx+(rnd()-.5)*160,18+rnd()*14,cz+(rnd()-.5)*160);for(let j=0;j<4;j++)mk(ico(2+rnd()*2,1),mat(0xffffff,{roughness:1}),j*2.6-4,rnd()*1.2,rnd()*2,g,false);LV.clouds.push({g,s:.3+rnd()*.6})}
    for(let i=0;i<12;i++){const a=i/12*TAU+rnd()*.3,d=130+rnd()*30,h=25+rnd()*30;mk(cone(18+rnd()*14,h,7),mat(th.sea==='lava'?(i%2?0x5a3a3a:0x6a4a44):th.sea==='cloud'?(i%2?0xd8e4ff:0xc8d8ff):(i%2?0x5fae8a:0x6dbd96)),cx+Math.cos(a)*d,h/2-1,cz+Math.sin(a)*d,W,false)}}
  else{for(let i=0;i<40;i++){const a=rnd()*TAU,d=8+rnd()*40;mk(cone(.6+rnd()*1.2,3+rnd()*5,5),M2(th.rock),cx+Math.cos(a)*d,LV.seaY+1,cz+Math.sin(a)*d,W,false)}}
  return LV;
}
const M2=c=>mat(c);

/* ---------- tipos de enemigo ---------- */
const faceTo=(e,p)=>{e.g.rotation.y=Math.atan2(p.x-e.pos.x,p.z-e.pos.z)};
function patrol(e,dt,side){e.t+=dt*e.sp*.5;const k=(Math.sin(e.t)+1)/2;e.pos.lerpVectors(e.pa,e.pb,k);const dir=Math.cos(e.t)>=0?1:-1,yaw=Math.atan2((e.pb.x-e.pa.x)*dir,(e.pb.z-e.pa.z)*dir);e.g.rotation.y=side?yaw+PI/2:yaw}
const ET={
  beetle:{make:mBeetle,upd(e,dt){patrol(e,dt);e.b.position.y=Math.abs(Math.sin(e.t*9))*.08},spin(e){kill(e)},stomp:()=>'kill',harm:()=>true},
  crab:{make:e=>mCrab(e,1),upd(e,dt){e.cd-=dt;e.tk-=dt;if(e.hide>0)e.hide-=dt;else{patrol(e,dt,true);if(e.cd<=0&&hd(e.pos,pl.p)<2.6&&Math.abs(pl.p.y-e.pos.y)<1.5){e.hide=2;e.cd=4;SFX.clink()}}
      const h=e.hide>0;e.claws.forEach(c=>c.scale.setScalar(h?.3:1));e.eyes.scale.setScalar(h?.2:1);e.b.scale.y=h?.75:1},
    spin(e){if(e.hide>0){if(e.tk<=0){e.tk=.4;SFX.clink();if(!LV.hc){LV.hc=1;toast(coarse?'¡Está escondido! Usa el Culetazo':'¡Está escondido! Salta y pulsa C: culetazo')}}}else kill(e)},
    stomp:(e,butt)=>butt||e.hide<=0?'kill':'bounce',harm:e=>!(e.hide>0)},
  bee:{make:mBee,upd(e,dt){const p=pl.p;e.cd-=dt;e.tm-=dt;e.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*Math.sin(LV.t*40)*.6);
      if(e.st==='fly'){e.ang+=dt*1.3;e.pos.set(e.c.x+Math.cos(e.ang)*e.r,e.c.y+Math.sin(LV.t*3)*.25,e.c.z+Math.sin(e.ang)*e.r);e.g.rotation.y=-e.ang;
        if(e.cd<=0&&hd(e.pos,p)<6&&Math.abs(p.y-e.pos.y)<6){e.st='tele';e.tm=.6;SFX.buzz()}}
      else if(e.st==='tele'){e.b.position.x=Math.sin(LV.t*60)*.06;faceTo(e,p);if(e.tm<=0){e.st='dive';e.tgt=new V3(p.x,p.y+.4,p.z);e.b.position.x=0}}
      else if(e.st==='dive'){const d=e.tgt.clone().sub(e.pos),L=d.length(),s=12*dt;if(L<=s){e.pos.copy(e.tgt);e.st='daze';e.tm=1.5;const gy=groundAt(e.pos.x,e.pos.z,e.pos.y+.5);if(gy!==null)e.pos.y=gy+.35}else e.pos.addScaledVector(d,s/L)}
      else if(e.st==='daze'){e.b.rotation.z=Math.sin(LV.t*8)*.3;if(e.tm<=0){e.st='rise';e.b.rotation.z=0}}
      else if(e.st==='rise'){const t=new V3(e.c.x+Math.cos(e.ang)*e.r,e.c.y,e.c.z+Math.sin(e.ang)*e.r),d=t.sub(e.pos),L=d.length(),s=5*dt;if(L<=s){e.st='fly';e.cd=2.5}else e.pos.addScaledVector(d,s/L)}
      e.g.position.copy(e.pos)},spin(e){kill(e)},stomp:()=>'kill',harm:e=>e.st!=='daze'},
  monkey:{make:mMonkey,upd(e,dt){const p=pl.p;e.cd-=dt;faceTo(e,p);e.pos.copy(e.home);
      if(e.st==='tele'){e.tm-=dt;e.arm.rotation.x=-2.6;if(e.tm<=0){e.st='';e.arm.rotation.x=0;throwShot('coco',e.pos.clone().add(new V3(0,1.5,0)),new V3(p.x+pl.v.x*.3,p.y+.5,p.z+pl.v.z*.3),1.1,2.5,e)}}
      else if(e.cd<=0&&hd(e.pos,p)<15&&Math.abs(p.y-e.pos.y)<8){e.st='tele';e.tm=.5;e.cd=3}
      e.b.position.y=Math.abs(Math.sin(LV.t*3))*.05;e.g.position.copy(e.pos)},spin(e){kill(e)},stomp:()=>'kill',harm:()=>true},
  slug:{make:mSlug,upd(e,dt){patrol(e,dt);e.tk-=dt;e.b.scale.z=1+Math.sin(LV.t*5)*.08;e.ft-=dt;if(e.ft<=0){e.ft=.45;addFire(e.pos.x,e.pos.y,e.pos.z,3)}},
    spin(e){if(e.tk<=0){e.tk=.5;SFX.sizzle();if(!LV.hs){LV.hs=1;toast(coarse?'¡Quema! Véncela con el Culetazo':'¡Quema! Véncela con el culetazo (C en el aire)')}}},
    stomp:(e,butt)=>butt?'kill':'hurt',harm:()=>true},
  bat:{make:mBat,upd(e,dt){const p=pl.p,c=new V3(p.x,p.y+1,p.z);e.cd-=dt;e.tm-=dt;const fl=e.st==='sleep'?0:Math.sin(LV.t*22)*.8;e.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*fl);e.b.rotation.z=e.st==='sleep'?PI:0;
      if(e.st==='sleep'){e.pos.copy(e.home);if(e.cd<=0&&e.pos.distanceTo(c)<5.5){e.st='tele';e.tm=.5;SFX.screech()}}
      else if(e.st==='tele'){e.b.position.x=Math.sin(LV.t*50)*.05;if(e.tm<=0){e.st='chase';e.tm=4;e.b.position.x=0}}
      else if(e.st==='chase'){const d=c.clone().sub(e.pos),L=d.length();if(L>.1)e.pos.addScaledVector(d,Math.min(L,4.3*dt)/L);faceTo(e,p);if(e.tm<=0)e.st='back'}
      else if(e.st==='back'){const d=e.home.clone().sub(e.pos),L=d.length();if(L<.2){e.st='sleep';e.cd=1.5}else e.pos.addScaledVector(d,Math.min(L,3*dt)/L)}
      e.g.position.copy(e.pos)},spin(e){kill(e)},stomp:()=>'kill',harm:e=>e.st!=='sleep'}
};
function kill(e){if(!e.alive)return;e.alive=false;e.die=.35;LV.kills++;SFX.pop();burst(e.pos.clone().add(new V3(0,.5,0)),0xffffff,10,4);
  for(let i=0;i<3;i++){const a=rnd()*TAU;addGem(e.pos.x,e.pos.y+.8,e.pos.z,{bonus:true,life:8,fly:new V3(Math.cos(a)*2.5,7,Math.sin(a)*2.5)})}}
function throwShot(kind,from,to,T,h,owner){const m=kind==='coco'?mk(sph(.22,10,8),mat(0x6a4426),0,0,0,W):mk(sph(.3,10,8),mat(0xff6a1a,{emissive:0xff4a00,emissiveIntensity:1}),0,0,0,W,false);m.position.copy(from);LV.shots.push({kind,m,a:from.clone(),b:to.clone(),T,h,t:0,owner,ref:false})}
function reflect(s){s.ref=true;s.a.copy(s.m.position);s.b.copy(s.owner.pos).add(new V3(0,.8,0));s.t=0;s.T=.7;s.h=1.5;SFX.boing()}
function addFire(x,y,z,life){if(LV.fires.length>40)return;const m=mk(geo('fire',()=>new THREE.ConeGeometry(.3,.6,6)),mat(0xff7a1a,{emissive:0xff5a00,emissiveIntensity:1}),x,y+.3,z,W,false);LV.fires.push({m,x,y,z,life,l0:life})}
function dropEgg(x,z){const k=Math.hypot(x,z);if(k>11){x*=11/k;z*=11/k}const m=mk(sph(.32,10,8),mat(0xf4f0e0),x,9,z,W);m.scale.set(1,1.3,1);
  const mk2=new THREE.MeshBasicMaterial({color:0xff3b3b,transparent:true,opacity:.3,side:THREE.DoubleSide});mk2.userData.own=true;const r=mk(new THREE.RingGeometry(1,1.3,24),mk2,x,.06,z,W,false);r.rotation.x=-PI/2;LV.eggs.push({m,mark:r,t:0})}

/* ---------- jefes ---------- */
function mToad(e){if(hasA){const g=inst('toad');e.g=g;e.b=nd(g,'toad_b');e.tongue=nd(g,'toad_tongue');e.tongue.visible=false;return}const g=grp(),b=grp(0,0,0,g);const gr=mat(0x5fae3a),bl=mat(0xd8f0a0);mk(sph(1.3,16,12),gr,0,1.1,0,b).scale.set(1.2,.85,1.1);mk(sph(1,16,12),bl,0,.95,.55,b).scale.set(1,.7,.7);
  for(const s of[-1,1]){mk(sph(.42,12,10),gr,s*.65,2,.45,b);mk(sph(.32,12,10),mWhite,s*.65,2.12,.62,b);mk(sph(.15,10,8),mBlack,s*.65,2.15,.9,b);mk(sph(.4,10,8),gr,s*1.2,.35,.6,b).scale.set(1,.5,1.4)}
  e.tongue=mk(bx(.4,.08,1.4),mat(0xff7aa0),0,1,1.6,b);e.tongue.visible=false;e.g=g;e.b=b}
function mMole(e){if(hasA){const g=inst('mole');e.g=g;e.b=nd(g,'mole_b');return}const g=grp(),b=grp(0,0,0,g);const d=mat(0x5a3a2a);mk(sph(.9,14,12),d,0,.9,0,b).scale.set(1,1.2,1);mk(sph(.25,10,8),mat(0xff8aa0),0,1.15,.85,b);eyes(b,.25,1.45,.7,.12);
  mk(cyl(.7,.75,.35,14),mat(0xffc93c),0,1.95,0,b);mk(cyl(.15,.15,.2,10),mat(0xffffff,{emissive:0xfff2a0,emissiveIntensity:1}),0,1.95,.72,b).rotation.x=PI/2;for(const s of[-1,1])mk(bx(.35,.12,.3),mat(0xe8e0d0),s*.75,.9,.6,b);e.g=g;e.b=b}
function mCrow(e){if(hasA){const g=inst('crow');e.g=g;e.b=nd(g,'crow_b');e.wings=[nd(g,'crow_wL'),nd(g,'crow_wR')];return}const g=grp(),b=grp(0,0,0,g);const k=mat(0x2a2a3a),y=mat(0xffb020);mk(sph(.8,14,12),k,0,1,0,b).scale.set(1,1.1,1.3);mk(sph(.55,14,12),k,0,1.9,.55,b);mk(cone(.22,.7,8),y,0,1.8,1.25,b).rotation.x=PI/2;eyes(b,.22,2.05,.95,.11);
  mk(cyl(.3,.3,.7,12),k,0,2.65,.45,b);mk(cyl(.5,.5,.06,14),k,0,2.32,.45,b);mk(cyl(.31,.31,.12,12),mat(0xc8102e),0,2.4,.45,b);mk(tor(.13,.025,6,14),mGold,.22,2.05,1.03,b);
  e.wings=[-1,1].map(s=>{const w=grp(s*.7,1.2,0,b);mk(bx(1.4,.08,.8),k,s*.7,0,0,w);return w});mk(bx(.5,.08,.6),k,0,.9,-1.1,b);for(const s of[-1,1])mk(bx(.12,.35,.12),y,s*.3,.15,0,b);e.g=g;e.b=b}
function makeBoss(type){
  const B={type,hp:3,st:'intro',tm:1.8,inv:0,pos:new V3(0,0,-5),count:0,ang:-PI/2,eggT:2,toThrow:0,nextT:0,harm:false,vuln:false,R:0,ringOn:false,face:0};
  if(type==='crab'){mCrab(B,2.5);B.name='Rey Tenazón';B.r=1.7;B.h=2.2;if(hasA){const c=inst('crown',null,B.b);c.position.set(0,.8,.05);c.scale.setScalar(1.3)}else{const cr=grp(0,.82,0,B.b);for(let i=0;i<5;i++){const a=i/5*TAU;mk(cone(.08,.25,5),mGold,Math.cos(a)*.22,.12,Math.sin(a)*.22,cr)}mk(cyl(.26,.26,.1,10),mGold,0,0,0,cr)}}
  else if(type==='toad'){mToad(B);B.name='Gran Sapo Bombo';B.r=1.8;B.h=2.4;B.ring=mk(tor(1,.12,6,48),mat(0xffffff,{emissive:0xffffff,emissiveIntensity:.4}),0,.15,0,W,false);B.ring.rotation.x=PI/2;B.ring.visible=false}
  else if(type==='mole'){mMole(B);B.name='Topo Brasas';B.r=1.2;B.h=2;B.b.visible=false;B.holes=[[0,-4],[6,-1],[-6,-1],[4,5],[-4,5]].map(([x,z])=>{mk(new THREE.CircleGeometry(1.1,18),mat(0x1a1010),x,.03,z,W,false).rotation.x=-PI/2;mk(tor(1.15,.25,6,18),mat(0x5a3a2a),x,.05,z,W).rotation.x=PI/2;return new V3(x,0,z)})}
  else{mCrow(B);B.name='Barón Grasnido';B.r=1.3;B.h=2;B.pos.set(0,6,-9)}
  B.s0=B.b.scale.x;
  const mm=new THREE.MeshBasicMaterial({color:0xff3b3b,transparent:true,opacity:.7,side:THREE.DoubleSide});mm.userData.own=true;B.mark=mk(new THREE.RingGeometry(1.1,1.5,28),mm,0,.06,0,W,false);B.mark.rotation.x=-PI/2;B.mark.visible=false;
  B.ex=grp(0,B.h+1.2,0,B.g);mk(bx(.18,.6,.18),mat(0xff3b3b,{emissive:0xff0000,emissiveIntensity:.6}),0,.3,0,B.ex,false);mk(sph(.12,8,6),mat(0xff3b3b,{emissive:0xff0000,emissiveIntensity:.6}),0,-.2,0,B.ex,false);B.ex.visible=false;
  B.stars=grp(0,B.h+.5,0,B.g);for(let i=0;i<3;i++){const a=i/3*TAU;mk(new THREE.OctahedronGeometry(.18,0),mat(0xffd23d,{emissive:0xffb000,emissiveIntensity:.6}),Math.cos(a)*.7,0,Math.sin(a)*.7,B.stars,false)}B.stars.visible=false;
  B.g.position.copy(B.pos);return B}
function bCrab(B,dt,ph,p){B.harm=B.st!=='stun'&&B.st!=='intro';B.vuln=B.st==='stun';B.ex.visible=B.st==='tele';const cl=B.claws;
  if(B.st==='intro'){if(B.tm<=0){B.st='walk';B.tm=2.2}}
  else if(B.st==='walk'){const d=new V3(p.x-B.pos.x,0,p.z-B.pos.z),L=d.length();if(L>.5){B.pos.addScaledVector(d,(1.8+ph*.7)*dt/L);B.face=Math.atan2(d.x,d.z)}cl.forEach((c,i)=>c.rotation.x=Math.sin(LV.t*6+i*PI)*.3);B.b.position.y=Math.abs(Math.sin(LV.t*8))*.1;if(B.tm<=0){B.st='tele';B.tm=.8;SFX.tele()}}
  else if(B.st==='tele'){cl.forEach(c=>c.rotation.x=-1.1);B.b.position.x=Math.sin(LV.t*50)*.08;B.face=Math.atan2(p.x-B.pos.x,p.z-B.pos.z);if(B.tm<=0){B.b.position.x=0;B.st='charge';B.tm=1.7;B.dir=new V3(Math.sin(B.face),0,Math.cos(B.face));SFX.whoosh()}}
  else if(B.st==='charge'){B.pos.addScaledVector(B.dir,(10+ph*2)*dt);const k=Math.hypot(B.pos.x,B.pos.z);if(k>10.3||B.tm<=0){if(k>10.3){B.pos.x*=10.3/k;B.pos.z*=10.3/k}B.st='stun';B.tm=2.6;SFX.thud();shake(.5);burst(B.pos.clone().add(new V3(0,.5,0)),0xf3dc9a,14,5)}}
  else if(B.st==='stun'){cl.forEach(c=>c.rotation.x=.6);B.b.rotation.z=Math.sin(LV.t*6)*.1;if(B.tm<=0){B.b.rotation.z=0;B.st='walk';B.tm=2.2}}}
function bToad(B,dt,ph,p){B.vuln=B.st==='tired';B.harm=B.st==='idle'||B.st==='tele'||(B.st==='jump'&&B.ju>.75);B.ex.visible=B.st==='tele';
  if(B.st==='intro'){if(B.tm<=0){B.st='idle';B.tm=.8}}
  else if(B.st==='idle'){B.face=Math.atan2(p.x-B.pos.x,p.z-B.pos.z);B.b.scale.y=B.s0*(1+Math.sin(LV.t*4)*.04);if(B.tm<=0){B.st='tele';B.tm=.8;B.tgt=new V3(p.x,0,p.z);const k=Math.hypot(B.tgt.x,B.tgt.z);if(k>10)B.tgt.multiplyScalar(10/k);B.mark.position.set(B.tgt.x,.06,B.tgt.z);B.mark.visible=true;SFX.tele()}}
  else if(B.st==='tele'){B.b.scale.y=B.s0*.8;if(B.tm<=0){B.st='jump';B.ju=0;B.from=B.pos.clone();B.b.scale.y=B.s0*1.15;SFX.boing()}}
  else if(B.st==='jump'){B.ju+=dt/(1-ph*.12);const u=Math.min(1,B.ju);B.pos.lerpVectors(B.from,B.tgt,u);B.pos.y=24*u*(1-u);
    if(u>=1){B.pos.y=0;B.b.scale.y=B.s0;B.mark.visible=false;B.ringOn=true;B.R=.5;B.rc=B.pos.clone();B.ring.visible=true;SFX.thud();shake(.6);burst(B.pos.clone().add(new V3(0,.3,0)),0x8fd46a,16,6);B.count++;
      if(B.count>=2+ph){B.count=0;B.st='tired';B.tm=2.8;B.tongue.visible=true}else{B.st='idle';B.tm=.6}}}
  else if(B.st==='tired'){B.b.rotation.z=Math.sin(LV.t*3)*.08;if(B.tm<=0){B.b.rotation.z=0;B.tongue.visible=false;B.st='idle';B.tm=.6}}
  if(B.ringOn){B.R+=7.5*dt;B.ring.position.set(B.rc.x,.15,B.rc.z);B.ring.scale.set(B.R,B.R,1);if(Math.abs(hd(B.rc,p)-B.R)<.55&&p.y<.5)hurt(B.rc);if(B.R>14){B.ringOn=false;B.ring.visible=false}}}
function bMole(B,dt,ph,p){B.vuln=B.st==='up';B.harm=false;B.ex.visible=B.st==='tele';
  if(B.st==='intro'||B.st==='under'){B.b.visible=false;if(B.tm<=0){const far=B.holes.filter(h=>Math.hypot(h.x-p.x,h.z-p.z)>3.5),h=far.length?far[Math.floor(rnd()*far.length)]:B.holes[0];B.pos.set(h.x,0,h.z);B.st='tele';B.tm=.8;SFX.tele()}}
  else if(B.st==='tele'){if(rnd()<.5)burst(B.pos.clone().add(new V3(0,.2,0)),0x6b4a2b,1,2,3);if(B.tm<=0){B.st='up';B.tm=2.6+ph*.4;B.toThrow=2+ph;B.nextT=.45;B.b.visible=true;B.b.position.y=-1.5}}
  else if(B.st==='up'){B.b.position.y=Math.min(0,B.b.position.y+dt*8);B.face=Math.atan2(p.x-B.pos.x,p.z-B.pos.z);B.nextT-=dt;
    if(B.toThrow>0&&B.nextT<=0){B.toThrow--;B.nextT=.55;throwShot('fire',B.pos.clone().add(new V3(0,2,0)),new V3(p.x+pl.v.x*.4,p.y,p.z+pl.v.z*.4),1,3,null);SFX.whoosh()}if(B.tm<=0){B.st='down';B.tm=.3}}
  else if(B.st==='down'){B.b.position.y-=dt*6;if(B.tm<=0){B.st='under';B.tm=1.1-ph*.2}}}
function bCrow(B,dt,ph,p){B.vuln=B.st==='stuck';B.harm=B.st==='dive';B.ex.visible=B.st==='tele';
  B.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(B.st==='stuck'?.2:Math.sin(LV.t*(B.st==='dive'?4:10))*.7));
  if(B.st==='intro'||B.st==='fly'){B.ang+=dt*(.7+ph*.2);B.pos.set(Math.cos(B.ang)*9,6+Math.sin(LV.t*2)*.4,Math.sin(B.ang)*9);B.face=Math.atan2(-Math.sin(B.ang),Math.cos(B.ang));
    if(ph>=1){B.eggT-=dt;if(B.eggT<=0){B.eggT=1.7-ph*.35;dropEgg(p.x,p.z)}}
    if(B.tm<=0){B.st='tele';B.tm=.8;B.tgt=new V3(p.x,0,p.z);const k=Math.hypot(B.tgt.x,B.tgt.z);if(k>10)B.tgt.multiplyScalar(10/k);B.mark.position.set(B.tgt.x,.06,B.tgt.z);B.mark.visible=true;SFX.screech()}}
  else if(B.st==='tele'){B.face=Math.atan2(B.tgt.x-B.pos.x,B.tgt.z-B.pos.z);if(B.tm<=0){B.st='dive';B.ju=0;B.from=B.pos.clone()}}
  else if(B.st==='dive'){B.ju+=dt/.55;const u=Math.min(1,B.ju);B.pos.lerpVectors(B.from,B.tgt,u*u);if(u>=1){B.st='stuck';B.tm=2.6;B.mark.visible=false;SFX.thud();shake(.5);burst(B.pos.clone(),0xffffff,14,5);B.b.rotation.x=.7}}
  else if(B.st==='stuck'){if(B.tm<=0){B.b.rotation.x=0;B.st='rise';B.tm=1;B.from=B.pos.clone()}}
  else if(B.st==='rise'){B.b.rotation.x=0;const u=1-Math.max(0,B.tm);B.pos.set(lerp(B.from.x,Math.cos(B.ang)*9,u),lerp(B.from.y,6,u),lerp(B.from.z,Math.sin(B.ang)*9,u));if(B.tm<=0){B.st='fly';B.tm=3.4-ph*.5}}}
function bossUpdate(dt){const B=LV.boss;if(!B)return;const p=pl.p;B.inv-=dt;B.tm-=dt;const ph=3-B.hp;
  if(B.st==='dead'){B.b.rotation.y+=dt*12;B.b.scale.setScalar(B.s0*Math.max(.01,B.tm/1.3));B.ex.visible=B.stars.visible=false;
    if(B.tm<=0&&B.g.visible){B.g.visible=false;burst(B.pos.clone().add(new V3(0,1,0)),0xffd23d,30,6);LV.goal.on=true;LV.goal.g.visible=true;toast('¡La flor-portal ha aparecido en el centro!')}return}
  ({crab:bCrab,toad:bToad,mole:bMole,crow:bCrow})[B.type](B,dt,ph,p);
  B.g.position.copy(B.pos);B.g.rotation.y=B.face;B.stars.visible=B.vuln;B.stars.rotation.y+=dt*5;
  if(B.inv>0&&B.type!=='toad')B.b.scale.setScalar(B.s0*(1+Math.sin(LV.t*40)*.06));else if(B.type!=='toad')B.b.scale.setScalar(B.s0);
  const d=hd(B.pos,p);if((B.harm||B.vuln)&&d<B.r+.35&&p.y<B.pos.y+B.h+.3&&p.y+1.3>B.pos.y){if(B.vuln&&pl.v.y<0&&p.y>B.pos.y+B.h*.5)bossHit();else if(B.harm)hurt(B.pos)}}
function bossHit(){const B=LV.boss;if(!B||B.inv>0||B.st==='dead')return;B.hp--;B.inv=1.2;SFX.bossHit();shake(.5);burst(B.pos.clone().add(new V3(0,B.h*.6,0)),0xffffff,16,5);
  const d=new V3(pl.p.x-B.pos.x,0,pl.p.z-B.pos.z);if(d.lengthSq()<.01)d.set(0,0,1);d.normalize();pl.v.set(d.x*8,10,d.z*8);pl.ground=null;pl.lock=.3;pl.stomp=false;pl.jumped=false;
  if(B.hp<=0){B.st='dead';B.tm=1.3;SFX.bossDie();B.mark.visible=false;if(B.ring)B.ring.visible=false;B.ringOn=false;B.b.visible=true}
  else{B.vuln=false;if(B.type==='crab'){B.st='walk';B.tm=2;B.b.rotation.z=0}else if(B.type==='toad'){B.st='idle';B.tm=1;B.tongue.visible=false;B.b.rotation.z=0}else if(B.type==='mole'){B.st='down';B.tm=.3}else{B.st='rise';B.tm=1;B.from=B.pos.clone();B.b.rotation.x=0}
    toast(B.hp===1?'¡Un golpe más!':`¡Golpe! Quedan ${B.hp}`)}hud()}

/* ---------- física de Tiko ---------- */
function sidePush(p){for(const s of LV.solids){if(!act(s)||p.y>=s.top-.4||p.y+C.H<=s.bot||!inside(s,p.x,p.z,C.RAD))continue;
  if(s.k==='c'){const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz)||1e-4;p.x=s.x+dx/d*(s.r+C.RAD);p.z=s.z+dz/d*(s.r+C.RAD)}
  else{const dx=p.x-s.x,dz=p.z-s.z,ox=s.w/2+C.RAD-Math.abs(dx),oz=s.d/2+C.RAD-Math.abs(dz);if(ox<oz)p.x+=Math.sign(dx||1)*ox;else p.z+=Math.sign(dz||1)*oz}}}
function nudgeIn(s,p){if(s.k==='c'){const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz),m=s.r-.05;if(d>m){p.x=s.x+dx/d*m;p.z=s.z+dz/d*m}}else{p.x=clamp(p.x,s.x-s.w/2+.05,s.x+s.w/2-.05);p.z=clamp(p.z,s.z-s.d/2+.05,s.z+s.d/2-.05)}}
function updMovers(dt){for(const s of LV.movers){let x=s.base[0],y=s.base[1],z=s.base[2];
  if(s.move){const m=s.move,a=Math.sin(LV.t*(m.s||1)+(m.ph||0));x+=(m.x||0)*a;y+=(m.y||0)*a;z+=(m.z||0)*a}
  if(s.sink){if(s.stood){s.st+=dt;s.idle=0;if(s.st>.3)s.sy-=1.2*dt}else{s.idle+=dt;if(s.idle>3){s.sy=Math.min(0,s.sy+2*dt);if(s.sy===0)s.st=0}}s.stood=false;y+=s.sy+(s.st>0&&s.st<.3?Math.sin(LV.t*60)*.03:0)}
  if(s.fall){if(s.gone>0){s.gone-=dt;if(s.gone<=0){s.sy=0;s.vy=0;s.st=0;s.off=false;s.mesh.visible=true}}else{if(s.stood||s.st>0)s.st+=dt;if(s.st>.55){s.vy-=22*dt;s.sy+=s.vy*dt;if(s.sy<-14){s.off=true;s.mesh.visible=false;s.gone=2.5}}}s.stood=false;y+=s.sy+(s.st>0&&s.st<.55?Math.sin(LV.t*70)*.04:0)}
  s.dx=x-s.x;s.dy=y-s.y;s.dz=z-s.z;s.x=x;s.y=y;s.z=z;s.top=y+s.h/2;s.bot=y-s.h/2;s.mesh.position.set(x,y,z)}}
function stepPlayer(dt){const p=pl.p;
  pl.buf-=dt;pl.spinReq-=dt;pl.stompReq-=dt;pl.spin-=dt;pl.spinCd-=dt;pl.inv-=dt;pl.slow-=dt;pl.relT-=dt;pl.lock-=dt;
  const gr=pl.ground;if(gr&&(gr.dx||gr.dy||gr.dz)){p.x+=gr.dx;p.y+=gr.dy;p.z+=gr.dz}
  if(pl.spinReq>0&&pl.spinCd<=0&&!pl.stomp&&!pl.hang){pl.spinReq=0;pl.spin=C.spinT;pl.spinCd=C.spinCd;SFX.spin();if(!pl.ground&&!pl.airSpin){pl.airSpin=true;pl.slow=.3}}
  if(pl.hang){const r=pl.hang,dot=inp.mx*r.dir.x+inp.mz*r.dir.z;pl.hangT=clamp(pl.hangT+dot*3*dt/r.len,0,1);const c=r.a.clone().lerp(r.b,pl.hangT);p.set(c.x,c.y-1.6,c.z);pl.v.set(0,0,0);
    if(Math.abs(dot)>.1)pl.face=Math.atan2(r.dir.x*Math.sign(dot),r.dir.z*Math.sign(dot));
    if(pl.buf>0){pl.buf=0;pl.hang=null;pl.relT=.35;pl.v.set(inp.mx*4,9,inp.mz*4);pl.jumped=true;SFX.jump()}else if(pl.stompReq>0||pl.spinReq>0){pl.stompReq=pl.spinReq=0;pl.hang=null;pl.relT=.5}
    return}
  if(pl.ledge){const L_=pl.ledge;p.y=L_.top-1.25;pl.v.set(0,0,0);pl.face=L_.face;
    if(!act(L_)||L_.fall&&L_.st>.55){pl.ledge=null;pl.relT=.4}
    else if(pl.buf>0){pl.buf=0;pl.ledge=null;pl.relT=.4;pl.v.y=C.jumpV*.95;pl.jumped=true;pl.climb={dx:Math.sin(L_.face)*4.5,dz:Math.cos(L_.face)*4.5,t:.32};SFX.jump()}
    else if(pl.stompReq>0||inp.mz*Math.cos(L_.face)+inp.mx*Math.sin(L_.face)<-.6){pl.stompReq=0;pl.ledge=null;pl.relT=.45}
    return}
  if(pl.climb){pl.climb.t-=dt;p.x+=pl.climb.dx*dt;p.z+=pl.climb.dz*dt;if(pl.climb.t<=0)pl.climb=null}
  if(pl.lock<=0){const tx=inp.mx*C.maxV,tz=inp.mz*C.maxV,k=pl.ground?1:C.air,dvx=tx-pl.v.x,dvz=tz-pl.v.z,dl=Math.hypot(dvx,dvz),rate=(Math.hypot(tx,tz)>.1?C.acc:C.dec)*k*dt;
    if(dl<=rate){pl.v.x=tx;pl.v.z=tz}else{pl.v.x+=dvx/dl*rate;pl.v.z+=dvz/dl*rate}}
  if(pl.stomp){pl.v.x=pl.v.z=0}
  if(inp.mag>.1&&!pl.stomp&&pl.lock<=0)pl.face+=angD(pl.face,Math.atan2(inp.mx,inp.mz))*Math.min(1,dt*14);
  p.x+=pl.v.x*dt;p.z+=pl.v.z*dt;sidePush(p);
  pl.coy=pl.ground?C.coy:pl.coy-dt;
  if(pl.buf>0&&pl.coy>0&&!pl.stomp){pl.buf=0;pl.coy=0;pl.v.y=C.jumpV;pl.ground=null;pl.jumped=true;pl.airSpin=false;SFX.jump();burst(p.clone().add(new V3(0,.1,0)),0xffffff,4,1.5,1,.7)}
  if(pl.jumped&&!inp.jumpHeld&&pl.v.y>C.cutV)pl.v.y=C.cutV;
  if(pl.stompReq>0&&!pl.ground&&!pl.stomp){pl.stompReq=0;pl.stomp=true;pl.stompHold=.1;pl.v.set(0,0,0);pl.spin=0;SFX.whoosh()}
  if(pl.stomp){if(pl.stompHold>0){pl.stompHold-=dt;pl.v.y=0}else pl.v.y=-C.stompV}
  else{pl.v.y-=(pl.v.y>0?C.gUp:C.gDown)*dt;if(pl.slow>0&&pl.v.y<-2)pl.v.y=-2;if(pl.v.y<-C.maxFall)pl.v.y=-C.maxFall}
  let ny=p.y+pl.v.y*dt,land=null,lt=-1e9;
  if(pl.v.y<=0){for(const s of LV.solids)if(act(s)&&p.y>=s.top-.4&&ny<=s.top&&s.top>lt&&inside(s,p.x,p.z,.25)){land=s;lt=s.top}}
  else for(const s of LV.solids)if(act(s)&&p.y+C.H<=s.bot+.02&&ny+C.H>s.bot&&inside(s,p.x,p.z,C.RAD*.6)){pl.v.y=0;ny=p.y;pl.jumped=false;if(s.crate)breakCrate(s)}
  if(land&&land.crate&&pl.stomp){breakCrate(land);land=null}
  if(land){const fv=pl.v.y;ny=lt;pl.v.y=0;if(!inside(land,p.x,p.z,0))nudgeIn(land,p);if(!pl.ground)onLand(fv);
    if(land.sink||land.fall)land.stood=true;if(!land.move&&!land.sink&&!land.fall&&!land.crate&&inside(land,p.x,p.z,-.8))pl.safe.set(p.x,lt,p.z)}
  pl.ground=land;p.y=ny;
  if(!pl.ground&&pl.relT<=0)for(const r of LV.ropes){const h=new V3(p.x,p.y+1.6,p.z),ab=r.b.clone().sub(r.a),t=clamp(h.clone().sub(r.a).dot(ab)/ab.lengthSq(),0,1),c=r.a.clone().addScaledVector(ab,t);
    if(Math.hypot(h.x-c.x,h.z-c.z)<.7&&Math.abs(h.y-c.y)<.6){pl.hang=r;pl.hangT=t;pl.v.set(0,0,0);pl.stomp=false;pl.jumped=false;pl.airSpin=false;SFX.rope();break}}
  if(!pl.ground&&!pl.ledge&&!pl.stomp&&pl.v.y<0&&pl.relT<=0)for(const s of LV.solids){if(!act(s)||s.crate||s.sink)continue;const d=s.top-p.y;if(d<.9||d>1.45)continue;
    if(inside(s,p.x,p.z,0)||!inside(s,p.x,p.z,.55))continue;let nx,nz;if(s.k==='c'){nx=s.x-p.x;nz=s.z-p.z}else{const ex=Math.abs(p.x-s.x)-s.w/2,ez=Math.abs(p.z-s.z)-s.d/2;if(ex>ez){nx=s.x-p.x>0?1:-1;nz=0}else{nx=0;nz=s.z-p.z>0?1:-1}}
    const fa=Math.atan2(nx,nz);if(inp.mag>.3&&Math.cos(Math.atan2(inp.mx,inp.mz)-fa)<0)continue;pl.ledge=s;s.st=s.st||0;pl.face=fa;s.face=fa;pl.ledge.face=fa;pl.jumped=false;pl.airSpin=false;SFX.rope();break}
  if(p.y<LV.seaY-1.4)fallOut()}
function onLand(fv){pl.jumped=false;pl.airSpin=false;if(fv<-10)pl.sq=.15;if(pl.stomp){pl.stomp=false;stompImpact()}else if(fv<-6){SFX.land();burst(pl.p.clone().add(new V3(0,.1,0)),0xffffff,4,1.5,1,.7)}}
function stompImpact(){SFX.stomp();shake(.25);const p=pl.p;burst(p.clone().add(new V3(0,.2,0)),0xffffff,12,5,1.5,.9);
  for(const s of LV.switches)if(!s.on&&hd(s.pos,p)<1.3&&Math.abs(s.pos.y-p.y)<.7)pressSwitch(s);
  for(const s of LV.crates)if(!s.off&&Math.hypot(s.x-p.x,s.z-p.z)<1.5&&Math.abs(s.y-.5-p.y)<.7)breakCrate(s);
  for(const e of LV.enemies)if(e.alive&&hd(e.pos,p)<1.7&&Math.abs(e.pos.y-p.y)<.9&&ET[e.type].stomp(e,true)==='kill')kill(e);
  const B=LV.boss;if(B&&B.vuln&&hd(B.pos,p)<B.r+1.3&&Math.abs(B.pos.y-p.y)<B.h)bossHit()}
function spinHits(){const p=pl.p,c=new V3(p.x,p.y+.6,p.z);
  for(const e of LV.enemies){if(!e.alive)continue;const dy=e.pos.y+e.h/2-(p.y+.6);if(hd(e.pos,p)<C.spinR+e.r*.5&&Math.abs(dy)<1.4)ET[e.type].spin(e)}
  for(const s of LV.crates)if(!s.off&&Math.hypot(p.x-s.x,p.z-s.z)<1.7&&Math.abs(s.y-(p.y+.5))<1.2)breakCrate(s);
  for(const cg of LV.cages)if(!cg.broken&&hd(cg.g.position,p)<2.1&&Math.abs(cg.g.position.y-p.y)<1.6){if(cg.locked&&!LV.hasKey){if(!cg.hinted){cg.hinted=true;toast('Jaula de oro: busca la llave escondida en el nivel')}}else rescue(cg)}
  for(const s of LV.shots)if(s.kind==='coco'&&!s.ref&&s.owner&&s.m.position.distanceTo(c)<1.8)reflect(s);
  const B=LV.boss;if(B&&B.vuln&&hd(B.pos,p)<B.r+1.7&&Math.abs(B.pos.y+B.h/2-c.y)<B.h)bossHit()}
function enemyContacts(){const p=pl.p;for(const e of LV.enemies){if(!e.alive)continue;const d=hd(e.pos,p);if(d>e.r+.38||p.y>e.pos.y+e.h||p.y+1.3<e.pos.y)continue;
  if(pl.v.y<0&&p.y>e.pos.y+e.h*.5){const r=ET[e.type].stomp(e,pl.stomp);if(r==='kill'){kill(e);pl.v.y=pl.stomp?6:10;pl.stomp=false;pl.jumped=false;pl.airSpin=false;continue}if(r==='bounce'){pl.v.y=9;pl.stomp=false;SFX.boing();continue}}
  if(ET[e.type].harm(e))hurt(e.pos)}}
function breakCrate(s){if(s.off)return;s.off=true;s.mesh.visible=false;SFX.crate();burst(new V3(s.x,s.y,s.z),0xc58b4e,12,4);
  if(s.crate==='heart')LV.L.heart(s.x,s.y+.3,s.z);else for(let i=0;i<3;i++){const a=i/3*TAU+rnd();addGem(s.x,s.y+.3,s.z,{count:false,fly:new V3(Math.cos(a)*2,6,Math.sin(a)*2)})}}
function rescue(c){c.broken=true;c.cage.visible=false;if(c.lock)c.lock.visible=false;burst(c.g.position.clone().add(new V3(0,.8,0)),0x9a6b3c,14,5);const a=save.pompis[LV.id]||(save.pompis[LV.id]=[false,false,false,false,false,false]);a[c.i]=true;store();
  LV.pompNew++;SFX.free();pl.cele=.9;const n=pompCount(LV.id);toast(n<6?`¡Pompi rescatado! ${n} de 6`:'¡Los 6 Pompis de este nivel están a salvo!');hud()}
function pressSwitch(s){s.on=true;s.btn.position.y=.12;SFX.switch();activateTag(s.tag);toast('¡Clic! Ha aparecido un camino')}
function activateTag(t){if(LV.tags[t])return;LV.tags[t]=true;for(const s of LV.solids)if(s.tag===t){s.root.visible=true;LV.anims.push({o:s.root,t:0});(s.cm||[]).forEach(m=>LV.colliders.push(m))}}
function spill(){const n=Math.min(LV.carry,12);for(let i=0;i<n;i++){const a=i/n*TAU+rnd()*.4,sp=3+rnd()*2.5;addGem(pl.p.x,pl.p.y+1,pl.p.z,{bonus:true,life:5,wait:.7,fly:new V3(Math.cos(a)*sp,7+rnd()*3,Math.sin(a)*sp)})}LV.carry=0}
function hurt(src){if(pl.inv>0||mode!=='play')return;pl.inv=C.inv;SFX.hurt();shake(.35);burst(pl.p.clone().add(new V3(0,1,0)),0xff5470,8);let dead=false;if(!save.opt.help&&!LV.hub){if(LV.carry>0){spill();toast('¡Se te cayeron las gemas! Recógelas rápido')}else dead=true}
  if(src){const d=new V3(pl.p.x-src.x,0,pl.p.z-src.z);if(d.lengthSq()<1e-4)d.set(0,0,1);d.normalize();pl.v.set(d.x*8,7,d.z*8);pl.lock=.25;pl.ground=null;pl.stomp=false;pl.hang=null;pl.ledge=null}
  hud();if(dead)loseLife()}
function fallOut(){SFX.splash();burst(pl.p.clone().setY(LV.seaY+.2),LV.th.sea==='lava'?0xff7a1a:0xffffff,14,3,4);
  if(!LV.hub&&!save.opt.help){if(LV.carry>0){LV.carry=0;hud()}else{loseLife();return}}hud();
  respawnAt(pl.safe);pl.inv=C.inv;if(!LV.hub)toast(LV.th.sea==='lava'?'¡Uy, quema! Vuelves a tierra firme':LV.th.sea==='cloud'?'¡Casi te pierdes entre las nubes!':'¡Al agua! Vuelves a tierra firme')}
function loseLife(){save.lives--;store();if(save.lives<=0){hud();gameOver();return}SFX.lose();toast('¡Pierdes una vida! Vuelves a la última campana');respawnAt(LV.respawn);pl.inv=2;hud()}
function respawnAt(v){pl.ledge=null;pl.climb=null;pl.p.copy(v);pl.v.set(0,0,0);pl.ground=null;pl.stomp=false;pl.hang=null;pl.spin=0;pl.lock=0;camS.fy=camS.fyT=v.y}
function shake(a){if(!save.opt.soft)camS.shake=Math.max(camS.shake,a)}

/* ---------- actualización por paso fijo ---------- */
function fixed(dt){LV.t+=dt;if(!LV.hub)LV.time+=dt;
  updMovers(dt);stepPlayer(dt);if(mode!=='play')return;if(pl.spin>0)spinHits();
  const p=pl.p;
  for(const e of LV.enemies){if(e.alive)ET[e.type].upd(e,dt);else if(e.die>0){e.die-=dt;const k=Math.max(0,e.die/.35);e.g.scale.set(1+(1-k)*.8,Math.max(.05,k),1+(1-k)*.8);if(e.die<=0)e.g.visible=false}}
  for(const l of LV.logs){l.t+=dt;if(l.t<0){l.g.visible=false;continue}l.g.visible=true;const s=l.t*l.speed;if(s>l.len){l.t=-.8;continue}l.pos.copy(l.A).addScaledVector(l.dir,s);l.g.position.set(l.pos.x,l.pos.y+.5,l.pos.z);l.g.scale.setScalar(Math.min(1,l.t/.3+.01));l.m.rotation.x=s/.5;
    const rx=p.x-l.pos.x,rz=p.z-l.pos.z,al=rx*l.dir.x+rz*l.dir.z,pe=-rx*l.dir.z+rz*l.dir.x;if(Math.abs(al)<.75&&Math.abs(pe)<l.L/2+.2&&p.y<l.pos.y+.95&&p.y+1.3>l.pos.y)hurt(l.pos)}
  for(const g of LV.geysers){const u=(LV.t+g.ph)%3.6,er=u>=3;if(u>2.2&&u<3&&rnd()<.15)burst(g.pos.clone().add(new V3(0,.2,0)),0xfff2d8,1,1,2,.7);g.col.visible=er;
    if(er){const h=4+Math.sin((u-3)/.6*PI)*2;g.col.scale.set(1,h,1);g.col.position.y=h/2;if(hd(g.pos,p)<.95&&p.y>=g.pos.y-.3&&p.y<g.pos.y+3&&pl.v.y<g.power*.6){pl.v.y=g.power;pl.ground=null;pl.jumped=false;pl.airSpin=false;pl.stomp=false;pl.hang=null;SFX.geyser()}}}
  const c=new V3(p.x,p.y+.7,p.z);
  for(let i=LV.shots.length-1;i>=0;i--){const s=LV.shots[i];s.t+=dt;const u=Math.min(1,s.t/s.T);s.m.position.lerpVectors(s.a,s.b,u);s.m.position.y+=4*s.h*u*(1-u);s.m.rotation.x+=dt*8;let gone=false;
    if(!s.ref&&s.m.position.distanceTo(c)<.8){hurt(s.m.position);gone=true}
    else if(u>=1){if(s.ref&&s.owner&&s.owner.alive){kill(s.owner);toast('¡Coco devuelto!')}else if(s.kind==='fire'){const gy=groundAt(s.b.x,s.b.z,s.b.y+.5);if(gy!==null)addFire(s.b.x,gy,s.b.z,1.8)}burst(s.m.position,s.kind==='coco'?0x6a4426:0xff6a1a,8,3);gone=true}
    if(gone){W.remove(s.m);LV.shots.splice(i,1)}}
  for(let i=LV.fires.length-1;i>=0;i--){const f=LV.fires[i];f.life-=dt;f.m.scale.set(Math.min(1,f.life),.7+Math.sin(LV.t*20+i)*.3,Math.min(1,f.life));if(f.life<=0){W.remove(f.m);LV.fires.splice(i,1);continue}if(pl.ground&&Math.hypot(p.x-f.x,p.z-f.z)<.6&&Math.abs(p.y-f.y)<.5)hurt(new V3(f.x,f.y,f.z))}
  for(let i=LV.eggs.length-1;i>=0;i--){const e=LV.eggs[i];e.t+=dt;const u=Math.min(1,e.t/.9);e.m.position.y=lerp(9,.3,u*u);e.mark.material.opacity=.3+u*.5;
    if(u>=1){burst(e.m.position.clone(),0xfff2a0,14,5);SFX.thud();if(hd(e.m.position,p)<1.6&&p.y<1.5)hurt(e.m.position);W.remove(e.m);W.remove(e.mark);LV.eggs.splice(i,1)}}
  for(const g of LV.gems){if(g.taken)continue;if(g.fly){g.fly.y-=20*dt;g.m.position.addScaledVector(g.fly,dt);const gy=groundAt(g.m.position.x,g.m.position.z,g.m.position.y);const fl=gy!==null?gy:LV.seaY;if(g.fly.y<0&&g.m.position.y<fl+.6){g.m.position.y=fl+.6;g.y=fl+.6;g.fly=null}}
    if(g.bonus){g.wait-=dt;g.life-=dt;g.m.visible=g.life>1.2||Math.sin(g.life*25)>0;if(g.life<=0){g.taken=true;g.m.visible=false}}}
  for(const m of LV.shrooms){m.sq=Math.max(0,m.sq-dt*3);if(pl.v.y<=0&&hd(m.pos,p)<.95&&p.y<=m.top+.15&&p.y>=m.top-.6){p.y=m.top;pl.v.y=pl.stomp?m.pw*1.3:m.pw;pl.stomp=false;pl.ground=null;pl.jumped=false;pl.airSpin=false;pl.hang=null;m.sq=1;SFX.boing();burst(new V3(m.pos.x,m.top,m.pos.z),0xff9ec7,8,3)}m.cap.scale.set(1+m.sq*.25,1-m.sq*.4,1+m.sq*.25)}
  enemyContacts();bossUpdate(dt);if(mode!=='play')return;
  // recoger y activar
  for(const g of LV.gems){if(g.taken||g.wait>0||g.m.position.distanceTo(c)>1.1)continue;g.taken=true;g.m.visible=false;if(!LV.hub)LV.carry++;if(!g.bonus&&!LV.hub)LV.gemsGot++;if(!g.bonus)save.bank++;SFX.gem();burst(g.m.position,g.m.material.color.getHex(),5,2);
    if(!g.bonus&&save.bank%100===0){save.lives++;SFX.life();toast('¡100 gemas: vida extra!');store()}hud()}
  for(const n of LV.notes){if(n.taken||n.g.position.distanceTo(c)>1.1)continue;n.taken=true;n.g.visible=false;SFX.note(LV.notesGot);LV.notesGot++;burst(n.g.position,0xffd23d,10,3);
    if(LV.notesGot>=5){activateTag('garden');setTimeout(SFX.melody,350);toast('¡Melodía completa! Se ha abierto el jardín secreto')}else toast(`Nota musical ${LV.notesGot} de 5`);hud()}
  for(const k of LV.keys){if(k.taken||k.g.position.distanceTo(c)>1.2)continue;k.taken=true;k.g.visible=false;LV.hasKey=true;SFX.life();burst(k.g.position,0xffd23d,16,4);toast('¡Llave de oro! Ya puedes abrir la jaula dorada');hud()}
  for(const h of LV.hearts){if(h.taken||h.g.position.distanceTo(c)>1.1)continue;h.taken=true;h.g.visible=false;save.lives++;store();SFX.life();toast('¡Corazón: vida extra!');hud()}
  for(const b of LV.bells){if(b.rung||hd(b.pos,p)>1.5||Math.abs(b.pos.y-p.y)>2)continue;b.rung=true;b.sw=1.5;LV.respawn.set(b.pos.x+.8,b.pos.y,b.pos.z);SFX.bell();toast('¡Campana! Si pierdes una vida, vuelves aquí')}
  for(const s of LV.switches)if(!s.on&&!s.hinted&&pl.ground&&hd(s.pos,p)<1.1){s.hinted=true;toast(coarse?'Pulsa Culetazo en el aire encima del interruptor':'Salta y pulsa C encima del interruptor')}
  for(const h of LV.hints)if(!h.shown&&Math.hypot(p.x-h.x,p.z-h.z)<h.r){h.shown=true;toast(h.t,4200)}
  for(const pt of LV.portals){const inn=hd(pt.pos,p)<1.8;if(inn&&!pt.inside){if(pt.open)openPanel(pt.i);else toast(`Necesitas ${WORLDS[pt.i].need} Pompis para abrir este mundo (tienes ${totalPompis()})`)}pt.inside=inn}
  const G=LV.goal;if(G&&G.on&&hd(G.pos,p)<1.7&&Math.abs(p.y-G.pos.y)<3)finishLevel()}

/* ---------- animación por fotograma ---------- */
function visuals(dt){const t=LV.t,p=pl.p;
  LV.gems.forEach(g=>{if(g.taken)return;g.m.rotation.y=t*2+g.i;if(!g.fly)g.m.position.y=g.y+Math.sin(t*3+g.i)*.12});
  LV.notes.forEach((n,i)=>{if(!n.taken){n.g.rotation.y=t*2.5;n.g.position.y=n.y+Math.sin(t*2.5+i)*.15}});
  LV.keys.forEach(k=>{if(!k.taken){k.g.rotation.y=t*2.5;k.g.position.y=k.y+Math.sin(t*3)*.15}});
  LV.hearts.forEach(h=>{if(!h.taken){h.g.rotation.y=t*2;h.g.position.y=h.y+Math.sin(t*3)*.12}});
  LV.bells.forEach(b=>{if(b.sw>0){b.sw-=dt;b.b.rotation.z=Math.sin(b.sw*14)*b.sw*.4}});
  LV.cages.forEach(c=>{if(!c.broken){c.pom.rotation.y=Math.sin(t*1.5+c.i)*.8;c.pom.position.y=.55+Math.abs(Math.sin(t*4+c.i))*.12}
    else if(!c.done){c.rt+=dt;c.pom.position.y=.55+Math.sin(Math.min(c.rt,1.2)/1.2*PI)*2.4;c.pom.rotation.y+=dt*10;if(c.rt>1)c.pom.scale.setScalar(Math.max(.01,1-(c.rt-1)*3));
      if(c.rt>1.33){c.done=true;c.pom.visible=false;const w=new V3();c.pom.getWorldPosition(w);burst(w,POMC[c.i%5],14,3)}}});
  if(LV.goal&&LV.goal.g.visible){LV.goal.petals.forEach((q,i)=>q.scale.setScalar(1+Math.sin(t*3+i)*.12));LV.goal.disc.material.color.setHSL(.13+Math.sin(t*2)*.03,1,.6);LV.goal.disc.material.opacity=.75+Math.sin(t*4)*.15}
  LV.portals.forEach(pt=>{pt.f.rotation.z=t*.4});
  LV.sea.position.y=LV.seaY+Math.sin(t*.8)*.05;LV.foam.forEach((f,i)=>f.scale.setScalar(1+Math.sin(t*1.5+i)*.03));LV.clouds.forEach(c=>c.g.position.x+=c.s*dt*.5);
  for(let i=LV.anims.length-1;i>=0;i--){const a=LV.anims[i];a.t+=dt;const k=Math.min(1,a.t/.45),e=1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2);a.o.scale.setScalar(Math.max(.01,e));if(k>=1){a.o.scale.setScalar(1);LV.anims.splice(i,1)}}
  updParts(dt);
  // Tiko
  P.position.copy(p);P.rotation.y=pl.face;const spd=Math.hypot(pl.v.x,pl.v.z),run=pl.ground&&spd>1;
  PB.rotation.set(0,pl.spin>0?(1-pl.spin/C.spinT)*TAU*2:0,0);
  pl.idle=(spd<.2&&pl.ground)?pl.idle+dt:0;
  let sx=1,sy=1;if(pl.sq>0){pl.sq-=dt;const k=pl.sq/.15;sx=1+k*.25;sy=1-k*.3}else if(!pl.ground&&!pl.hang&&pl.v.y>2){sy=1.08;sx=.94}
  if(pl.stomp){sy=.85;sx=1.1}PB.scale.set(sx,sy,sx);
  PB.position.y=run?Math.abs(Math.sin(t*14))*.08:0;if(pl.cele>0){pl.cele-=dt;PB.position.y+=Math.abs(Math.sin(pl.cele*8))*.3}
  arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(0,0,0);if(pl.hang)a.rotation.z=s*2.9;else if(pl.ledge){a.rotation.x=-2.7;a.rotation.z=s*.3}else if(pl.cele>0)a.rotation.z=s*2.5;else if(run)a.rotation.x=Math.sin(t*14+i*PI)*.8;else if(!pl.ground)a.rotation.z=s*1.2});
  feet.forEach((f,i)=>{f.position.z=.06+(run?Math.sin(t*14+i*PI)*.2:0);f.position.y=pl.hang?-.1:.08});
  tail.rotation.y=pl.spin>0?0:Math.sin(t*(spd>1?14:3))*.35;head.rotation.y=pl.idle>5?Math.sin(t*1.2)*.6:0;
  pl.blink-=dt;if(pl.blink<-.12)pl.blink=2+rnd()*3;const cl=pl.blink<0;lids.forEach(l=>l.visible=cl);
  P.visible=mode==='play'&&pl.inv>0?Math.floor(t*16)%2===0:true;
  const gb=mode==='load'?null:groundAt(p.x,p.z,p.y);blob.visible=gb!==null;if(gb!==null){blob.position.set(p.x,gb+.03,p.z);blob.scale.setScalar(Math.max(.4,1-(p.y-gb)*.12))}
  if(LV.th.dark)lantern.position.set(p.x,p.y+1.9,p.z);
  sun.position.set(p.x+14,p.y+30,p.z+12);sun.target.position.copy(p)}

/* ---------- cámara ---------- */
const ray=new THREE.Raycaster();
function camUpdate(dt){const p=pl.p;camS.manual+=dt;
  if(Math.abs(inp.camRate)>.05){camS.yaw+=inp.camRate*dt*2.4;camS.manual=0}
  const spd=Math.hypot(pl.v.x,pl.v.z),B=LV.boss;
  if(camS.center>0){camS.center-=dt;camS.yaw+=angD(camS.yaw,pl.face+PI)*Math.min(1,dt*14)}
  else if(B&&B.st!=='dead'){if(camS.manual>2){const ty=Math.atan2(p.x-B.pos.x,p.z-B.pos.z);camS.yaw+=angD(camS.yaw,ty)*Math.min(1,dt*(save.opt.soft?1.2:2.2))}}
  else if(camS.manual>2&&!pl.hang&&spd>1){camS.run+=dt;if(camS.run>.6){const d=angD(camS.yaw,pl.face+PI);if(Math.abs(d)<2.3){const r=1.57*(save.opt.soft?.6:1)*Math.min(1,spd/C.maxV)*dt;camS.yaw+=clamp(d,-r,r)}}}
  else camS.run=0;
  if(pl.ground||pl.hang)camS.fyT=p.y;else if(p.y<camS.fyT-2)camS.fyT=p.y+2;else if(p.y>camS.fyT+3)camS.fyT=p.y-3;
  camS.fy=lerp(camS.fy,camS.fyT,1-Math.exp(-dt*5));
  const tl=spd>.5?new V3(pl.v.x/C.maxV*1.5,0,pl.v.z/C.maxV*1.5):new V3();camS.la.lerp(tl,1-Math.exp(-dt*3));
  const tg=new V3(p.x+camS.la.x,camS.fy+1.2,p.z+camS.la.z),dir=new V3(Math.sin(camS.yaw)*Math.cos(camS.pit),Math.sin(camS.pit),Math.cos(camS.yaw)*Math.cos(camS.pit));
  ray.set(tg,dir);ray.far=camS.dist;let d=camS.dist;const hits=ray.intersectObjects(LV.colliders,false);if(hits.length)d=Math.max(3,hits[0].distance-.3);
  const cp=tg.clone().addScaledVector(dir,d);
  if(camSnap){cam.position.copy(cp);camS.look.copy(tg);camSnap=false}else{cam.position.lerp(cp,1-Math.exp(-dt*(d<camS.dist-.5?14:7)));camS.look.lerp(tg,1-Math.exp(-dt*10))}
  if(camS.shake>0){camS.shake=Math.max(0,camS.shake-dt*1.5);cam.position.x+=(rnd()-.5)*camS.shake;cam.position.y+=(rnd()-.5)*camS.shake}
  cam.lookAt(camS.look)}
function menuCam(dt){const a=LV.t*.12;LV.t+=dt;cam.position.set(Math.sin(a)*17,7,Math.cos(a)*17);cam.lookAt(0,1.5,-2)}

/* ---------- interfaz ---------- */
const heartSvg=on=>`<svg viewBox="0 0 24 24" class="${on?'':'off'}"><path d="M12 21C5 15.5 2 12.3 2 8.4 2 5.4 4.4 3 7.3 3c1.9 0 3.6 1 4.7 2.5C13.1 4 14.8 3 16.7 3 19.6 3 22 5.4 22 8.4c0 3.9-3 7.1-10 12.6Z" fill="#ff5470" stroke="#fff" stroke-width="1.5"/></svg>`;
function hud(){if(!LV)return;$('hearts').hidden=LV.hub;$('hearts').innerHTML=`<svg viewBox="0 0 24 24"><path d="M12 2 21 9 12 22 3 9Z" fill="${LV.carry?'#ffd23d':'#ff5470'}" stroke="#fff" stroke-width="1.5"/></svg><span>${LV.carry}</span>`;$('hearts').classList.toggle('danger',!LV.carry&&!LV.hub);$('lives').textContent='×'+save.lives;
  const boss=!!LV.def.boss;$('pGems').hidden=LV.hub||boss;$('pNotes').hidden=LV.hub||boss;$('pPomp').hidden=boss;
  $('gems').textContent=LV.gemsGot;$('gemT').textContent='/'+LV.gemTotal;$('notes').textContent=LV.notesGot;
  if(LV.hub){$('pomp').textContent=totalPompis();$('pompT').textContent='/'+maxPompis()}else{$('pomp').textContent=pompCount(LV.id);$('pompT').textContent='/6'}
  const B=LV.boss;$('bossbar').hidden=!B||B.st==='dead';if(B){$('bossName').textContent=B.name;$('bossPips').innerHTML=[0,1,2].map(i=>`<i class="${i<B.hp?'on':''}"></i>`).join('')}}
const clearToast=()=>{clearTimeout(tt);$('toast').classList.remove('on')};
let tt;function toast(m,ms){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),ms||2400)}
let bt;function banner(a,b){$('bnW').textContent=a;$('bnN').textContent=b;const e=$('banner');e.classList.add('on');clearTimeout(bt);bt=setTimeout(()=>e.classList.remove('on'),2600)}
const show=(id,on)=>$(id).classList.toggle('hide',!on);
const allOv=['load','title','panel','pause','res','over','end'];
function only(id){allOv.forEach(o=>show(o,o===id));$('hud').hidden=id==='title'||id==='load'||id==='end';$('touch').hidden=!!id}
function resetPlayer(v,face){Object.assign(pl,{face,ground:null,coy:0,buf:0,spinReq:0,stompReq:0,spin:0,spinCd:0,slow:0,airSpin:false,stomp:false,jumped:false,inv:0,lock:0,hang:null,ledge:null,climb:null,relT:0,sq:0,cele:0,hearts:save.maxHearts});
  pl.p.copy(v);pl.v.set(0,0,0);pl.safe.copy(v);camS.yaw=face+PI;camS.pit=.38;camS.manual=9;camS.fy=camS.fyT=v.y;camS.la.set(0,0,0);camSnap=true}
function enterHub(wi){initAudio();clearToast();build('hub');let v=v3(LEVELS.hub.start),face=PI;
  if(wi!=null&&LV.portals[wi]){const pt=LV.portals[wi].pos;const d=new V3(-pt.x,0,8-pt.z).normalize();v=pt.clone().addScaledVector(d,3);face=Math.atan2(d.x,d.z);LV.portals[wi].inside=true}
  resetPlayer(v,face);mode='play';only(null);playSong(0,false);hud();banner('Isla central','Bahía Mango')}
function startLevel(id){initAudio();clearToast();build(id);const d=LEVELS[id];resetPlayer(v3(d.start),d.face!=null?d.face:PI);mode='play';only(null);playSong(LV.th.song,!!d.boss);hud();
  const w=WORLDS[d.world];banner(d.boss?(d.world===3?'Batalla final':'Jefe de '+w.name):`${w.name} · ${id}`,d.name);if(LV.boss)setTimeout(()=>{if(LV&&LV.id===id)toast(`¡${LV.boss.name}! Espera a que se quede aturdido y golpéale`,3500)},1400)}
function openPanel(i){mode='panel';const w=WORLDS[i];$('pnTitle').textContent=i<3?`Mundo ${i+1}: ${w.name}`:w.name;
  const lv=normalLevels(i),got=lv.reduce((n,id)=>n+pompCount(id),0);$('pnSub').textContent=lv.length?`Pompis rescatados en este mundo: ${got} de ${lv.length*6}`:'El Barón Grasnido te espera en su fortaleza de nubes.';
  const box=$('pnList');box.textContent='';
  w.levels.forEach(id=>{const d=LEVELS[id],row=document.createElement('div');row.className='lvrow';const tx=document.createElement('div');const h=document.createElement('h3');h.textContent=(d.boss?'Jefe: ':id+' · ')+d.name;const p=document.createElement('p');
    const g=save.gems[id];if(d.boss)p.textContent=save.bosses[id]?'Vencido':levelOpen(id)?'Te da 1 vida extra':'Termina los niveles de este mundo para desafiarlo';
    else p.textContent=save.done[id]?`Pompis ${pompCount(id)}/6 · Gemas ${g?g.best:0}/${g?g.total:'?'} · Notas ${save.notes[id]||0}/5`:`Pompis ${pompCount(id)}/6 · Sin completar`;
    if(!d.boss&&pompCount(id)===6&&g&&g.best>=g.total&&(save.notes[id]||0)>=5){const s=document.createElement('span');s.className='seal';s.textContent='Sello de oro';h.appendChild(s)}
    tx.append(h,p);const b=document.createElement('button');b.className='go sm';b.textContent=levelOpen(id)?'Jugar':'Cerrado';b.disabled=!levelOpen(id);b.onclick=()=>startLevel(id);row.append(tx,b);box.appendChild(row)});
  only('panel');const f=box.querySelector('button:not([disabled])');if(f)f.focus()}
function closePanel(){mode='play';only(null)}
$('pnClose').onclick=closePanel;
function pauseGame(){if(mode!=='play')return;mode='pause';$('paTitle').textContent=LV.hub?'Bahía Mango':LV.def.name;
  $('paRe').hidden=LV.hub;$('paHub').hidden=LV.hub;
  const st=[];if(!LV.hub&&!LV.def.boss){st.push(`Pompis: ${pompCount(LV.id)} de 6`,`Notas: ${LV.notesGot} de 5`,`Gemas: ${LV.gemsGot} de ${LV.gemTotal}`)}else if(LV.hub)st.push(`Pompis en total: ${totalPompis()} de ${maxPompis()}`);st.push(`Vidas: ${save.lives}`);
  $('paStats').textContent=st.join(' · ');syncOpts();drawMap();only('pause');$('paGo').focus()}
function resumeGame(){if(mode!=='pause')return;mode='play';only(null);last=performance.now()}
$('paGo').onclick=resumeGame;$('paRe').onclick=()=>startLevel(LV.id);$('paHub').onclick=()=>enterHub(LV.def.world);
const OPTS=[['opMusic','music','Música'],['opSfx','sfx','Efectos'],['opHelp','help','Modo ayuda'],['opSoft','soft','Cámara suave']];
function syncOpts(){OPTS.forEach(([id,k,t])=>{const b=$(id);b.setAttribute('aria-pressed',save.opt[k]);b.textContent=`${t}: ${save.opt[k]?'sí':'no'}`})}
OPTS.forEach(([id,k])=>$(id).onclick=()=>{save.opt[k]=!save.opt[k];store();vol();syncOpts()});
function drawMap(){const c=$('map'),x=c.getContext('2d'),w=c.width,h=c.height;x.fillStyle='#12304d';x.fillRect(0,0,w,h);
  let a=1e9,b=-1e9,z0=1e9,z1=-1e9;for(const s of LV.solids){const r=s.k==='c'?s.r:Math.max(s.w,s.d)/2;a=Math.min(a,s.x-r);b=Math.max(b,s.x+r);z0=Math.min(z0,s.z-r);z1=Math.max(z1,s.z+r)}
  const sc=Math.min((w-30)/(b-a||1),(h-30)/(z1-z0||1)),ox=(w-(b-a)*sc)/2,oz=(h-(z1-z0)*sc)/2,X=v=>ox+(v-a)*sc,Z=v=>oz+(v-z0)*sc;
  const ss=[...LV.solids].filter(s=>!s.off).sort((u,v)=>u.top-v.top);
  for(const s of ss){const on=act(s),l=clamp(30+s.top*3,30,70);x.fillStyle=on?`hsl(${s.k==='c'?100:30},40%,${l}%)`:'transparent';x.strokeStyle=on?'rgba(0,0,0,.35)':'rgba(255,255,255,.6)';x.setLineDash(on?[]:[4,4]);x.lineWidth=1.5;x.beginPath();
    if(s.k==='c')x.arc(X(s.x),Z(s.z),Math.max(2,s.r*sc),0,TAU);else x.rect(X(s.x-s.w/2),Z(s.z-s.d/2),Math.max(2,s.w*sc),Math.max(2,s.d*sc));x.fill();x.stroke()}x.setLineDash([]);
  const dot=(px,pz,r,f,s)=>{x.beginPath();x.arc(X(px),Z(pz),r,0,TAU);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=2.5;x.stroke()}};
  LV.notes.forEach(n=>{if(!n.taken)dot(n.g.position.x,n.g.position.z,3,'#ffd23d')});
  LV.bells.forEach(bl=>dot(bl.pos.x,bl.pos.z,4,bl.rung?'#ffd23d':'#8a8f9a'));
  LV.cages.forEach(cg=>{const pz=cg.g.position;if(cg.broken)dot(pz.x,pz.z,6,'#3ddc84','#fff');else dot(pz.x,pz.z,6,null,'#ffd84d')});
  if(LV.goal&&LV.goal.on)dot(LV.goal.pos.x,LV.goal.pos.z,7,'#ff6b4a','#fff');
  LV.portals.forEach(pt=>dot(pt.pos.x,pt.pos.z,7,pt.open?'#ffd23d':'#6a7080','#fff'));
  const px=X(pl.p.x),pz=Z(pl.p.z),f=pl.face;x.fillStyle='#fff';x.beginPath();x.moveTo(px+Math.sin(f)*9,pz+Math.cos(f)*9);x.lineTo(px+Math.sin(f+2.5)*6,pz+Math.cos(f+2.5)*6);x.lineTo(px+Math.sin(f-2.5)*6,pz+Math.cos(f-2.5)*6);x.closePath();x.fill()}
function finishLevel(){if(mode!=='play')return;mode='results';SFX.win();const id=LV.id,d=LV.def;save.done[id]=true;
  const g=save.gems[id]||{best:0,total:LV.gemTotal};g.best=Math.max(g.best,LV.gemsGot);g.total=LV.gemTotal;save.gems[id]=g;save.notes[id]=Math.max(save.notes[id]||0,LV.notesGot);
  let extra='';if(d.boss&&!save.bosses[id]){save.bosses[id]=true;save.lives++;extra='¡Ganas 1 vida extra!'}store();
  if(id==='F'){showEnding();return}
  const s=Math.round(LV.time),tm=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  $('reTitle').textContent=d.boss?`¡Has vencido a ${d.name}!`:'¡Nivel completado!';
  const rows=d.boss?[['Tiempo',tm],['Vidas',save.lives]]:[['Pompis',`${pompCount(id)} de 6${LV.pompNew?` (+${LV.pompNew})`:''}`],['Gemas',`${LV.gemsGot} de ${LV.gemTotal}`],['Notas musicales',`${LV.notesGot} de 5`],['Bichos vencidos',LV.kills],['Tiempo',tm]];
  const box=$('reRows');box.textContent='';rows.forEach(([k,v])=>{const r=document.createElement('div');r.className='rrow';const a=document.createElement('span');a.textContent=k;const b=document.createElement('b');b.textContent=v;r.append(a,b);box.appendChild(r)});
  const seal=!d.boss&&pompCount(id)===6&&LV.gemsGot>=LV.gemTotal&&LV.notesGot>=5;
  $('reExtra').textContent=extra||(seal?'¡Nivel al 100 %: sello de oro!':!d.boss&&pompCount(id)<5?'Aún quedan Pompis en este nivel. ¡Vuelve a buscarlos!':'');
  setTimeout(()=>{only('res');$('reHub').focus()},700)}
$('reHub').onclick=()=>enterHub(LV.def.world);$('reAgain').onclick=()=>startLevel(LV.id);
function gameOver(){mode='over';SFX.lose();setTimeout(()=>{only('over');$('ovRetry').focus()},500)}
$('ovRetry').onclick=()=>{save.lives=4;store();startLevel(LV.id)};$('ovHub').onclick=()=>{save.lives=4;store();enterHub(LV.def.world)};
function showEnding(){const t=totalPompis();$('endP').textContent=`Venciste al Barón Grasnido y los Pompis vuelven a casa. Rescataste ${t} de ${maxPompis()} Pompis.${t<maxPompis()?' Aún quedan algunos escondidos por el archipiélago.':' ¡Los encontraste a todos!'}`;setTimeout(()=>{only('end');$('endGo').focus()},900)}
$('endGo').onclick=()=>enterHub(3);
$('bPause').onclick=()=>{if(mode==='play')pauseGame();else if(mode==='pause')resumeGame()};
let confirmNew=false;
function showTitle(){mode='title';const hp=hasProgress();$('bCont').hidden=!hp;$('bNew').textContent=hp?'Nueva partida':'¡A jugar!';$('newWarn').hidden=true;confirmNew=false;
  $('tStats').textContent=hp?`Pompis rescatados: ${totalPompis()} de ${maxPompis()}`:'';only('title');(hp?$('bCont'):$('bNew')).focus()}
$('bCont').onclick=()=>enterHub();
$('bNew').onclick=()=>{if(hasProgress()&&!confirmNew){confirmNew=true;$('newWarn').hidden=false;$('bNew').textContent='Sí, empezar de cero';return}resetSave();enterHub();setTimeout(()=>{if(LV&&LV.hub&&mode==='play')toast('Entra en la flor del Mundo 1 para empezar',3500)},2700)};
if(!canSave)$('saveNote').hidden=false;

/* ---------- bucle ---------- */
let last=performance.now(),acc=0;
function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>.1)dt=.1;if(dt<0)dt=0;
  pollPad();readInput();
  if(mode==='play'&&LV){acc+=dt;let n=0;while(acc>=STEP&&n<14){fixed(STEP);acc-=STEP;n++;if(mode!=='play')break}if(n>=14)acc=0}
  if(LV){visuals(dt);if(mode==='play'||mode==='results'||mode==='over')camUpdate(dt);else if(mode==='title')menuCam(dt)}
  R.render(S,cam)}
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<.8?72:60;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
window.__tiko={start:startLevel,hub:enterHub,hurt:()=>hurt(null),get LV(){return LV},pl,save,get mode(){return mode},fixed};
const go=()=>{buildTiko();build('hub');resetPlayer(v3(LEVELS.hub.start),PI);showTitle();requestAnimationFrame(frame)};
const fr=document.fonts&&document.fonts.ready;Promise.all([fr?Promise.race([fr,new Promise(r=>setTimeout(r,1500))]):0,loadAssets()]).then(go);
})();
