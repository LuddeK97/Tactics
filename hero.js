// The character: a drawn person with the head of a chess piece (or any other hat), dressed by the user.
// ink.js draws one still picture; a worker does that, so the page never waits. This file keeps the pictures and plays them.
const Hero=(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TAU=Math.PI*2;
// ---------- choices: [id, name, colour] ----------
const COL=[['white','White','#f1eee6'],['grey','Grey','#a3a9b8'],['black','Black','#343746'],['red','Red','#dc4a43'],['orange','Orange','#f2953a'],['yellow','Yellow','#f4c542'],['green','Green','#5fae4a'],['teal','Teal','#2f9c96'],['blue','Blue','#3f7fd6'],['violet','Violet','#7a5cd6'],['pink','Pink','#ee7fae'],['brown','Brown','#8a5a38'],['tan','Tan','#b8935f'],['olive','Olive','#737f45'],['navy','Navy','#2f3b5a'],['steel','Steel','#9fb0c8']];
const OPT={
 h:[['none','No hat'],['helm','Knight'],['viking','Viking'],['pirate','Pirate'],['wizard','Wizard'],['ninja','Ninja'],['cowboy','Cowboy'],['explorer','Explorer'],['army','Soldier'],['gladiator','Gladiator'],['king','King'],['queen','Queen'],['rook','Rook'],['bishop','Bishop'],['knight','Horse'],['pawn','Pawn'],['cap','Cap'],['top','Top hat'],['santa','Santa'],['party','Party']],
 hc:[...COL,['gold','Gold','#f0c04a']],
 r:[['short','Short'],['fringe','Fringe'],['long','Long'],['pony','Ponytail'],['curly','Curly'],['mohawk','Mohawk'],['none','None']],
 rc:[['black','Black','#2a2026'],['brown','Brown','#5b3a22'],['chest','Chestnut','#8a4a26'],['ginger','Ginger','#d2602a'],['blond','Blond','#e6b452'],['plat','Platinum','#efe6d2'],['grey','Grey','#a9a7ae'],['blue','Blue','#4f7fe0'],['pink','Pink','#ee7fae'],['green','Green','#4fa870']],
 m:[['none','None'],['tache','Moustache'],['beard','Beard'],['long','Long beard']],
 s:[['s1','Skin 1','#ffdcbd'],['s2','Skin 2','#f2b98c'],['s3','Skin 3','#d9976a'],['s4','Skin 4','#b5764a'],['s5','Skin 5','#8d5a3a'],['s6','Skin 6','#5f3b2a'],['goblin','Goblin','#5fb573']],
 f:[['focus','Calm'],['smile','Happy'],['grin','Laughing'],['angry','Stern'],['wink','Wink'],['wow','Surprised'],['sleepy','Sleepy'],['patch','Eyepatch'],['glasses','Glasses'],['shades','Shades']],
 u:[['armour','Armour'],['fur','Fur'],['coat','Coat'],['ninja','Ninja'],['vest','Vest'],['uniform','Uniform'],['bare','Strap'],['tunic','Tunic'],['suit','Suit'],['bolt','Bolt'],['stripes','Stripes'],['hoodie','Hoodie'],['jacket','Jacket'],['knit','Knitted'],['check','Checked'],['number','Number'],['star','Star'],['heart','Heart'],['vneck','V-neck'],['plain','Plain']],
 uc:COL,t:[...COL,['gold','Gold','#e9b23a']],
 l:[['trousers','Trousers'],['shorts','Shorts'],['kilt','Kilt'],['gown','Long skirt'],['robe','Robe']],lc:COL,q:[...COL,['bare','Barefoot','#f2b98c']],
 x:[['none','None'],['cape','Cape'],['scarf','Scarf'],['pelt','Fur collar'],['pack','Backpack'],['medal','Medal']],
 i:[['none','None'],['sword','Sword'],['arms','Sword, shield'],['axe','Axe'],['staff','Staff'],['torch','Torch'],['pawn','Pawn'],['book','Book'],['cup','Trophy'],['flag','Flag'],['balloon','Balloon']],
 z:[['big','Grown-up'],['small','Kid']],
 b:[['stone','Stone','#eef0f4','#a3a9b8','#c9ced9'],['green','Green','#ebecd0','#739552','#f3f1dc'],['wood','Wood','#f0d9b5','#b58863','#8a5a34'],['ice','Ice','#eaf5fc','#8fb7d6','#c9e2f2']]};
const SLEEVE={stripes:.5,number:.5,star:.5,vneck:.5,tunic:.5,fur:0,bare:0},CUFF={bolt:1,knit:1,coat:1};
const BASE={v:2,h:'rook',hc:'white',r:'short',rc:'brown',m:'none',s:'s2',f:'smile',u:'bolt',uc:'white',t:'gold',l:'trousers',lc:'blue',q:'black',x:'none',i:'none',z:'big',b:'stone'};
const HATC={rook:'white',pawn:'white',knight:'brown',bishop:'white',queen:'gold',king:'gold',cap:'blue',top:'black',santa:'red',wizard:'violet',party:'pink',none:'white',helm:'steel',viking:'steel',gladiator:'steel',pirate:'navy',cowboy:'brown',explorer:'tan',army:'olive',ninja:'navy'};
const L=(n,o)=>[n,{...BASE,...o,hc:o.hc||HATC[o.h||'rook']}],SETS=[
 L('Knight',{h:'helm',u:'armour',uc:'steel',t:'orange',lc:'grey',q:'steel',i:'arms',f:'focus'}),L('Viking',{h:'viking',r:'long',rc:'ginger',m:'long',s:'s1',f:'angry',u:'fur',uc:'brown',t:'brown',lc:'brown',q:'brown',x:'pelt',i:'axe'}),L('Pirate',{h:'pirate',r:'long',rc:'ginger',s:'s1',f:'patch',u:'coat',uc:'navy',t:'gold',lc:'brown',q:'black',i:'sword'}),
 L('Wizard',{h:'wizard',hc:'violet',r:'long',rc:'plat',m:'long',s:'s1',f:'focus',u:'plain',uc:'violet',t:'gold',l:'robe',lc:'violet',i:'staff'}),L('Ninja',{h:'ninja',s:'s1',f:'focus',u:'ninja',uc:'navy',t:'red',lc:'navy',q:'black'}),L('Cowboy',{h:'cowboy',rc:'grey',m:'beard',f:'focus',u:'vest',uc:'brown',t:'white',lc:'teal',q:'brown'}),
 L('Explorer',{h:'explorer',rc:'chest',s:'s1',u:'vest',uc:'brown',t:'white',lc:'tan',q:'brown',x:'pack'}),L('Soldier',{h:'army',s:'s1',f:'focus',u:'uniform',uc:'olive',t:'tan',lc:'olive',q:'brown'}),L('Gladiator',{h:'gladiator',s:'s3',f:'focus',u:'bare',uc:'brown',t:'red',l:'kilt',lc:'brown',q:'steel',i:'arms'}),
 L('Goblin',{h:'none',r:'none',s:'goblin',f:'angry',u:'bare',uc:'brown',t:'brown',l:'shorts',lc:'brown',q:'brown'}),L('Caveman',{h:'none',r:'curly',rc:'chest',m:'beard',f:'focus',u:'fur',uc:'tan',t:'brown',l:'shorts',lc:'tan',q:'bare'}),L('Agent',{h:'none',s:'s1',f:'focus',u:'suit',uc:'black',t:'navy',lc:'black'}),
 L('King',{h:'king',hc:'gold',rc:'plat',m:'beard',u:'plain',uc:'red',t:'white',l:'robe',lc:'red',x:'cape',f:'focus',q:'brown'}),L('Queen',{h:'queen',hc:'gold',r:'long',rc:'black',s:'s1',u:'vneck',uc:'pink',t:'white',l:'gown',lc:'pink',q:'pink'}),L('Rook',{}),
 L('Bishop',{h:'bishop',hc:'teal',rc:'black',s:'s5',f:'focus',u:'plain',uc:'teal',t:'white',l:'robe',lc:'teal'}),L('Horse',{h:'knight',s:'s3',f:'focus',u:'jacket',uc:'violet',t:'yellow',lc:'black',q:'brown',x:'scarf'}),L('Pawn',{h:'pawn',r:'fringe',rc:'ginger',s:'s1',f:'grin',u:'stripes',uc:'orange',t:'white',l:'shorts',q:'red',z:'small'}),
 L('Champion',{h:'none',r:'pony',rc:'black',s:'s5',u:'number',uc:'blue',t:'white',l:'shorts',lc:'white',q:'white',x:'medal',i:'cup',f:'grin'}),L('Punk',{h:'none',r:'mohawk',rc:'pink',s:'s2',f:'shades',u:'jacket',uc:'black',t:'grey',lc:'navy',q:'red'}),L('Racer',{h:'cap',hc:'blue',r:'pony',rc:'black',s:'s6',u:'hoodie',uc:'white',t:'orange',l:'shorts',lc:'blue',q:'orange',i:'flag'}),
 L('Professor',{h:'top',s:'s3',rc:'black',m:'tache',f:'glasses',u:'suit',uc:'black',t:'red',lc:'black',i:'pawn'}),L('Birthday',{h:'party',r:'curly',rc:'chest',s:'s1',u:'knit',uc:'green',t:'yellow',q:'red',f:'grin',i:'balloon'}),L('Santa',{h:'santa',rc:'plat',m:'long',s:'s1',u:'plain',uc:'red',t:'white',lc:'red',q:'black'})];
// an old character (a chess piece with a face) becomes the person with the same piece
const old=o=>{const p=SETS.find(x=>x[1].h===o.k);if(!p)return{...BASE};const r={...p[1]};if(o.f==='tache')r.m='tache';else if(o.f)r.f=o.f;if(['santa','wizard','party','top','cap'].includes(o.h)){r.h=o.h;r.hc={santa:'red',wizard:'violet',party:'pink',top:'black',cap:'blue'}[o.h]}if(o.n==='scarf'||o.n==='medal')r.x=o.n;if(o.b)r.b=o.b;return r};
const clean=o=>{if(!o||typeof o!=='object')return{...BASE};if(o.v!==2)o=old(o);const r={...BASE};for(const g in OPT)if(OPT[g].some(x=>x[0]===o[g]))r[g]=o[g];return r};
const hex=(g,id)=>OPT[g].find(x=>x[0]===id)[2];
// ---------- from the choices to what ink.js draws ----------
function figure(o){const C=hex('uc',o.uc),T=hex('t',o.t),robe=o.l==='robe'||o.l==='gown',skin=hex('s',o.s),lc=hex('lc',o.lc),r={hat:o.h,hatc:hex('hc',o.hc),c:C,t:T,skin,hair:o.h==='knight'?'none':o.r,hairc:hex('rc',o.rc),pants:lc,shoe:o.q==='bare'?skin:hex('q',o.q),shorts:o.l==='shorts'?1:0,face:o.f,top:o.u,sleeve:SLEEVE[o.u]===undefined?1:SLEEVE[o.u],cuff:CUFF[o.u]||o.l==='robe'?1:0,small:o.z==='small'?1:0,body:robe?o.l:'tunic',low:lc};
 if(o.q==='bare')r.barefoot=1;if(o.l==='kilt')r.kilt=lc;if(o.s==='goblin')r.ears=1;if(o.u==='bolt')r.belt=1;if(o.u==='ninja')r.glove=hex('q',o.q==='bare'?'black':o.q);if(o.u==='bare'||o.u==='fur')r.brace=o.h==='gladiator'?r.hatc:o.s==='goblin'?0:'#7a4526';if(o.u==='vest'&&o.x==='pack')r.sleeve=.5;if(o.h==='rook')r.band=hex('t','gold');
 if(o.m==='beard')r.beard=1;if(o.m==='long')r.beard='long';if(o.m==='tache')r.tache=1;if(o.x==='scarf'){r.collar='scarf';r.scarf=o.t===o.uc?'#dc4a43':T}if(o.x==='pelt'){r.collar='pelt';r.pelt=o.uc==='brown'?'#a98a5b':'#8a5f3c'}if(o.x==='pack')r.pack='#7a4526';if(o.x==='cape'){r.cape=o.uc==='red'?'#a52a35':'#c8322f';r.collar='fur'}if(o.x==='medal')r.medal=1;
 if(o.i==='arms'){r.item='sword';r.shield=o.t==='white'?'#3f7fd6':T}else if(o.i!=='none')r.item=o.i;return r}
// ---------- pictures ----------
const PICS=new Map(),near=new Map(),subs=new Set(),BH=138;let seq=0,bad=0,pool=[],blob='',dead=false,line=[];
const EL=.3,FRONT=.5,keyOf=(l,a)=>l+'|'+(a.board||'')+'|'+(a.dir||0)+'|'+(a.duck?'d':a.air||0)+'|'+(a.walk||0)+'|'+(a.wave||0)+'|'+(a.mood||'')+'|'+(a.blink?1:0)+'|'+(a.el||'')+'|'+a.q;
const keep=(k,p)=>{if(PICS.size>150){const f=PICS.keys().next().value,o=PICS.get(f);o.close&&o.close();PICS.delete(f)}PICS.set(k,p)};
function got(w,b){if(b){keep(w.k,b);near.set(w.n,w.k)}next();if(b)for(const f of[...subs])f(w)}
// a page that may not start a worker from a file gets it from a copy; if that fails too the page draws by itself, one picture at a time
const copy=()=>{if(hire.on)return;hire.on=true;fetch('ink.js').then(r=>r.text()).then(t=>{blob=URL.createObjectURL(new Blob([t],{type:'text/javascript'}));hire.on=false;next()}).catch(()=>{dead=true;hire.on=false;next()})};
function hire(){const h={job:null,b:!!blob,w:new Worker(blob||'ink.js')};h.w.onmessage=e=>{const j=h.job;h.ok=true;h.job=null;if(j)got(j,e.data.b);else next()};h.w.onerror=e=>{e.preventDefault&&e.preventDefault();const j=h.job;h.job=null;pool=pool.filter(x=>x!==h);if(j)line.unshift(j);if(h.b||h.ok){if(++bad>3||!pool.length)dead=true;next()}else if(blob)next();else copy()};pool.push(h);return h}
let own=false;function next(){if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined')dead=true;while(line.length&&!hire.on){const w=line[0];if(PICS.has(w.k)){line.shift();continue}
  if(dead){if(own)return;own=true;line.shift();setTimeout(()=>{const m=w.msg;let b=null;try{b=Ink.draw(m.board?Ink.floor(...m.board):m.look,m.o)}catch(e){}own=false;got(w,b)},16);return}
  let h=pool.find(x=>!x.job);if(!h&&pool.length<Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-1)))try{h=hire()}catch(e){if(blob)dead=true;else copy();continue}if(!h)return;line.shift();h.job=w;h.w.postMessage(w.msg)}}
// ask for a picture. a: dir 0-7, walk, wave, mood, blink, q = dots for each unit. Gives the best one there is, sharp or not
function pic(look,a,first){const flip=false;if(a.dir>4)a={...a,dir:a.dir-8};if(!a.el)a={...a,el:a.board?.42:EL};const l=a.board?'':JSON.stringify(look),k=keyOf(l,a),n=l+'|'+(a.board||'')+'|'+(a.dir||0)+'|'+(a.el||'');if(PICS.has(k)){const p=PICS.get(k);PICS.delete(k);PICS.set(k,p);return{p,flip,sharp:true}}
 if(!pool.some(h=>h.job&&h.job.k===k)&&!line.some(w=>w.k===k)){const b=a.board&&OPT.b.find(x=>x[0]===a.board),w={k,n,id:++seq,msg:{id:seq,look:b?null:figure(look),board:b?[b[2],b[3],b[4]]:null,o:{dir:a.dir||0,q:a.q,ss:a.ss||(a.q>5?1.5:2),blink:a.blink,mood:a.mood,el:a.el,H:b?BH:Ink.H,wob:b?.4:undefined,sun:b?[.6,.68,.42]:null,pose:{walk:a.walk||0,wave:a.wave||0,duck:a.duck||0,air:a.air||0}}}};first?line.unshift(w):line.push(w);if(line.length>60)line.length=60;next()}
 const c=near.get(n);if(c&&PICS.has(c))return{p:PICS.get(c),flip,sharp:false};
 if(a.draft){const b=a.board&&OPT.b.find(x=>x[0]===a.board),d=Ink.draw(b?Ink.floor(b[2],b[3],b[4]):figure(look),{dir:a.dir||0,q:1.4,ss:1,el:a.el,H:b?BH:Ink.H});const dk=k+'|draft';keep(dk,d);near.set(n,dk);return{p:d,flip,sharp:false}}return null}
// draw it with the feet at x, y; u = css px for each unit, d = device px for each css px
function put(c,look,x,y,u,d,a={},s={}){const q=Math.round(u*d*20)/20,r=pic(look,{...a,q},a.first);if(!r)return false;c.save();c.translate(x,y);if(r.flip||s.sx||s.sy)c.scale((s.sx||1)*(r.flip?-1:1),s.sy||1);if(s.rot)c.rotate(s.rot);c.imageSmoothingQuality='high';c.drawImage(r.p,-Ink.OX*u,-Ink.OY*u,Ink.W*u,(a.board?BH:Ink.H)*u);c.restore();return r.sharp}
const shadow=(c,x,y,r,k=.3)=>{c.save();c.translate(x,y);c.scale(1,.5);const g=c.createRadialGradient(0,0,r*.3,0,0,r);g.addColorStop(0,'rgba(24,14,40,'+k+')');g.addColorStop(1,'rgba(24,14,40,0)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()};
// how high the figure is with its hat
function tall(l,el=EL){const d=Ink.draw(figure(l),{dir:FRONT,q:.5,ss:1,el}),g=d.getContext('2d').getImageData(0,0,d.width,d.height).data;for(let i=3;i<g.length;i+=4)if(g[i]>40)return Ink.OY-Math.floor((i>>2)/d.width)/.5;return 80}
const star=(c,x,y,r,f)=>{c.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4-Math.PI/2,d=i%2?r*.32:r;c.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}c.closePath();c.fillStyle=f;c.fill()};
// ---------- a live one on a canvas: breathes, blinks, turns when you drag, hops and waves when you tap ----------
let mine={...BASE};const all=[];
// one hop on the spot: knees bend, up, down, knees bend again, the last wobble. z = height, s = stretch, p = which drawing
const LEAP=1.100,spring=t=>1-.13*Math.exp(-8.500*t)*Math.cos(21*t);
function leap(t,h){if(t<.15){const k=t/.15;return{z:0,s:1-.05*Math.sin(k*Math.PI/2),p:'duck'}}t-=.15;if(t<.44){const f=t/.44;return{z:4*h*f*(1-f),s:1+.075*Math.abs(1-2*f),p:f<.52?1:2}}t-=.44;return{z:0,s:spring(t),p:t<.1?'duck':0}}
function live(cv,home){const c=cv.getContext('2d');let W=0,H=0,D=1,U=2,cx=0,cy=0,t=0,blink=2.4,raf=0,last=0,drag=null,sp=[],turn=0,hop=0,wave=0,rest=0,dirty=true;const HOME=FRONT;
 function size(){const b=cv.parentElement.getBoundingClientRect();D=Math.min(3,devicePixelRatio||1);if(!b.width)return;W=b.width;H=b.height;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.width=W+'px';cv.style.height=H+'px';c.setTransform(D,0,0,D,0,0);const h2=cv.parentElement.querySelector('.tx:not([hidden]) h2'),hb=h2?h2.getBoundingClientRect().bottom-b.top-2:6;U=Math.min(2.5,Math.max(1.1,(H-hb)/(25+tall(mine))));cx=W/2;cy=H-24*U;dirty=true}
 const dirNow=()=>((HOME+Math.round(turn))%8+8)%8;
 function draw(){if(!W)return;c.clearRect(0,0,W,H);const d=dirNow(),front=d<2||d>6,J=hop>0?leap(hop,17*U):null,up=J?J.z:0;let sx=1,sy=1+(calm?0:Math.sin(t*2)*.006);const a={dir:d,draft:1,first:1};
  if(J){sy=J.s;a.dir=HOME;if(J.p==='duck')a.duck=1;else if(J.p)a.air=J.p}if(!(J&&J.p)){if(wave>0&&front&&!drag){a.mood='joy';a.wave=1}else if(blink<.13&&front&&!drag)a.blink=1}sx=2-sy;
  // a soft light behind the figure, so that its dark outline shows on the black page
  const gl=c.createRadialGradient(cx,cy-42*U,6*U,cx,cy-42*U,62*U);gl.addColorStop(0,'rgba(148,158,190,.34)');gl.addColorStop(.5,'rgba(120,130,165,.15)');gl.addColorStop(1,'rgba(110,120,150,0)');c.fillStyle=gl;c.fillRect(0,0,W,H);
  put(c,mine,cx,cy+1.500*U,U,D,{board:mine.b,dir:1,draft:1},{});shadow(c,cx+1.500*U,cy,(24-up/U*.45)*U*.8,.42-up/U*.010);
  put(c,mine,cx,cy-up,U,D,a,{sx,sy});for(const p of sp)star(c,p.x,p.y,p.r*Math.sin(Math.min(1,p.l/p.m)*Math.PI),p.c);dirty=false}
 // the figure standing still is kept, so that it is there at once the next time
 let kept='';const store=()=>{const w=JSON.stringify(mine)+U*D;if(kept===w||!home)return;const q=Math.round(U*D*20)/20,o=[];for(const a of[{board:mine.b,dir:1,q},{dir:HOME,q}]){const k=keyOf(a.board?'':JSON.stringify(mine),{...a,el:a.board?.42:EL}),p=PICS.get(k);if(!p)return;const c=document.createElement('canvas');c.width=p.width;c.height=p.height;c.getContext('2d').drawImage(p,0,0);o.push([k,c.toDataURL()])}kept=w;try{localStorage.setItem('pocket-tactics-figure',JSON.stringify(o))}catch(e){}};
 if(home)try{for(const [k,u] of JSON.parse(localStorage.getItem('pocket-tactics-figure')||'[]')){const i=new Image();i.onload=()=>{if(!PICS.has(k)){keep(k,i);draw()}};i.src=u}}catch(e){}
 const spark=n=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,m=.8+Math.random()*.7;sp.push({x:cx+Math.cos(a)*(20+Math.random()*12)*U,y:cy-38*U+Math.sin(a)*36*U,r:3+Math.random()*3.500,c:Math.random()<.6?'#f3d27a':'#ffffff',l:m,m})}};
 // ready before they are needed
 const warm=()=>{const q=Math.round(U*D*20)/20;pic(mine,{dir:HOME,q},1);pic(mine,{dir:HOME,q,blink:1});pic(mine,{dir:HOME,q,mood:'joy',wave:1});pic(mine,{dir:HOME,q,duck:1});pic(mine,{dir:HOME,q,air:1});pic(mine,{dir:HOME,q,air:2});for(const i of[1,7,2,6,3,5,4])pic(mine,{dir:HOME+i,q})};let warmed='';
 function tick(d){t+=d;blink-=d;if(blink<0)blink=2.2+Math.random()*3;wave=Math.max(0,wave-d);if(hop>0){hop+=d;if(hop>LEAP)hop=0}if(!drag){rest+=d;if(rest>1.1&&Math.abs(turn)>.01){const g=((turn+4)%8+8)%8-4;turn=Math.abs(g)<.12?0:g-Math.sign(g)*Math.min(Math.abs(g),d*9)}}for(const p of sp){p.l-=d;p.y-=d*10}sp=sp.filter(p=>p.l>0)}
 function loop(n){raf=0;if(document.hidden||!cv.offsetParent)return;tick(Math.min(.05,(n-last)/1000));last=n;draw();const w=JSON.stringify(mine)+U*D;if(warmed!==w){warmed=w;warm()}else if(kept!==w&&Hero.idle())store();if(!calm||hop>0||wave>0||drag||sp.length||Math.abs(turn)>.01)raf=requestAnimationFrame(loop)}
 function run(){if(!W)size();if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
 const jump=()=>{if(hop>0)return;hop=.001;wave=1.900;turn=0;spark(9);run()};
 cv.onpointerdown=e=>{drag={l:e.clientX,m:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}run()};
 cv.onpointermove=e=>{if(!drag)return;const x=e.clientX-drag.l;drag.l=e.clientX;drag.m+=Math.abs(x);turn+=x/30};
 cv.onpointerup=()=>{if(!drag)return;const m=drag.m;drag=null;rest=0;if(m<6)jump();run()};cv.onpointercancel=()=>{drag=null;rest=0;run()};
 subs.add(()=>{if(W&&cv.offsetParent&&!raf){draw()}});new ResizeObserver(()=>{W=0;size();draw();run()}).observe(cv.parentElement);document.addEventListener('visibilitychange',run);size();draw();run();all.push(()=>{W=0;size();draw();run()});
 return{run,jump,draw,state:()=>({turn,hop,wave,u:U}),dir:dirNow}}
return{EL,FRONT,spring,OPT,BASE,HATC,SETS,clean,figure,pic,put,shadow,star,live,on:f=>subs.add(f),off:f=>subs.delete(f),idle:()=>!line.length&&!pool.some(h=>h.job),tall,set:o=>{const n=clean(o);if(JSON.stringify(n)===JSON.stringify(mine))return;mine=n;all.forEach(f=>f())},get:()=>({...mine})}})();
