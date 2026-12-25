{
const {Chess}=window.ChessLib||ChessLib;
const $=id=>document.getElementById(id),MIN=60000,DAY=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const sideName=c=>c==='w'?'White':'Black',pl=(n,w)=>n+' '+w+(n===1?'':'s');
const dstr=(o=0)=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayStart=k=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()+k,4).getTime()};
const uciMove=(g,u)=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});

// ---------- state. Documents: meta, set-<id>, pz-<id>-<k> (puzzles), pr-<id>-<k> (progress) ----------
const CH=100; // puzzles per document
const SET0={newPer:10,ret:90,order:'book',sound:true,theme:'dark'};
let M={upd:0,set:{...SET0},days:{},nd:{d:'',n:0}};
let SETS={},PZ={},C={}; // sets, puzzles per set, cards per set
const live=()=>Object.values(SETS).filter(s=>!s.del&&PZ[s.id]).sort((a,b)=>b.ts-a.ts);
const cut=(sid,k)=>PZ[sid].slice(k*CH,k*CH+CH);
const docOf=key=>{const [t,sid,k]=key.split('~');
 if(t==='meta')return M;if(t==='set')return SETS[sid];if(!PZ[sid])return null;
 if(t==='pz')return{json:JSON.stringify(cut(sid,+k))};
 const o={};for(const p of cut(sid,+k))if(C[sid][p.id])o[p.id]=C[sid][p.id];return{json:JSON.stringify(o)}};

// local copy (IndexedDB)
let idb=null;const idbOpen=()=>new Promise(r=>{try{const q=indexedDB.open('pocket-tactics',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{idb=q.result;r()};q.onerror=q.onblocked=()=>r()}catch(e){r()}});
const idbAll=()=>new Promise(r=>{if(!idb)return r({});const o={},q=idb.transaction('kv').objectStore('kv').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return r(o);o[c.key]=c.value;c.continue()};q.onerror=()=>r(o)});
let saveBad=false;const idbPut=(k,v)=>{if(!idb)return;try{const t=idb.transaction('kv','readwrite'),s=t.objectStore('kv');t.onabort=()=>{saveBad=true;syncText()};v?s.put(JSON.parse(JSON.stringify(v)),k):s.delete(k)}catch(e){}};

// account copy (artifact database, private to this person)
let col=null,synced=false,dirty=new Set(),flushing=false,fT=null,lastPull=0,syncErr='';
function touch(...keys){for(const k of keys){idbPut(k,docOf(k));dirty.add(k)}clearTimeout(fT);fT=setTimeout(flush,900)}
async function flush(){if(!col||!synced||flushing)return;flushing=true;let wait=0;
 while(dirty.size){const k=dirty.values().next().value;dirty.delete(k);const v=docOf(k),d=col.doc(k.replaceAll('~','-'));
  try{if(v)await d.set({k,...JSON.parse(JSON.stringify(v))});else await d.delete();syncErr=''}catch(e){syncErr=e&&e.code||'error';dirty.add(k);wait=/quota|invalid/.test(syncErr)?0:6000;break}}
 flushing=false;syncText();if(wait){clearTimeout(fT);fT=setTimeout(flush,wait)}}
function mergeDoc(key,r){ // take a stored document into memory; true if memory now knows more than it
 const [t,sid,k]=key.split('~');
 if(t==='meta'){const a=M,b=r,nw=(b.upd||0)>(a.upd||0)?b:a;const days={...b.days};for(const d in a.days)if(!days[d]||a.days[d].n>days[d].n)days[d]=a.days[d];
  const nd=a.nd.d===(b.nd||{}).d?(a.nd.n>=b.nd.n?a.nd:b.nd):a.nd.d>((b.nd||{}).d||'')?a.nd:b.nd;
  M={upd:nw.upd||0,set:{...SET0,...nw.set},days:JSON.parse(JSON.stringify(days)),nd:{...nd}};return JSON.stringify([M.set,M.nd])!==JSON.stringify([{...SET0,...r.set},r.nd])||Object.keys(M.days).some(d=>!r.days[d]||r.days[d].n<M.days[d].n)}
 if(t==='set'){const a=SETS[sid];if(!a||(r.upd||0)>a.upd){SETS[sid]=JSON.parse(JSON.stringify(r));delete SETS[sid].k;return false}return a.upd>(r.upd||0)}
 if(t==='pz'){(PARTS[sid]=PARTS[sid]||{})[k]=r.json;return false}
 if(t==='pr'){const o=JSON.parse(r.json),c=C[sid]=C[sid]||{},from=(SETS[sid]||{}).reset||0;let more=false;
  for(const id in o)if(o[id].last>from&&(!c[id]||o[id].last>c[id].last))c[id]=o[id];
  if(PZ[sid])for(const p of cut(sid,+k))if(c[p.id]&&(!o[p.id]||o[p.id].last<c[p.id].last))more=true;return more}}
let PARTS={};
function assemble(){for(const sid in SETS){const s=SETS[sid];if(s.del){delete PZ[sid];delete C[sid];continue}
  if(!PZ[sid]&&PARTS[sid]){const out=[];let ok=true;for(let k=0;k*CH<s.n;k++){if(!PARTS[sid][k]){ok=false;break}out.push(...JSON.parse(PARTS[sid][k]))}if(ok)putPz(sid,out)}
  C[sid]=C[sid]||{};for(const id in C[sid])if(C[sid][id].last<=(s.reset||0))delete C[sid][id]}PARTS={}}
function putPz(sid,arr){arr.forEach((p,i)=>{p.s=undefined;p.i=i});PZ[sid]=arr;arr.forEach(p=>Object.defineProperty(p,'sid',{value:sid,configurable:true}));C[sid]=C[sid]||{}}
const rank=k=>['meta','set','pz','pr'].indexOf(k.split('~')[0]);
const keysOf=s=>{const o=['set~'+s.id];for(let k=0;k*CH<s.n;k++)o.push('pz~'+s.id+'~'+k,'pr~'+s.id+'~'+k);return o};
async function pull(){if(!col)return;lastPull=Date.now();let snap;
 for(let i=0;;i++){try{snap=await col.limit(1000).get()}catch(e){syncErr=e&&e.code||'error';syncText();return setTimeout(pull,15000)}
  if(!snap.metadata||!snap.metadata.fromCache)break;if(i>4){syncText();return setTimeout(pull,20000)}await new Promise(r=>setTimeout(r,1500))}
 const docs=snap.docs.map(d=>d.data()).filter(d=>d&&d.k).sort((a,b)=>rank(a.k)-rank(b.k)),have=new Set(docs.map(d=>d.k)),push=[];
 for(const d of docs.filter(d=>rank(d.k)<3))if(mergeDoc(d.k,d))push.push(d.k);
 assemble();
 for(const d of docs.filter(d=>rank(d.k)===3))if(mergeDoc(d.k,d))push.push(d.k);
 assemble();
 for(const s of Object.values(SETS)){if(s.del){keysOf(s).slice(1).forEach(k=>{if(have.has(k))push.push(k);idbPut(k,null)});if(!have.has('set~'+s.id))push.push('set~'+s.id)}
  else if(PZ[s.id])for(const k of keysOf(s)){idbPut(k,docOf(k));if(!have.has(k)&&(k[1]!=='r'||docOf(k).json!=='{}'))push.push(k)}}
 idbPut('meta',M);if(!have.has('meta')&&M.upd)push.push('meta');
 synced=true;push.forEach(k=>dirty.add(k));flush();applySet();syncText();refresh()}
function syncText(){$('gSync').textContent=!idb||saveBad?'Your progress cannot be saved here. Save a backup before you close the app.':'Saved on this phone only. Save a backup now and then.'}

// ---------- FSRS-5 with learning steps ----------
const W=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621];
const DECAY=-0.5,FACTOR=19/81,LEARN=[1,10],RELEARN=[10],clampD=d=>Math.min(10,Math.max(1,d)),D0=G=>clampD(W[4]-Math.exp(W[5]*(G-1))+1);
const ivlFor=s=>{const r=Math.min(.97,Math.max(.7,(+M.set.ret||90)/100));return Math.min(36500,Math.max(1,Math.round(s/FACTOR*(Math.pow(r,1/DECAY)-1))))};
function memory(old,G,now){if(!old)return{S:W[G-1],D:D0(G)};const t=Math.max(0,(now-(old.last||now))/DAY);let s;
 if(t<1)s=old.S*Math.exp(W[17]*(G-3+W[18]));
 else{const R=Math.pow(1+FACTOR*t/old.S,DECAY),D=old.D;s=G===1?Math.min(old.S,W[11]*Math.pow(D,-W[12])*(Math.pow(old.S+1,W[13])-1)*Math.exp(W[14]*(1-R))):old.S*(Math.exp(W[8])*(11-D)*Math.pow(old.S,-W[9])*(Math.exp(W[10]*(1-R))-1)*(G===2?W[15]:1)*(G===4?W[16]:1)+1)}
 const nd=old.D-W[6]*(G-3)*(10-old.D)/9;return{S:Math.max(.01,s),D:clampD(W[7]*D0(4)+(1-W[7])*nd)}}
function sched1(old,G,now){const s=Object.assign({},old||{st:'new',step:0,reps:0,lapses:0},memory(old,G,now));s.reps=(s.reps||0)+1;s.last=now;const st=old?old.st:'new',lm=n=>{s.ivl=0;s.due=now+n*MIN;return s};
 if(st==='review'){if(G===1){s.lapses=(s.lapses||0)+1;s.st='relearn';s.step=0;return lm(RELEARN[0])}}
 else{const steps=st==='relearn'?RELEARN:LEARN,cur=st==='new'?0:old.step;
  if(G===1){s.st=st==='new'?'learn':st;s.step=0;return lm(steps[0])}
  if(G===2){s.st=st==='new'?'learn':st;s.step=cur;return lm(cur===0&&steps.length>1?(steps[0]+steps[1])/2:steps[cur]*1.5)}
  if(G===3){const nx=st==='new'?1:cur+1;if(nx<steps.length){s.st=st==='new'?'learn':st;s.step=nx;return lm(steps[nx])}}}
 s.st='review';s.step=0;s.ivl=ivlFor(s.S);return s}
function schedAll(old,now){const r=[1,2,3,4].map(G=>sched1(old,G,now)),rv=g=>r[g-1].st==='review';
 if(rv(2)&&rv(3))r[1].ivl=Math.min(r[1].ivl,r[2].ivl);if(rv(3)&&old&&old.st==='review'&&rv(2))r[2].ivl=Math.max(r[2].ivl,r[1].ivl+1);if(rv(4)&&rv(3))r[3].ivl=Math.max(r[3].ivl,r[2].ivl+1);
 r.forEach(s=>{if(s.st==='review')s.due=dayStart(s.ivl)});return r}
const fmtIvl=s=>{if(!s.ivl){const m=Math.max(1,Math.round((s.due-s.last)/MIN));return m+' min'}const f=x=>x.toFixed(1).replace('.0','');return s.ivl<30?s.ivl+' d':s.ivl<365?f(s.ivl/30)+' mo':f(s.ivl/365)+' y'};

// ---------- queue ----------
let scope=null; // {sid, c?} while training one file or chapter
const card=p=>C[p.sid][p.id];
const newLeft=()=>Math.max(0,(+M.set.newPer||0)-(M.nd.d===dstr()?M.nd.n:0));
function* pool(){for(const s of scope?[SETS[scope.sid]]:live()){if(!s||!PZ[s.id])continue;for(const p of PZ[s.id])if(!scope||scope.c===undefined||p.c===scope.c)yield p}}
function counts(){const now=Date.now(),eod=dayStart(1);let due=0,later=0,nw=0,next=0;
 for(const p of pool()){const c=card(p);if(!c){if(scope||SETS[p.sid].on!==false)nw++;continue}if(c.due<=now)due++;else{if(!c.ivl&&c.due<eod)later++;if(!next||c.due<next)next=c.due}}
 return{due,later,nw:scope?nw:Math.min(newLeft(),nw),next}}
function pickNew(){let best=null,bx=2;for(const s of scope?[SETS[scope.sid]]:live()){if(!s||!PZ[s.id]||!scope&&s.on===false)continue;const a=PZ[s.id];
  for(let i=0;i<a.length;i++){const p=a[i];if(card(p)||scope&&scope.c!==undefined&&p.c!==scope.c)continue;const x=M.set.order==='mix'?(Math.imul(i+1,2654435761)>>>0)/4294967296:(i+.5)/a.length;if(x<bx){bx=x;best=p}if(M.set.order!=='mix')break}}return best}
function nextPuzzle(avoid){const now=Date.now();let best=null,soon=null;
 for(const p of pool()){const c=card(p);if(!c)continue;if(c.due<=now){if(p!==avoid&&(!best||c.due<card(best).due))best=p}else if(!c.ivl&&c.due<=now+20*MIN&&(!soon||c.due<card(soon).due))soon=p}
 return best||((scope||newLeft()>0)&&pickNew())||soon||null}

// ---------- sounds ----------
let AC=null;const wake=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume()}catch(e){}};
document.addEventListener('pointerup',wake,true);
function sfx(kind){if(!M.set.sound||!AC)return;const t0=AC.currentTime+.01,out=AC.createGain();out.gain.value=.5;out.connect(AC.destination);
 const tone=(f,t,d,v,type='sine')=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)};
 const pling=(f,t,v,d)=>{tone(f,t,d,v);tone(f*1.0035,t,d*.9,v*.55);tone(f*2,t,d*.45,v*.22);tone(f*2.76,t,d*.22,v*.07)};
 if(kind==='ok')pling(1760,t0,.2,1.8);else if(kind==='win'){[1318.5,1661.2,1975.5].forEach((f,k)=>pling(f,t0+k*.08,.15,1.6));pling(2637,t0+.26,.16,2.6)}else if(kind==='mate'){tone(150,t0+.6,.28,.6);tone(74,t0+.6,.4,.7);tone(220,t0+.72,.12,.18,'triangle')}else{tone(311,t0,.32,.22,'triangle');tone(233,t0+.13,.34,.22,'triangle')}}
const MODES=[[166,.385,.0058],[317,.199,.0072],[468,.886,.0066],[602,.5,.005],[705,.469,.0047],[925,1,.0056],[1065,.453,.0052],[1313,.478,.0055],[1577,.05,.0166],[1846,.146,.0049],[1959,.074,.0064],[2444,.117,.003]];let mBuf=null;
function moveSfx(){if(!M.set.sound||!AC)return;if(!mBuf){const sr=AC.sampleRate,n=Math.floor(sr*.16);mBuf=AC.createBuffer(1,n,sr);const x=mBuf.getChannelData(0);MODES.forEach(([f,a,tau],j)=>{for(let i=0;i<n;i++){const t=i/sr;x[i]+=a*Math.sin(6.2832*f*t+j*1.7)*Math.exp(-t/tau)*Math.min(1,t/.0008)}});let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));for(let i=0;i<n;i++)x[i]*=.85/pk}
 const s=AC.createBufferSource(),g=AC.createGain();s.buffer=mBuf;g.gain.value=.3;s.connect(g);g.connect(AC.destination);s.start()}

// ---------- views ----------
let view='home',P=null,token=0,openSet=null,tT=null;
const board=Board($('board'),Chess),hBoard=Board($('hBoard'),Chess);
const toast=t=>{$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tT);tT=setTimeout(()=>$('toast').hidden=true,2800)};
const VIEWS={home:'vHome',files:'vFiles',prog:'vProg',set:'vSet',play:'vPlay'};
function show(v){view=v;token++;for(const k in VIEWS)$(VIEWS[k]).hidden=k!==v;$('tabs').hidden=v==='play'||v==='set';for(const b of $('tabs').children)b.setAttribute('aria-current',b.dataset.v===v?'page':'false');if(v!=='play'){P=null;scope=null;Engine.clear()}refresh()}
const refresh=()=>{if(view==='home')renderHome();else if(view==='files')renderFiles();else if(view==='prog')renderProg();else if(view==='set')renderSet()};
$('tabs').onclick=e=>{const b=e.target.closest('[data-v]');if(b)show(b.dataset.v)};
const learned=a=>a.filter(p=>(card(p)||{}).st==='review').length;
const whenTxt=t=>{const m=Math.round((t-Date.now())/MIN);return m<60?'in '+Math.max(1,m)+' min':t<dayStart(1)?'later today':t<dayStart(2)?'tomorrow':'in '+Math.round((t-dayStart(0))/DAY)+' days'};
const firstSide=p=>{const s=p.f.split(' ')[1];return p.k?(s==='w'?'b':'w'):s};
const streak=()=>{let st=0;for(let i=M.days[dstr()]?0:1;M.days[dstr(-i)];i++)st++;return st};
const seg=(id,parts)=>{const t=parts.reduce((x,p)=>x+p[0],0);$(id).hidden=!t;$(id).innerHTML=parts.filter(p=>p[0]).map(([n,c])=>'<i class="'+c+'" style="flex:'+n+'"></i>').join('')};
const dueNow=a=>a.filter(p=>card(p)&&card(p).due<=Date.now()).length;
function renderHome(){const ls=live(),any=ls.length>0;$('hHero').hidden=!any;$('hEmpty').hidden=any;const st=streak();$('hStreak').textContent=any&&st>1?st+' days in a row':'';
 if(any){const k=counts(),n=nextPuzzle(),tot=k.due+k.nw;$('hTotal').textContent=tot;$('hWord').textContent=tot===1?'puzzle today':'puzzles today';
  $('hLater').textContent=tot?'about '+Math.max(1,Math.round(tot*.7))+' min':k.next?'next review '+whenTxt(k.next):'turn on a file to get new ones';
  seg('hSeg',[[k.due,''],[k.nw,'n']]);$('hKey').innerHTML=tot?'<span>'+k.due+' to review</span><span>'+k.nw+' new</span>':'';
  $('bStart').disabled=!n;$('bStart').textContent=n?(tot?'Train':'Continue'):'Done for today';
  const p=n||PZ[ls[0].id][0];hBoard.set(p.f,{orient:firstSide(p)})}
 $('hSets').innerHTML=ls.map(s=>'<button class="fr'+(s.on===false?' off':'')+'" data-s="'+esc(s.id)+'"><span>'+esc(s.name)+'</span><small>'+Math.round(100*learned(PZ[s.id])/PZ[s.id].length)+' %</small></button>').join('')}
function renderFiles(){$('bBooks2').hidden=!!(PZ.ratsma&&PZ.seirawan);$('fSets').innerHTML=live().map(s=>{const a=PZ[s.id],l=learned(a),d=dueNow(a);return '<button class="row'+(s.on===false?' off':'')+'" data-s="'+esc(s.id)+'"><span>'+esc(s.name)+'</span><span>'+l+' of '+a.length+'</span><small>'+(s.on===false?'New puzzles are off':d?d+' to review now':'Nothing to review now')+'</small><span class="bar"><i style="width:'+100*l/a.length+'%"></i></span></button>'}).join('')||'<p class="muted">No files yet.</p>'}
function renderProg(){const ls=live();let ok=0,n=0,l=0,lr=0,all=0;const wk=[0,0,0,0,0,0,0];for(let i=0;i<30;i++){const d=M.days[dstr(-i)];if(d){ok+=d.ok;n+=d.n}}
 for(const s of ls)for(const p of PZ[s.id]){all++;const c=card(p);if(!c)continue;if(c.st==='review')l++;else lr++;for(let i=0;i<7;i++)if(c.due<dayStart(i+1)){wk[i]++;break}}
 const st=streak();$('hStats').innerHTML='<div><b>'+l+'</b><span>learned</span></div><div><b>'+(n?Math.round(100*ok/n)+' %':'–')+'</b><span>first try, 30 days</span></div><div><b>'+st+'</b><span>'+(st===1?'day':'days')+' in a row</span></div>';
 const mx=Math.max(1,...wk);$('gWeek').innerHTML=wk.map((x,i)=>{const d=new Date();d.setDate(d.getDate()+i);return '<div'+(i?'':' class="on"')+'><small>'+x+'</small><i style="height:'+Math.round(2+88*x/mx)+'px"></i><span>'+(i?d.toLocaleDateString('en',{weekday:'short'}):'Today')+'</span></div>'}).join('');
 seg('gSeg',[[l,''],[lr,'n'],[all-l-lr,'z']]);$('gKey').innerHTML='<span><i></i>'+l+' learned</span><span><i class="n"></i>'+lr+' learning</span><span><i class="z"></i>'+(all-l-lr)+' new</span>'}
let setFrom='home';for(const id of['hSets','fSets'])$(id).onclick=e=>{const b=e.target.closest('[data-s]');if(b){openSet=b.dataset.s;setFrom=view;show('set')}};
function renderSet(){const s=SETS[openSet];if(!s||!PZ[openSet])return show('home');const a=PZ[openSet];$('sName').textContent=s.name;$('sSum').textContent=pl(a.length,'puzzle')+', '+learned(a)+' learned, '+a.filter(p=>!card(p)).length+' not started';$('sOn').checked=s.on!==false;
 $('sCh').innerHTML=s.ch.map((c,i)=>{const x=a.filter(p=>p.c===i);if(!x.length)return'';const l=learned(x);return '<button class="row" data-c="'+i+'"><span>'+esc(c)+'</span><span>'+l+' of '+x.length+'</span><span class="bar"><i style="width:'+100*l/x.length+'%"></i></span></button>'}).join('')}
$('bSetBack').onclick=()=>show(setFrom);
$('sOn').onchange=e=>{const s=SETS[openSet];s.on=e.target.checked;s.upd=Date.now();touch('set~'+s.id)};
let backTo='home';const go=(sc,b)=>{scope=sc;backTo=b;Engine.start();const p=nextPuzzle();if(!p){scope=null;toast('Nothing left to train here right now.');return}view='play';for(const id of['vHome','vSet'])$(id).hidden=true;$('tabs').hidden=true;$('vPlay').hidden=false;startPuzzle(p)};
$('sCh').onclick=e=>{const b=e.target.closest('[data-c]');if(b)go({sid:openSet,c:+b.dataset.c},'set')};
$('bSetTrain').onclick=()=>go({sid:openSet},'set');
$('bStart').onclick=$('hBoardBtn').onclick=()=>{if(nextPuzzle())go(null,'home')};
$('bQuit').onclick=()=>show(backTo);$('bFlip').onclick=()=>board.flip();

// ---------- play ----------
function startPuzzle(p){const my=++token;Engine.clear();const all=p.u.split(' '),k=p.k?1:0;let n=all.length;if((n-1)%2!==k)n--; // end on my own move
 const g=new Chess(p.f),fens=[g.fen()],mv=[];for(const u of all.slice(0,Math.max(n,k+1))){mv.push(uciMove(g,u));fens.push(g.fen())}
 P={p,k,u:all.slice(0,mv.length),mv,fens,ply:0,miss:0,help:0,wrong:[],done:false,view:0,base:{},old:card(p)};
 const me=firstSide(p);P.me=me;$('pTurn').querySelector('i').className=me==='b'?'b':'';$('pTurn').querySelector('span').textContent=sideName(me)+' to play';
 const c=counts();$('pLeft').textContent=(c.due+c.nw||1)+' left';
 $('pMsg').innerHTML='';$('pAfter').hidden=true;$('fSolve').hidden=false;$('fDone').hidden=true;$('bHint').disabled=$('bShow').disabled=false;$('pInfo').scrollTop=0;$('wOut').innerHTML='';
 board.onMove=m=>onMove(m,my);board.set(p.f,{orient:me,interactive:!k});
 if(k)setTimeout(()=>{if(my===token)reply()},600);else warm()}
const setAt=(i,o={})=>board.set(P.fens[i],{last:i?[P.mv[i-1].from,P.mv[i-1].to]:null,...o});
function reply(){P.ply++;setAt(P.ply,{interactive:true,anim:P.mv[P.ply-1]});moveSfx();warm()}
const msg=(cls,t,b)=>{$('pMsg').innerHTML='<div class="msg '+cls+'"><b>'+esc(t)+'</b>'+(b?'<span>'+esc(b)+'</span>':'')+'</div>'};
// engine score after a move, seen from the side that moved. Mate = 100000 - moves
async function after(fen,depth,ms){const g=new Chess(fen);if(g.isCheckmate())return{v:1e5,pv:[]};if(g.isStalemate()||g.isInsufficientMaterial())return{v:0,pv:[]};const r=await Engine.eval(fen,depth,ms);if(!r)return null;return{v:r.mate!==undefined?(r.mate>0?-1e5+r.mate:1e5+r.mate):-r.cp,pv:r.pv}}
function warm(){P.base[P.ply]=after(P.fens[P.ply+1],12,900)}
const isM=v=>Math.abs(v)>9e4;
async function alsoWorks(u,fen){const alt=P.p.a&&P.p.a[P.ply];if(alt&&alt.split(' ').includes(u))return true;if(!Engine.ready)return false;
 const both=Promise.all([P.base[P.ply],after(fen,12,900)]),r=await Promise.race([both,new Promise(x=>setTimeout(x,2200))]);if(!r||!r[0]||!r[1])return false;
 const [b,m]=[r[0].v,r[1].v];return isM(b)&&b>0?isM(m)&&m>0:m>=b-40}
async function onMove(m,my){if(my!==token||P.done)return;moveSfx();const u=m.from+m.to+(m.promotion||''),i=P.ply;
 if(u===P.u[i]||m.san.includes('#')){if(u!==P.u[i]){P.u=P.u.slice(0,i).concat(u);P.mv=P.mv.slice(0,i).concat(m);P.fens=P.fens.slice(0,i+1).concat(board.fen)}
  P.ply++;if(P.ply>=P.u.length)return finish();$('pMsg').innerHTML='';board.lock();setTimeout(()=>{if(my===token)reply()},420);return}
 board.lock();$('bHint').disabled=$('bShow').disabled=true;const slow=setTimeout(()=>{if(my===token)msg('','Checking your move…')},500);
 const ok=await alsoWorks(u,board.fen);clearTimeout(slow);if(my!==token)return;
 if(ok)msg('alt',m.san+' also works','The file wants a different move. Look for it, no penalty.');
 else{P.miss++;if(!P.wrong.some(w=>w.i===i&&w.u===u))P.wrong.push({i,u,san:m.san});board.flash('no');sfx('no');msg('no','Not '+m.san,'Try again.')}
 setTimeout(()=>{if(my!==token)return;setAt(i,{interactive:true});$('bHint').disabled=P.hint===i+'b';$('bShow').disabled=false},ok?900:650)}
$('bHint').onclick=()=>{if(!P||P.done||!board.interactive)return;P.help++;const i=P.ply;if(P.hint!==i+'a'&&!P.h1){P.h1=true;P.hint=i+'a';const s=SETS[P.p.sid],ch=s.ch[P.p.c];const nt=i===P.k&&P.p.m&&P.p.m[0]||'';msg('',ch&&ch!=='All puzzles'?ch:P.p.t||'Look for checks and captures',nt||(ch!=='All puzzles'&&P.p.t!==ch?P.p.t:''))}
 else{P.hint=i+'b';board.hint(P.u[i].slice(0,2));$('bHint').disabled=true}};
$('bShow').onclick=()=>{if(!P||P.done||!board.interactive)return;P.help++;board.play(P.u[P.ply])};
function finish(){const p=P.p,clean=!P.miss&&!P.help,mate=board.mate();if(mate)sfx('mate');P.done=true;P.now=Date.now();board.lock();board.onMove=null;Engine.clear();
 if(clean){board.flash('gold');sfx('win');msg('gold',mate?'Checkmate':'Solved','First try, no help.')}else{board.flash('ok');sfx('ok');msg('',mate?'Checkmate':'Line finished',[P.miss?pl(P.miss,'wrong move'):'',P.help?(P.miss?'used help':'Used help'):''].filter(Boolean).join(', ')+'. It comes back soon.')}
 // saved right away, so closing the app loses nothing; a different grade replaces it
 P.all=schedAll(P.old,P.now);setGrade(clean?3:1);const t=dstr();if(!P.old&&!scope){if(M.nd.d!==t)M.nd={d:t,n:0};M.nd.n++}const d=M.days[t]=M.days[t]||{n:0,ok:0};d.n++;if(clean)d.ok++;touch('meta');
 $('fSolve').hidden=true;$('fDone').hidden=false;$('pAfter').hidden=false;$('pInfo').scrollTop=0;
 const s=SETS[p.sid];$('pMeta').textContent=[s.name,s.ch[p.c]!=='All puzzles'?s.ch[p.c]:'',p.t!==s.ch[p.c]?p.t:''].filter(Boolean).join(' · ');
 $('wChips').innerHTML=P.wrong.map((w,k)=>'<button data-k="'+k+'">'+esc(label(w.i,w.san))+'?</button>').join('');$('pWhy').hidden=false;P.view=P.u.length;renderAfter()}
function setGrade(G){P.grade=G;C[P.p.sid][P.p.id]=P.all[G-1];touch('pr~'+P.p.sid+'~'+Math.floor(P.p.i/CH));$('pGrades').innerHTML=['Again','Hard','Good','Easy'].map((l,k)=>'<button data-g="'+(k+1)+'" aria-pressed="'+(G===k+1)+'">'+l+'<small>'+fmtIvl(P.all[k])+'</small></button>').join('')}
$('pGrades').onclick=e=>{const b=e.target.closest('[data-g]');if(b)setGrade(+b.dataset.g)};
$('bNext').onclick=()=>{const n=nextPuzzle(P&&P.p);if(n)startPuzzle(n);else{const b=backTo;show(b);toast('All done here for now.')}};
const label=(i,san)=>{const f=P.p.f.split(' '),k=i+(f[1]==='b'?1:0);return (+f[5]||1)+Math.floor(k/2)+(k%2?'…':'.')+' '+san};
function renderAfter(){let h='';P.mv.forEach((m,i)=>{const b=(i+(P.p.f.split(' ')[1]==='b'?1:0))%2;if(!b||!i)h+='<span>'+label(i,'')+'</span>';h+='<button data-i="'+(i+1)+'"'+(P.view===i+1?' class="cur"':'')+'>'+esc(m.san)+'</button>'});$('pMoves').innerHTML=h;
 const n=P.p.m&&P.p.m[P.view];$('pNote').innerHTML=n?'<p>'+esc(n)+'</p>':'';$('bPrev').disabled=P.view<=0;$('bFwd').disabled=P.view>=P.u.length;
 const mine=P.view<P.u.length&&P.view%2===P.k;$('wTry').disabled=!Engine.ready||P.view<=P.k;$('wHow').textContent=!Engine.ready?'The engine is not available right now.':mine?'Play any move on the board to see the answer to it.':''}
function viewAt(i){P.view=Math.max(0,Math.min(P.u.length,i));wTok++;const mine=P.view<P.u.length&&P.view%2===P.k&&Engine.ready;setAt(P.view,{interactive:mine});const my=token,at=P.view;board.onMove=mine?m=>{if(my===token)why(at,m)}:null;renderAfter()}
$('pMoves').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&P&&P.done){$('wOut').innerHTML='';viewAt(+b.dataset.i)}};
$('bPrev').onclick=()=>{if(P&&P.done){$('wOut').innerHTML='';viewAt(P.view-1)}};$('bFwd').onclick=()=>{if(P&&P.done){$('wOut').innerHTML='';viewAt(P.view+1)}};

// ---------- why not? ----------
let wTok=0;
const words=(v,me,op)=>isM(v)?(v>0?me:op)+' '+(1e5-Math.abs(v)?'mates in '+(1e5-Math.abs(v)):'has given mate'):Math.abs(v)<60?'about equal':(v>0?me:op)+(Math.abs(v)<150?' is a bit better':' is winning')+' ('+(v>0?'+':'−')+(Math.abs(v)/100).toFixed(1)+')';
const mat=g=>{let m={w:0,b:0};for(const r of g.board())for(const q of r)if(q)m[q.color]+=VAL[q.type];return m};
$('wTry').onclick=()=>{if(!P||!P.done)return;$('wOut').innerHTML='';let i=P.view;do i--;while(i>P.k&&i%2!==P.k);viewAt(i<P.k?P.k:i)};
$('wChips').onclick=e=>{const b=e.target.closest('[data-k]');if(!b||!P||!P.done)return;const w=P.wrong[+b.dataset.k];viewAt(w.i);board.play(w.u)};
async function why(i,m){const t=++wTok,my=token,u=m.from+m.to+(m.promotion||''),me=P.me,op=me==='w'?'b':'w',fen=board.fen;moveSfx();board.lock();board.onMove=null;
 if(u===P.u[i]){$('wOut').innerHTML='<div class="msg gold"><b>'+esc(label(i,m.san))+' is the right move</b></div>';setTimeout(()=>{if(t===wTok&&my===token)viewAt(i+1)},700);return}
 $('wOut').innerHTML='<div class="msg"><b>Looking at '+esc(m.san)+'…</b></div>';$('wOut').scrollIntoView({block:'nearest'});
 const [r,b]=await Promise.all([after(fen,15,2500),after(P.fens[i+1],13,1200)]);if(t!==wTok||my!==token)return;
 if(!r){$('wOut').innerHTML='<div class="msg"><b>The engine gave no answer.</b></div>';return}
 const g=new Chess(P.fens[i]),m0=mat(g);uciMove(g,u);const st=[{fen:g.fen(),mv:m}],sans=[];for(const x of r.pv.slice(0,7)){let q=null;try{q=uciMove(g,x)}catch(e){}if(!q)break;sans.push(q.san);st.push({fen:g.fen(),mv:q})}
 const m1=mat(g),d=(m1[me]-m0[me])-(m1[op]-m0[op]),rep=st[1]&&st[1].mv,good=b&&(isM(b.v)&&b.v>0?isM(r.v)&&r.v>0:r.v>=b.v-40);
 const s=[];if(rep)s.push(sideName(op)+' answers '+rep.san+(rep.captured?', taking '+(rep.captured==='p'?'a pawn':'your '+PN[rep.captured]):'')+'.');if(st.length>2&&!isM(r.v))s.push(d>0?'You win only '+pl(d,'point')+' of material here.':d<0?'You lose '+pl(-d,'point')+' of material.':'Nobody wins material.');
 const w=x=>{const z=words(x,sideName(me),sideName(op));return z[0].toUpperCase()+z.slice(1)};
 $('wOut').innerHTML='<div class="msg'+(good?' alt':' no')+'"><b>'+esc(label(i,m.san))+(good?' also works':'')+'</b>'+esc((good?'':s.join(' ')+' ')+'After it: '+words(r.v,sideName(me),sideName(op))+'.')+'</div>'+(sans.length?'<p class="pv">'+esc([m.san,...sans].map((x,k)=>(i+k+(P.p.f.split(' ')[1]==='b'?1:0))%2===0||k===0?label(i+k,x):x).join(' '))+'</p>':'')+(b?'<p>Right move '+esc(label(i,P.mv[i].san))+': '+esc(words(b.v,sideName(me),sideName(op)))+'.</p>':'')+'<div class="two"><button id="wBack">Try another</button><button id="wPlay">Replay</button></div>';
 const run=k=>{const z=++wTok;const step=()=>{if(z!==wTok||my!==token)return;const x=st[k];board.set(x.fen,{last:[x.mv.from,x.mv.to],anim:x.mv});moveSfx();if(board.mate())sfx('mate');if(++k<st.length)setTimeout(step,800)};setTimeout(step,k?500:50)};
 $('wOut').scrollIntoView({block:'start'});if(st.length>1)run(1);$('wPlay').onclick=()=>run(0);$('wBack').onclick=()=>{$('wOut').innerHTML='';viewAt(i)}}
document.addEventListener('keydown',e=>{if(view!=='play'||!P||!P.done||document.querySelector('dialog[open]'))return;if(e.key==='Enter'&&e.target.tagName!=='BUTTON')$('bNext').click();else if(/^[1-4]$/.test(e.key))setGrade(+e.key);else if(e.key==='ArrowLeft')$('bPrev').click();else if(e.key==='ArrowRight')$('bFwd').click()});

// ---------- add a PGN ----------
let draft=null;
const addMode=m=>{for(const [k,id] of [['pick','aPick'],['busy','aBusy'],['prev','aPrev']])$(id).hidden=k!==m};
function openAdd(){draft=null;$('aErr').textContent='';addMode('pick');$('aT').textContent='Add a PGN';if(!$('dAdd').open)$('dAdd').showModal()}
$('bAdd').onclick=$('bAdd0').onclick=$('bAdd2').onclick=openAdd;$('bAddClose').onclick=()=>$('dAdd').close();$('bFile').onclick=()=>$('fPgn').click();
try{$('aText').value=sessionStorage.getItem('pt-draft')||''}catch(e){}$('aText').oninput=e=>{try{sessionStorage.setItem('pt-draft',e.target.value)}catch(x){}};
$('fPgn').onchange=async e=>{const fs=[...e.target.files];if(!fs.length)return;const txt=[];try{for(const f of fs)txt.push(PGN.decode(await f.arrayBuffer()))}catch(x){$('aErr').textContent='That file could not be opened.';return}e.target.value='';read(txt.join('\n\n'),fs[0].name.replace(/\.[a-z0-9]+$/i,'').replace(/[_]+/g,' ').trim()+(fs.length>1?' +'+(fs.length-1):''))};
$('bPaste').onclick=()=>{const t=$('aText').value;if(!t.trim()){$('aErr').textContent='Paste some PGN text first.';return}read(t,'Pasted puzzles')};
async function read(txt,name){$('aErr').textContent='';addMode('busy');$('aBar').style.width='0';let r;try{r=await PGN.build(txt,Chess,x=>$('aBar').style.width=Math.round(x*100)+'%')}catch(e){r=null}
 if(!$('dAdd').open)return;if(!r||!r.pz.length){addMode('pick');$('aErr').textContent=!r||!r.total?'No games found. Is it a PGN file?':r.skip.game?'No puzzles here. The file has '+pl(r.skip.game,'full game')+', but a puzzle needs its own start position (a FEN tag).':'No puzzles here. None of the positions has a solution that can be played.';return}
 draft=r;r.off=new Set();$('aT').textContent='Ready to add';$('aName').value=name.slice(0,80)||'Puzzles';$('aFirst').value='auto';$('aInfo').checked=false;$('aInfoL').hidden=!r.pz.some(p=>p.info);$('aChD').hidden=r.ch.length<2;$('aChD').open=r.ch.length>1&&r.ch.length<=8;
 $('aCh').innerHTML=r.ch.map((c,i)=>'<label class="sw"><span>'+esc(c)+' <span class="muted">'+r.pz.filter(p=>p.c===i).length+'</span></span><input type="checkbox" id="ach'+i+'" data-c="'+i+'" checked></label>').join('');addMode('prev');tally()}
const chosen=()=>draft.pz.filter(p=>!draft.off.has(p.c)&&($('aInfo').checked||!p.info)&&($('aFirst').value!=='opp'||p.u.includes(' ')));
function tally(){const n=chosen().length,s=draft.skip,x=[];if(s.game)x.push(pl(s.game,'full game')+' without a start position');if(s.nomoves)x.push(pl(s.nomoves,'position')+' without a playable solution');if(s.bad)x.push(pl(s.bad,'unreadable puzzle'));if(s.dup)x.push(pl(s.dup,'duplicate'));$('aCount').textContent=pl(n,'puzzle')+'.'+(x.length?' Left out: '+x.join(', ')+'.':'');$('bSaveSet').disabled=!n;$('bSaveSet').textContent='Add '+pl(n,'puzzle')}
$('aInfo').onchange=$('aFirst').onchange=tally;$('aCh').onchange=e=>{const c=+e.target.dataset.c;e.target.checked?draft.off.delete(c):draft.off.add(c);tally()};
function addSet(id,name,ch,pz){const now=Date.now(),old=SETS[id];putPz(id,pz);C[id]={};SETS[id]={id,name,ch,n:pz.length,ts:now,upd:now,on:true,reset:old?now-1:0};delete SETS[id].del;touch(...keysOf(SETS[id]).filter(k=>!k.startsWith('pr')))}
$('bSaveSet').onclick=()=>{const first=$('aFirst').value==='opp',used=[...new Set(chosen().map(p=>p.c))].sort((a,b)=>a-b);const pz=chosen().map(p=>{const {info,...q}=p;q.c=used.indexOf(p.c);if(first)q.k=1;return q});
 addSet(Date.now().toString(36)+Math.random().toString(36).slice(2,6),$('aName').value.trim()||'Puzzles',used.map(i=>draft.ch[i]),pz);draft=null;$('aText').value='';try{sessionStorage.removeItem('pt-draft')}catch(e){}$('dAdd').close();show('home');toast(pl(pz.length,'puzzle')+' added.')};

// ---------- edit file ----------
const arm=(id,txt,fn)=>{const b=$(id);let t=0;b.onclick=()=>{if(Date.now()-t<4000){t=0;b.textContent=txt;fn();return}t=Date.now();b.textContent='Tap again to confirm';setTimeout(()=>{b.textContent=txt},4000)}};
$('bSetMenu').onclick=()=>{$('eName').value=SETS[openSet].name;$('dEdit').showModal()};$('bEditClose').onclick=()=>$('dEdit').close();
$('bRename').onclick=()=>{const s=SETS[openSet],n=$('eName').value.trim();if(n){s.name=n;s.upd=Date.now();touch('set~'+s.id)}$('dEdit').close();renderSet()};
arm('bResetSet','Start over with these puzzles',()=>{const s=SETS[openSet];s.reset=s.upd=Date.now();C[s.id]={};touch(...keysOf(s).filter(k=>!k.startsWith('pz')));$('dEdit').close();renderSet()});
arm('bDelSet','Delete file and progress',()=>{const s=SETS[openSet],ks=keysOf(s);s.del=true;s.upd=Date.now();delete PZ[s.id];delete C[s.id];touch(...ks);$('dEdit').close();show('home');toast('File deleted')});

// ---------- settings ----------
const mq=matchMedia('(prefers-color-scheme: light)');
function applySet(){const s=M.set,r=document.documentElement;r.classList.toggle('light',s.theme==='light'||s.theme==='auto'&&(r.dataset.theme?r.dataset.theme==='light':mq.matches));$('gNew').value=s.newPer;$('gRet').value=s.ret;$('gOrder').value=s.order;$('gSound').checked=s.sound;$('gTheme').value=s.theme}
mq.addEventListener('change',applySet);const themeOb=new MutationObserver(applySet);themeOb.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const bind=(id,k,lo,hi)=>$(id).onchange=e=>{const t=e.target;M.set[k]=t.type==='checkbox'?t.checked:lo!==undefined?Math.min(hi,Math.max(lo,Math.round(+t.value||0))):t.value;M.upd=Date.now();touch('meta');applySet()};
bind('gNew','newPer',0,500);bind('gRet','ret',70,97);bind('gOrder','order');bind('gSound','sound');bind('gTheme','theme');
$('bSet').onclick=()=>{$('gMsg').textContent='';syncText();$('dSet').showModal()};$('bSetClose').onclick=()=>$('dSet').close();$('dSet').addEventListener('close',refresh);
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)d.close()}));
let DL=null;
$('bExport').onclick=async()=>{const data=JSON.stringify({app:'pocket-tactics',meta:M,sets:live().map(s=>({set:s,pz:PZ[s.id],cards:C[s.id]}))}),filename='tactics-backup-'+dstr()+'.json';
 const f=[new File([data],filename,{type:'application/json'}),new File([data],filename.replace('.json','.txt'),{type:'text/plain'})].find(f=>navigator.canShare&&navigator.canShare({files:[f]}));
 try{if(f&&matchMedia('(pointer:coarse)').matches)await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click()}$('gMsg').textContent='Backup made.'}catch(e){$('gMsg').textContent='The backup was not saved.'}};
$('bImport').onclick=()=>$('fBack').click();
$('fBack').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const r=JSON.parse(await f.text());
  if(r.app==='pocket-tactics'){for(const x of r.sets){const s=x.set;if(!PZ[s.id])addSet(s.id,s.name,s.ch,x.pz);SETS[s.id].reset=0;Object.assign(C[s.id],Object.fromEntries(Object.entries(x.cards).filter(([id,c])=>!C[s.id][id]||C[s.id][id].last<c.last)));touch(...keysOf(SETS[s.id]).filter(k=>!k.startsWith('pz')))}mergeDoc('meta',r.meta);touch('meta');$('gMsg').textContent='Backup loaded.'}
  else throw 0;applySet();renderHome()}catch(x){$('gMsg').textContent='That is not a backup from this page.'}};

// ---------- start ----------
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(fT);flush()}else{if(AC)AC.resume().catch(()=>{});refresh();if(synced&&Date.now()-lastPull>60000)pull()}});
setInterval(()=>{if(view==='home'&&!document.querySelector('dialog[open]'))renderHome()},60000);
(async()=>{applySet();await idbOpen();const all=await idbAll(),ks=Object.keys(all).sort((a,b)=>rank(a)-rank(b));for(const k of ks)if(rank(k)<3)mergeDoc(k,all[k]);assemble();for(const k of ks)if(rank(k)===3)mergeDoc(k,all[k]);assemble();applySet();show('home');
 syncText()})();


// ---------- the two books, locked with a code (AES-GCM) ----------
async function unlockBooks(code){const b=new Uint8Array(await(await fetch('books.bin')).arrayBuffer()),W=crypto.subtle;
 const base=await W.importKey('raw',new TextEncoder().encode(code.toLowerCase().replace(/[^a-z0-9]/g,'')),'PBKDF2',false,['deriveKey']);
 const key=await W.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b.slice(0,16),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt']);
 let t;try{t=await W.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28))}catch(e){return false}
 for(const s of JSON.parse(new TextDecoder().decode(t)).sets.reverse())if(!PZ[s.id])addSet(s.id,s.name,s.ch,s.pz);return true}
$('bBooks').onclick=$('bBooks2').onclick=()=>{$('bkErr').textContent='';$('bkCode').value='';$('dBooks').showModal()};
$('bkClose').onclick=()=>$('dBooks').close();$('bkCode').onkeydown=e=>{if(e.key==='Enter')$('bkGo').click()};
$('bkGo').onclick=async()=>{if(!$('bkCode').value.trim()){$('bkErr').textContent='Type the code first.';return}$('bkGo').disabled=true;$('bkErr').textContent='';
 try{if(await unlockBooks($('bkCode').value)){$('dBooks').close();show('home');toast('Books added')}else $('bkErr').textContent='That code is not right.'}catch(e){$('bkErr').textContent='The books could not be loaded. Try again with internet.'}$('bkGo').disabled=false};

// ---------- offline ----------
const offText=t=>{$('gOff').textContent=t;$('hOff').textContent=t};
if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{if(!navigator.serviceWorker.controller)offText('Offline use could not be set up. Open the app again with internet.')});
 if(!navigator.serviceWorker.controller)offText('Getting ready for offline use…');navigator.serviceWorker.ready.then(()=>offText('Ready to use offline.'))}
else offText('This browser cannot keep the app offline.');
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
