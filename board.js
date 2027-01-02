// Touch board. Tap-tap or drag. Uses chess.js (Chess) and PN (piece names).
const GLOW=[{opacity:.001,easing:'cubic-bezier(.2,.7,.3,1)'},{opacity:1,offset:.11},{opacity:1,offset:.34,easing:'cubic-bezier(.4,0,.6,1)'},{opacity:.001}];
function Board(el,Chess){
 const PN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
 const B={fen:null,orient:'w',interactive:false,last:null,onMove:null,sel:null,dests:[],game:null,mark:null};
 el.innerHTML='<div class="board">'+'<div class="sq"></div>'.repeat(64)+'</div>';const grid=el.firstChild;
 // the 64 squares and the piece elements are kept and reused, so nothing blinks between positions
 const cells=[...grid.children].map(el=>({el,pc:null,code:''})),where={};let shown=null;
 const at=n=>where[n].el;
 const sqName=(f,r)=>'abcdefgh'[f]+(r+1);
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const DUR=200;
 function slide1(f,t){const b=at(t),a=at(f),pc=where[t].pc;if(!pc)return;const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
  pc.style.zIndex='4';pc.style.transform='translate('+(ra.left-rb.left)+'px,'+(ra.top-rb.top)+'px)';void pc.offsetWidth;
  pc.style.transition='transform '+DUR+'ms cubic-bezier(.3,.1,.25,1)';pc.style.transform='';pc.addEventListener('transitionend',()=>{pc.style.zIndex='';pc.style.transition=''},{once:true})}
 function slide(m){if(calm()||document.documentElement.classList.contains('noslide'))return; // turned off in Settings
  if(m.flags)before(m);slide1(m.from,m.to);if(m.flags&&/[kq]/.test(m.flags)){const r=m.to[1],k=m.flags.includes('k');slide1((k?'h':'a')+r,(k?'f':'d')+r)}}
 // what is taken stays until it is reached, and a pawn turns into the new piece when it arrives
 let pawn=null;const grown=()=>{if(pawn){pawn[0].className=pawn[1];pawn=null}};
 function before(m){if(m.captured){const n=m.flags.includes('e')?m.to[0]+m.from[1]:m.to,e=document.createElement('div');e.className='pc '+(m.color==='w'?'b':'w')+m.captured.toUpperCase();at(n).prepend(e);tmp.push(e);const a=e.animate([{opacity:1},{opacity:1}],{duration:DUR*.7});a.onfinish=()=>e.remove();an.push(a)}
  const pc=m.promotion&&where[m.to].pc;if(pc){pawn=[pc,pc.className];pc.className='pc '+m.color+'P';const w=pawn;setTimeout(()=>{if(pawn===w)grown()},DUR*.85)}}
 B.hurry=()=>{for(const c of cells)if(c.pc)c.pc.getAnimations().forEach(a=>{if(a.playState==='running')a.updatePlaybackRate(4)})};
 function render(fade){const g=B.game,bd=g.board(),chk=g.inCheck()?g.turn():null,mate=!B.plain&&chk&&g.isCheckmate(),spare={},todo=[];fade=fade&&!calm();
  if(shown!==B.orient){shown=B.orient;cells.forEach((c,k)=>{const row=k>>3,col=k&7,n=sqName(B.orient==='w'?col:7-col,B.orient==='w'?7-row:row);c.el.dataset.sq=n;where[n]=c;c.el.querySelectorAll('.co').forEach(x=>x.remove());if(!col)c.el.insertAdjacentHTML('beforeend','<span class="co r">'+n[1]+'</span>');if(row===7)c.el.insertAdjacentHTML('beforeend','<span class="co f">'+n[0]+'</span>')})}
  for(const c of cells){const n=c.el.dataset.sq,f=n.charCodeAt(0)-97,r=+n[1]-1,p=bd[7-r][f],code=p?p.color+p.type.toUpperCase():'';let k='sq'+((f+r)%2===0?' d':'');
   if(B.last&&B.last.includes(n))k+=' lm';if(p&&p.type==='k'&&p.color===chk)k+=mate?' mated':' chk';else if(mate&&p&&p.type==='k')k+=' won';if(B.mark===n)k+=' mk';
   if(fade&&/ (lm|gd|bd)/.test(c.el.className)){const h=document.createElement('i');h.className='hl';h.style.background=getComputedStyle(c.el).backgroundColor;h.onanimationend=()=>h.remove();c.el.prepend(h)}
   c.el.className=k;if(c.code===code)continue;
   if(c.pc){if(fade){const o=c.pc.cloneNode();o.className='pc '+c.code+' out';o.onanimationend=()=>o.remove();c.el.prepend(o)}(spare[c.code]=spare[c.code]||[]).push(c.pc);c.pc.remove();c.pc=null}c.code=code;if(code)todo.push(c)}
  for(const c of todo){const x=(spare[c.code]||[]).pop()||document.createElement('div');x.style.cssText='';x.className='pc '+c.code+(fade?' in':'');c.pc=x;c.el.prepend(x)}
  el.querySelectorAll('.bdg').forEach(x=>x.remove());if(mate){badge('.mated','lose','M9.700 5.500L8.200 18.500M15.800 5.500L14.300 18.500M6 9.700h12.500M5.500 14.300h12.500');badge('.won','win','M5 17.500h14L20.500 8l-4.700 3.300L12 5.500l-3.800 5.800L3.500 8z')}
  paint()}
 // round sign on the top right corner of a king's square, kept inside the board
 function badge(q,cls,d){const i=[...grid.children].findIndex(s=>s.matches(q));if(i<0)return;const b=document.createElement('i'),z=5.6;b.className='bdg '+cls;b.style.left=Math.min(100-z-.4,((i&7)+1)*12.5-z*.62)+'%';b.style.top=Math.max(.4,(i>>3)*12.5-z*.38)+'%';b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';el.appendChild(b)}
 function paint(){ // selection only: never rebuilds squares, so a touch in progress keeps its target
  for(const s of grid.children){s.classList.remove('sel','dot','cap');if(s.dataset.sq===B.sel)s.classList.add('sel')}
  for(const m of B.dests)at(m.to).classList.add(m.captured?'cap':'dot')}
 // the move just played was wrong: B.tint('bd')
 B.tint=k=>{if(B.last)for(const n of B.last)at(n).classList.add(k)};
 // steps [{m: a move of chess.js, back}] lead from the shown position to the next one. Worked out before it starts, then the browser runs it. A taken man stands on its square again when the one that took it leaves
 let an=[],tmp=[];const still=()=>calm()||document.documentElement.classList.contains('noslide');
 const beat=n=>n<2?[0,170]:(s=>[s,Math.max(110,Math.min(150,s*2.5))])(Math.min(60,260/(n-1)));
 function plan(steps,bt){const pos={},gone=[],[st,du]=bt||beat(steps.length);for(const c of cells)if(c.code)pos[c.el.dataset.sq]={code:c.code,tr:[]};
  for(let k=0;k<steps.length;k++){const{m,back}=steps[k],t=k*st,cs=m.flags.includes('e')?m.to[0]+m.from[1]:m.to,go=(a,b,code)=>{const p=pos[a];if(!p)return false;delete pos[a];p.tr.push([t,t+du,a,b]);if(code)p.code=code;pos[b]=p;return true},r=m.to[1],rk=m.flags.includes('k')?['h'+r,'f'+r]:m.flags.includes('q')?['a'+r,'d'+r]:null,op=m.color==='w'?'b':'w';
   if(back){if(!go(m.to,m.from,m.promotion?m.color+'P':''))return null;if(rk)go(rk[1],rk[0]);if(m.captured)pos[cs]={code:op+m.captured.toUpperCase(),tr:[],born:t+du*.4}}
   else{if(m.captured&&pos[cs]){const x=pos[cs];delete pos[cs];gone.push({x,sq:cs,end:t+du*.8})}if(!go(m.from,m.to,m.promotion?m.color+m.promotion.toUpperCase():''))return null;if(rk)go(rk[0],rk[1])}}
  return{pos,gone,T:(steps.length-1)*st+du}}
 function travel(x,p,sq,T){const s=B.orient==='w'?1:-1,at=n=>'translate('+(n.charCodeAt(0)-sq.charCodeAt(0))*100*s+'%,'+(sq[1]-n[1])*100*s+'%)',K=[];
  p.tr.forEach((g,i)=>{const e=Math.min(g[1],p.tr[i+1]?p.tr[i+1][0]:1/0);if(!i&&g[0]>0)K.push({offset:0,transform:at(g[2])});K.push({offset:g[0]/T,transform:at(g[2]),easing:'cubic-bezier(.35,.05,.2,1)'},{offset:e/T,transform:at(g[3])})});
  if(K.length){if(K[K.length-1].offset<1)K.push({offset:1,transform:at(p.tr[p.tr.length-1][3])});x.style.zIndex='4';const a=x.animate(K,{duration:T});a.onfinish=()=>{x.style.zIndex=''};an.push(a)}
  if(p.born)an.push(x.animate([{opacity:0},{opacity:1}],{duration:60,delay:p.born,fill:'backwards'}))}
 function run(P){for(const c of cells){const q=P.pos[c.el.dataset.sq];if((q?q.code:'')!==c.code)return 0}
  for(const n in P.pos){const p=P.pos[n];if(p.tr.length||p.born)travel(where[n].pc,p,n,P.T)}
  for(const{x,sq,end}of P.gone){const e=document.createElement('div');e.className='pc '+x.code;where[sq].el.prepend(e);tmp.push(e);if(x.tr.length)travel(e,x,sq,P.T);const a=e.animate([{opacity:1},{opacity:1}],{duration:end});a.onfinish=()=>e.remove();an.push(a)}return P.T}
 B.set=(fen,o={})=>{grown();an.forEach(a=>{const e=a.effect&&a.effect.target;a.cancel();if(e)e.style.zIndex=''});tmp.forEach(e=>e.remove());an=[];tmp=[];const pl=o.steps&&o.steps.length&&!still()?plan(o.steps,o.beat):null;B.fen=fen;B.onBusy=null;try{B.game=new Chess(fen)}catch(e){B.game=new Chess(fen,{skipValidation:true})}if(o.orient)B.orient=o.orient;B.last=o.last||null;B.mark=null;B.interactive=!!o.interactive;B.sel=null;B.dests=[];drop();closePromo();if(o.cut)for(const c of cells)if(c.pc)c.pc.style.cssText='';render(o.fade);const T=pl?run(pl):0;if(o.anim)slide(o.anim);return T};
 B.flip=()=>{B.orient=B.orient==='w'?'b':'w';B.sel=null;B.dests=[];render()};
 B.lock=()=>{B.interactive=false;select(null)};
 B.quick=ms=>{for(const c of cells)if(c.pc&&c.pc.style.transition)c.pc.style.transitionDuration=ms+'ms'};
 B.hint=n=>{B.mark=n;render()};
 let gw=null;
 B.prime=(k='win')=>{if(!gw)gw=['gwo','gwi'].map(c=>{const e=document.createElement('i');e.className='gw '+c;e.setAttribute('aria-hidden','true');el.appendChild(e);return e});if(gw.k!==k){gw.k=k;gw.forEach((e,i)=>e.className='gw '+(i?'gwi':'gwo')+' '+k)}};
 B.calmDown=()=>{el.classList.remove('flash-ok','flash-no','flash-win');if(gw)gw.forEach(e=>e.getAnimations().forEach(a=>a.cancel()))};
 B.flash=(k,q)=>{B.calmDown();if(q){B.prime(k);const t=document.timeline.currentTime;gw.forEach(e=>{const a=e.animate(GLOW,{duration:800});if(t!==null)a.startTime=t});return}void el.offsetWidth;el.classList.add('flash-'+k);clearTimeout(B._ft);B._ft=setTimeout(()=>el.classList.remove('flash-'+k),2400)};
 // the mated king falls over, then a sign pops up on both kings
 B.mate=()=>{const k=grid.querySelector('.mated');if(!k)return false;const a=[k,...el.querySelectorAll('.bdg')];a.forEach(x=>x.classList.remove('mgo'));void k.offsetWidth;a.forEach(x=>x.classList.add('mgo'));return true};
 B.play=u=>finish(u.slice(0,2),u.slice(2,4),u[4],true);
 function select(n){B.sel=n;B.dests=n?B.game.moves({square:n,verbose:true}):[];paint()}
 function sqAt(x,y){const R=grid.getBoundingClientRect();if(x<R.left||y<R.top||x>=R.right||y>=R.bottom)return null;const col=Math.floor((x-R.left)/R.width*8),row=Math.floor((y-R.top)/R.height*8);return B.orient==='w'?sqName(col,7-row):sqName(7-col,row)}
 function tryMove(to,anim){const ms=B.dests.filter(m=>m.to===to);if(!ms.length)return false;if(ms[0].promotion)promo(ms[0].from,to,anim);else finish(ms[0].from,to,undefined,anim);return true}
 function finish(from,to,promotion,anim){grown();let mv;const f0=B.game.fen();try{mv=B.game.move({from,to,promotion})}catch(e){return}B.last=[from,to];B.sel=null;B.dests=[];B.mark=null;B.back=f0;B.fen=B.game.fen();render();if(anim)slide(mv);if(B.onMove)B.onMove(mv)}
 let pr=null;function closePromo(){if(pr){pr.remove();pr=null}}
 function promo(from,to,anim){closePromo();const c=B.game.turn();pr=document.createElement('div');pr.className='promo';
  pr.innerHTML='<div>'+['q','r','b','n'].map(t=>'<button data-p="'+t+'" aria-label="Promote to '+PN[t]+'"><span class="pc '+c+t.toUpperCase()+'"></span></button>').join('')+'</div>';
  pr.onclick=e=>{const b=e.target.closest('button');closePromo();if(b)finish(from,to,b.dataset.p,anim);else{select(null);render()}};el.appendChild(pr)}
 let drag=null;function drop(){if(drag){drag.gh.remove();drag=null}}
 grid.addEventListener('contextmenu',e=>e.preventDefault());
 grid.addEventListener('touchstart',e=>{if(B.interactive)e.preventDefault()},{passive:false});
 grid.addEventListener('pointerdown',e=>{if(!B.interactive&&B.onBusy)B.onBusy();if(!B.interactive||e.button>0||!e.isPrimary)return;const n=sqAt(e.clientX,e.clientY);if(!n)return;
  if(B.sel&&B.sel!==n&&tryMove(n,true))return;
  const p=B.game.get(n);if(!p||p.color!==B.game.turn()){select(null);return}
  const again=B.sel===n;select(n);const touch=e.pointerType==='touch',w=grid.getBoundingClientRect().width/8*(touch?1.7:1),gh=document.createElement('div');
  gh.className='ghostpc pc '+p.color+p.type.toUpperCase();gh.style.width=gh.style.height=w+'px';gh.style.display='none';document.body.appendChild(gh);
  drag={from:n,gh,x:e.clientX,y:e.clientY,moved:false,again,w,up:touch?w*.45:0};try{grid.setPointerCapture(e.pointerId)}catch(_){}});
 grid.addEventListener('pointermove',e=>{const d=drag;if(!d||!e.isPrimary)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;
  if(!d.moved){d.moved=true;d.gh.style.display='';at(d.from).classList.add('drag')}
  d.gh.style.transform='translate('+(e.clientX-d.w/2)+'px,'+(e.clientY-d.w/2-d.up)+'px)';
  const o=sqAt(e.clientX,e.clientY);if(o!==d.over){if(d.over)at(d.over).classList.remove('over');d.over=o;if(o)at(o).classList.add('over')}});
 grid.addEventListener('pointerup',e=>{const d=drag;if(!d||!e.isPrimary)return;drop();if(d.over)at(d.over).classList.remove('over');at(d.from).classList.remove('drag');
  if(d.moved){const n=sqAt(e.clientX,e.clientY);if(n&&n!==d.from)tryMove(n,false)}else if(d.again)select(null)});
 grid.addEventListener('pointercancel',()=>{if(drag){const f=drag.from;drop();at(f).classList.remove('drag');grid.querySelectorAll('.over').forEach(s=>s.classList.remove('over'))}});
 return B}
