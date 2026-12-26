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
const SET0={newPer:10,ret:90,order:'book',sound:true,slide:true,fall:true,train:{by:'r',mo:''},storm:{t:3,mo:''},dots:true,me:Hero.BASE};
let M={upd:0,set:{...SET0},days:{},nd:{d:'',n:0},best:{},runs:[]}; // best: high scores of the two games, runs: the latest storm runs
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
  const best={...b.best};for(const k in a.best||{})if(!best[k]||(k==='knight'?a.best[k]<best[k]:a.best[k]>best[k]))best[k]=a.best[k];
  const runs=[...new Map([...(b.runs||[]),...(a.runs||[])].map(x=>[x.t,x])).values()].sort((x,y)=>x.t-y.t).slice(-100);
  M={upd:nw.upd||0,set:{...SET0,...nw.set},days:JSON.parse(JSON.stringify(days)),nd:{...nd},best,runs};return JSON.stringify([M.set,M.nd])!==JSON.stringify([{...SET0,...r.set},r.nd])||Object.keys(best).some(k=>best[k]!==(r.best||{})[k])||runs.length>(r.runs||[]).length||Object.keys(M.days).some(d=>!r.days[d]||r.days[d].n<M.days[d].n)}
 if(t==='set'){const a=SETS[sid];if(!a||(r.upd||0)>a.upd){SETS[sid]=JSON.parse(JSON.stringify(r));delete SETS[sid].k;return false}return a.upd>(r.upd||0)}
 if(t==='pz'){(PARTS[sid]=PARTS[sid]||{})[k]=r.json;return false}
 if(t==='pr'){const o=JSON.parse(r.json),c=C[sid]=C[sid]||{},from=(SETS[sid]||{}).reset||0;let more=false;
  for(const id in o)if(o[id].last>from&&(!c[id]||o[id].last>c[id].last))c[id]=o[id];
  if(PZ[sid])for(const p of cut(sid,+k))if(c[p.id]&&(!o[p.id]||o[p.id].last<c[p.id].last))more=true;return more}}
let PARTS={};
function assemble(){for(const sid in SETS){const s=SETS[sid];if(s.del){delete PZ[sid];delete C[sid];continue}
  if(PARTS[sid]&&(!PZ[sid]||PZ[sid].length<s.n)){const out=[];let ok=true;for(let k=0;k*CH<s.n;k++){if(!PARTS[sid][k]){ok=false;break}out.push(...JSON.parse(PARTS[sid][k]))}if(ok)putPz(sid,out)}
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
let scope=null,mixed=false,free=false; // {sid, c?} while training one file or chapter, {mo} for themes. mixed: new puzzles in random order. free: goes on with extra puzzles when today's list is done
const inScope=p=>!scope||(scope.ids?scope.ids.has(p.id):scope.sid?scope.c===undefined||p.c===scope.c:[...motOf(p)].some(c=>scope.mo.includes(c)));
const scopeSets=()=>scope&&scope.sid?[SETS[scope.sid]]:live();
const card=p=>C[p.sid][p.id];
const newLeft=()=>Math.max(0,(+M.set.newPer||0)-(M.nd.d===dstr()?M.nd.n:0));
function* pool(){for(const s of scopeSets()){if(!s||!PZ[s.id])continue;for(const p of PZ[s.id])if(inScope(p))yield p}}
function counts(){const now=Date.now(),eod=dayStart(1);let due=0,later=0,nw=0,next=0;
 for(const p of pool()){const c=card(p);if(!c){if(scope&&scope.sid||SETS[p.sid].on!==false)nw++;continue}if(c.due<=now)due++;else{if(!c.ivl&&c.due<eod)later++;if(!next||c.due<next)next=c.due}}
 return{due,later,nw:scope?nw:Math.min(newLeft(),nw),next}}
function pickNew(){let best=null,bx=2;const mix=M.set.order==='mix'||mixed;for(const s of scopeSets()){if(!s||!PZ[s.id]||!(scope&&scope.sid)&&s.on===false)continue;const a=PZ[s.id];
  for(let i=0;i<a.length;i++){const p=a[i];if(card(p)||!inScope(p))continue;const x=mix?(Math.imul(i+1,2654435761)>>>0)/4294967296:(i+.5)/a.length;if(x<bx){bx=x;best=p}if(!mix)break}}return best}
function nextPuzzle(avoid){if(scope&&scope.kind)return nextStop(avoid);const now=Date.now();let best=null,soon=null;
 for(const p of pool()){const c=card(p);if(!c)continue;if(c.due<=now){if(p!==avoid&&(!best||c.due<card(best).due))best=p}else if(!c.ivl&&c.due<=now+20*MIN&&(!soon||c.due<card(soon).due))soon=p}
 return best||((scope||newLeft()>0)&&pickNew())||(free&&pickFree(avoid))||soon||null}
// a stop or a chapter test from the map. A stop is over when all its puzzles are solved, a finished one is played through once more, a test has a fixed list
const solved=p=>{const c=card(p);return!!c&&(c.st!=='learn'||c.step>0||c.due-c.last>2*MIN)},isDue=p=>{const c=card(p);return!!c&&(c.st==='relearn'||c.st==='review'&&c.due<=Date.now())};
function nextStop(avoid){const L=scope.list;if(scope.kind==='test'||scope.again)return L[scope.at]||null;const o=(a,b)=>card(a).due-card(b).due;
 return L.filter(p=>card(p)&&isDue(p)&&p!==avoid).sort(o)[0]||L.find(p=>!card(p))||L.filter(p=>card(p)&&!solved(p)&&p!==avoid).sort(o)[0]||L.find(p=>card(p)&&(!solved(p)||isDue(p)))||null}
// extra puzzles: any puzzle at random. First the ones not seen today, then the ones done today, last the ones that come back within minutes
const played=new Set();
function pickFree(avoid){const a=[[],[],[]],t0=dayStart(0);for(const p of pool()){const c=card(p);if(!c&&!scope&&SETS[p.sid].on===false)continue;a[p===avoid||c&&!c.ivl?2:played.has(p)||c&&c.last>=t0?1:0].push(p)}const x=a.find(x=>x.length);return x?x[Math.random()*x.length|0]:null}

// ---------- sounds ----------
let AC=null;const wake=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume()}catch(e){}};
document.addEventListener('pointerup',wake,true);
function sfx(kind){if(!M.set.sound||!AC)return;const t0=AC.currentTime+.01,out=AC.createGain();out.gain.value=.5;out.connect(AC.destination);
 const tone=(f,t,d,v,type='sine')=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)};
 const pling=(f,t,v,d)=>{tone(f,t,d,v);tone(f*1.0035,t,d*.9,v*.55);tone(f*2,t,d*.45,v*.22);tone(f*2.76,t,d*.22,v*.07)};
 if(kind==='ok')pling(1760,t0,.2,1.8);else if(kind==='win'){[1318.5,1661.2,1975.5].forEach((f,k)=>pling(f,t0+k*.08,.15,1.6));pling(2637,t0+.26,.16,2.6)}else if(kind==='pt')tone(1174.7,t0,.22,.12);else if(kind==='mate'){tone(150,t0+.6,.28,.6);tone(74,t0+.6,.4,.7);tone(220,t0+.72,.12,.18,'triangle')}else{tone(311,t0,.32,.22,'triangle');tone(233,t0+.13,.34,.22,'triangle')}}
const MODES=[[166,.385,.0058],[317,.199,.0072],[468,.886,.0066],[602,.5,.005],[705,.469,.0047],[925,1,.0056],[1065,.453,.0052],[1313,.478,.0055],[1577,.05,.0166],[1846,.146,.0049],[1959,.074,.0064],[2444,.117,.003]];let mBuf=null;
function moveSfx(){if(!M.set.sound||!AC)return;if(!mBuf){const sr=AC.sampleRate,n=Math.floor(sr*.16);mBuf=AC.createBuffer(1,n,sr);const x=mBuf.getChannelData(0);MODES.forEach(([f,a,tau],j)=>{for(let i=0;i<n;i++){const t=i/sr;x[i]+=a*Math.sin(6.2832*f*t+j*1.7)*Math.exp(-t/tau)*Math.min(1,t/.0008)}});let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));for(let i=0;i<n;i++)x[i]*=.85/pk}
 const s=AC.createBufferSource(),g=AC.createGain();s.buffer=mBuf;g.gain.value=.3;s.connect(g);g.connect(AC.destination);s.start()}

// ---------- views ----------
let view='home',P=null,token=0,openSet=null,tT=null;
const board=Board($('board'),Chess);
const toast=t=>{$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tT);tT=setTimeout(()=>$('toast').hidden=true,2800)};
const hero1=Hero.live($('cv'));try{localStorage.removeItem('pocket-tactics-figure')}catch(e){}
const VIEWS={home:'vHome',files:'vFiles',prog:'vProg',set:'vSet',play:'vPlay',train:'vTrain',storm:'vStorm',run:'vRun',end:'vEnd',knight:'vKnight',char:'vChar',map:'vMap'},TABS=['home','files','prog'];
function reveal(v){view=v;for(const k in VIEWS)$(VIEWS[k]).hidden=k!==v;$('tabs').hidden=!TABS.includes(v);if(v==='home')hero1.run()}
function show(v){token++;if(v!=='run')stopRun();if(v!=='knight')stopKnight();reveal(v);for(const b of $('tabs').children)b.setAttribute('aria-current',b.dataset.v===v?'page':'false');if(v!=='play'){P=null;scope=null;mixed=free=false;Engine.clear()}refresh()}
const refresh=()=>{if(view==='home')renderHome();else if(view==='files')renderFiles();else if(view==='prog')renderProg();else if(view==='set')renderSet();else if(view==='map')renderMap()};
$('tabs').onclick=e=>{const b=e.target.closest('[data-v]');if(b)show(b.dataset.v)};
const learned=a=>a.filter(p=>(card(p)||{}).st==='review').length;
const whenTxt=t=>{const m=Math.round((t-Date.now())/MIN);return m<60?'in '+Math.max(1,m)+' min':t<dayStart(1)?'later today':t<dayStart(2)?'tomorrow':'in '+Math.round((t-dayStart(0))/DAY)+' days'};
const firstSide=p=>{const s=p.f.split(' ')[1];return p.k?(s==='w'?'b':'w'):s};
const streak=()=>{let st=0;for(let i=M.days[dstr()]?0:1;M.days[dstr(-i)];i++)st++;return st};
const seg=(id,parts)=>{const t=parts.reduce((x,p)=>x+p[0],0);$(id).hidden=!t;$(id).innerHTML=parts.filter(p=>p[0]).map(([n,c])=>'<i class="'+c+'" style="flex:'+n+'"></i>').join('')};
const dueNow=a=>a.filter(p=>card(p)&&card(p).due<=Date.now()).length;
function renderHome(){const ls=live(),any=ls.length>0;$('hHero').hidden=$('bStart').hidden=$('hBooks').hidden=!any;$('hEmpty').hidden=$('hEmpty0').hidden=any;
 if(any){const k=counts(),n=nextPuzzle(),tot=k.due+k.nw,st=streak();$('hTotal').innerHTML=tot?pl(tot,'puzzle')+'<br>for today':n?'Almost<br>done':'Done<br>for today';
  $('hKey').textContent=tot?[k.due?k.due+' to review':'',k.nw?k.nw+' new':''].filter(Boolean).join(', ')+'.':k.next?'Next review '+whenTxt(k.next)+'.':'Turn on a file to get new ones.';
  $('hLater').textContent=tot?'About '+Math.max(1,Math.round(tot*.7))+' min.':'Train goes on with extra puzzles.';$('hStreak').textContent=st>1?st+' days in a row.':''}
 const b=Object.entries(M.best).filter(([k])=>k.startsWith('3|')).map(e=>e[1]);$('hStorm').textContent=b.length?'Best '+Math.max(...b):'3 minutes';$('hKnight').textContent=M.best.knight?'Best '+M.best.knight.toFixed(1)+' s':'10 pawns';
 homeRows=ls.map(s=>{const a=PZ[s.id],l=learned(a);return '<button class="row'+(s.on===false?' off':'')+'" data-s="'+esc(s.id)+'"><span>'+esc(s.name)+'</span><span>'+l+' / '+a.length+'</span><span class="bar"><i style="width:'+100*l/a.length+'%"></i></span></button>'});fitHome()}
// the start page never scrolls: it shows as many books as there is room for, the rest is one tap away in Files
let homeRows=[];
function fitHome(){const box=$('vHome').querySelector('.scroll'),H=box.clientHeight,n=homeRows.length,over=()=>box.scrollHeight>H+1;if(!H)return;box.classList.remove('sc');
 for(let k=Math.min(n,6);k>=0;k--){$('hSets').innerHTML=homeRows.slice(0,k).join('')+(k<n?'<button class="row more" data-s=""><span>'+(k?pl(n-k,'more file'):pl(n,'file'))+'</span><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>':'');$('hBooks').hidden=!n;if(!over())return}
 $('hBooks').hidden=true;if(over()){$('hBooks').hidden=!n;box.classList.add('sc')}}
new ResizeObserver(()=>{if(view==='home')fitHome()}).observe($('vHome').querySelector('.scroll'));
function renderFiles(){$('bBooks2').hidden=!!(PZ.ratsma&&PZ.seirawan);$('fSets').innerHTML=live().map(s=>{const a=PZ[s.id],l=learned(a),d=dueNow(a);return '<button class="row'+(s.on===false?' off':'')+'" data-s="'+esc(s.id)+'"><span>'+esc(s.name)+'</span><span>'+l+' of '+a.length+'</span><small>'+(s.on===false?'New puzzles are off':d?d+' to review now':'Nothing to review now')+'</small><span class="bar"><i style="width:'+100*l/a.length+'%"></i></span></button>'}).join('')||'<p class="muted">No files yet.</p>'}
// one row per theme: how many of the puzzles seen so far were never missed
const missed=c=>c.lapses>0||c.D>6.3;
function themeStats(){const o={};for(const s of live())for(const p of PZ[s.id]){const c=card(p);if(c)for(const k of motOf(p)){const x=o[k]=o[k]||{k,n:0,ok:0};x.n++;if(!missed(c))x.ok++}}return Object.values(o).filter(x=>x.n>2&&!'OMEwo'.includes(x.k)).sort((a,b)=>a.ok/a.n-b.ok/b.n||b.n-a.n)}
let allTh=false;
const dayTxt=(o,l)=>{const d=new Date();d.setDate(d.getDate()+o);return d.toLocaleDateString('en',l||{weekday:'long',day:'numeric',month:'long'})};
function renderProg(){const ls=live();let ok=0,n=0,l=0,lr=0,all=0,w0=0,w1=0;const wk=[0,0,0,0,0,0,0];for(let i=0;i<30;i++){const d=M.days[dstr(-i)];if(d){ok+=d.ok;n+=d.n;if(i<7)w0+=d.n;else if(i<14)w1+=d.n}}
 for(const s of ls)for(const p of PZ[s.id]){all++;const c=card(p);if(!c)continue;if(c.st==='review')l++;else lr++;for(let i=0;i<7;i++)if(c.due<dayStart(i+1)){wk[i]++;break}}
 const st=streak();$('hStats').innerHTML=[[st,st===1?'day in a row':'days in a row'],[n?Math.round(100*ok/n)+' %':'–','right first try'],[l,'learned']].map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('');
 // activity, 15 weeks, Monday first
 const WK=15,dow=(new Date().getDay()+6)%7,cell=[];let mon='',pm=-1;for(let c=0;c<WK;c++){const first=-(WK-1-c)*7-dow,d=new Date();d.setDate(d.getDate()+first);const m=d.getMonth();mon+='<span>'+(m!==pm&&(c<WK-1)?d.toLocaleDateString('en',{month:'short'}):'')+'</span>';pm=m;
  for(let r=0;r<7;r++){const o=first+r,v=o<=0&&M.days[dstr(o)]||{n:0,ok:0};cell.push(o>0?'<i class="f"></i>':'<button class="q'+(v.n?v.n<5?1:v.n<12?2:v.n<25?3:4:0)+'" data-o="'+o+'" aria-label="'+dayTxt(o)+', '+pl(v.n,'puzzle')+'"></button>')}}
 $('gMon').innerHTML=mon;$('gHeat').innerHTML=cell.join('');$('gDay').innerHTML='<b>Last 7 days: '+w0+'</b><span>'+(w1?'Week before: '+w1:'')+'</span>';
 // themes, weakest first
 const th=themeStats();$('gThemes').innerHTML=(allTh?th:th.slice(0,5)).map(x=>{const q=Math.round(100*x.ok/x.n);return '<button class="tr" data-m="'+x.k+'"><span class="ti">'+ico(MOT.find(m=>m[0]===x.k)[5])+'</span><span class="tn">'+moName(x.k)+'<small>'+x.ok+' of '+x.n+' never missed</small></span><span class="tp">'+q+' %</span><span class="bar"><i style="width:'+q+'%"></i></span></button>'}).join('')||'<p class="muted">Solve at least three puzzles with the same theme and it shows up here, weakest first.</p>';$('bThAll').hidden=th.length<6;$('bThAll').textContent=allTh?'Show the weakest five':'Show all '+th.length+' themes';$('gThS').hidden=!th.length;$('gThT').textContent=th.length?'Weakest themes':'Themes';
 const mx=Math.max(1,...wk);$('gWeek').innerHTML=wk.map((x,i)=>'<div'+(i?'':' class="on"')+'><small>'+x+'</small><i style="height:'+Math.round(2+88*x/mx)+'px"></i><span>'+(i?dayTxt(i,{weekday:'short'}):'Today')+'</span></div>').join('');
 seg('gSeg',[[l,''],[lr,'n'],[all-l-lr,'z']]);$('gKey').innerHTML=[['',l,'Learned'],['n',lr,'Learning'],['z',all-l-lr,'Not started']].map(x=>'<span><i class="'+x[0]+'"></i>'+x[2]+'<b>'+x[1]+'</b></span>').join('');
 // games
 const rs=M.runs.slice(-12),mr=Math.max(1,...rs.map(r=>r.s)),b3=Math.max(0,...Object.entries(M.best).filter(([k])=>k!=='knight'&&!k.startsWith('t|')).map(e=>e[1]));
 $('gGames').innerHTML='<div class="gb"><span>Puzzle storm<small>'+(rs.length?'Your latest '+(rs.length>1?rs.length+' runs':'run'):'No runs yet')+'</small></span><b>'+(b3||'–')+'<small>best</small></b></div>'+(rs.length>1?'<div class="runs">'+rs.map(r=>'<div'+(r.s===mr?' class="on"':'')+'><small>'+r.s+'</small><i style="height:'+Math.round(3+62*r.s/mr)+'px"></i></div>').join('')+'</div>':'')+'<div class="gb"><span>Knight dash<small>10 pawns</small></span><b>'+(M.best.knight?M.best.knight.toFixed(1)+' s':'–')+'<small>best</small></b></div>'}
$('gHeat').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const o=+b.dataset.o,v=M.days[dstr(o)]||{n:0,ok:0};$('gHeat').querySelectorAll('.at').forEach(x=>x.classList.remove('at'));b.classList.add('at');$('gDay').innerHTML='<b>'+(o?dayTxt(o):'Today')+'</b><span>'+(v.n?pl(v.n,'puzzle')+', '+Math.round(100*v.ok/v.n)+' % right':'No puzzles')+'</span>'};
$('bThAll').onclick=()=>{allTh=!allTh;renderProg()};
$('gThemes').onclick=e=>{const b=e.target.closest('[data-m]');if(b){mixed=true;go({mo:b.dataset.m},'prog')}};
let setFrom='home';for(const id of['hSets','fSets'])$(id).onclick=e=>{const b=e.target.closest('[data-s]');if(b){if(!b.dataset.s)return show('files');openSet=b.dataset.s;setFrom=view;mapAt=mapMe=null;show('map')}};
function renderSet(){const s=SETS[openSet];if(!s||!PZ[openSet])return show('home');const a=PZ[openSet];$('sName').textContent=s.name;$('sSum').textContent=pl(a.length,'puzzle')+', '+learned(a)+' learned, '+a.filter(p=>!card(p)).length+' not started';$('sOn').checked=s.on!==false;
 $('sCh').innerHTML=s.ch.map((c,i)=>{const x=a.filter(p=>p.c===i);if(!x.length)return'';const l=learned(x);return '<button class="row" data-c="'+i+'"><span>'+esc(c)+'</span><span>'+l+' of '+x.length+'</span><span class="bar"><i style="width:'+100*l/x.length+'%"></i></span></button>'}).join('')}
$('bSetBack').onclick=()=>show('map');
$('sOn').onchange=e=>{const s=SETS[openSet];s.on=e.target.checked;s.upd=Date.now();touch('set~'+s.id)};
let backTo='home';const go=(sc,b)=>{scope=sc;backTo=b;wasExtra=null;Engine.start();const p=nextPuzzle();if(!p){scope=null;mixed=free=false;toast('Nothing left to train here right now.');return}reveal('play');startPuzzle(p)};
$('sCh').onclick=e=>{const b=e.target.closest('[data-c]');if(b){mapAt={c:+b.dataset.c};show('map')}};
$('bSetTrain').onclick=()=>go({sid:openSet},'set');

// ---------- the map of a book ----------
const PER=5;let mapAt=null,mapMe=null,mapM=null; // mapAt: the chosen stop {k, i}, or {c} for a chapter. mapMe: where the figure stands
const testKey=(sid,c)=>'t|'+sid+'|'+c,need=n=>Math.ceil(n*.8);
function mapModel(){const s=SETS[openSet],a=PZ[openSet];const lands=s.ch.map((name,c)=>({name:name==='All puzzles'?s.name:name,c,pz:a.filter(p=>p.c===c)})).filter(l=>l.pz.length);
 for(const l of lands){l.stops=[];for(let i=0;i<l.pz.length;i+=PER){const x=l.pz.slice(i,i+PER);l.stops.push({pz:x,n:x.length,fin:x.every(solved),on:x.filter(p=>solved(p)&&!isDue(p)).length,due:x.every(p=>card(p))&&x.some(isDue)})}
  l.tn=Math.min(10,l.pz.length);l.best=M.best[testKey(openSet,l.c)]||0;l.won=l.best>=need(l.tn);l.ok=l.pz.filter(solved).length;l.lit=l.best>0||l.pz.some(p=>card(p))}
 return{id:openSet,lands}}
// the newest stop, where the figure stands: after the last one that was finished here, or the first that was never solved. Reviews do not call it back
const mapStops=m=>m.lands.flatMap((l,k)=>[...l.stops,0].map((s,i)=>({k,i}))),sameStop=(a,b)=>a.k===b.k&&a.i===b.i,passed=(m,{k,i})=>{const l=m.lands[k];return l.stops[i]?l.stops[i].fin:l.won};
function mapFront(m){const T=mapStops(m),end=T.length-1,f=T.findIndex(q=>!passed(m,q));let p=Math.min(end,Math.max(f<0?end:f,M.best[testKey(m.id,'at')]||0));while(p<end&&passed(m,T[p]))p++;return T[p]}
function mapSel(){const m=mapM,l=m.lands[mapAt.k],st=l.stops[mapAt.i];if(!st){$('mStop').textContent='Chapter test';$('mInfo').textContent=l.won?'The king has fallen. Best '+l.best+' of '+l.tn+'.':(l.best?'Best '+l.best+' of '+l.tn+'. ':'')+need(l.tn)+(l.best?'':' of '+l.tn+' right')+' beats the king.';$('bMapGo').firstChild.textContent=l.best?'Take the test again':'Start the test'}
 else{const due=st.pz.filter(isDue).length,fin=st.on===st.n,nx=fin?Math.min(...st.pz.map(p=>card(p).due)):0;$('mStop').innerHTML='Stop '+(mapAt.i+1)+' of '+l.stops.length;$('mInfo').textContent=st.due?due+' to review':fin?'All solved. Next review '+whenTxt(nx)+'.':st.on?st.on+' of '+st.n+' solved':pl(st.n,'puzzle');$('bMapGo').firstChild.textContent=st.due?'Review':fin?'Train again':'Train'}
 $('bMapP').disabled=!mapAt.k&&!mapAt.i;$('bMapN').disabled=mapAt.k===m.lands.length-1&&!st}
const mapLand=k=>{const l=mapM.lands[k];$('mLand').innerHTML=esc(l.name)+'<small>'+(mapM.lands.length>1?'Chapter '+(k+1)+' of '+mapM.lands.length+', ':'')+l.ok+' of '+l.pz.length+' solved</small>';$('vMap').style.setProperty('--deep',BookMap.LANDS[k%BookMap.LANDS.length].deep);$('bMapMe').hidden=BookMap.seen()};
function renderMap(){if(!SETS[openSet]||!PZ[openSet])return show('home');const m=mapM=mapModel();
 if(mapAt&&mapAt.c!==undefined){const k=Math.max(0,m.lands.findIndex(l=>l.c===mapAt.c)),i=m.lands[k].stops.findIndex(x=>x.on<x.n);mapAt={k,i:i<0?m.lands[k].stops.length:i}}
 const f=mapFront(m),my=token;if(!mapMe||!m.lands[mapMe.k])mapMe=f;if(!mapAt||!m.lands[mapAt.k])mapAt=f;m.lands[mapAt.k].lit=m.lands[mapMe.k].lit=true;BookMap.set(m,Hero.get());BookMap.place(mapMe,mapAt);mapSel();
 // after a new stop is finished the figure jumps on
 setTimeout(()=>{if(my!==token||view!=='map'||mapM!==m)return;const n=mapFront(m);if(sameStop(n,mapMe))return;mapMe=n;m.lands[n.k].lit=true;BookMap.go(n.k,n.i,sameStop(n,mapAt))},600)}
// look at a stop: only the picture moves
function mapGo(k,i){const l=mapM.lands[k];if(!l)return;mapAt={k,i};l.lit=true;mapSel();BookMap.look(k,i);$('bMapMe').hidden=BookMap.seen()}
// a tap on a stone starts it at once
BookMap.init({pick:(k,i)=>{mapAt={k,i};mapPlay()},land:mapLand});
$('mapS').addEventListener('scroll',()=>{if(mapM)$('bMapMe').hidden=BookMap.seen()},{passive:true});
$('bMapX').onclick=()=>show(setFrom);$('bMapL').onclick=()=>show('set');$('bMapMe').onclick=()=>mapGo(mapMe.k,mapMe.i);
$('bMapP').onclick=()=>{let {k,i}=mapAt;if(--i<0){k--;i=mapM.lands[k].stops.length}mapGo(k,i)};
$('bMapN').onclick=()=>{let {k,i}=mapAt;if(++i>mapM.lands[k].stops.length){k++;i=0}mapGo(k,i)};
function mapPlay(){const l=mapM.lands[mapAt.k],st=l.stops[mapAt.i];let list,sc;
 if(st){const fin=st.on===st.n&&!st.due;list=st.pz;sc={kind:'stop',again:fin}}
 else{const x=l.pz.slice();for(let j=x.length-1;j>0;j--){const r=Math.random()*(j+1)|0;[x[j],x[r]]=[x[r],x[j]]}list=x.slice(0,l.tn);sc={kind:'test'}}
 go({...sc,sid:openSet,c:l.c,list,ids:new Set(list.map(p=>p.id)),at:0,got:0},'map')}
$('bMapGo').onclick=mapPlay;
// back on the map after a finished stop or test: the slab turns, and the next stop is ready if this was a new one
function mapBack(sc){
 if(sc.kind==='test'){const win=sc.got>=need(sc.list.length);toast(sc.got+' of '+sc.list.length+(win?' right. The king falls!':' right. The king needs '+need(sc.list.length)+'.'));if(!win)return;sfx('mate')}
 BookMap.cheer();const k=testKey(sc.sid,'at'),p=mapStops(mapM).findIndex(q=>sameStop(q,mapAt))+1;if(p>(M.best[k]||0)){M.best[k]=p;touch('meta')}
 const n=mapFront(mapM);if(!sameStop(n,mapMe)){mapAt=n;mapSel()}}

// ---------- themes, grouped as on Lichess. Letter, name, group, words in a chapter or theme name that mean it, short text, icon ----------
const MOT=[
 ['O','Opening',0,/\bopening\b/i,'A tactic in the first moves','M5 20h14M7 16h10M12 16V5M8.500 8.500L12 5l3.500 3.500'],
 ['M','Middlegame',0,/middle ?game/i,'Most pieces are still there','M4 4h16v16H4zM12 4v16M4 12h16'],
 ['E','Endgame',0,/endgame/i,'Few pieces are left','M4 4h16v16H4zM9 15l3-6 3 6z'],
 ['r','Rook endgame',0,/rook end/i,'Only rooks and pawns','M7 20h10M8.500 17V9.500h7V17M7 9.500V5h2.500v2h1.500V5h2v2h1.500V5H17v4.500z'],
 ['B','Bishop endgame',0,/bishop end/i,'Only bishops and pawns','M7 20h10M12 4.500c3 2.500 4.500 5 4.500 7.500 0 2-1.500 4-4.500 4s-4.500-2-4.500-4c0-2.500 1.500-5 4.500-7.500zM12 8.500v4M10 10.500h4'],
 ['n','Knight endgame',0,/knight end/i,'Only knights and pawns','M7 20h11M8.500 17h8.500c.8-6-.8-11-7-12.500L10 7l-4.500 5 1.500 2.500 3-1.500c1 0 1.800-.3 2.500-1-.3 2.300-3.500 3-4 5z'],
 ['Q','Queen endgame',0,/queen end/i,'Only queens and pawns','M7 20h10M7 17l-2.500-9 4.500 4 3-7 3 7 4.500-4L17 17z'],
 ['G','Queen and rook endgame',0,/queen and rook/i,'Queens, rooks and pawns','M4 20h16M5 17l-1.500-7 3 2.500L8.500 7l2 5.500 3-2.500L12 17zM15 17v-6h5v6M14.500 11V8h1.500v1.300h3V8h1.500v3'],
 ['g','Pawn endgame',0,/pawn end/i,'Only pawns','M7.500 20h9M9 20c0-3 1.500-5 1.500-7.500h3C13.500 15 15 17 15 20M12 12.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z'],
 ['A','Advanced pawn',1,/advanced pawn|passed pawn|push it|power of pawns/i,'A pawn deep in enemy land','M12 20v-7M9 13h6M12 10V3M8.500 6.500L12 3l3.500 3.500M8 20h8'],
 ['7','Attacking f2 or f7',1,/\bf2\b|\bf7\b/i,'The weak pawn next to the king','M12 12m-7.500 0a7.500 7.500 0 1015 0 7.500 7.500 0 10-15 0M12 12m-3 0a3 3 0 106 0 3 3 0 10-6 0M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4'],
 ['c','Capture the defender',1,/eliminat|remov.*defen|overload/i,'Take the piece that guards','M12 3.500l7 2.500v5.500c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6zM9 9l6 6M15 9l-6 6'],
 ['d','Discovered attack',1,/discover/i,'Step away, another attacks','M4 20L20 4M15 4h5v5M5 9l5-5M9 4h1v1'],
 ['D','Double check',1,/double check/i,'Two pieces give check at once','M4 4l6 6M20 4l-6 6M10 6v4H6M14 6v4h4M9 20h6M12 14v6'],
 ['X','Exposed king',1,/(exposed|vulnerable|weak) king|king in the/i,'A king with few defenders','M12 3v4M10 5h4M7 20h10M8 17h8l1.500-6.500a3 3 0 00-5.500-1.800 3 3 0 00-5.500 1.800z'],
 ['f','Fork',1,/double attack|\bfork/i,'One piece attacks two targets','M12 20v-7M12 13c-4 0-6-2-6-7M12 13c4 0 6-2 6-7M3.500 8.500L6 5.500l2.500 3M15.500 8.500l2.500-3 2.500 3'],
 ['h','Hanging piece',1,/undefended|hanging|free (queen|rook|knight|bishop)/i,'A piece nobody guards','M12 3v6M7 13.500a5 5 0 1010 0 5 5 0 10-10 0'],
 ['k','Kingside attack',1,/castled king|king attack|king.?side/i,'Against a king castled short','M4 12h13M12 7l5 5-5 5M20.500 5v14'],
 ['p','Pin',1,/\bpin(ned|s)?\b|crosspin|counterpin/i,'A piece that must not move','M4 20l6-6M20 4l-6 6M12 12m-3 0a3 3 0 106 0 3 3 0 10-6 0M15 4h5v5'],
 ['j','Queenside attack',1,/queen.?side/i,'Against a king castled long','M20 12H7M12 7l-5 5 5 5M3.500 5v14'],
 ['F','Sacrifice',1,/sacrific|greek gift/i,'Give material to win more','M12 20V8M7 12l5-5 5 5M5 3.500h14'],
 ['s','Skewer',1,/skewer/i,'The big piece must step aside','M3 21L21 3M9 15m-2.500 0a2.500 2.500 0 105 0 2.500 2.500 0 10-5 0M15.500 8.500m-2 0a2 2 0 104 0 2 2 0 10-4 0'],
 ['t','Trapped piece',1,/trap|no escape|stuck/i,'A piece with no way out','M5 4v16M19 4v16M5 4h14M5 20h14M10 4v16M14.500 4v16'],
 ['a','Attraction',2,/attract|magnet|decoy/i,'Pull a piece to a bad square','M6 4v8a6 6 0 1012 0V4h-4v8a2 2 0 11-4 0V4zM6 8h4M14 8h4'],
 ['l','Clearance',2,/clear/i,'Empty a square or a line','M4 12h16M4 6h5M15 6h5M4 18h5M15 18h5'],
 ['v','Defensive move',2,/defensive|\bdefend\b|prophyl/i,'Hold your position together','M12 3.500l7 2.500v5.500c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z'],
 ['e','Deflection',2,/deflect|luring|\blure/i,'Pull a guard off its duty','M4 19l8-8M12 11h8M16 7l4 4-4 4M4 5h4'],
 ['I','Interference',2,/interfer|interrupt/i,'Step between two pieces','M3 12h5M16 12h5M12 5v14M9.500 5h5M9.500 19h5'],
 ['i','Intermezzo',2,/intermed|in-between|zwischen/i,'First a threat, then the move','M4 12h4M16 12h4M12 8v8M8.500 12a3.500 3.500 0 017 0 3.500 3.500 0 01-7 0'],
 ['q','Quiet move',2,/quiet|patience/i,'No check, no capture, big threat','M19 14a7.500 7.500 0 01-9-9 7.500 7.500 0 109 9z'],
 ['x','X-ray attack',2,/x-?ray|windmill/i,'Through an enemy piece','M3 12h4M17 12h4M9 8h6v8H9zM9.500 12h5'],
 ['z','Zugzwang',2,/zugzwang/i,'Every move makes it worse','M12 4a8 8 0 108 8M12 8v4l3 2M16 4h4v4'],
 ['m','Checkmate',3,/mate\b|mating|king tactics/i,'All mates, any length','M12 3v4M10 5h4M7 20h10M8 17h8l1.500-6.500a3 3 0 00-5.500-1.800 3 3 0 00-5.500 1.800zM9.500 13l5-2'],
 ['b','Back rank mate',3,/back.?rank/i,'Stuck behind its own pawns','M4 20h16M4 16h16M12 4v9M8.500 9.500L12 13l3.500-3.500'],
 ['S','Smothered mate',3,/smother/i,'A knight mates a boxed-in king','M4 4h16v16H4zM9 9h6v6H9zM4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5'],
 ['y',"Anastasia's mate",3,/anastasia/i,'Knight and rook at the edge','M19.500 4v16M5 12h11M12.500 8.500L16 12l-3.500 3.500M5 5v3M5 16v3'],
 ['u','Arabian mate',3,/arabian/i,'Knight and rook in the corner','M20 20V4H4M15.500 8.500L7 17M7 12v5h5'],
 ['V','Dovetail mate',3,/dovetail|cozio/i,'Queen next to the king','M12 5v14M12 12L5 6M12 12l7-6M12 12l-5 7M12 12l5 7'],
 ['H','Hook mate',3,/hook mate/i,'Rook, knight and pawn','M15 4v10a4.500 4.500 0 11-9 0v-2M15 4m-2 0h4M3.500 14L6 11.500 8.500 14'],
 ['N','En passant',4,/en passant/i,'The special pawn capture','M6 20V8M18 4v5M18 12l-9-6M9 10V6h4'],
 ['P','Promotion',4,/promot|power of pawns/i,'A pawn becomes a piece','M12 20v-6M8 20h8M6.500 11L5 4.500l4 3 3-4 3 4 4-3L17.500 11z'],
 ['U','Underpromotion',4,/underpromot/i,'A knight, rook or bishop instead','M12 4v10M8 10l4 4 4-4M6 20h12'],
 ['o','Open file, 7th rank',5,/open files?\b|seventh rank/i,'Rooks get inside','M8 4v16M16 4v16M12 19V6M9.800 8.200L12 6l2.200 2.200'],
 ['w','Draw',5,/\bdraws?\b|stalemate/i,'Save half a point','M5 9.500h14M5 14.500h14']],GRP=['Phases','Motifs','Advanced','Mates','Special moves','More from your books'];
const moName=c=>MOT.find(m=>m[0]===c)[1],moCache=new WeakMap();
function motOf(p){let r=moCache.get(p);if(r===undefined){if(p.mo)r=p.mo;else{const s=SETS[p.sid],x=(s&&s.ch[p.c]||'')+' | '+(p.t||'');r=MOT.filter(m=>m[3].test(x)).map(m=>m[0]).join('')}moCache.set(p,r)}return r}
const ico=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
// the theme menu: one row for everything, then the groups. count(letter) gives the number of puzzles, 0 hides the row
function themeMenu(box,count,all,allTxt){const g=GRP.map((name,i)=>[name,MOT.filter(m=>m[2]===i&&count(m[0]))]).filter(x=>x[1].length),row=(k,n,t,d,c)=>'<button class="th" data-m="'+k+'"><span class="ti">'+ico(d)+'</span><span class="tn">'+n+'<small>'+t+'</small></span><span class="tc">'+(c||'')+'</span><span class="tk">'+ico('M5 12.500l4.500 4.500L19 7.500')+'</span></button>';
 box.innerHTML='<div class="jump">'+g.map((x,i)=>'<button data-j="'+i+'">'+x[0]+'</button>').join('')+'</div>'+(all?'<h3>Recommended</h3><div class="g panel">'+row('',all,allTxt,'M4 7h3l9 10h4M4 17h3l3-3.500M13 10l3-3h4M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500')+'</div>':'')+g.map((x,i)=>'<h3 data-g="'+i+'">'+x[0]+'</h3><div class="g panel">'+x[1].map(m=>row(m[0],m[1],m[4],m[5],count(m[0]))).join('')+'</div>').join('')}
const markThemes=(box,sel)=>box.querySelectorAll('.th').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m?sel.includes(b.dataset.m):!sel));
const jumpTo=(box,e)=>{const b=e.target.closest('[data-j]');if(b)box.querySelector('h3[data-g="'+b.dataset.j+'"]').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});return!!b};
const flip=(str,c)=>str.includes(c)?str.replace(c,''):str+c;
const moText=mo=>!mo?'Healthy mix':mo.length<3?[...mo].map(moName).join(' and '):mo.length+' themes';
const saveSet=()=>{M.upd=Date.now();touch('meta')};

// ---------- train: random or by theme ----------
let ownMot={};
function renderTrain(){const t=M.set.train,by=t.by==='m';for(const b of $('tBy').children)b.setAttribute('aria-pressed',b.dataset.b===t.by);$('tMot').hidden=!by;
 let k,n,a,b='';if(by){markThemes($('tMot'),t.mo||' ');scope={mo:t.mo};k=t.mo?counts():{due:0,nw:0};free=true;n=t.mo&&nextPuzzle();free=false;scope=null;a=Object.keys(ownMot).length?t.mo?moText(t.mo):'Choose one or more':'Your files have no theme names';b=t.mo?k.due+k.nw?(k.due?k.due+' to review, ':'')+k.nw+' new':n?'Extra puzzles':'Nothing left right now':''}
 else{k=counts();free=true;n=nextPuzzle();free=false;a=k.due+k.nw||!n?'All your files mixed':'Extra puzzles';b=''}
 $('tRnd').hidden=by;if(!by)$('tNum').innerHTML=[['To review',k.due],['New',k.nw],k.due+k.nw?['Time','about '+Math.max(1,Math.round((k.due+k.nw)*.7))+' min']:['Extra puzzles','No limit']].map(x=>'<div class="gb"><span>'+x[0]+'</span><i>'+x[1]+'</i></div>').join('');$('tSum').innerHTML='<span>'+esc(a)+'</span><span>'+esc(b)+'</span>';$('bTrGo').disabled=!n}
$('bStart').onclick=()=>{ownMot={};for(const s of live())for(const p of PZ[s.id])for(const c of motOf(p))ownMot[c]=(ownMot[c]||0)+1;const t=M.set.train;M.set.train={by:t.by,mo:[...t.mo].filter(c=>ownMot[c]).join('')};themeMenu($('tMot'),c=>ownMot[c]||0);show('train');renderTrain()};
$('tBy').onclick=e=>{const b=e.target.closest('[data-b]');if(b){M.set.train={...M.set.train,by:b.dataset.b};saveSet();renderTrain()}};
$('tMot').onclick=e=>{if(jumpTo($('tMot'),e))return;const b=e.target.closest('.th');if(b){M.set.train={...M.set.train,mo:flip(M.set.train.mo,b.dataset.m)};saveSet();renderTrain()}};
$('bTrGo').onclick=()=>{const t=M.set.train;mixed=free=true;go(t.by==='m'?{mo:t.mo}:null,'home')};$('bTrX').onclick=()=>show('home');
$('bQuit').onclick=()=>show(backTo);$('bFlip').onclick=()=>board.flip();

// ---------- play ----------
// in the two books every other move that is just as good was worked out before (field a, and this list), so a wrong move needs no engine
const ALSO={};for(const x of 'R3-3 4 b7c7|R4-11 4 c3e1|R4-43 10 g7b2 g7h6|R4-44 0 h6h4 a6a5 e8e7 b8a7 e6e7 b8a8 e6e4 b7b6 e6f6 c7c5 g6e4|R5-37 8 a1d1 a2a4|R7-19 6 h2h3 d2e4|R10-16 2 c3e4|R12-14 0 d2d1|R13-15 0 g6g1 c8c6 g6c6 g6e6 c8g8 g6d3|R15-6 2 d4d5|R15-7 2 g2f3|R16-17 2 f8f7|R17-8 4 d5e5 d5e6 d5c6 d5d6|R17-21 12 f2f1|R18-12 0 f5f2|R20-2 0 c1g5|R20-13 0 a8b8|R23-6 2 b1b2 b3b4 a2a3 f1f3 f1f2 c2c4 f1h1 f1e1 f1c1 f1d1|R23-8 0 h1c1|R24-4 2 h7h6 d8c7 e6e5|R24-6 2 g4f5|R24-7 2 f8c5|R24-11 2 a1a4 h2h3 e2c1 b2b4|R24-12 2 b2b4|R24-14 6 a3d6|R25-3 2 a2e2 a2a4 a2b2|R25-3 4 b1a1 a2a1 a2c2 a2b2 e3f1 e3g2 e3d1 e3c2|R25-4 0 b4b5 a2a4 h3h4 b2b3 b1d1|R25-4 2 b1c1|R25-7 0 e1f3 d1d3 a1a2 g2g1|R25-7 2 f1e1 h2h4 d1d2 d1c1 a1c1 f2f3 d1c2 h2h3 a1a2 a4a5 f1g1 d1b1 g2h1 g2g1|R25-9 2 c8b7 g7g5|R25-13 2 g2e3|R25-14 0 g1f1 e2e1 g2g3 g1h2 e2e3 c2c3|R25-15 0 f3d2 g2g3 f1e2 e1c1 e1b1 f3g1|R25-15 4 f1e1 f3h2 c2c4|R25-15 6 d2b1 d2f3 c2c3|R25-18 4 c2c4|R25-19 0 f8c8 a8c8|R25-21 0 h7h5 e6c8 d8g8|R25-21 2 d8f8|R25-21 4 g7g6 d8d7 e7f8|R25-21 6 g7g6 a8b8 d8d7 d8f8 f7f6 h7h5 d8b8 e7f8 d8h8 d8e8 d8g8 c6b8 e7e6 e7f6 e7e8 e7d7 c6a5|R25-22 4 e4e7|R25-24 4 a1d1|R26-6 0 g3g4|R27-3 6 h4h5|R27-13 2 c3a4|R28-7 0 g2d5|R28-10 8 d5c3|R28-12 0 e2c3|R28-13 0 b2b3|R28-14 2 d3d5 d3d4|R28-19 8 e3f5 e3f1|R28-21 6 g7h6|R28-24 0 d1g4|R28-28 12 g7c7 g7e7|R28-30 0 g3h4 a4a5|R28-33 2 e4d5|S12 4 c6b7 c6a8|S13 0 f4f5|S16 0 c6a5|S29 6 a7a6|S29 8 h7g8|S32 0 d1a4|S33 0 f3e1 g1h1 g1f2 c1e1 c1a3 c1b2 c1e3 b5f1 b5e2 b5d3|S33 4 c3c5 b5f1 b5e2|S33 6 c1a1 c1d2 c1e1 c1f1 c1b1 g2g3 f3e1 c1d1 g1f2 a4b5 g1f1|S50 4 g4g3 g4h5|S51 2 h5g6|S63 0 c4c5 d3d6|S68 0 b8c6 f8e8|S70 0 a8b8|S70 2 a8a7 a8b7 a8b8|S74 2 h5g5|S88 0 g1h1 f3e1 f3g5 b3c3|S90 4 g4g5 b4b3 b4a4 b4a3|S98 0 c7c8q|S112 0 g4f3|S118 0 f3h1|S126 2 a3h3 g4e6|S129 0 c1g1 c1c2 e2e1 c1e1 c1d1 c1a1|S129 2 e2h2 f7f8n e2a2 e2e1 e2d2 e2c2 c1d1 c1a1 c1e1|S130 4 c6d7|S134 0 g7h6 a6a5 c8c5 g8h8 g8f8 b7b6 g7h8 c8c6 c8f8 c8e8 f7f5 c8a8 c8b8 g6g5'.split('|')){const [id,i,...u]=x.split(' ');ALSO[id+' '+i]=u}
const KNOWN=['ratsma','seirawan','storm'];
function startPuzzle(p){const my=++token;Engine.clear();const all=p.u.split(' '),k=p.k?1:0;let n=all.length;if((n-1)%2!==k)n--; // end on my own move
 const g=new Chess(p.f),fens=[g.fen()],mv=[];for(const u of all.slice(0,Math.max(n,k+1))){mv.push(uciMove(g,u));fens.push(g.fen())}
 P={p,k,u:all.slice(0,mv.length),mv,fens,ply:0,miss:0,help:0,wrong:[],done:false,view:0,best:{},old:card(p)};
 const me=firstSide(p);P.me=me;$('pTurn').querySelector('i').className=me==='b'?'b':'';$('pTurn').querySelector('span').textContent=sideName(me)+' to play';
 const c=counts(),tot=c.due+c.nw,now=Date.now();P.extra=scope&&scope.kind?(scope.again||scope.kind==='test')&&!(P.old&&P.old.due<=now):free&&!(P.old?P.old.due<=now:scope||newLeft()>0);$('pLeft').textContent=scope&&scope.kind?scope.kind==='test'||scope.again?(scope.at+1)+' of '+scope.list.length:Math.max(1,scope.list.filter(p=>!solved(p)||isDue(p)).length)+' left':P.extra?'Extra puzzle':(tot||1)+' left';
 if(P.extra&&wasExtra===false&&!(scope&&scope.kind))toast("Today's list is done. These are extra.");wasExtra=P.extra;played.add(p);
 $('pMsg').innerHTML='';$('pAfter').hidden=true;$('fSolve').hidden=false;$('fDone').hidden=true;$('bHint').disabled=$('bShow').disabled=false;$('pInfo').scrollTop=0;$('wOut').innerHTML='';
 $('board').classList.remove('flash-ok','flash-no','flash-win');board.onMove=m=>onMove(m,my);board.set(p.f,{orient:me,interactive:!k});
 if(k)setTimeout(()=>{if(my===token)reply()},600);else warm()}
const setAt=(i,o={})=>board.set(P.fens[i],{last:i?[P.mv[i-1].from,P.mv[i-1].to]:null,...o});
function reply(){P.ply++;setAt(P.ply,{interactive:true,anim:P.mv[P.ply-1]});moveSfx();warm()}
const msg=(cls,t,b)=>{$('pMsg').innerHTML='<div class="msg '+cls+'"><b>'+esc(t)+'</b>'+(b?'<span>'+esc(b)+'</span>':'')+'</div>'};
// engine score after a move, seen from the side that moved. Mate = 100000 - moves
async function after(fen,depth,ms){const g=new Chess(fen);if(g.isCheckmate())return{v:1e5,pv:[]};if(g.isStalemate()||g.isInsufficientMaterial())return{v:0,pv:[]};const r=await Engine.eval(fen,depth,ms);if(!r)return null;return{v:r.mate!==undefined?(r.mate>0?-1e5+r.mate:1e5+r.mate):-r.cp,pv:r.pv}}
// files of your own: look for all good moves while you think
let wasExtra=null;
function warm(){if(!KNOWN.includes(P.p.sid))P.best[P.ply]=Engine.best(P.fens[P.ply])}
const isM=v=>Math.abs(v)>9e4;
async function alsoWorks(u,fen){const alt=P.p.a&&P.p.a[P.ply];if(alt&&alt.split(' ').includes(u)||(ALSO[P.p.id+' '+P.ply]||[]).includes(u))return true;const j=P.best[P.ply],want=P.u[P.ply];if(!j||!Engine.ready)return false;
 for(let t=0;t<300&&!j.done&&j.at<8;t+=30)await new Promise(x=>setTimeout(x,30));
 const val=x=>x.mate!==undefined?(x.mate>0?1e5-x.mate:-1e5-x.mate):x.cp,find=u=>j.top.find(x=>x.pv[0]===u),as=(b,m)=>isM(b)&&b>0?isM(m)&&m>0:m>=b-40,L=j.top;if(!L.length)return false;
 const b=val(find(want)||L[L.length-1]),m=find(u);if(m)return as(b,val(m));if(!as(b,val(L[L.length-1]))||L.length<j.n)return false;
 // more good moves than the engine listed: ask about this one
 Engine.clear();const r=await after(fen,10,400);return!!r&&as(b,r.v)}
async function onMove(m,my){if(my!==token||P.done)return;moveSfx();const u=m.from+m.to+(m.promotion||''),i=P.ply;
 if(u===P.u[i]||m.san.includes('#')){if(u!==P.u[i]){P.u=P.u.slice(0,i).concat(u);P.mv=P.mv.slice(0,i).concat(m);P.fens=P.fens.slice(0,i+1).concat(board.fen)}
  P.ply++;if(P.ply>=P.u.length)return finish();$('pMsg').innerHTML='';board.lock();setTimeout(()=>{if(my===token)reply()},420);return}
 board.lock();$('bHint').disabled=$('bShow').disabled=true;const slow=setTimeout(()=>{if(my===token)msg('','Checking your move…')},500);
 const ok=await alsoWorks(u,board.fen);clearTimeout(slow);if(my!==token)return;
 if(ok)msg('alt',m.san+' also works','The file wants a different move. Look for it, no penalty.');
 else{P.miss++;if(!P.wrong.some(w=>w.i===i&&w.u===u))P.wrong.push({i,u,san:m.san});board.flash('no');sfx('no');board.tint('bd');msg('no','Not '+m.san,'Try again.')}
 // the piece goes back by itself, or at once when you touch the board
 let back=false;const undo=()=>{if(back||my!==token||P.done)return;back=true;setAt(i,{interactive:true,anim:{from:m.to,to:m.from}});$('bHint').disabled=P.hint===i+'b';$('bShow').disabled=false};board.onBusy=undo;setTimeout(undo,ok?900:450)}
$('bHint').onclick=()=>{if(!P||P.done||!board.interactive)return;P.help++;const i=P.ply;if(P.hint!==i+'a'&&!P.h1){P.h1=true;P.hint=i+'a';const s=SETS[P.p.sid],ch=s.ch[P.p.c];const nt=i===P.k&&P.p.m&&P.p.m[0]||'';msg('',ch&&ch!=='All puzzles'?ch:P.p.t||'Look for checks and captures',nt||(ch!=='All puzzles'&&P.p.t!==ch?P.p.t:''))}
 else{P.hint=i+'b';board.hint(P.u[i].slice(0,2));$('bHint').disabled=true}};
$('bShow').onclick=()=>{if(!P||P.done||!board.interactive)return;P.help++;board.play(P.u[P.ply])};
function finish(){const p=P.p,clean=!P.miss&&!P.help,mate=board.mate();if(scope&&scope.kind){scope.at++;if(clean)scope.got++;if(scope.kind==='test'&&scope.at===scope.list.length){const k=testKey(scope.sid,scope.c);M.best[k]=Math.max(M.best[k]||0,scope.got)}}if(mate&&M.set.fall)sfx('mate');P.done=true;P.now=Date.now();board.lock();board.onMove=null;Engine.clear();
 if(clean){board.flash('win');sfx('win');msg('win',mate?'Checkmate':'Solved','First try, no help.')}else{board.flash('ok');sfx('ok');msg('',mate?'Checkmate':'Line finished',[P.miss?pl(P.miss,'wrong move'):'',P.help?(P.miss?'used help':'Used help'):''].filter(Boolean).join(', ')+'. It comes back soon.')}
 // saved right away, so closing the app loses nothing; a different grade replaces it
 P.all=schedAll(P.old,P.now);P.keep=P.extra&&!!P.old&&clean;$('pGrades').hidden=P.keep;if(P.keep)msg('win',mate?'Checkmate':'Solved','First try, no help. Next review still '+whenTxt(P.old.due)+'.');else setGrade(clean?3:1);const t=dstr();if(!P.old&&!scope){if(M.nd.d!==t)M.nd={d:t,n:0};M.nd.n++}const d=M.days[t]=M.days[t]||{n:0,ok:0};d.n++;if(clean)d.ok++;touch('meta');
 $('fSolve').hidden=true;$('fDone').hidden=false;$('pAfter').hidden=false;$('pInfo').scrollTop=0;
 const s=SETS[p.sid];$('pMeta').textContent=[s.name,s.ch[p.c]!=='All puzzles'?s.ch[p.c]:'',p.t!==s.ch[p.c]?p.t:''].filter(Boolean).join(' · ');
 $('wChips').innerHTML=P.wrong.map((w,k)=>'<button data-k="'+k+'">'+esc(label(w.i,w.san))+'?</button>').join('');$('pWhy').hidden=false;P.view=P.u.length;renderAfter()}
function setGrade(G){P.grade=G;C[P.p.sid][P.p.id]=P.all[G-1];touch('pr~'+P.p.sid+'~'+Math.floor(P.p.i/CH));$('pGrades').innerHTML=['Again','Hard','Good','Easy'].map((l,k)=>'<button data-g="'+(k+1)+'" aria-pressed="'+(G===k+1)+'">'+l+'<small>'+fmtIvl(P.all[k])+'</small></button>').join('')}
$('pGrades').onclick=e=>{const b=e.target.closest('[data-g]');if(b)setGrade(+b.dataset.g)};
$('bNext').onclick=()=>{const n=nextPuzzle(P&&P.p);if(n)startPuzzle(n);else{const b=backTo,sc=scope;show(b);if(b==='map'&&sc)mapBack(sc);else toast('All done here for now.')}};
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
 if(u===P.u[i]){$('wOut').innerHTML='<div class="msg right"><b>'+esc(label(i,m.san))+' is the right move</b></div>';setTimeout(()=>{if(t===wTok&&my===token)viewAt(i+1)},700);return}
 $('wOut').innerHTML='<div class="msg"><b>Looking at '+esc(m.san)+'…</b></div>';$('wOut').scrollIntoView({block:'nearest'});
 const [r,b]=await Promise.all([after(fen,15,2500),after(P.fens[i+1],13,1200)]);if(t!==wTok||my!==token)return;
 if(!r){$('wOut').innerHTML='<div class="msg"><b>The engine gave no answer.</b></div>';return}
 const g=new Chess(P.fens[i]),m0=mat(g);uciMove(g,u);const st=[{fen:g.fen(),mv:m}],sans=[];for(const x of r.pv.slice(0,7)){let q=null;try{q=uciMove(g,x)}catch(e){}if(!q)break;sans.push(q.san);st.push({fen:g.fen(),mv:q})}
 const m1=mat(g),d=(m1[me]-m0[me])-(m1[op]-m0[op]),rep=st[1]&&st[1].mv,good=b&&(isM(b.v)&&b.v>0?isM(r.v)&&r.v>0:r.v>=b.v-40);
 const s=[];if(rep)s.push(sideName(op)+' answers '+rep.san+(rep.captured?', taking '+(rep.captured==='p'?'a pawn':'your '+PN[rep.captured]):'')+'.');if(st.length>2&&!isM(r.v))s.push(d>0?'You win only '+pl(d,'point')+' of material here.':d<0?'You lose '+pl(-d,'point')+' of material.':'Nobody wins material.');
 const w=x=>{const z=words(x,sideName(me),sideName(op));return z[0].toUpperCase()+z.slice(1)};
 $('wOut').innerHTML='<div class="msg'+(good?' alt':' no')+'"><b>'+esc(label(i,m.san))+(good?' also works':'')+'</b>'+esc((good?'':s.join(' ')+' ')+'After it: '+words(r.v,sideName(me),sideName(op))+'.')+'</div>'+(sans.length?'<p class="pv">'+esc([m.san,...sans].map((x,k)=>(i+k+(P.p.f.split(' ')[1]==='b'?1:0))%2===0||k===0?label(i+k,x):x).join(' '))+'</p>':'')+(b?'<p>Right move '+esc(label(i,P.mv[i].san))+': '+esc(words(b.v,sideName(me),sideName(op)))+'.</p>':'')+'<div class="two"><button id="wBack">Try another</button><button id="wPlay">Replay</button></div>';
 const run=k=>{const z=++wTok;const step=()=>{if(z!==wTok||my!==token)return;const x=st[k];board.set(x.fen,{last:[x.mv.from,x.mv.to],anim:x.mv});moveSfx();if(board.mate()&&M.set.fall)sfx('mate');if(++k<st.length)setTimeout(step,800)};setTimeout(step,k?500:50)};
 $('wOut').scrollIntoView({block:'start'});if(st.length>1)run(1);$('wPlay').onclick=()=>run(0);$('wBack').onclick=()=>{$('wOut').innerHTML='';viewAt(i)}}
document.addEventListener('keydown',e=>{if(view!=='play'||!P||!P.done||document.querySelector('dialog[open]'))return;if(e.key==='Enter'&&e.target.tagName!=='BUTTON')$('bNext').click();else if(/^[1-4]$/.test(e.key)&&!P.keep)setGrade(+e.key);else if(e.key==='ArrowLeft')$('bPrev').click();else if(e.key==='ArrowRight')$('bFwd').click()});

// ---------- add a PGN ----------
let draft=null;
const addMode=m=>{for(const [k,id] of [['pick','aPick'],['busy','aBusy'],['prev','aPrev']])$(id).hidden=k!==m};
function openAdd(){draft=null;$('aErr').textContent='';addMode('pick');$('aT').textContent='Add a PGN';if(!$('dAdd').open)$('dAdd').showModal()}
$('bAdd').onclick=$('bAdd0').onclick=$('bAdd2').onclick=$('bAddH').onclick=openAdd;$('bAddClose').onclick=()=>$('dAdd').close();$('bFile').onclick=()=>$('fPgn').click();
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
arm('bResetSet','Start over with these puzzles',()=>{const s=SETS[openSet];s.reset=s.upd=Date.now();C[s.id]={};for(const k in M.best)if(k.startsWith('t|'+s.id+'|'))delete M.best[k];touch('meta');touch(...keysOf(s).filter(k=>!k.startsWith('pz')));$('dEdit').close();renderSet()});
arm('bDelSet','Delete file and progress',()=>{const s=SETS[openSet],ks=keysOf(s);s.del=true;s.upd=Date.now();delete PZ[s.id];delete C[s.id];touch(...ks);$('dEdit').close();show('home');toast('File deleted')});

// ---------- the character: ready-made ones, and everything you can change ----------
let hero2=null,chTab='set';const CHT=[['set','Characters'],['h','Hat'],['r','Hair'],['f','Face'],['u','Top'],['l','Legs'],['x','Extras'],['b','Floor']],
 CHG={h:[['h',''],['hc','Color']],r:[['r',''],['rc','Color'],['m','Beard']],f:[['f',''],['s','Skin']],u:[['u',''],['uc','Color'],['t','Second color']],l:[['l',''],['lc','Color'],['q','Shoes']],x:[['x','Worn'],['i','In the hand'],['z','Size']],b:[['b','']]},SW=new Set(['hc','rc','s','uc','t','lc','q']);
// what a small picture shows: dots per unit, and how high up the middle is
const CUT={set:[.78,49],h:[1.020,75],r:[1.300,57],m:[1.450,53],f:[1.700,56],u:[1.400,33],l:[1.500,17],x:[.9,41],i:[.86,42],z:[.8,49],b:[.8,20]};
$('chTab').innerHTML=CHT.map(([k,n])=>'<button data-t="'+k+'">'+n+'</button>').join('');
function paintChar(){if($('vChar').hidden)return;const d=Math.min(3,devicePixelRatio||1),me=Hero.get();for(const b of $('chOpt').querySelectorAll('button')){const c=b.querySelector('canvas');if(!c||b.done)continue;const w=c.clientWidth,h=Math.round(w*(b.dataset.g==='set'?1.120:.96)),x=c.getContext('2d'),[u0,my]=CUT[b.dataset.g],u=u0*w/80;c.width=w*d;c.height=h*d;c.style.height=h+'px';x.scale(d,d);
  const o=b.dataset.g==='set'?{...Hero.SETS[+b.dataset.o][1],b:me.b}:{...wear(me,b.dataset.g,b.dataset.o),...('rmf'.includes(b.dataset.g)?{h:'none'}:{})},y=h/2+my*u;if(b.dataset.g==='b'){Hero.floor(x,b.dataset.o,w/2,h*.46,u);b.done=true;continue}
  Hero.shadow(x,w/2+u,y-u,20*u,.34);Hero.put(x,o,w/2,y,u);b.done=true}}
function renderChar(){const me=Hero.get();for(const b of $('chTab').children)b.setAttribute('aria-pressed',b.dataset.t===chTab);const same=i=>JSON.stringify({...Hero.clean(Hero.SETS[i][1]),b:0})===JSON.stringify({...me,b:0});
 $('chOpt').innerHTML=chTab==='set'?'<div class="chg w3">'+Hero.SETS.map(([n],i)=>'<button data-g="set" data-o="'+i+'" aria-pressed="'+same(i)+'"><canvas></canvas>'+n+'</button>').join('')+'</div>'
  :CHG[chTab].map(([g,t])=>(t?'<h3>'+t+'</h3>':'')+(SW.has(g)?'<div class="sws">'+Hero.OPT[g].map(([id,n,c])=>'<button data-g="'+g+'" data-o="'+id+'" aria-pressed="'+(me[g]===id)+'" aria-label="'+n+'" style="--c:'+c+'"></button>').join('')+'</div>':'<div class="chg'+(Hero.OPT[g].length%3===0?' w3':Hero.OPT[g].length===2?' w3':'')+'">'+Hero.OPT[g].map(([id,n])=>'<button data-g="'+g+'" data-o="'+id+'" aria-pressed="'+(me[g]===id)+'"><canvas></canvas>'+n+'</button>').join('')+'</div>')).join('');paintChar()}
// a new hat comes in its own colour, unless you chose another one
const wear=(me,g,o)=>({...me,[g]:o,...(g==='h'&&o!==me.h&&me.hc===Hero.HATC[me.h]?{hc:Hero.HATC[o]}:{})});
function setChar(o){M.set.me=Hero.clean(o);Hero.set(M.set.me);saveSet();renderChar()}
$('bChar').onclick=()=>{chTab='set';show('char');hero2=hero2||Hero.live($('cv2'));hero2.run();renderChar();$('chTab').scrollLeft=0};
$('chTab').onclick=e=>{const b=e.target.closest('[data-t]');if(b){chTab=b.dataset.t;renderChar();$('chOpt').parentElement.scrollTop=0;b.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}};
$('chOpt').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const y=$('chOpt').parentElement.scrollTop,{g,o}=b.dataset;setChar(g==='set'?{...Hero.SETS[+o][1],b:Hero.get().b}:wear(Hero.get(),g,o));$('chOpt').parentElement.scrollTop=y;$('chOpt').querySelector('[data-g="'+g+'"][data-o="'+o+'"]').focus({preventScroll:true})};
$('bChMix').onclick=()=>{const o={v:2},r=a=>a[Math.floor(Math.random()*a.length)][0];for(const g in Hero.OPT)o[g]=r(Hero.OPT[g]);if(Math.random()<.6)o.m='none';if(o.s==='goblin'&&Math.random()<.7)o.s='s2';if(o.q==='bare'&&Math.random()<.7)o.q='brown';if(Math.random()<.5)o.x='none';if(Math.random()<.5)o.i='none';if(Math.random()<.7)o.z='big';if(o.h==='king'||o.h==='queen')o.hc='gold';if(o.t===o.uc)o.t=o.uc==='white'?'blue':'white';o.b=Hero.get().b;setChar(o);hero2.jump()};
$('bChX').onclick=$('bChOk').onclick=()=>show('home');

// ---------- settings ----------

function applySet(){const s=M.set;$('gNew').value=s.newPer;$('gRet').value=s.ret;$('gOrder').value=s.order;$('gSound').checked=s.sound;$('gSlide').checked=s.slide;$('gFall').checked=s.fall;document.documentElement.classList.toggle('noslide',!s.slide);document.documentElement.classList.toggle('nofall',!s.fall);$('kDots').checked=s.dots;Hero.set(s.me)}

const bind=(id,k,lo,hi)=>$(id).onchange=e=>{const t=e.target;M.set[k]=t.type==='checkbox'?t.checked:lo!==undefined?Math.min(hi,Math.max(lo,Math.round(+t.value||0))):t.value;M.upd=Date.now();touch('meta');applySet()};
bind('gNew','newPer',0,500);bind('gRet','ret',70,97);bind('gOrder','order');bind('gSound','sound');bind('gSlide','slide');bind('gFall','fall');bind('kDots','dots');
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

// ---------- puzzle storm. Puzzles: Lichess puzzle database (CC0), made ready in storm.txt, sorted by rating ----------
const rBoard=Board($('rBoard'),Chess),vBoard=Board($('vBoard'),Chess);rBoard.plain=true;
let ST=null,R=null,rIv=null;
const loadStorm=async()=>{if(!ST)ST=(await(await fetch('storm.txt')).text()).trim().split('\n').map((l,i)=>{const [r,f,u,mo]=l.split('\t');return{i,r:+r,f:f+' 0 1',u,mo}});return ST};
const stKey=()=>M.set.storm.t+'|'+([...M.set.storm.mo].sort().join('')||'all');

const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function renderStorm(){const o=M.set.storm,b=M.best[stKey()];for(const x of $('stTime').children)x.setAttribute('aria-pressed',+x.dataset.t===o.t);markThemes($('stMot'),o.mo);$('stBest').innerHTML='<span>'+esc(moText(o.mo))+'</span><span>'+(o.t?b?'Best '+b:'No best score yet':'')+'</span>'}
let stCnt=null;function openStorm(){show('storm');const fill=()=>{themeMenu($('stMot'),c=>stCnt?stCnt[c]||0:!'woU'.includes(c),'Healthy mix','A bit of everything');renderStorm()};if(!$('stMot').children.length)fill();renderStorm();loadStorm().then(()=>{if(stCnt)return;stCnt={};for(const p of ST)for(const c of p.mo)stCnt[c]=(stCnt[c]||0)+1;$('stMot').querySelectorAll('.th').forEach(b=>{if(b.dataset.m)b.querySelector('.tc').textContent=stCnt[b.dataset.m]||0})}).catch(()=>{})}
$('bStorm').onclick=openStorm;$('bStBack').onclick=()=>show('home');
$('stTime').onclick=e=>{const b=e.target.closest('[data-t]');if(b){M.set.storm={...M.set.storm,t:+b.dataset.t};saveSet();renderStorm()}};
$('stMot').onclick=e=>{if(jumpTo($('stMot'),e))return;const b=e.target.closest('.th');if(b){M.set.storm={...M.set.storm,mo:b.dataset.m?flip(M.set.storm.mo,b.dataset.m):''};saveSet();renderStorm()}};
$('bStGo').onclick=$('bAgain').onclick=startRun;$('bEndSet').onclick=openStorm;$('bEndX').onclick=()=>show('home');
$('bRunEnd').onclick=()=>{if(R&&R.list.length)endRun();else openStorm()};
let seen=[];try{seen=JSON.parse(localStorage.getItem('pt-seen2'))||[]}catch(e){}
async function startRun(){try{await loadStorm()}catch(e){toast('The storm puzzles could not be loaded. Try again.');return}
 const o=M.set.storm,fit=ST.filter(p=>!o.mo||[...o.mo].some(c=>p.mo.includes(c))),me=Math.random()<.5?'w':'b',own=fit.filter(p=>p.f.split(' ')[1]!==me);
 show('run');R={t:o.t,mo:o.mo,key:stKey(),from:own.length>=120?own:fit,used:new Set(),list:[],combo:0,top:0,right:0,moves:0,score:0,left:o.t*MIN,on:0,done:false,lock:false};
 $('rLog').innerHTML='';clearInterval(rIv);rIv=setInterval(tickRun,100);nextStorm();drawRun()}
function stopRun(){clearInterval(rIv);if(R)R.done=true;R=null}
// the clock starts with the first move
const runLeft=()=>R.left-(R.on?performance.now()-R.on:0),runTime=()=>R.on?performance.now()-R.on:0;
function tickRun(){if(!R||R.done)return;const l=runLeft();$('rClock').textContent=mmss(R.t?l:runTime());$('rClock').classList.toggle('low',!!R.t&&l<=15000);if(R.t&&l<=0)endRun()}
function drawRun(){$('rScore').textContent=R.score;const c=R.combo,w=c<30?c/30:(20+(c-30)%10)/30;$('rCombo').querySelector('i').style.width=100*w+'%';$('rCn').textContent='Combo '+c;const [nx,s]=nextBonus(c);$('rNext').textContent=R.t?'+'+s+' s at '+nx:'';tickRun()}
const nextBonus=c=>c<5?[5,3]:c<12?[12,5]:c<20?[20,7]:c<30?[30,10]:[30+10*(Math.floor((c-30)/10)+1),10];
// each puzzle is a little harder: pick at random among the ones nearest to the wanted level
function pickStorm(){const want=720+R.list.length*31,old=new Set(seen);let c=R.from.filter(p=>!R.used.has(p.i));if(!c.length)return null;const fresh=c.filter(p=>!old.has(p.i));if(fresh.length>=20)c=fresh;
 return c.map(p=>[Math.abs(p.r-want),p]).sort((a,b)=>a[0]-b[0]).slice(0,16)[Math.random()*Math.min(16,c.length)|0][1]}
function nextStorm(){const p=pickStorm(),run=R;if(!p)return endRun();R.used.add(p.i);seen.push(p.i);seen=seen.slice(-1500);
 const u=p.u.split(' '),me=p.f.split(' ')[1]==='w'?'b':'w';R.p={p,u,i:1,me};$('rTurn').querySelector('i').className=me==='b'?'b':'';$('rTurn').querySelector('span').textContent=sideName(me)+' to play';$('rTurn').querySelector('small').textContent=R.on?'Find the best move':R.t?'The clock starts with your first move':'Find the best move';
 rBoard.onMove=stormMove;rBoard.set(p.f,{orient:me,fade:R.list.length>0});setTimeout(()=>{if(R===run&&!run.done)stormReply(u[0])},R.list.length?270:320)}
function stormReply(u){const g=new Chess(rBoard.fen),m=uciMove(g,u);rBoard.set(g.fen(),{last:[m.from,m.to],interactive:true,anim:m});moveSfx();R.lock=false}
function stormMove(m){const run=R;if(!R||R.done||R.lock)return;moveSfx();if(!R.on)R.on=performance.now();R.moves++;const q=R.p,u=m.from+m.to+(m.promotion||''),ok=u===q.u[q.i]||m.san.includes('#');R.lock=true;rBoard.lock();
 if(!ok)rBoard.tint('bd');if(ok){R.right++;R.combo++;R.top=Math.max(R.top,R.combo);const [nx,s]=nextBonus(R.combo-1);if(R.combo===nx&&R.t){R.left+=s*1000;bump('+'+s+' s','up')}
  q.i++;if(q.i>=q.u.length||m.san.includes('#')){R.score++;sfx('pt');logStorm(true);drawRun();setTimeout(()=>{if(R===run&&!run.done)nextStorm()},240);return}
  drawRun();setTimeout(()=>{if(R===run&&!run.done){q.i++;stormReply(q.u[q.i-1])}},190)}
 else{R.combo=0;if(R.t){R.left-=10000;bump('−10 s','down')}sfx('no');logStorm(false);drawRun();if(R&&!R.done)setTimeout(()=>{if(R===run&&!run.done)nextStorm()},520)}}
function logStorm(ok){R.list.push({p:R.p.p,ok});$('rLog').insertAdjacentHTML('beforeend','<i class="'+(ok?'y':'n')+'"></i>')}
function bump(t,c){const e=$('rClock');e.classList.remove('up','down');e.dataset.b=t;void e.offsetWidth;e.classList.add(c)}
let last=null;
function endRun(){if(!R||R.done)return;const r=R;r.done=true;clearInterval(rIv);r.ms=runTime();rBoard.lock();try{localStorage.setItem('pt-seen2',JSON.stringify(seen))}catch(e){}
 const old=M.best[r.key]||0,nb=r.t&&r.score>old;if(nb){M.best[r.key]=r.score;sfx('win')}if(r.t&&r.moves){M.runs=[...M.runs,{t:Date.now(),s:r.score,k:r.key}].slice(-100);touch('meta')}last=r;show('end');
 $('eScore').textContent=r.score;$('eWord').textContent=r.score===1?'puzzle solved':'puzzles solved';$('eBest').textContent=moText(r.mo)+(r.t?', '+r.t+' min. '+(nb?'New best score.':'Best '+old+'.'):'.');$('eBest').classList.toggle('new',!!nb);
 const hard=Math.max(0,...r.list.filter(x=>x.ok).map(x=>x.p.r));$('eStats').innerHTML=[[r.moves?Math.round(100*r.right/r.moves)+' %':'–','right moves'],[r.top,'best combo'],[r.moves?(r.ms/r.moves/1000).toFixed(1)+' s':'–','per move'],[hard||'–','hardest solved']].map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('');
 $('eList').innerHTML=r.list.map((x,i)=>'<button class="'+(x.ok?'y':'n')+'" data-i="'+i+'" aria-label="Puzzle '+(i+1)+(x.ok?', solved':', missed')+'">'+(x.ok?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>':'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>')+x.p.r+'</button>').join('');
 const miss=r.list.filter(x=>!x.ok).length;$('bMiss').hidden=!miss;$('bMiss').disabled=false;$('bMiss').textContent='Add '+(miss===1?'the missed puzzle':'the '+miss+' missed puzzles')+' to your training'}
// missed puzzles become an ordinary file, so they come back with spaced repetition
$('bMiss').onclick=()=>{const old=PZ.storm||[],have=new Set(old.map(p=>p.id)),add=last.list.filter(x=>!x.ok).map(({p})=>({id:'L'+hash(p.f+p.u),f:p.f,u:p.u,k:1,c:0,t:[...p.mo].slice(0,3).map(moName).join(', '),mo:p.mo})).filter(p=>!have.has(p.id));
 if(!old.length)addSet('storm','Missed in Puzzle storm',['All puzzles'],add);else if(add.length){const n0=Math.floor(old.length/CH),s=SETS.storm;putPz('storm',[...old,...add]);s.n=PZ.storm.length;s.upd=Date.now();touch(...keysOf(s).filter(k=>k.startsWith('set')||k.startsWith('pz')&&+k.split('~')[2]>=n0))}
 $('bMiss').disabled=true;$('bMiss').textContent='Added to your books'};
const hash=t=>{let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)^c}return(a>>>0).toString(36)+(b>>>0).toString(36)};
let V=null;
$('eList').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const {p,ok}=last.list[+b.dataset.i],g=new Chess(p.f),fens=[g.fen()],mv=[];for(const u of p.u.split(' ')){mv.push(uciMove(g,u));fens.push(g.fen())}V={p,fens,mv,i:1,me:p.f.split(' ')[1]==='w'?'b':'w'};
 $('vT').textContent=sideName(V.me)+' to play';$('vM').textContent=(ok?'Solved. ':'Missed. ')+'Level '+p.r+'. '+[...p.mo].map(moName).join(', ')+'.';$('dRev').showModal();viewStorm(1)};
function viewStorm(i){V.i=Math.max(0,Math.min(V.mv.length,i));const m=V.mv[V.i-1];vBoard.set(V.fens[V.i],{orient:V.me,last:m?[m.from,m.to]:null});let h='';V.mv.forEach((m,k)=>{h+='<button data-i="'+(k+1)+'"'+(V.i===k+1?' class="cur"':'')+'>'+esc(m.san)+'</button>'});$('vMoves').innerHTML=h;$('vPrev').disabled=V.i<=0;$('vFwd').disabled=V.i>=V.mv.length}
$('vPrev').onclick=()=>viewStorm(V.i-1);$('vFwd').onclick=()=>viewStorm(V.i+1);$('vMoves').onclick=e=>{const b=e.target.closest('[data-i]');if(b)viewStorm(+b.dataset.i)};$('vClose').onclick=()=>$('dRev').close();

// ---------- knight dash ----------
const KG=10;let K=null,kIv=null;
$('kb').innerHTML=Array.from({length:64},(_,i)=>'<button data-n="'+i+'" class="'+((i%8+(i>>3))%2?'d':'')+'" aria-label="'+'abcdefgh'[i%8]+(8-(i>>3))+'"></button>').join('')+'<span id="kP" class="pc bP"></span><span id="kN" class="pc wN"></span>';
const kCan=(a,b)=>Math.abs(a%8-b%8)*Math.abs((a>>3)-(b>>3))===2,kPut=(id,n)=>$(id).style.transform='translate('+100*(n%8)+'%,'+100*(n>>3)+'%)';
function kDist(a,b){let f=[a],d=0;const s=new Set(f);while(!s.has(b)){d++;const g=[];for(const x of f)for(let y=0;y<64;y++)if(kCan(x,y)&&!s.has(y)){s.add(y);g.push(y)}f=g}return d}
function kPawn(){let n;do n=Math.random()*64|0;while(n===K.n||kCan(K.n,n));K.p=n;K.min+=kDist(K.n,n);const e=$('kP');e.style.animation='none';void e.offsetWidth;e.style.animation=''}
const kSay=(a,b)=>{const [x,y]=[$('kMsg').querySelector('span'),$('kMsg').querySelector('small')];x.textContent=a;y.textContent=b};
function newKnight(){clearInterval(kIv);K={n:42,p:0,got:0,mv:0,min:0,t0:0,ms:0,end:false};kPawn();$('kMsg').classList.remove('new');kSay('Catch '+KG+' pawns','The clock starts with your first jump');drawKnight()}
function stopKnight(){clearInterval(kIv);K=null}
function drawKnight(){kPut('kN',K.n);kPut('kP',K.p);$('kP').hidden=K.end;for(const b of $('kb').querySelectorAll('button'))b.classList.toggle('m',M.set.dots&&!K.end&&kCan(K.n,+b.dataset.n)&&+b.dataset.n!==K.p);$('kGot').textContent=K.got+' / '+KG;kClock()}
function kClock(){if(!K)return;const s=(K.end?K.ms:K.t0?performance.now()-K.t0:0)/1000;$('kTime').textContent=s.toFixed(1)+' s';$('kTl').textContent=M.best.knight?'best '+M.best.knight.toFixed(1)+' s':'time'}
$('kb').onclick=e=>{const n=e.target.dataset&&+e.target.dataset.n;if(!K||K.end||isNaN(n)||!kCan(K.n,n))return;if(!K.t0){K.t0=performance.now();kIv=setInterval(kClock,100);kSay('Catch '+KG+' pawns','Fewest jumps win time')}K.n=n;K.mv++;moveSfx();
 if(n===K.p){K.got++;$('kb').classList.remove('hit');void $('kb').offsetWidth;$('kb').classList.add('hit');if(K.got>=KG){K.end=true;K.ms=performance.now()-K.t0;clearInterval(kIv);const s=Math.round(K.ms/100)/10,nb=!M.best.knight||s<M.best.knight;if(nb){M.best.knight=s;touch('meta')}sfx(nb?'win':'ok');$('kMsg').classList.toggle('new',nb);kSay(nb?'New best, '+s.toFixed(1)+' s':s.toFixed(1)+' s',K.mv+' jumps. The shortest way was '+K.min+'.')}else{sfx('pt');kPawn()}}drawKnight()};
$('bKnight').onclick=()=>{show('knight');newKnight()};$('bKnBack').onclick=()=>show('home');$('bKnNew').onclick=newKnight;$('kDots').addEventListener('change',()=>{if(K)drawKnight()});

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
if('serviceWorker'in navigator){const sw=navigator.serviceWorker,had=!!sw.controller;let reg=null,fresh=false,asked=Date.now();
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r}).catch(()=>{if(!sw.controller)offText('Offline use could not be set up. Open the app again with internet.')});
 if(!had)offText('Getting ready for offline use…');sw.ready.then(()=>offText('Ready to use offline.'));
 // An iPhone keeps the app asleep for days without loading it again, so look for a new version each time it wakes up. It is swapped in on the start page only.
 const swap=()=>{if(fresh&&!$('vHome').hidden&&!document.querySelector('dialog[open]'))location.reload()};
 sw.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;swap();if(reg&&Date.now()-asked>60000){asked=Date.now();reg.update().catch(()=>{})}});
 new MutationObserver(swap).observe($('vHome'),{attributes:true,attributeFilter:['hidden']})}
else offText('This browser cannot keep the app offline.');
const VER='26 December 2026, 10:42';try{const o=localStorage.getItem('pt-ver');if(o!==VER){localStorage.setItem('pt-ver',VER);if(o)toast('App updated')}}catch(e){}
// the screen size is added only when the app does not reach the bottom edge
const verText=()=>{$('gVer').textContent='Version '+VER+(navigator.standalone&&innerHeight<screen.height-1?'. Height '+innerHeight+' of '+screen.height:'')};verText();addEventListener('resize',verText);
// if the iPhone did not let the app grow, a page of 100vh could be scrolled by the missing strip
if(navigator.standalone)setTimeout(()=>{const e=document.documentElement;if(e.scrollHeight>innerHeight+1){e.classList.add('short');scrollTo(0,0)}},3000);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
