// The character: a drawn person with the head of a chess piece (or any other hat), dressed by the user.
// ink.js draws one still picture; a worker does that, so the page never waits. This file keeps the pictures and plays them.
const Hero=(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TAU=Math.PI*2;
// ---------- choices: [id, name, colour] ----------
const COL=[['white','White','#f1eee6'],['grey','Grey','#a3a9b8'],['black','Black','#343746'],['red','Red','#dc4a43'],['orange','Orange','#f2953a'],['yellow','Yellow','#f4c542'],['green','Green','#5fae4a'],['teal','Teal','#2f9c96'],['blue','Blue','#3f7fd6'],['violet','Violet','#7a5cd6'],['pink','Pink','#ee7fae'],['brown','Brown','#a0683c']];
const OPT={
 h:[['rook','Rook'],['pawn','Pawn'],['knight','Knight'],['bishop','Bishop'],['queen','Queen'],['king','King'],['cap','Cap'],['top','Top hat'],['santa','Santa'],['wizard','Wizard'],['party','Party'],['none','No hat']],
 hc:[...COL,['gold','Gold','#f0c04a']],
 r:[['short','Short'],['fringe','Fringe'],['long','Long'],['pony','Ponytail'],['curly','Curly'],['none','None']],
 rc:[['black','Black','#241b20'],['brown','Brown','#5b3a22'],['chest','Chestnut','#8a4a26'],['ginger','Ginger','#c9672e'],['blond','Blond','#e6b452'],['plat','Platinum','#efe6d2'],['grey','Grey','#a9a7ae'],['blue','Blue','#4f7fe0'],['pink','Pink','#ee7fae'],['green','Green','#4fa870']],
 m:[['none','None'],['tache','Moustache'],['beard','Beard']],
 s:[['s1','Skin 1','#ffdcbd'],['s2','Skin 2','#f2b98c'],['s3','Skin 3','#d9976a'],['s4','Skin 4','#b5764a'],['s5','Skin 5','#8d5a3a'],['s6','Skin 6','#5f3b2a']],
 f:[['smile','Happy'],['grin','Laughing'],['wink','Wink'],['focus','Focused'],['wow','Surprised'],['sleepy','Sleepy'],['glasses','Glasses'],['shades','Shades']],
 u:[['bolt','Bolt'],['stripes','Stripes'],['hoodie','Hoodie'],['suit','Suit'],['jacket','Jacket'],['knit','Knitted'],['check','Checked'],['number','Number'],['star','Star'],['heart','Heart'],['vneck','V-neck'],['plain','Plain']],
 uc:COL,t:[...COL,['gold','Gold','#e2b13c']],
 l:[['trousers','Trousers'],['shorts','Shorts'],['gown','Long skirt'],['robe','Robe']],lc:COL,q:COL,
 x:[['none','None'],['scarf','Scarf'],['cape','Cape'],['medal','Medal']],
 i:[['none','None'],['pawn','Pawn'],['book','Book'],['cup','Trophy'],['flag','Flag'],['balloon','Balloon']],
 z:[['big','Grown-up'],['small','Kid']],
 b:[['stone','Stone','#eef0f4','#a3a9b8','#c9ced9'],['green','Green','#ebecd0','#739552','#f3f1dc'],['wood','Wood','#f0d9b5','#b58863','#8a5a34'],['ice','Ice','#eaf5fc','#8fb7d6','#c9e2f2']]};
const SHORT={stripes:1,number:1,star:1,vneck:1},CUFF={bolt:1,knit:1};
const BASE={v:2,h:'rook',hc:'white',r:'short',rc:'brown',m:'none',s:'s2',f:'smile',u:'bolt',uc:'white',t:'gold',l:'trousers',lc:'blue',q:'black',x:'none',i:'none',z:'big',b:'stone'};
const HATC={rook:'white',pawn:'white',knight:'brown',bishop:'white',queen:'gold',king:'gold',cap:'blue',top:'black',santa:'red',wizard:'violet',party:'pink',none:'white'};
const L=(n,o)=>[n,{...BASE,...o}],SETS=[
 L('Rook',{}),L('Pawn',{h:'pawn',r:'fringe',rc:'ginger',s:'s1',u:'stripes',uc:'orange',t:'white',l:'shorts',q:'red',z:'small'}),L('Knight',{h:'knight',hc:'brown',r:'short',s:'s3',u:'jacket',uc:'violet',t:'yellow',lc:'black',q:'brown',x:'scarf'}),
 L('Bishop',{h:'bishop',hc:'teal',rc:'black',s:'s5',u:'plain',uc:'teal',t:'white',l:'robe',lc:'teal'}),L('Queen',{h:'queen',hc:'gold',r:'long',rc:'black',s:'s1',u:'vneck',uc:'pink',t:'white',l:'gown',lc:'pink',q:'pink'}),L('King',{h:'king',hc:'gold',rc:'plat',m:'beard',u:'plain',uc:'red',t:'white',l:'robe',lc:'red',x:'cape',f:'smile',q:'brown'}),
 L('Birthday',{h:'party',hc:'pink',r:'curly',rc:'chest',s:'s1',u:'knit',uc:'green',t:'yellow',q:'red',f:'grin',i:'balloon'}),L('Champion',{h:'none',r:'pony',rc:'black',s:'s5',u:'number',uc:'blue',t:'white',l:'shorts',lc:'white',q:'white',x:'medal',i:'cup',f:'grin'}),L('Wizard',{h:'wizard',hc:'violet',r:'long',rc:'plat',m:'beard',u:'star',uc:'violet',t:'yellow',l:'robe',lc:'violet',f:'glasses',i:'book'}),
 L('Professor',{h:'top',hc:'black',s:'s3',rc:'black',m:'tache',u:'suit',uc:'black',t:'red',lc:'black',i:'pawn'}),L('Racer',{h:'cap',hc:'blue',r:'pony',rc:'black',s:'s6',u:'hoodie',uc:'white',t:'orange',l:'shorts',lc:'blue',q:'orange',f:'shades',i:'flag'}),L('Santa',{h:'santa',hc:'red',rc:'plat',m:'beard',s:'s1',u:'plain',uc:'red',t:'white',lc:'red',q:'black'})];
// an old character (a chess piece with a face) becomes the person with the same piece
const old=o=>{const p=SETS[['rook','pawn','knight','bishop','queen','king'].indexOf(o.k)];if(!p)return{...BASE};const r={...p[1]};if(o.f==='tache')r.m='tache';else if(o.f)r.f=o.f;if(['santa','wizard','party','top','cap'].includes(o.h)){r.h=o.h;r.hc={santa:'red',wizard:'violet',party:'pink',top:'black',cap:'blue'}[o.h]}if(o.n==='scarf'||o.n==='medal')r.x=o.n;if(o.b)r.b=o.b;return r};
const clean=o=>{if(!o||typeof o!=='object')return{...BASE};if(o.v!==2)o=old(o);const r={...BASE};for(const g in OPT)if(OPT[g].some(x=>x[0]===o[g]))r[g]=o[g];return r};
const hex=(g,id)=>OPT[g].find(x=>x[0]===id)[2];
// ---------- from the choices to what ink.js draws ----------
function figure(o){const C=hex('uc',o.uc),T=hex('t',o.t),robe=o.l==='robe'||o.l==='gown',H=hex('hc',o.hc),r={hat:o.h==='none'?'none':o.h,hatc:H,c:C,t:T,skin:hex('s',o.s),hair:o.h==='knight'?'none':o.r,hairc:hex('rc',o.rc),pants:hex('lc',o.lc),shoe:hex('q',o.q),shorts:o.l==='shorts'?1:0,face:o.f,top:o.u,sleeve:SHORT[o.u]?.5:1,cuff:CUFF[o.u]||o.l==='robe'?1:0,small:o.z==='small'?1:0,body:robe?o.l:'tunic',low:hex('lc',o.lc)};
 if(o.u==='bolt')r.belt=1;if(o.h==='rook'){r.band=hex('t','gold')}if(o.m==='beard')r.beard=1;if(o.m==='tache')r.tache=1;if(o.x==='scarf'){r.collar='scarf';r.scarf=o.t===o.uc?'#dc4a43':T}if(o.x==='cape'){r.cape=o.uc==='red'?'#a52a35':'#c8322f';r.collar='fur'}if(o.x==='medal')r.medal=1;if(o.i!=='none')r.item=o.i;return r}
// ---------- pictures ----------
const PICS=new Map(),near=new Map(),subs=new Set(),BH=138;let seq=0,bad=0,pool=[],blob='',dead=false,line=[];
const keyOf=(l,a)=>l+'|'+(a.board||'')+'|'+(a.dir||0)+'|'+(a.walk||0)+'|'+(a.wave||0)+'|'+(a.mood||'')+'|'+(a.blink?1:0)+'|'+(a.el||'')+'|'+a.q;
const keep=(k,p)=>{if(PICS.size>150){const f=PICS.keys().next().value,o=PICS.get(f);o.close&&o.close();PICS.delete(f)}PICS.set(k,p)};
function got(w,b){if(b){keep(w.k,b);near.set(w.n,w.k)}next();if(b)for(const f of[...subs])f(w)}
// a page that may not start a worker from a file gets it from a copy; if that fails too the page draws by itself, one picture at a time
const copy=()=>{if(hire.on)return;hire.on=true;fetch('ink.js').then(r=>r.text()).then(t=>{blob=URL.createObjectURL(new Blob([t],{type:'text/javascript'}));hire.on=false;next()}).catch(()=>{dead=true;hire.on=false;next()})};
function hire(){const h={job:null,b:!!blob,w:new Worker(blob||'ink.js')};h.w.onmessage=e=>{const j=h.job;h.ok=true;h.job=null;if(j)got(j,e.data.b);else next()};h.w.onerror=e=>{e.preventDefault&&e.preventDefault();const j=h.job;h.job=null;pool=pool.filter(x=>x!==h);if(j)line.unshift(j);if(h.b||h.ok){if(++bad>3||!pool.length)dead=true;next()}else if(blob)next();else copy()};pool.push(h);return h}
let own=false;function next(){if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined')dead=true;while(line.length&&!hire.on){const w=line[0];if(PICS.has(w.k)){line.shift();continue}
  if(dead){if(own)return;own=true;line.shift();setTimeout(()=>{const m=w.msg;let b=null;try{b=Ink.draw(m.board?Ink.floor(...m.board):m.look,m.o)}catch(e){}own=false;got(w,b)},16);return}
  let h=pool.find(x=>!x.job);if(!h&&pool.length<Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-1)))try{h=hire()}catch(e){if(blob)dead=true;else copy();continue}if(!h)return;line.shift();h.job=w;h.w.postMessage(w.msg)}}
// ask for a picture. a: dir 0-7, walk, wave, mood, blink, q = dots for each unit. Gives the best one there is, sharp or not
function pic(look,a,first){const flip=a.dir>4;if(flip)a={...a,dir:8-a.dir};const l=a.board?'':JSON.stringify(look),k=keyOf(l,a),n=l+'|'+(a.board||'')+'|'+(a.dir||0)+'|'+(a.el||'');if(PICS.has(k)){const p=PICS.get(k);PICS.delete(k);PICS.set(k,p);return{p,flip,sharp:true}}
 if(!pool.some(h=>h.job&&h.job.k===k)&&!line.some(w=>w.k===k)){const b=a.board&&OPT.b.find(x=>x[0]===a.board),w={k,n,id:++seq,msg:{id:seq,look:b?null:figure(look),board:b?[b[2],b[3],b[4]]:null,o:{dir:a.dir||0,q:a.q,ss:a.ss||(a.q>5?1.5:2),blink:a.blink,mood:a.mood,el:a.el,H:b?BH:Ink.H,wob:b?.4:1,sun:b?[.6,.68,.42]:null,pose:{walk:a.walk||0,wave:a.wave||0}}}};first?line.unshift(w):line.push(w);if(line.length>60)line.length=60;next()}
 const c=near.get(n);if(c&&PICS.has(c))return{p:PICS.get(c),flip,sharp:false};
 if(a.draft){const b=a.board&&OPT.b.find(x=>x[0]===a.board),d=Ink.draw(b?Ink.floor(b[2],b[3],b[4]):figure(look),{dir:a.dir||0,q:1.4,ss:1,el:a.el,H:b?BH:Ink.H});const dk=k+'|draft';keep(dk,d);near.set(n,dk);return{p:d,flip,sharp:false}}return null}
// draw it with the feet at x, y; u = css px for each unit, d = device px for each css px
function put(c,look,x,y,u,d,a={},s={}){const q=Math.round(u*d*20)/20,r=pic(look,{...a,q},a.first);if(!r)return false;c.save();c.translate(x,y);if(r.flip||s.sx||s.sy)c.scale((s.sx||1)*(r.flip?-1:1),s.sy||1);if(s.rot)c.rotate(s.rot);c.imageSmoothingQuality='high';c.drawImage(r.p,-Ink.OX*u,-Ink.OY*u,Ink.W*u,(a.board?BH:Ink.H)*u);c.restore();return r.sharp}
const shadow=(c,x,y,r,k=.3)=>{c.save();c.translate(x,y);c.scale(1,.5);const g=c.createRadialGradient(0,0,r*.3,0,0,r);g.addColorStop(0,'rgba(24,14,40,'+k+')');g.addColorStop(1,'rgba(24,14,40,0)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()};
// how high the figure is with its hat
function tall(l,el){const d=Ink.draw(figure(l),{dir:1,q:.5,ss:1,el}),g=d.getContext('2d').getImageData(0,0,d.width,d.height).data;for(let i=3;i<g.length;i+=4)if(g[i]>40)return Ink.OY-Math.floor((i>>2)/d.width)/.5;return 80}
const star=(c,x,y,r,f)=>{c.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4-Math.PI/2,d=i%2?r*.32:r;c.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}c.closePath();c.fillStyle=f;c.fill()};
// ---------- a live one on a canvas: breathes, blinks, turns when you drag, hops and waves when you tap ----------
let mine={...BASE};const all=[];
function live(cv,home){const c=cv.getContext('2d');let W=0,H=0,D=1,U=2,cx=0,cy=0,t=0,blink=2.4,raf=0,last=0,drag=null,sp=[],turn=0,hop=0,wave=0,rest=0,dirty=true;const HOME=1;
 function size(){const b=cv.parentElement.getBoundingClientRect();D=Math.min(3,devicePixelRatio||1);if(!b.width)return;W=b.width;H=b.height;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.width=W+'px';cv.style.height=H+'px';c.setTransform(D,0,0,D,0,0);const h2=cv.parentElement.querySelector('.tx:not([hidden]) h2'),hb=h2?h2.getBoundingClientRect().bottom-b.top-2:6;U=Math.min(2.7,Math.max(1.2,(H-hb)/(27+tall(mine))));cx=W/2;cy=H-27*U;dirty=true}
 const dirNow=()=>((HOME+Math.round(turn))%8+8)%8;
 function draw(){if(!W)return;c.clearRect(0,0,W,H);const up=hop>0?Math.sin(Math.min(1,(1-hop)*1.080)*Math.PI)*15*U:0,e=hop>0?(1-hop<.12?1-.08*Math.sin((1-hop)/.12*Math.PI):hop<.12?1-.1*Math.sin(hop/.12*Math.PI):1.03):1+(calm?0:Math.sin(t*2)*.006),d=dirNow(),front=d<=2||d>=6;
  put(c,mine,cx,cy+1.500*U,U,D,{board:mine.b,dir:1,draft:1},{});shadow(c,cx+1.500*U,cy,(23-up*.06)*U*.8,.42-up*.002);
  const a={dir:d,draft:1,first:1};if(wave>0&&front&&!drag){a.mood='joy';a.wave=1}else if(blink<.13&&front&&!drag)a.blink=1;put(c,mine,cx,cy-up,U,D,a,{sx:2-e,sy:e});for(const p of sp)star(c,p.x,p.y,p.r*Math.sin(Math.min(1,p.l/p.m)*Math.PI),p.c);dirty=false}
 // the figure standing still is kept, so that it is there at once the next time
 let kept='';const store=()=>{const w=JSON.stringify(mine)+U*D;if(kept===w||!home)return;const q=Math.round(U*D*20)/20,o=[];for(const a of[{board:mine.b,dir:1,q},{dir:HOME,q}]){const k=keyOf(a.board?'':JSON.stringify(mine),a),p=PICS.get(k);if(!p)return;const c=document.createElement('canvas');c.width=p.width;c.height=p.height;c.getContext('2d').drawImage(p,0,0);o.push([k,c.toDataURL()])}kept=w;try{localStorage.setItem('pocket-tactics-figure',JSON.stringify(o))}catch(e){}};
 if(home)try{for(const [k,u] of JSON.parse(localStorage.getItem('pocket-tactics-figure')||'[]')){const i=new Image();i.onload=()=>{if(!PICS.has(k)){keep(k,i);draw()}};i.src=u}}catch(e){}
 const spark=n=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,m=.8+Math.random()*.7;sp.push({x:cx+Math.cos(a)*(20+Math.random()*12)*U,y:cy-38*U+Math.sin(a)*36*U,r:3+Math.random()*3.500,c:Math.random()<.6?'#f3d27a':'#ffffff',l:m,m})}};
 // ready before they are needed
 const warm=()=>{const q=Math.round(U*D*20)/20;pic(mine,{dir:HOME,q},1);pic(mine,{dir:HOME,q,blink:1});pic(mine,{dir:HOME,q,mood:'joy',wave:1});for(const i of[0,2,3,4])pic(mine,{dir:i,q})};let warmed='';
 function tick(d){t+=d;blink-=d;if(blink<0)blink=2.2+Math.random()*3;wave=Math.max(0,wave-d);hop=Math.max(0,hop-d/.62);if(!drag){rest+=d;if(rest>1.1&&Math.abs(turn)>.01){const g=((turn+4)%8+8)%8-4;turn=Math.abs(g)<.12?0:g-Math.sign(g)*Math.min(Math.abs(g),d*9)}}for(const p of sp){p.l-=d;p.y-=d*10}sp=sp.filter(p=>p.l>0)}
 function loop(n){raf=0;if(document.hidden||!cv.offsetParent)return;tick(Math.min(.05,(n-last)/1000));last=n;draw();const w=JSON.stringify(mine)+U*D;if(warmed!==w){warmed=w;warm()}else if(kept!==w&&Hero.idle())store();if(!calm||hop>0||wave>0||drag||sp.length||Math.abs(turn)>.01)raf=requestAnimationFrame(loop)}
 function run(){if(!W)size();if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
 const jump=()=>{if(hop>0)return;hop=1;wave=1.500;turn=0;spark(9);run()};
 cv.onpointerdown=e=>{drag={l:e.clientX,m:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}run()};
 cv.onpointermove=e=>{if(!drag)return;const x=e.clientX-drag.l;drag.l=e.clientX;drag.m+=Math.abs(x);turn+=x/30};
 cv.onpointerup=()=>{if(!drag)return;const m=drag.m;drag=null;rest=0;if(m<6)jump();run()};cv.onpointercancel=()=>{drag=null;rest=0;run()};
 subs.add(()=>{if(W&&cv.offsetParent&&!raf){draw()}});new ResizeObserver(()=>{W=0;size();draw();run()}).observe(cv.parentElement);document.addEventListener('visibilitychange',run);size();draw();run();all.push(()=>{W=0;size();draw();run()});
 return{run,jump,draw,state:()=>({turn,hop,wave,u:U}),dir:dirNow}}
return{OPT,BASE,HATC,SETS,clean,figure,pic,put,shadow,star,live,on:f=>subs.add(f),off:f=>subs.delete(f),idle:()=>!line.length&&!pool.some(h=>h.job),tall,set:o=>{const n=clean(o);if(JSON.stringify(n)===JSON.stringify(mine))return;mine=n;all.forEach(f=>f())},get:()=>({...mine})}})();
