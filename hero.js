// The character: a drawn person with the head of a chess piece (or any other hat), dressed by the user.
// This file holds the choices and the movement; toon.js draws the person from curves, anew in every frame.
const Hero=(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TAU=Math.PI*2;
// ---------- choices: [id, name, colour] ----------
const COL=[['white','White','#f1eee6'],['grey','Grey','#a3a9b8'],['black','Black','#343746'],['red','Red','#dc4a43'],['orange','Orange','#f2953a'],['yellow','Yellow','#f4c542'],['green','Green','#5fae4a'],['teal','Teal','#2f9c96'],['blue','Blue','#3f7fd6'],['violet','Violet','#7a5cd6'],['pink','Pink','#ee7fae'],['brown','Brown','#8a5a38'],['cocoa','Dark brown','#5e3629'],['tan','Tan','#b8935f'],['olive','Olive','#737f45'],['navy','Navy','#2f3b5a'],['steel','Steel','#9fb0c8']];
const OPT={
 h:[['none','No hat'],['helm','Knight'],['viking','Viking'],['pirate','Pirate'],['wizard','Wizard'],['ninja','Ninja'],['cowboy','Cowboy'],['explorer','Explorer'],['army','Soldier'],['gladiator','Gladiator'],['king','King'],['queen','Queen'],['rook','Rook'],['bishop','Bishop'],['knight','Horse'],['pawn','Pawn'],['cap','Cap'],['top','Top hat'],['santa','Santa'],['party','Party']],
 hc:[...COL,['gold','Gold','#f0c04a']],
 r:[['short','Short'],['fringe','Fringe'],['long','Long'],['pony','Ponytail'],['curly','Curly'],['mohawk','Mohawk'],['none','None']],
 rc:[['black','Black','#2a2026'],['brown','Brown','#5b3a22'],['chest','Chestnut','#8a4a26'],['ginger','Ginger','#d2602a'],['blond','Blond','#e6b452'],['plat','Platinum','#efe6d2'],['grey','Grey','#a9a7ae'],['blue','Blue','#4f7fe0'],['pink','Pink','#ee7fae'],['green','Green','#4fa870']],
 m:[['none','None'],['tache','Moustache'],['beard','Beard'],['long','Long beard']],
 s:[['s1','Skin 1','#ffdcbd'],['s2','Skin 2','#f2b98c'],['s3','Skin 3','#d9976a'],['s4','Skin 4','#b5764a'],['s5','Skin 5','#8d5a3a'],['s6','Skin 6','#5f3b2a'],['goblin','Goblin','#5fb573']],
 f:[['focus','Calm'],['smile','Happy'],['grin','Laughing'],['angry','Stern'],['wink','Wink'],['wow','Surprised'],['sleepy','Sleepy'],['patch','Eyepatch'],['glasses','Glasses'],['shades','Shades']],
 u:[['armour','Armour'],['fur','Fur'],['coat','Coat'],['ninja','Ninja'],['vest','Vest'],['uniform','Uniform'],['parka','Winter coat'],['bare','Strap'],['tunic','Tunic'],['suit','Suit'],['bolt','Bolt'],['stripes','Stripes'],['hoodie','Hoodie'],['jacket','Jacket'],['knit','Knitted'],['check','Checked'],['number','Number'],['star','Star'],['heart','Heart'],['vneck','V-neck'],['plain','Plain']],
 uc:COL,t:[...COL,['gold','Gold','#e9b23a']],
 l:[['trousers','Trousers'],['shorts','Shorts'],['kilt','Kilt'],['gown','Long skirt'],['robe','Robe']],lc:COL,q:[...COL,['bare','Barefoot','#f2b98c']],
 x:[['none','None'],['cape','Cape'],['scarf','Scarf'],['pelt','Fur collar'],['pack','Backpack'],['medal','Medal']],
 i:[['none','None'],['sword','Sword'],['arms','Sword, shield'],['axe','Axe'],['staff','Staff'],['torch','Torch'],['pawn','Pawn'],['book','Book'],['cup','Trophy'],['flag','Flag'],['balloon','Balloon']],
 z:[['big','Grown-up'],['wide','Sturdy'],['slim','Slim'],['small','Kid']],
 b:[['stone','Stone','#eef0f4','#a3a9b8','#c9ced9'],['green','Green','#ebecd0','#739552','#f3f1dc'],['wood','Wood','#f0d9b5','#b58863','#8a5a34'],['ice','Ice','#eaf5fc','#8fb7d6','#c9e2f2']]};
const SLEEVE={stripes:.42,number:.42,star:.42,heart:.42,bolt:.42,tunic:.45,fur:0,bare:0},CUFF={knit:1,coat:1,parka:1},SPORT=['hoodie','number','star','heart','bolt','stripes'];
const BASE={v:2,h:'rook',hc:'white',r:'short',rc:'brown',m:'none',s:'s2',f:'smile',u:'bolt',uc:'white',t:'gold',l:'trousers',lc:'blue',q:'black',x:'none',i:'none',z:'big',b:'stone'};
const HATC={rook:'white',pawn:'white',knight:'brown',bishop:'white',queen:'gold',king:'gold',cap:'blue',top:'black',santa:'red',wizard:'violet',party:'pink',none:'white',helm:'steel',viking:'steel',gladiator:'steel',pirate:'navy',cowboy:'brown',explorer:'tan',army:'olive',ninja:'navy'};
const L=(n,o)=>[n,{...BASE,...o,hc:o.hc||HATC[o.h||'rook']}],SETS=[
 L('Knight',{h:'helm',u:'armour',uc:'steel',t:'orange',lc:'grey',q:'steel',i:'arms',f:'focus',z:'wide'}),L('Viking',{h:'viking',r:'long',rc:'ginger',m:'long',s:'s1',f:'angry',u:'fur',uc:'brown',t:'brown',lc:'cocoa',q:'cocoa',x:'pelt',i:'axe',z:'wide'}),L('Pirate',{h:'pirate',r:'long',rc:'ginger',s:'s1',f:'patch',u:'coat',uc:'navy',t:'gold',lc:'cocoa',q:'black',i:'sword'}),
 L('Wizard',{h:'wizard',hc:'violet',r:'long',rc:'plat',m:'long',s:'s1',f:'focus',u:'plain',uc:'violet',t:'gold',l:'robe',lc:'violet',i:'staff'}),L('Ninja',{h:'ninja',s:'s1',f:'focus',u:'ninja',uc:'navy',t:'red',lc:'navy',q:'black',z:'slim'}),L('Cowboy',{h:'cowboy',hc:'cocoa',rc:'grey',m:'beard',f:'focus',u:'vest',uc:'brown',t:'white',lc:'teal',q:'cocoa'}),
 L('Explorer',{h:'explorer',rc:'chest',s:'s1',u:'vest',uc:'brown',t:'white',lc:'tan',q:'cocoa',x:'pack',f:'grin'}),L('Soldier',{h:'army',s:'s1',f:'focus',u:'uniform',uc:'olive',t:'tan',lc:'olive',q:'cocoa'}),L('Gladiator',{h:'gladiator',s:'s3',f:'focus',u:'bare',uc:'cocoa',t:'red',l:'kilt',lc:'brown',q:'steel',i:'arms',z:'wide'}),
 L('Goblin',{h:'none',r:'none',s:'goblin',f:'angry',u:'bare',uc:'brown',t:'brown',l:'shorts',lc:'brown',q:'cocoa',z:'small'}),L('Caveman',{h:'none',r:'curly',rc:'chest',m:'beard',f:'focus',u:'fur',uc:'tan',t:'brown',l:'shorts',lc:'tan',q:'bare'}),L('Agent',{h:'none',s:'s1',f:'focus',u:'suit',uc:'black',t:'navy',lc:'black',z:'slim'}),
 L('King',{h:'king',hc:'gold',rc:'plat',m:'beard',u:'plain',uc:'red',t:'white',l:'robe',lc:'red',x:'cape',f:'focus',q:'brown',z:'wide'}),L('Queen',{h:'queen',hc:'gold',r:'long',rc:'black',s:'s1',u:'vneck',uc:'pink',t:'white',l:'gown',lc:'pink',q:'pink',z:'slim'}),L('Rook',{}),
 L('Bishop',{h:'bishop',hc:'teal',rc:'black',s:'s5',f:'focus',u:'plain',uc:'teal',t:'white',l:'robe',lc:'teal'}),L('Horse',{h:'knight',s:'s3',f:'focus',u:'jacket',uc:'violet',t:'yellow',lc:'black',q:'brown',x:'scarf'}),L('Pawn',{h:'pawn',r:'fringe',rc:'ginger',s:'s1',f:'grin',u:'stripes',uc:'orange',t:'white',l:'shorts',q:'red',z:'small'}),
 L('Champion',{h:'none',r:'pony',rc:'black',s:'s5',u:'number',uc:'blue',t:'white',l:'shorts',lc:'white',q:'white',x:'medal',i:'cup',f:'grin'}),L('Punk',{h:'none',r:'mohawk',rc:'pink',s:'s2',f:'shades',u:'jacket',uc:'black',t:'grey',lc:'navy',q:'red'}),L('Racer',{h:'cap',hc:'blue',r:'pony',rc:'black',s:'s6',u:'hoodie',uc:'white',t:'orange',l:'shorts',lc:'blue',q:'orange',i:'flag'}),
 L('Professor',{h:'top',s:'s3',rc:'black',m:'tache',f:'glasses',u:'suit',uc:'black',t:'red',lc:'black',i:'pawn'}),L('Birthday',{h:'party',r:'curly',rc:'chest',s:'s1',u:'knit',uc:'green',t:'yellow',q:'red',f:'grin',i:'balloon',z:'small'}),L('Santa',{h:'santa',rc:'plat',m:'long',s:'s1',u:'parka',uc:'red',t:'white',lc:'red',q:'black',z:'wide'})];
// an old character (a chess piece with a face) becomes the person with the same piece
const old=o=>{const p=SETS.find(x=>x[1].h===o.k);if(!p)return{...BASE};const r={...p[1]};if(o.f==='tache')r.m='tache';else if(o.f)r.f=o.f;if(['santa','wizard','party','top','cap'].includes(o.h)){r.h=o.h;r.hc={santa:'red',wizard:'violet',party:'pink',top:'black',cap:'blue'}[o.h]}if(o.n==='scarf'||o.n==='medal')r.x=o.n;if(o.b)r.b=o.b;return r};
const clean=o=>{if(!o||typeof o!=='object')return{...BASE};if(o.v!==2)o=old(o);const r={...BASE};for(const g in OPT)if(OPT[g].some(x=>x[0]===o[g]))r[g]=o[g];return r};
const hex=(g,id)=>OPT[g].find(x=>x[0]===id)[2];
// ---------- from the choices to what toon.js draws ----------
const looks=new Map();
function figure(o){const key=JSON.stringify(o);if(looks.has(key))return looks.get(key);const C=hex('uc',o.uc),T=hex('t',o.t),skin=hex('s',o.s),lc=hex('lc',o.lc),robe=o.l==='robe',low=['cocoa','brown'].includes(o.q),sport=SPORT.includes(o.u)&&!low&&!robe;
 const r={hat:o.h==='none'?'':o.h,hatc:hex('hc',o.hc),c:C,t:T,skin,hairStyle:o.r,hair:hex('rc',o.rc),pants:lc,low:lc,legs:o.l,shoe:hex('q',o.q==='bare'?'brown':o.q),sneak:sport,boots:!sport&&!robe&&['armour','fur','coat','ninja','vest','uniform','bare','tunic','parka'].includes(o.u),barefoot:o.q==='bare',face:o.f,top:o.u,sleeve:o.u==='vneck'?o.l==='gown'?1:.42:SLEEVE[o.u]===undefined?1:SLEEVE[o.u],small:o.z==='small',w:{wide:1.16,slim:.91}[o.z]||1};
 if(o.m==='tache')r.tache=1;else if(o.m!=='none')r.beard=o.m;if(o.s==='goblin')r.ears=1;if(CUFF[o.u]||robe)r.cuff=T;
 if(o.u==='armour'){r.mail=1;r.arm=Toon.mix('#a9b9cf','#1a1830',.62);r.glove=C}if(o.u==='ninja')r.glove=hex('q',o.q==='bare'?'black':o.q);if((o.u==='bare'||o.u==='fur')&&o.s!=='goblin')r.brace=o.h==='gladiator'?r.hatc:'#7a4526';if(o.u==='vest'){r.arm=T;if(o.x==='pack')r.sleeve=.5}
 if(o.x==='scarf'){r.worn='scarf';r.scarf=o.t===o.uc?'#dc4a43':T}if(o.x==='pelt'){r.worn='pelt';r.pelt=o.uc==='brown'?'#a98a5b':'#8a5f3c'}if(o.x==='medal')r.worn='medal';if(o.x==='pack')r.pack=1;if(o.x==='cape')r.cape=o.uc==='red'?'#7d1f33':'#c8322f';
 if(o.i==='arms'){r.item='sword';r.shield=o.t==='white'?'#3f7fd6':T}else if(o.i!=='none')r.item=o.i;if(looks.size>90)looks.clear();looks.set(key,r);return r}
// ---------- drawing. u = px for each unit; a person without a hat is about 80 units high ----------
const SIZE=.82;
// a: duck, up, down, wave (0-1), t, breathe, mood, blink; s: sx, sy, rot, flip
function put(c,look,x,y,u,a={},s={}){const o=figure(look);Toon.draw(c,o,x,y,u*SIZE,Toon.pose(o,{...a,flip:s.flip}),s)}
// the same, for one who only stands and breathes: the few pictures it takes are kept. d = device px for each css px
const kept=new Map();function stand(c,look,x,y,u,d,a,flip){const b=Math.round((a.breathe||0)*5),q=u*d,k=[JSON.stringify(look),q.toFixed(3),b,a.blink?1:0,flip?1:0].join();let p=kept.get(k);if(!p){if(kept.size>44)kept.clear();p=document.createElement('canvas');p.width=Math.ceil(116*q);p.height=Math.ceil(150*q);put(p.getContext('2d'),look,58*q,138*q,q,{breathe:b/5,blink:a.blink},{flip});kept.set(k,p)}c.drawImage(p,x-58*u,y-138*u,p.width/d,p.height/d)}
const shadow=(c,x,y,r,k=.3)=>{c.save();c.translate(x,y);c.scale(1,.5);const g=c.createRadialGradient(0,0,r*.3,0,0,r);g.addColorStop(0,'rgba(24,14,40,'+k+')');g.addColorStop(1,'rgba(24,14,40,0)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()};
// the piece of chess board under the feet
function floor(c,id,x,y,u){const b=OPT.b.find(q=>q[0]===id)||OPT.b[0],[,,A,B,E]=b,W=41,H=20.500,T=7,n=3,at=(p,q)=>[(p-q)*W/n,(p+q)*H/n-H],path=(...P)=>{c.beginPath();P.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath()},dark=(h,k)=>Toon.mix(h,'#1c1030',k);c.save();c.translate(x,y);c.scale(u,u);c.lineJoin='round';
 path([-W,0],[0,-H],[W,0],[W,T],[0,H+T],[-W,T]);c.strokeStyle=Toon.INK;c.lineWidth=2.200;c.stroke();c.fillStyle=dark(E,.42);path([-W,0],[0,H],[0,H+T],[-W,T]);c.fill();c.fillStyle=dark(E,.14);path([0,H],[W,0],[W,T],[0,H+T]);c.fill();
 for(let p=0;p<n;p++)for(let q=0;q<n;q++){path(at(p,q),at(p+1,q),at(p+1,q+1),at(p,q+1));c.fillStyle=(p+q)%2?B:A;c.fill()}
 path([-W,0],[0,-H],[W,0],[0,H]);const g=c.createLinearGradient(W*.5,-H,-W*.5,H);g.addColorStop(0,'rgba(255,250,230,.2)');g.addColorStop(.5,'rgba(255,250,230,0)');g.addColorStop(1,'rgba(30,8,50,.24)');c.fillStyle=g;c.fill();c.strokeStyle=Toon.INK;c.lineWidth=.9;c.stroke();c.beginPath();c.moveTo(0,H);c.lineTo(0,H+T);c.stroke();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.8;c.beginPath();c.moveTo(-W+3,.9);c.lineTo(0,H-.8);c.lineTo(W-3,.9);c.stroke();c.restore()}
// how high the figure is with its hat
function tall(l){const d=document.createElement('canvas');d.width=80;d.height=90;const g=d.getContext('2d',{willReadFrequently:true});put(g,l,40,88,.6);const p=g.getImageData(0,0,80,90).data;for(let i=3;i<p.length;i+=4)if(p[i]>60)return(88-Math.floor((i>>2)/80))/.6;return 80}
const star=(c,x,y,r,f)=>{c.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4-Math.PI/2,d=i%2?r*.32:r;c.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}c.closePath();c.fillStyle=f;c.fill()};
// ---------- a jump, as poses that run into each other ----------
const soft=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},spring=t=>1-.13*Math.exp(-8.500*t)*Math.cos(21*t);
const bend=k=>({duck:soft(k)}),air=f=>({duck:1-soft(f/.12),up:soft(f/.16)*(1-soft((f-.36)/.34)),down:soft((f-.36)/.34)}),land=t=>({down:1-soft(t/.07),duck:soft(t/.07)*(1-soft((t-.09)/.26))});
// one hop on the spot. z = height, s = stretch, a = the pose
const LEAP=1.150;function leap(t,h){if(t<.17)return{z:0,s:1-.03*soft(t/.17),a:bend(t/.17)};t-=.17;if(t<.46){const f=t/.46;return{z:4*h*f*(1-f),s:1+.05*Math.abs(1-2*f),a:air(f)}}t-=.46;return{z:0,s:.5+.5*spring(t),a:land(t)}}
// ---------- a live one on a canvas: breathes, blinks, turns when you drag, hops and waves when you tap ----------
let mine={...BASE};const all=[];
function live(cv){const c=cv.getContext('2d');let W=0,H=0,D=1,U=2,cx=0,cy=0,t=0,blink=2.4,raf=0,last=0,drag=null,sp=[],turn=0,hop=0,wave=0,rest=0,room=20;
 function size(){const b=cv.parentElement.getBoundingClientRect();D=Math.min(3,devicePixelRatio||1);if(!b.width)return;W=b.width;H=b.height;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.width=W+'px';cv.style.height=H+'px';c.setTransform(D,0,0,D,0,0);const h2=cv.parentElement.querySelector('.tx:not([hidden]) h2'),hb=h2?h2.getBoundingClientRect().bottom-b.top-2:24;U=Math.min(2.5,Math.max(1.1,(H-hb)/(31+tall(mine))));cx=W/2;cy=H-31*U;room=Math.max(5*U,Math.min(17*U,cy-tall(mine)*U*1.060-3))}
 function draw(){if(!W)return;c.clearRect(0,0,W,H);const J=hop>0?leap(hop,room):null,up=J?J.z:0,m=Math.cos(turn),busy=J&&hop<.75;let sy=J?J.s:1;const a={t,breathe:calm||busy?0:Math.sin(t*2.100),...(J?J.a:{})};
  if(wave>0){a.wave=soft((1.900-wave)/.18)*soft(wave/.22);if(!busy)a.mood='joy'}else if(blink<.13)a.blink=1;if(busy)a.wave=0;
  // a soft light behind the figure, so that its dark outline shows on the black page
  const gl=c.createRadialGradient(cx,cy-42*U,6*U,cx,cy-42*U,64*U);gl.addColorStop(0,'rgba(158,168,200,.44)');gl.addColorStop(.5,'rgba(126,136,172,.2)');gl.addColorStop(1,'rgba(110,120,150,0)');c.fillStyle=gl;c.fillRect(0,0,W,H);
  floor(c,mine.b,cx,cy,U);shadow(c,cx+1.500*U,cy,(24-up/U*.45)*U,.42-up/U*.010);
  put(c,mine,cx,cy-up,U,a,{sx:(2-sy)*Math.max(.06,Math.abs(m)),sy,flip:m<0});for(const p of sp)star(c,p.x,p.y,p.r*Math.sin(Math.min(1,p.l/p.m)*Math.PI),p.c)}
 const spark=n=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,m=.8+Math.random()*.7;sp.push({x:cx+Math.cos(a)*(20+Math.random()*12)*U,y:cy-38*U+Math.sin(a)*36*U,r:3+Math.random()*3.500,c:Math.random()<.6?'#f3d27a':'#ffffff',l:m,m})}};
 function tick(d){t+=d;blink-=d;if(blink<0)blink=2.2+Math.random()*3;if(hop>0){hop+=d;if(hop>LEAP)hop=0}if(!(hop>0&&hop<.7))wave=Math.max(0,wave-d);if(!drag){rest+=d;if(rest>.5&&turn){turn=((turn+Math.PI)%TAU+TAU)%TAU-Math.PI;turn=Math.abs(turn)<d*9?0:turn-Math.sign(turn)*d*9}}for(const p of sp){p.l-=d;p.y-=d*10}sp=sp.filter(p=>p.l>0)}
 function loop(n){raf=0;if(document.hidden||!cv.offsetParent)return;const d=(n-last)/1000,act=hop>0||wave>0||drag||sp.length||turn;if(act||d>.028){tick(Math.min(.05,d));last=n;draw()}if(!calm||hop>0||wave>0||drag||sp.length||turn)raf=requestAnimationFrame(loop)}
 function run(){if(!W)size();if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
 const jump=()=>{if(hop>0)return;hop=.001;wave=1.900;turn=0;spark(9);run()};
 cv.onpointerdown=e=>{drag={l:e.clientX,m:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}run()};
 cv.onpointermove=e=>{if(!drag)return;const x=e.clientX-drag.l;drag.l=e.clientX;drag.m+=Math.abs(x);turn+=x/38};
 cv.onpointerup=()=>{if(!drag)return;const m=drag.m;drag=null;rest=0;if(m<6)jump();run()};cv.onpointercancel=()=>{drag=null;rest=0;run()};
 new ResizeObserver(()=>{W=0;size();draw();run()}).observe(cv.parentElement);document.addEventListener('visibilitychange',run);size();draw();run();all.push(()=>{W=0;size();draw();run()});
 return{run,jump,draw,step:d=>{tick(d);draw()},state:()=>({turn,hop,wave,u:U})}}
return{spring,soft,bend,air,land,OPT,BASE,HATC,SETS,clean,figure,put,stand,floor,shadow,star,live,tall,set:o=>{const n=clean(o);if(JSON.stringify(n)===JSON.stringify(mine))return;mine=n;all.forEach(f=>f())},get:()=>({...mine})}})();
