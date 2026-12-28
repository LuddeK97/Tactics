{
const {Chess}=window.ChessLib||ChessLib;
const $=id=>document.getElementById(id),MIN=60000,DAY=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const sideName=c=>c==='w'?'White':'Black',pl=(n,w)=>n+' '+w+(n===1?'':'s');
const dstr=(o=0)=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayStart=k=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()+k,4).getTime()};
const uciMove=(g,u)=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});

// ---------- state. Documents: meta, op (opening lines), gm (own games), set-<id>, pz-<id>-<k> (puzzles), pr-<id>-<k> (progress) ----------
const CH=100; // puzzles per document
const SET0={newPer:10,ret:90,order:'book',sound:true,slide:true,fall:true,train:{by:'r',mo:''},storm:{t:3,mo:''},dots:true};
let M={upd:0,set:{...SET0},days:{},nd:{d:'',n:0},best:{},runs:[]}; // best: high scores of the two games, runs: the latest storm runs
let OP={upd:0,ch:'',c:{},b:{},m:{}}; // opening lines: chapter, card per line, big stones, how well each move is known
let GM={upd:0,by:'',a:{},g:[],ord:null}; // own games: order in use, accounts, the games with this opening, the order of the lines
let SETS={},PZ={},C={}; // sets, puzzles per set, cards per set
const live=()=>Object.values(SETS).filter(s=>!s.del&&PZ[s.id]).sort((a,b)=>b.ts-a.ts);
const cut=(sid,k)=>PZ[sid].slice(k*CH,k*CH+CH);
const docOf=key=>{const [t,sid,k]=key.split('~');
 if(t==='meta')return M;if(t==='op')return OP;if(t==='gm')return GM;if(t==='set')return SETS[sid];if(!PZ[sid])return null;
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
 if(t==='op'){const a=OP,b=JSON.parse(JSON.stringify(r)),nw=(b.upd||0)>(a.upd||0)?b:a,c=b.c||{},g=b.b||{},m=b.m||{};let more=!!a.ch&&nw===a&&a.ch!==b.ch;for(const k in a.c)if(!c[k]||a.c[k].last>c[k].last){c[k]=a.c[k];more=true}for(const k in a.b)if(!g[k]||a.b[k].last>g[k].last){g[k]=a.b[k];more=true}for(const k in a.m)if(!(m[k]>=a.m[k])){m[k]=a.m[k];more=true}OP={upd:nw.upd||0,ch:nw.ch||'',c,b:g,m,stay:a.stay};return more}
 if(t==='gm'){if((r.upd||0)>GM.upd){GM={by:'',a:{},g:[],ord:null,...JSON.parse(JSON.stringify(r))};delete GM.k;if(LN&&!LS)layRoads();return false}return GM.upd>(r.upd||0)}
 if(t==='meta'){const a=M,b=r,nw=(b.upd||0)>(a.upd||0)?b:a;const days={...b.days};for(const d in a.days){const x=a.days[d],y=days[d],l=Math.max(x.l||0,y&&y.l||0);days[d]={...(!y||x.n>y.n?x:y)};if(l)days[d].l=l}
  const nd=a.nd.d===(b.nd||{}).d?(a.nd.n>=b.nd.n?a.nd:b.nd):a.nd.d>((b.nd||{}).d||'')?a.nd:b.nd;
  const best={...b.best};for(const k in a.best||{})if(!best[k]||(k==='knight'?a.best[k]<best[k]:a.best[k]>best[k]))best[k]=a.best[k];
  const runs=[...new Map([...(b.runs||[]),...(a.runs||[])].map(x=>[x.t,x])).values()].sort((x,y)=>x.t-y.t).slice(-100);
  M={upd:nw.upd||0,set:{...SET0,...nw.set},days:JSON.parse(JSON.stringify(days)),nd:{...nd},best,runs};return JSON.stringify([M.set,M.nd])!==JSON.stringify([{...SET0,...r.set},r.nd])||Object.keys(best).some(k=>best[k]!==(r.best||{})[k])||runs.length>(r.runs||[]).length||Object.keys(M.days).some(d=>!r.days[d]||r.days[d].n<M.days[d].n||(r.days[d].l||0)<(M.days[d].l||0))}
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
const rank=k=>['meta','set','pz','pr'].indexOf(k.split('~')[0]); // op and unknown ones: -1, first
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
 idbPut('meta',M);if(!have.has('meta')&&M.upd)push.push('meta');idbPut('op',OP);if(!have.has('op')&&OP.upd)push.push('op');idbPut('gm',GM);if(!have.has('gm')&&GM.upd)push.push('gm');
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
const inScope=p=>!scope||(scope.sid?scope.c===undefined||p.c===scope.c:[...motOf(p)].some(c=>scope.mo.includes(c)));
const scopeSets=()=>scope&&scope.sid?[SETS[scope.sid]]:live();
const card=p=>C[p.sid][p.id];
const newLeft=()=>Math.max(0,(+M.set.newPer||0)-(M.nd.d===dstr()?M.nd.n:0));
function* pool(){for(const s of scopeSets()){if(!s||!PZ[s.id])continue;for(const p of PZ[s.id])if(inScope(p))yield p}}
function counts(){const now=Date.now(),eod=dayStart(1);let due=0,later=0,nw=0,next=0;
 for(const p of pool()){const c=card(p);if(!c){if(scope&&scope.sid||SETS[p.sid].on!==false)nw++;continue}if(c.due<=now)due++;else{if(!c.ivl&&c.due<eod)later++;if(!next||c.due<next)next=c.due}}
 return{due,later,nw:scope?nw:Math.min(newLeft(),nw),next}}
function pickNew(){let best=null,bx=2;const mix=M.set.order==='mix'||mixed;for(const s of scopeSets()){if(!s||!PZ[s.id]||!(scope&&scope.sid)&&s.on===false)continue;const a=PZ[s.id];
  for(let i=0;i<a.length;i++){const p=a[i];if(card(p)||!inScope(p))continue;const x=mix?(Math.imul(i+1,2654435761)>>>0)/4294967296:(i+.5)/a.length;if(x<bx){bx=x;best=p}if(!mix)break}}return best}
function nextPuzzle(avoid){const now=Date.now();let best=null,soon=null;
 for(const p of pool()){const c=card(p);if(!c)continue;if(c.due<=now){if(p!==avoid&&(!best||c.due<card(best).due))best=p}else if(!c.ivl&&c.due<=now+20*MIN&&(!soon||c.due<card(soon).due))soon=p}
 return best||((scope||newLeft()>0)&&pickNew())||(free&&pickFree(avoid))||soon||null}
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
const VIEWS={home:'vHome',open:'vOpen',chs:'vChs',acc:'vAcc',line:'vLine',tac:'vTac',prog:'vProg',set:'vSet',play:'vPlay',train:'vTrain',storm:'vStorm',run:'vRun',end:'vEnd',knight:'vKnight'},TABS=['home','open','tac','prog'];
function reveal(v){view=v;for(const k in VIEWS)$(VIEWS[k]).hidden=k!==v;$('tabs').hidden=!TABS.includes(v)}
function show(v){token++;const a=view;if(gl)gl.end();if(oBusy)oBusy.stop();if(v!=='run')stopRun();if(v!=='knight')stopKnight();if(v!=='open'&&v!=='line'&&v!=='chs'&&v!=='acc')OP.stay=false;if(v!=='acc')acStop();reveal(v);
 for(const b of $('tabs').children){const on=b.dataset.v===v;b.classList.toggle('pop',on&&a!==v&&TABS.includes(a));b.setAttribute('aria-current',on?'page':'false')}
 if(v!=='play'){P=null;scope=null;mixed=free=false;Engine.clear()}if(v!=='line'){LR=null;LS=null}if(v==='tac'&&a!=='tac')$('tScroll').scrollTop=0;refresh();
 if(v==='open'&&oGeo&&a!=='open'&&!oBusy&&a!=='chs'){oSel=null;select(Math.min(oGeo.N,oGeo.c.rows.length-1));camera(Math.min(oGeo.pr,oGeo.c.rows.length-1))}
 if(a!==v&&TABS.includes(a)&&TABS.includes(v)&&!calm())glide(a,v)}
const refresh=()=>{if(view==='home')renderHome();else if(view==='open'){if(oAnim&&LN){const a=oAnim;oAnim=null;paintLand();$('oName').textContent=a.c.name;$('oSub').textContent=subTxt(a.c,a.c.rows[a.r].l?1:0);celebrate(a)}else renderOpen()}else if(view==='chs')renderChs();else if(view==='tac')renderTac();else if(view==='prog')renderProg();else if(view==='set')renderSet()};
$('tabs').onclick=e=>{const b=e.target.closest('[data-v]');if(b&&b.dataset.v!==view)show(b.dataset.v)};
const learned=a=>a.filter(p=>(card(p)||{}).st==='review').length;
const whenTxt=t=>{const m=Math.round((t-Date.now())/MIN);return m<60?'in '+Math.max(1,m)+' min':t<dayStart(1)?'later today':t<dayStart(2)?'tomorrow':'in '+Math.round((t-dayStart(0))/DAY)+' days'};
const firstSide=p=>{const s=p.f.split(' ')[1];return p.k?(s==='w'?'b':'w'):s};
const streak=()=>{let st=0;for(let i=M.days[dstr()]?0:1;M.days[dstr(-i)];i++)st++;return st};
const bestStreak=()=>{let b=0,n=0,last=0;for(const d of Object.keys(M.days).sort()){const t=Date.parse(d);n=t-last===DAY?n+1:1;last=t;b=Math.max(b,n)}return b};
// the week on Home, Monday first: one stroke for each day, filled when you have trained that day
function renderWeek(){const st=streak(),b=bestStreak(),t=(new Date().getDay()+6)%7,on=[0,1,2,3,4,5,6].map(i=>i<=t&&!!M.days[dstr(i-t)]);$('hStreak').textContent=st?pl(st,'day')+' in a row':'Start a streak today';$('hBest').textContent=b?'Best '+b:'';
 $('hDays').innerHTML=[...'MTWTFSS'].map((d,i)=>'<span class="'+(on[i]?'on':'')+(i===t?' now':'')+'"><i></i>'+d+'</span>').join('');$('hDays').setAttribute('aria-label','Trained on '+on.filter(Boolean).length+' days this week. '+(on[t]?'Today is done.':'Not yet today.'))}
const seg=(id,parts)=>{const t=parts.reduce((x,p)=>x+p[0],0);$(id).hidden=!t;$(id).innerHTML=parts.filter(p=>p[0]).map(([n,c])=>'<i class="'+c+'" style="flex:'+n+'"></i>').join('')};
const dueNow=a=>a.filter(p=>card(p)&&card(p).due<=Date.now()).length;
// one row per theme: how many of the puzzles seen so far were never missed
const missed=c=>c.lapses>0||c.D>6.3;
function themeStats(){const o={};for(const s of live())for(const p of PZ[s.id]){const c=card(p);if(c)for(const k of motOf(p)){const x=o[k]=o[k]||{k,n:0,ok:0};x.n++;if(!missed(c))x.ok++}}return Object.values(o).filter(x=>x.n>2&&!'OMEwo'.includes(x.k)).sort((a,b)=>a.ok/a.n-b.ok/b.n||b.n-a.n)}
let allTh=false;
const dayTxt=(o,l)=>{const d=new Date();d.setDate(d.getDate()+o);return d.toLocaleDateString('en',l||{weekday:'long',day:'numeric',month:'long'})};
const dayDone=v=>[v.n?pl(v.n,'puzzle')+', '+Math.round(100*v.ok/v.n)+' % right':'',v.l?pl(v.l,'line'):''].filter(Boolean).join(', ')||'No training';
function renderProg(){const ls=live();let ok=0,n=0,l=0,lr=0,all=0,w0=0,w1=0;const wk=[0,0,0,0,0,0,0];for(let i=0;i<30;i++){const d=M.days[dstr(-i)];if(d){ok+=d.ok;n+=d.n;if(i<7)w0+=d.n+(d.l||0);else if(i<14)w1+=d.n+(d.l||0)}}
 if(LN)for(const l of Object.values(LX)){const c=opCard(l);if(c)for(let i=0;i<7;i++)if(c.due<dayStart(i+1)){wk[i]++;break}}
 for(const s of ls)for(const p of PZ[s.id]){all++;const c=card(p);if(!c)continue;if(c.st==='review')l++;else lr++;for(let i=0;i<7;i++)if(c.due<dayStart(i+1)){wk[i]++;break}}
 const st=streak();$('hStats').innerHTML=[[st,st===1?'day in a row':'days in a row'],[n?Math.round(100*ok/n)+' %':'–','right first try'],[l,l===1?'puzzle learned':'puzzles learned']].map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('');
 // activity, 15 weeks, Monday first
 const WK=15,dow=(new Date().getDay()+6)%7,cell=[];let mon='',pm=-1;for(let c=0;c<WK;c++){const first=-(WK-1-c)*7-dow,d=new Date();d.setDate(d.getDate()+first);const m=d.getMonth();mon+='<span>'+(m!==pm&&(c<WK-1)?d.toLocaleDateString('en',{month:'short'}):'')+'</span>';pm=m;
  for(let r=0;r<7;r++){const o=first+r,v=o<=0&&M.days[dstr(o)]||{n:0,ok:0},x=v.n+(v.l||0);cell.push(o>0?'<i class="f"></i>':'<button class="q'+(x?x<5?1:x<12?2:x<25?3:4:0)+'" data-o="'+o+'" aria-label="'+dayTxt(o)+', '+dayDone(v)+'"></button>')}}
 $('gMon').innerHTML=mon;$('gHeat').innerHTML=cell.join('');$('gDay').innerHTML='<b>Last 7 days: '+w0+'</b><span>'+(w1?'Week before: '+w1:'')+'</span>';
 $('gOp').hidden=!LN;if(LN)$('gLines').innerHTML=chOrder().map(c=>{const n=lineCount(c),t=MAPS.LANDS[c.land];return '<button class="row" data-c="'+c.id+'" style="--lb:'+t.bar+'"><span>'+esc(c.name)+'</span><span>'+n+' of '+c.l.length+'</span><span class="bar"><i style="width:'+100*n/c.l.length+'%"></i></span></button>'}).join('');
 // themes, weakest first
 const th=themeStats();$('gThemes').innerHTML=(allTh?th:th.slice(0,5)).map(x=>{const q=Math.round(100*x.ok/x.n);return '<button class="tr" data-m="'+x.k+'"><span class="ti">'+sign(x.k)+'</span><span class="tn">'+moName(x.k)+'<small>'+x.ok+' of '+x.n+' never missed</small></span><span class="tp">'+q+' %</span><span class="bar"><i style="width:'+q+'%"></i></span></button>'}).join('')||'<p class="muted">Solve at least three puzzles with the same theme and it shows up here, weakest first.</p>';$('bThAll').hidden=th.length<6;$('bThAll').textContent=allTh?'Show the weakest five':'Show all '+th.length+' themes';$('gThS').hidden=!th.length;$('gThT').textContent=th.length?'Weakest themes':'Themes';
 const mx=Math.max(1,...wk);$('gWeek').innerHTML=wk.map((x,i)=>'<div'+(i?'':' class="on"')+'><small>'+x+'</small><i style="height:'+Math.round(2+88*x/mx)+'px"></i><span>'+(i?dayTxt(i,{weekday:'short'}):'Today')+'</span></div>').join('');
 seg('gSeg',[[l,''],[lr,'n'],[all-l-lr,'z']]);$('gKey').innerHTML=[['',l,'Learned'],['n',lr,'Learning'],['z',all-l-lr,'Not started']].map(x=>'<span><i class="'+x[0]+'"></i>'+x[2]+'<b>'+x[1]+'</b></span>').join('');
 // games
 const rs=M.runs.slice(-12),mr=Math.max(1,...rs.map(r=>r.s)),b3=Math.max(0,...Object.entries(M.best).filter(([k])=>k!=='knight'&&!k.startsWith('t|')).map(e=>e[1]));
 $('gGames').innerHTML='<div class="gb"><span>Puzzle storm<small>'+(rs.length?'Your latest '+(rs.length>1?rs.length+' runs':'run'):'No runs yet')+'</small></span><b>'+(b3||'–')+'<small>best</small></b></div>'+(rs.length>1?'<div class="runs">'+rs.map(r=>'<div'+(r.s===mr?' class="on"':'')+'><small>'+r.s+'</small><i style="height:'+Math.round(3+62*r.s/mr)+'px"></i></div>').join('')+'</div>':'')+'<div class="gb"><span>Knight dash<small>10 pawns</small></span><b>'+(M.best.knight?M.best.knight.toFixed(1)+' s':'–')+'<small>best</small></b></div>'}
$('gHeat').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const o=+b.dataset.o,v=M.days[dstr(o)]||{n:0,ok:0};$('gHeat').querySelectorAll('.at').forEach(x=>x.classList.remove('at'));b.classList.add('at');$('gDay').innerHTML='<b>'+(o?dayTxt(o):'Today')+'</b><span>'+dayDone(v)+'</span>'};
$('gLines').onclick=e=>{const b=e.target.closest('[data-c]');if(b){setCh(b.dataset.c);show('open')}};
$('bThAll').onclick=()=>{allTh=!allTh;renderProg()};
$('gThemes').onclick=e=>{const b=e.target.closest('[data-m]');if(b){mixed=true;go({mo:b.dataset.m},'prog')}};
$('hSets').onclick=e=>{const b=e.target.closest('[data-s]');if(b){openSet=b.dataset.s;show('set')}};
function renderSet(){const s=SETS[openSet];if(!s||!PZ[openSet])return show('tac');const a=PZ[openSet];$('sName').textContent=s.name;$('sSum').textContent=pl(a.length,'puzzle')+', '+learned(a)+' learned, '+a.filter(p=>!card(p)).length+' not started';$('sOn').checked=s.on!==false;
 $('sCh').innerHTML=s.ch.map((c,i)=>{const x=a.filter(p=>p.c===i);if(!x.length)return'';const l=learned(x);return '<button class="row" data-c="'+i+'"><span>'+esc(c)+'</span><span>'+l+' of '+x.length+'</span><span class="bar"><i style="width:'+100*l/x.length+'%"></i></span></button>'}).join('')}
$('bSetBack').onclick=()=>show('tac');
$('sOn').onchange=e=>{const s=SETS[openSet];s.on=e.target.checked;s.upd=Date.now();touch('set~'+s.id)};
let backTo='home';const go=(sc,b)=>{scope=sc;backTo=b;wasExtra=null;Engine.start();let p=nextPuzzle();if(!p&&sc&&sc.sid){free=true;p=nextPuzzle()}if(!p){scope=null;mixed=free=false;toast('Nothing left to train here right now.');return}reveal('play');startPuzzle(p)};
$('sCh').onclick=e=>{const b=e.target.closest('[data-c]');if(b)go({sid:openSet,c:+b.dataset.c},'set')};
$('bSetTrain').onclick=()=>go({sid:openSet},'set');

// ---------- theme icons: solid signs on a 32 grid. White = me and the idea, dimmed (class d) = the opponent or the background ----------
const sign=(()=>{
const PC={
P:'M12 2.900a3.900 3.900 0 012.750 6.660H16.700v1.900h-2.200c.3 2.700 1.500 4.700 3.600 6.200v1.200H5.900v-1.200c2.100-1.500 3.300-3.500 3.600-6.200H7.300V9.560h1.950A3.900 3.900 0 0112 2.900zM4.900 19.900h14.200v2.100H4.900z',
R:'M5.300 3h3.200v2.300h1.900V3h3.200v2.300h1.900V3h3.200v5.400l-2.500 1.900.9 7.300 1.100 1.300H5.800l1.100-1.300.9-7.300-2.500-1.900zM4.300 19.900h15.400v2.100H4.300z',
N:'M9.700 1.900l2.100 2.500c5 .5 7.700 4.200 7.700 9.600 0 1.700-.2 3.300-.5 4.900H7.100c.1-3.200 1.500-5 3.500-6.700.7-.6 1.100-1.200 1.200-2-1.100.9-2.400 1.300-3.800 1.400l-1.500 1.700-2.500-1.200-.7-2.500 3.400-4.700c.3-1.300 1.200-2.200 2.300-2.600zM5.500 19.900h14.700v2.100H5.500zM9.600 6.300a.95.95 0 100 1.900.95.95 0 000-1.900z',
B:'M12 1.500a1.700 1.700 0 011.150 2.950c2.900 1.900 4.450 4.250 4.450 6.950 0 1.700-.7 3.100-1.900 4.200H8.300c-1.200-1.100-1.900-2.500-1.900-4.200 0-2.700 1.550-5.050 4.450-6.950A1.700 1.700 0 0112 1.500zM12.500 10.900l1.150 1.050 2.550-3.050-.95-1.300zM8 16.700h8l1.500 2.200h-11zM4.600 19.900h14.800v2.100H4.600z',
Q:'M12 1.700a1.700 1.700 0 01.95 3.110l2.550 5.390 2.350-4.350a1.600 1.600 0 111.750.25L17.500 15.500h-11L4.400 6.100a1.600 1.600 0 111.750-.25L8.500 10.200l2.550-5.390A1.700 1.700 0 0112 1.700zM6.800 16.600h10.400l.9 2.300H5.900zM4.300 19.900h15.400v2.100H4.300z',
K:'M11 .8h2v1.800h1.900v1.900H13v2.100l-.3 1.500C13.600 7 15 6.400 16.500 6.400c2.700 0 4.700 1.900 4.700 4.400 0 1.900-1 3.300-3.100 4.900H5.900c-2.100-1.600-3.100-3-3.100-4.900 0-2.500 2-4.400 4.700-4.400 1.500 0 2.900.6 3.800 1.700L11 6.600V4.500H9.100V2.600H11zM6.300 16.700h11.400l.7 2.200H5.600zM4.300 19.900h15.400v2.100H4.300z'};
const TOP={P:2.9,R:3,N:1.9,B:1.5,Q:1.7,K:.8},n2=v=>+v.toFixed(2);
// piece p: middle cx, foot line by, height h
const pb=(p,cx,by,h,dim,extra)=>{const z=h/(22-TOP[p]);return '<path'+(dim?' class="d"':'')+(extra||'')+' transform="translate('+n2(cx-12*z)+' '+n2(by-22*z)+') scale('+n2(z*100)/100+')" d="'+PC[p]+'"/>'};
const li=(d,w,dim)=>'<path class="l'+(dim?' d':'')+'"'+(w&&w!==2.4?' stroke-width="'+w+'"':'')+' d="'+d+'"/>',fi=(d,dim)=>'<path'+(dim?' class="d"':'')+' d="'+d+'"/>';
const ar=(x1,y1,x2,y2,dim)=>{const L=Math.hypot(x2-x1,y2-y1),u=(x2-x1)/L,v=(y2-y1)/L,h=6.4,w=4.5,bx=x2-u*h,by=y2-v*h;const s=li('M'+n2(x1)+' '+n2(y1)+'L'+n2(bx+u)+' '+n2(by+v))+fi('M'+n2(x2)+' '+n2(y2)+'L'+n2(bx-v*w)+' '+n2(by+u*w)+'L'+n2(bx+v*w)+' '+n2(by-u*w)+'z');return dim?'<g class="d">'+s+'</g>':s};
const crn='M3 9V3h6M23 3h6v6M29 23v6h-6M9 29H3v-6',cut=' stroke="#131416" stroke-width="3" paint-order="stroke"';
const SG={
O:pb('P',16,27,23)+pb('P',4.7,29,14,1)+pb('P',27.3,29,14,1),
M:pb('N',8.4,25,18)+pb('B',24.3,25,18,1),
E:pb('K',11.5,28,25)+pb('P',27,28,12,1),
r:pb('R',16,29,26),B:pb('B',16,30,28),n:pb('N',16,29.500,27),Q:pb('Q',16,29,26),
G:pb('Q',9,25,17)+pb('R',25,25,17,1),
g:pb('P',16,29,26),
A:pb('P',16,30.500,19)+li('M9.500 8.300L16 2.600l6.500 5.700',2.8),
7:li('M16 4.200a11.800 11.800 0 100 23.600 11.800 11.800 0 000-23.600z',2.2)+li('M16 .5v7M16 24.500v7M.5 16h7M24.500 16h7',2.4)+pb('P',16,22.300,13),
c:fi('M16 1.500l12 4.200v9c0 7.500-4.800 12.800-12 15.800C8.800 27.500 4 22.200 4 14.700v-9zM10.900 9L9 10.900l5.100 5.100L9 21.100l1.900 1.900 5.100-5.100 5.100 5.100 1.900-1.900-5.100-5.100 5.100-5.100L21.100 9 16 14.100z'),
d:pb('N',8,29.500,16,1)+pb('B',23,29.500,16)+ar(20.500,11,30,1.500),
D:pb('K',16,18.500,17,1)+ar(3,30,11,21)+ar(29,30,21,21),
X:pb('K',16,24,17)+li(crn,2.4,1),
f:pb('N',16,30.500,16)+ar(12.500,13,4,3)+ar(19.500,13,28,3),
h:pb('N',16,24,16,1)+li(crn,2.4),
k:pb('K',21.600,25.500,19)+ar(.5,16.500,10,16.500),
j:pb('K',10.400,25.500,19)+ar(31.500,16.500,22,16.500),
p:fi('M19.500 2.500l10 10-2.200 2.200-1.700-.4-5.200 5.200.3 4.700-2.300 2.300-5.700-5.700L4.500 29l-1.500.1.100-1.600 8.200-8.200-5.700-5.700 2.300-2.300 4.700.3 5.200-5.200-.4-1.700z'),
F:pb('Q',16,20,18.500,1)+'<g'+cut+'>'+fi('M14.700 11h2.600v11H24L16 31l-8-9h6.700z')+'</g>',
s:pb('K',9.800,30.500,17,1)+pb('Q',22,16.800,15,1)+'<g'+cut.replace('"3"','"2.200"')+'>'+fi('M1.200 32L0 30.800 24.600 6.200 25.800 7.400z')+'</g>'+ar(20,12,31.500,.5),
t:pb('N',16,25,18,1)+li('M4 3v26M12 3v26M20 3v26M28 3v26M2.500 4h27M2.500 28h27',2.2),
a:pb('K',16,12.500,12,1)+fi('M5 14.500h7v3H5zM20 14.500h7v3h-7zM5 19h7a4 4 0 008 0h7a11 11 0 01-22 0z'),
l:li('M2 13V9.500h4M10 9.500h3.500M17.500 9.500h4V13M21.500 17v5M21.500 26v3.500h-4M13.500 29.500H10M6 29.500H2V26M2 22v-5',2.2)+pb('B',11.700,27,14.500,1)+ar(17,13,30.500,1.500),
v:fi('M16 1.500l12 4.200v9c0 7.500-4.800 12.800-12 15.800C8.800 27.500 4 22.200 4 14.700v-9zM14.800 6.500v2h-2v2.300h2v1.900c-1-.9-2.200-1.300-3.400-1.300-2.300 0-4 1.600-4 3.800 0 1.700 1 3 2.700 4.400h11.800c1.700-1.400 2.700-2.700 2.700-4.400 0-2.200-1.700-3.800-4-3.800-1.200 0-2.400.4-3.400 1.300v-1.900h2V8.500h-2v-2zM10.300 21v2.300h11.400V21z'),
e:pb('R',9,30,17)+li('M9 10.500C9 4.500 13 2.700 17 2.700c6 0 8.700 3.500 8.700 9V21',2.4)+fi('M20.700 19.500h10L25.700 27z'),
I:pb('N',16,25.500,18.500)+fi('M2.900 13.100a2.900 2.900 0 012.600 1.600h1.700v2.600H5.500a2.900 2.900 0 11-2.600-4.200zM29.100 13.100a2.900 2.900 0 11-2.600 4.200h-1.700v-2.600h1.700a2.900 2.900 0 012.600-1.600z',1),
i:fi('M13.400 3h5.200l-.9 17h-3.400zM16 23a3.100 3.100 0 110 6.200 3.100 3.100 0 010-6.200z')+li('M2.500 9L8 16l-5.500 7M24 9l5.500 7-5.500 7',2.8,1),
q:fi('M12.500 2A14 14 0 1029.500 20.500 12.500 12.500 0 0112.500 2z')+pb('P',23.500,15.500,12.500,1),
x:pb('R',16,27.500,23,1)+li('M0 15.500h9M12 15.500h2.500M17.500 15.500H20',2.4)+ar(22.500,15.500,32,15.500),
z:fi('M6 1.500h20v3.200h-2.200c0 5-2.400 8.200-5.900 11.300 3.500 3.100 5.900 6.300 5.900 11.300H26v3.200H6v-3.200h2.200c0-5 2.400-8.200 5.900-11.300C10.600 12.900 8.200 9.700 8.200 4.700H6zM11.200 7.500h9.600c-.6 2-2.300 4.200-4.800 6.300-2.500-2.100-4.200-4.300-4.800-6.300z'),
m:'<g transform="translate(0 2.200) rotate(-80 16 16)">'+pb('K',16,28,24)+'</g>'+li('M2 30h28',2.4,1),
b:li('M0 1.700h32',2.4,1)+pb('K',19.500,18.500,14)+ar(0,11.500,9.800,11.500)+pb('P',5.500,31,10.500,1)+pb('P',16,31,10.500,1)+pb('P',26.500,31,10.500,1),
S:li('M12.700 14.700h17.600v15.600H12.700z',2.4,1)+pb('K',21.500,27.500,10.500,1)+pb('N',9,17,16,0,cut),
y:fi('M29.300 1h2.700v30h-2.700z',1)+pb('R',20.500,31,14)+ar(20.500,14.500,20.500,2)+pb('N',7,22,13.500),
u:fi('M6 1h26v25h-2.700V3.700H6z',1)+pb('R',21.500,20.500,14)+pb('N',8.500,31,14),
V:pb('K',8.500,15,14,1)+pb('Q',21.500,31,18),
H:li('M21 9v10.500a7.500 7.500 0 01-15 0V17',3)+li('M21 2.300a3.100 3.100 0 110 6.200 3.100 3.100 0 010-6.200z',2.4)+fi('M7.500 11.500v9.500L.8 18z'),
N:pb('P',8.500,31,17,1)+pb('P',23.500,31,17)+ar(20.500,10.500,8,3),
P:pb('P',5.500,30,12,1)+ar(5.500,15,5.500,4.500,1)+pb('Q',20.700,30,22),
U:pb('P',5.500,30,12,1)+ar(5.500,15,5.500,4.500,1)+pb('N',21.200,30,22),
o:fi('M3 1h2.700v30H3zM26.300 1H29v30h-2.700z',1)+pb('R',16,31,14)+ar(16,14.500,16,1.500),
w:pb('K',8,30,16)+pb('K',24,30,16,1)+li('M10.500 3.500h11M10.500 9h11',2.6),
'':pb('N',7.700,14.500,13)+pb('B',24,14.500,13,1)+pb('R',7.700,30.500,13,1)+pb('Q',24,30.500,13)};
return k=>'<svg viewBox="0 0 32 32" aria-hidden="true">'+SG[k]+'</svg>'})();

// ---------- themes, grouped as on Lichess. Letter, name, group, words in a chapter or theme name that mean it, short text ----------
const MOT=[
 ['O','Opening',0,/\bopening\b/i,'A tactic in the first moves'],
 ['M','Middlegame',0,/middle ?game/i,'Most pieces are still there'],
 ['E','Endgame',0,/endgame/i,'Few pieces are left'],
 ['r','Rook endgame',0,/rook end/i,'Only rooks and pawns'],
 ['B','Bishop endgame',0,/bishop end/i,'Only bishops and pawns'],
 ['n','Knight endgame',0,/knight end/i,'Only knights and pawns'],
 ['Q','Queen endgame',0,/queen end/i,'Only queens and pawns'],
 ['G','Queen and rook endgame',0,/queen and rook/i,'Queens, rooks and pawns'],
 ['g','Pawn endgame',0,/pawn end/i,'Only pawns'],
 ['A','Advanced pawn',1,/advanced pawn|passed pawn|push it|power of pawns/i,'A pawn deep in enemy land'],
 ['7','Attacking f2 or f7',1,/\bf2\b|\bf7\b/i,'The weak pawn next to the king'],
 ['c','Capture the defender',1,/eliminat|remov.*defen|overload/i,'Take the piece that guards'],
 ['d','Discovered attack',1,/discover/i,'Step away, another attacks'],
 ['D','Double check',1,/double check/i,'Two pieces give check at once'],
 ['X','Exposed king',1,/(exposed|vulnerable|weak) king|king in the/i,'A king with few defenders'],
 ['f','Fork',1,/double attack|\bfork/i,'One piece attacks two targets'],
 ['h','Hanging piece',1,/undefended|hanging|free (queen|rook|knight|bishop)/i,'A piece nobody guards'],
 ['k','Kingside attack',1,/castled king|king attack|king.?side/i,'Against a king castled short'],
 ['p','Pin',1,/\bpin(ned|s)?\b|crosspin|counterpin/i,'A piece that must not move'],
 ['j','Queenside attack',1,/queen.?side/i,'Against a king castled long'],
 ['F','Sacrifice',1,/sacrific|greek gift/i,'Give material to win more'],
 ['s','Skewer',1,/skewer/i,'The big piece must step aside'],
 ['t','Trapped piece',1,/trap|no escape|stuck/i,'A piece with no way out'],
 ['a','Attraction',2,/attract|magnet|decoy/i,'Pull a piece to a bad square'],
 ['l','Clearance',2,/clear/i,'Empty a square or a line'],
 ['v','Defensive move',2,/defensive|\bdefend\b|prophyl/i,'Hold your position together'],
 ['e','Deflection',2,/deflect|luring|\blure/i,'Pull a guard off its duty'],
 ['I','Interference',2,/interfer|interrupt/i,'Step between two pieces'],
 ['i','Intermezzo',2,/intermed|in-between|zwischen/i,'First a threat, then the move'],
 ['q','Quiet move',2,/quiet|patience/i,'No check, no capture, big threat'],
 ['x','X-ray attack',2,/x-?ray|windmill/i,'Through an enemy piece'],
 ['z','Zugzwang',2,/zugzwang/i,'Every move makes it worse'],
 ['m','Checkmate',3,/mate\b|mating|king tactics/i,'All mates, any length'],
 ['b','Back rank mate',3,/back.?rank/i,'Stuck behind its own pawns'],
 ['S','Smothered mate',3,/smother/i,'A knight mates a boxed-in king'],
 ['y',"Anastasia's mate",3,/anastasia/i,'Knight and rook at the edge'],
 ['u','Arabian mate',3,/arabian/i,'Knight and rook in the corner'],
 ['V','Dovetail mate',3,/dovetail|cozio/i,'Queen next to the king'],
 ['H','Hook mate',3,/hook mate/i,'Rook, knight and pawn'],
 ['N','En passant',4,/en passant/i,'The special pawn capture'],
 ['P','Promotion',4,/promot|power of pawns/i,'A pawn becomes a piece'],
 ['U','Underpromotion',4,/underpromot/i,'A knight, rook or bishop instead'],
 ['o','Open file, 7th rank',5,/open files?\b|seventh rank/i,'Rooks get inside'],
 ['w','Draw',5,/\bdraws?\b|stalemate/i,'Save half a point']],GRP=['Phases','Motifs','Advanced','Mates','Special moves','More from your books'];
const moName=c=>MOT.find(m=>m[0]===c)[1],moCache=new WeakMap();
function motOf(p){let r=moCache.get(p);if(r===undefined){if(p.mo)r=p.mo;else{const s=SETS[p.sid],x=(s&&s.ch[p.c]||'')+' | '+(p.t||'');r=MOT.filter(m=>m[3].test(x)).map(m=>m[0]).join('')}moCache.set(p,r)}return r}
const ico=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
// the theme menu: one row for everything, then the groups. count(letter) gives the number of puzzles, 0 hides the row
function themeMenu(box,count,all,allTxt){const g=GRP.map((name,i)=>[name,MOT.filter(m=>m[2]===i&&count(m[0]))]).filter(x=>x[1].length),row=(k,n,t,c)=>'<button class="th" data-m="'+k+'"><span class="ti">'+sign(k)+'</span><span class="tn">'+n+'<small>'+t+'</small></span><span class="tc">'+(c||'')+'</span><span class="tk">'+ico('M5 12.500l4.500 4.500L19 7.500')+'</span></button>';
 box.innerHTML='<div class="jump">'+g.map((x,i)=>'<button data-j="'+i+'">'+x[0]+'</button>').join('')+'</div>'+(all?'<h3>Recommended</h3><div class="g panel">'+row('',all,allTxt)+'</div>':'')+g.map((x,i)=>'<h3 data-g="'+i+'">'+x[0]+'</h3><div class="g panel">'+x[1].map(m=>row(m[0],m[1],m[4],count(m[0]))).join('')+'</div>').join('')}
const markThemes=(box,sel)=>box.querySelectorAll('.th').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m?sel.includes(b.dataset.m):!sel));
const jumpTo=(box,e)=>{const b=e.target.closest('[data-j]');if(b)box.querySelector('h3[data-g="'+b.dataset.j+'"]').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});return!!b};
const flip=(str,c)=>str.includes(c)?str.replace(c,''):str+c;
const moText=mo=>!mo?'Healthy mix':mo.length<3?[...mo].map(moName).join(' and '):mo.length+' themes';
const saveSet=()=>{M.upd=Date.now();touch('meta')};

// ---------- train by theme ----------
let ownMot={};
function countThemes(){const o={};for(const s of live())for(const p of PZ[s.id])for(const c of motOf(p))o[c]=(o[c]||0)+1;return o}
function renderTrain(){const t=M.set.train;markThemes($('tMot'),t.mo||' ');scope={mo:t.mo};const k=t.mo?counts():{due:0,nw:0};free=true;const n=t.mo&&nextPuzzle();free=false;scope=null;
 const a=Object.keys(ownMot).length?t.mo?moText(t.mo):'Choose one or more':'Your books have no theme names',b=t.mo?k.due+k.nw?(k.due?k.due+' to review, ':'')+k.nw+' new':n?'Extra puzzles':'Nothing left right now':'';
 $('tSum').innerHTML='<span>'+esc(a)+'</span><span>'+esc(b)+'</span>';$('bTrGo').disabled=!n}
$('bThemes').onclick=()=>{ownMot=countThemes();const t=M.set.train;M.set.train={by:'m',mo:[...t.mo].filter(c=>ownMot[c]).join('')};themeMenu($('tMot'),c=>ownMot[c]||0);show('train');renderTrain()};
$('tMot').onclick=e=>{if(jumpTo($('tMot'),e))return;const b=e.target.closest('.th');if(b){M.set.train={...M.set.train,mo:flip(M.set.train.mo,b.dataset.m)};saveSet();renderTrain()}};
$('bTrGo').onclick=()=>{mixed=free=true;go({mo:M.set.train.mo},'train')};$('bTrX').onclick=()=>show('tac');
$('bQuit').onclick=()=>{show(backTo);if(backTo==='train')renderTrain()};$('bFlip').onclick=()=>board.flip();

// ---------- play ----------
// in the two books every other move that is just as good was worked out before (field a, and this list), so a wrong move needs no engine
const ALSO={};for(const x of 'R3-3 4 b7c7|R4-11 4 c3e1|R4-43 10 g7b2 g7h6|R4-44 0 h6h4 a6a5 e8e7 b8a7 e6e7 b8a8 e6e4 b7b6 e6f6 c7c5 g6e4|R5-37 8 a1d1 a2a4|R7-19 6 h2h3 d2e4|R10-16 2 c3e4|R12-14 0 d2d1|R13-15 0 g6g1 c8c6 g6c6 g6e6 c8g8 g6d3|R15-6 2 d4d5|R15-7 2 g2f3|R16-17 2 f8f7|R17-8 4 d5e5 d5e6 d5c6 d5d6|R17-21 12 f2f1|R18-12 0 f5f2|R20-2 0 c1g5|R20-13 0 a8b8|R23-6 2 b1b2 b3b4 a2a3 f1f3 f1f2 c2c4 f1h1 f1e1 f1c1 f1d1|R23-8 0 h1c1|R24-4 2 h7h6 d8c7 e6e5|R24-6 2 g4f5|R24-7 2 f8c5|R24-11 2 a1a4 h2h3 e2c1 b2b4|R24-12 2 b2b4|R24-14 6 a3d6|R25-3 2 a2e2 a2a4 a2b2|R25-3 4 b1a1 a2a1 a2c2 a2b2 e3f1 e3g2 e3d1 e3c2|R25-4 0 b4b5 a2a4 h3h4 b2b3 b1d1|R25-4 2 b1c1|R25-7 0 e1f3 d1d3 a1a2 g2g1|R25-7 2 f1e1 h2h4 d1d2 d1c1 a1c1 f2f3 d1c2 h2h3 a1a2 a4a5 f1g1 d1b1 g2h1 g2g1|R25-9 2 c8b7 g7g5|R25-13 2 g2e3|R25-14 0 g1f1 e2e1 g2g3 g1h2 e2e3 c2c3|R25-15 0 f3d2 g2g3 f1e2 e1c1 e1b1 f3g1|R25-15 4 f1e1 f3h2 c2c4|R25-15 6 d2b1 d2f3 c2c3|R25-18 4 c2c4|R25-19 0 f8c8 a8c8|R25-21 0 h7h5 e6c8 d8g8|R25-21 2 d8f8|R25-21 4 g7g6 d8d7 e7f8|R25-21 6 g7g6 a8b8 d8d7 d8f8 f7f6 h7h5 d8b8 e7f8 d8h8 d8e8 d8g8 c6b8 e7e6 e7f6 e7e8 e7d7 c6a5|R25-22 4 e4e7|R25-24 4 a1d1|R26-6 0 g3g4|R27-3 6 h4h5|R27-13 2 c3a4|R28-7 0 g2d5|R28-10 8 d5c3|R28-12 0 e2c3|R28-13 0 b2b3|R28-14 2 d3d5 d3d4|R28-19 8 e3f5 e3f1|R28-21 6 g7h6|R28-24 0 d1g4|R28-28 12 g7c7 g7e7|R28-30 0 g3h4 a4a5|R28-33 2 e4d5|S12 4 c6b7 c6a8|S13 0 f4f5|S16 0 c6a5|S29 6 a7a6|S29 8 h7g8|S32 0 d1a4|S33 0 f3e1 g1h1 g1f2 c1e1 c1a3 c1b2 c1e3 b5f1 b5e2 b5d3|S33 4 c3c5 b5f1 b5e2|S33 6 c1a1 c1d2 c1e1 c1f1 c1b1 g2g3 f3e1 c1d1 g1f2 a4b5 g1f1|S50 4 g4g3 g4h5|S51 2 h5g6|S63 0 c4c5 d3d6|S68 0 b8c6 f8e8|S70 0 a8b8|S70 2 a8a7 a8b7 a8b8|S74 2 h5g5|S88 0 g1h1 f3e1 f3g5 b3c3|S90 4 g4g5 b4b3 b4a4 b4a3|S98 0 c7c8q|S112 0 g4f3|S118 0 f3h1|S126 2 a3h3 g4e6|S129 0 c1g1 c1c2 e2e1 c1e1 c1d1 c1a1|S129 2 e2h2 f7f8n e2a2 e2e1 e2d2 e2c2 c1d1 c1a1 c1e1|S130 4 c6d7|S134 0 g7h6 a6a5 c8c5 g8h8 g8f8 b7b6 g7h8 c8c6 c8f8 c8e8 f7f5 c8a8 c8b8 g6g5'.split('|')){const [id,i,...u]=x.split(' ');ALSO[id+' '+i]=u}
const KNOWN=['ratsma','seirawan','storm'];
function startPuzzle(p){const my=++token;Engine.clear();const all=p.u.split(' '),k=p.k?1:0;let n=all.length;if((n-1)%2!==k)n--; // end on my own move
 const g=new Chess(p.f),fens=[g.fen()],mv=[];for(const u of all.slice(0,Math.max(n,k+1))){mv.push(uciMove(g,u));fens.push(g.fen())}
 P={p,k,u:all.slice(0,mv.length),mv,fens,ply:0,miss:0,help:0,wrong:[],done:false,view:0,best:{},old:card(p)};
 const me=firstSide(p);P.me=me;$('pTurn').querySelector('i').className=me==='b'?'b':'';$('pTurn').querySelector('span').textContent=sideName(me)+' to play';
 const c=counts(),tot=c.due+c.nw,now=Date.now();P.extra=free&&!(P.old?P.old.due<=now:scope||newLeft()>0);$('pLeft').textContent=P.extra?'Extra puzzle':(tot||1)+' left';
 if(P.extra&&wasExtra===false)toast("Today's list is done. These are extra.");wasExtra=P.extra;played.add(p);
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
  P.ply++;if(P.ply>=P.u.length)return finish();$('pMsg').innerHTML='';$('bHint').disabled=false;board.lock();setTimeout(()=>{if(my===token)reply()},420);return}
 board.lock();$('bHint').disabled=$('bShow').disabled=true;const slow=setTimeout(()=>{if(my===token)msg('','Checking your move…')},500);
 const ok=await alsoWorks(u,board.fen);clearTimeout(slow);if(my!==token)return;
 if(ok)msg('alt',m.san+' also works','The file wants a different move. Look for it, no penalty.');
 else{P.miss++;if(!P.wrong.some(w=>w.i===i&&w.u===u))P.wrong.push({i,u,san:m.san});board.flash('no');sfx('no');board.tint('bd');msg('no','Not '+m.san,'Try again.')}
 // the piece goes back by itself, or at once when you touch the board
 let back=false;const undo=()=>{if(back||my!==token||P.done)return;back=true;setAt(i,{interactive:true,anim:{from:m.to,to:m.from}});if($('bHint').disabled=P.hint===i)board.hint(P.u[i].slice(0,2));$('bShow').disabled=false};board.onBusy=undo;setTimeout(undo,ok?900:450)}
// one tap marks the piece that has to move, and names the theme below the board
$('bHint').onclick=()=>{if(!P||P.done||!board.interactive)return;P.help++;const i=P.ply;P.hint=i;board.hint(P.u[i].slice(0,2));$('bHint').disabled=true;
 const ch=SETS[P.p.sid].ch[P.p.c],nt=i===P.k&&P.p.m&&P.p.m[0]||'';msg('',ch&&ch!=='All puzzles'?ch:P.p.t||'Look for checks and captures',nt||(ch!=='All puzzles'&&P.p.t!==ch?P.p.t:''))};
$('bShow').onclick=()=>{if(!P||P.done||!board.interactive)return;P.help++;board.play(P.u[P.ply])};
function finish(){const p=P.p,clean=!P.miss&&!P.help,mate=board.mate();if(mate&&M.set.fall)sfx('mate');P.done=true;P.now=Date.now();board.lock();board.onMove=null;Engine.clear();
 if(clean){board.flash('win');sfx('win');msg('win',mate?'Checkmate':'Solved','First try, no help.')}else{board.flash('ok');sfx('ok');msg('',mate?'Checkmate':'Line finished',[P.miss?pl(P.miss,'wrong move'):'',P.help?(P.miss?'used help':'Used help'):''].filter(Boolean).join(', ')+'. It comes back soon.')}
 // saved right away, so closing the app loses nothing; a different grade replaces it
 P.all=schedAll(P.old,P.now);P.keep=P.extra&&!!P.old&&clean;$('pGrades').hidden=P.keep;if(P.keep)msg('win',mate?'Checkmate':'Solved','First try, no help. Next review still '+whenTxt(P.old.due)+'.');else setGrade(clean?3:1);const t=dstr();if(!P.old&&!scope){if(M.nd.d!==t)M.nd={d:t,n:0};M.nd.n++}const d=M.days[t]=M.days[t]||{n:0,ok:0};d.n++;if(clean)d.ok++;touch('meta');
 $('fSolve').hidden=true;$('fDone').hidden=false;$('pAfter').hidden=false;$('pInfo').scrollTop=0;
 const s=SETS[p.sid];$('pMeta').textContent=[s.name,s.ch[p.c]!=='All puzzles'?s.ch[p.c]:'',p.t!==s.ch[p.c]?p.t:''].filter(Boolean).join(' · ');
 $('wChips').innerHTML=P.wrong.map((w,k)=>'<button data-k="'+k+'">'+esc(label(w.i,w.san))+'?</button>').join('');$('pWhy').hidden=false;P.view=P.u.length;renderAfter()}
function setGrade(G){P.grade=G;C[P.p.sid][P.p.id]=P.all[G-1];touch('pr~'+P.p.sid+'~'+Math.floor(P.p.i/CH));$('pGrades').innerHTML=['Again','Hard','Good','Easy'].map((l,k)=>'<button data-g="'+(k+1)+'" aria-pressed="'+(G===k+1)+'">'+l+'<small>'+fmtIvl(P.all[k])+'</small></button>').join('')}
$('pGrades').onclick=e=>{const b=e.target.closest('[data-g]');if(b)setGrade(+b.dataset.g)};
$('bNext').onclick=()=>{const n=nextPuzzle(P&&P.p);if(n)startPuzzle(n);else{const b=backTo;show(b);if(b==='train')renderTrain();toast('All done here for now.')}};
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
$('bAdd0').onclick=$('bAddH').onclick=openAdd;$('bAddClose').onclick=()=>$('dAdd').close();$('bFile').onclick=()=>$('fPgn').click();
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
 addSet(Date.now().toString(36)+Math.random().toString(36).slice(2,6),$('aName').value.trim()||'Puzzles',used.map(i=>draft.ch[i]),pz);draft=null;$('aText').value='';try{sessionStorage.removeItem('pt-draft')}catch(e){}$('dAdd').close();show('tac');toast(pl(pz.length,'puzzle')+' added.')};

// ---------- edit file ----------
const arm=(id,txt,fn)=>{const b=$(id);let t=0;b.onclick=()=>{if(Date.now()-t<4000){t=0;b.textContent=txt;fn();return}t=Date.now();b.textContent='Tap again to confirm';setTimeout(()=>{b.textContent=txt},4000)}};
$('bSetMenu').onclick=()=>{$('eName').value=SETS[openSet].name;$('dEdit').showModal()};$('bEditClose').onclick=()=>$('dEdit').close();
$('bRename').onclick=()=>{const s=SETS[openSet],n=$('eName').value.trim();if(n){s.name=n;s.upd=Date.now();touch('set~'+s.id)}$('dEdit').close();renderSet()};
arm('bResetSet','Start over with these puzzles',()=>{const s=SETS[openSet];s.reset=s.upd=Date.now();C[s.id]={};for(const k in M.best)if(k.startsWith('t|'+s.id+'|'))delete M.best[k];touch('meta');touch(...keysOf(s).filter(k=>!k.startsWith('pz')));$('dEdit').close();renderSet()});
arm('bDelSet','Delete file and progress',()=>{const s=SETS[openSet],ks=keysOf(s);s.del=true;s.upd=Date.now();delete PZ[s.id];delete C[s.id];touch(...ks);$('dEdit').close();show('tac');toast('File deleted')});

// ---------- settings ----------

function applySet(){const s=M.set;$('gNew').value=s.newPer;$('gRet').value=s.ret;$('gOrder').value=s.order;$('gSound').checked=s.sound;$('gSlide').checked=s.slide;$('gFall').checked=s.fall;document.documentElement.classList.toggle('noslide',!s.slide);document.documentElement.classList.toggle('nofall',!s.fall);$('kDots').checked=s.dots}

const bind=(id,k,lo,hi)=>$(id).onchange=e=>{const t=e.target;M.set[k]=t.type==='checkbox'?t.checked:lo!==undefined?Math.min(hi,Math.max(lo,Math.round(+t.value||0))):t.value;M.upd=Date.now();touch('meta');applySet()};
bind('gNew','newPer',0,500);bind('gRet','ret',70,97);bind('gOrder','order');bind('gSound','sound');bind('gSlide','slide');bind('gFall','fall');bind('kDots','dots');
$('bSet').onclick=()=>{$('gMsg').textContent='';syncText();$('dSet').showModal()};$('bSetClose').onclick=()=>$('dSet').close();$('dSet').addEventListener('close',refresh);
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)d.close()}));
let DL=null;
$('bExport').onclick=async()=>{const data=JSON.stringify({app:'pocket-tactics',meta:M,op:OP,gm:GM,sets:live().map(s=>({set:s,pz:PZ[s.id],cards:C[s.id]}))}),filename='tactics-backup-'+dstr()+'.json';
 const f=[new File([data],filename,{type:'application/json'}),new File([data],filename.replace('.json','.txt'),{type:'text/plain'})].find(f=>navigator.canShare&&navigator.canShare({files:[f]}));
 try{if(f&&matchMedia('(pointer:coarse)').matches)await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click()}$('gMsg').textContent='Backup made.'}catch(e){$('gMsg').textContent='The backup was not saved.'}};
$('bImport').onclick=()=>$('fBack').click();
$('fBack').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const r=JSON.parse(await f.text());
  if(r.app==='pocket-tactics'){for(const x of r.sets){const s=x.set;if(!PZ[s.id])addSet(s.id,s.name,s.ch,x.pz);SETS[s.id].reset=0;Object.assign(C[s.id],Object.fromEntries(Object.entries(x.cards).filter(([id,c])=>!C[s.id][id]||C[s.id][id].last<c.last)));touch(...keysOf(SETS[s.id]).filter(k=>!k.startsWith('pz')))}mergeDoc('meta',r.meta);touch('meta');if(r.op){mergeDoc('op',r.op);touch('op')}if(r.gm&&r.gm.upd){mergeDoc('gm',r.gm);touch('gm')}$('gMsg').textContent='Backup loaded.'}
  else throw 0;applySet();refresh()}catch(x){$('gMsg').textContent='That is not a backup from this page.'}};

// ---------- puzzle storm. Puzzles: Lichess puzzle database (CC0), made ready in storm.txt, sorted by rating ----------
const rBoard=Board($('rBoard'),Chess),vBoard=Board($('vBoard'),Chess);rBoard.plain=true;
let ST=null,R=null,rIv=null;
const loadStorm=async()=>{if(!ST)ST=(await(await fetch('storm.txt')).text()).trim().split('\n').map((l,i)=>{const [r,f,u,mo]=l.split('\t');return{i,r:+r,f:f+' 0 1',u,mo}});return ST};
const stKey=()=>M.set.storm.t+'|'+([...M.set.storm.mo].sort().join('')||'all');

const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function renderStorm(){const o=M.set.storm,b=M.best[stKey()];for(const x of $('stTime').children)x.setAttribute('aria-pressed',+x.dataset.t===o.t);markThemes($('stMot'),o.mo);$('stBest').innerHTML='<span>'+esc(moText(o.mo))+'</span><span>'+(o.t?b?'Best '+b:'No best score yet':'')+'</span>'}
let stCnt=null;function openStorm(){show('storm');const fill=()=>{themeMenu($('stMot'),c=>stCnt?stCnt[c]||0:!'woU'.includes(c),'Healthy mix','A bit of everything');renderStorm()};if(!$('stMot').children.length)fill();renderStorm();loadStorm().then(()=>{if(stCnt)return;stCnt={};for(const p of ST)for(const c of p.mo)stCnt[c]=(stCnt[c]||0)+1;$('stMot').querySelectorAll('.th').forEach(b=>{if(b.dataset.m)b.querySelector('.tc').textContent=stCnt[b.dataset.m]||0})}).catch(()=>{})}
$('bStorm').onclick=openStorm;$('bStBack').onclick=()=>show('tac');
$('stTime').onclick=e=>{const b=e.target.closest('[data-t]');if(b){M.set.storm={...M.set.storm,t:+b.dataset.t};saveSet();renderStorm()}};
$('stMot').onclick=e=>{if(jumpTo($('stMot'),e))return;const b=e.target.closest('.th');if(b){M.set.storm={...M.set.storm,mo:b.dataset.m?flip(M.set.storm.mo,b.dataset.m):''};saveSet();renderStorm()}};
$('bStGo').onclick=$('bAgain').onclick=startRun;$('bEndSet').onclick=openStorm;$('bEndX').onclick=()=>show('tac');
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
$('bKnight').onclick=()=>{show('knight');newKnight()};$('bKnBack').onclick=()=>show('tac');$('bKnNew').onclick=newKnight;$('kDots').addEventListener('change',()=>{if(K)drawKnight()});

// ---------- openings: the lines. lines.json holds one tree of moves: a node is a move, numbered in the order the lines are read ----------
let LN=null,LX={},lnErr=false; // LN: the course, LX: line by number
const LNTXT=['The lines open with your book code','Enter the code'];
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',SQ=c=>{const i=B64.indexOf(c);return 'abcdefgh'[i&7]+((i>>3)+1)},unpack=s=>(s.match(/..(\*.)?/g)||[]).map(x=>SQ(x[0])+SQ(x[1])+(x[3]||''));
const PCS=['knight','bishop','rook','knight','queen','bishop'];
function setLines(j){const root={k:{}};let n=0;LX={};K2N=new Map();TREE=null;
 j.ch.forEach((c,ci)=>{c.i=ci;c.all=c.l.map(([no,u,th],i)=>{const l={no,th,ch:c,u:unpack(u),nd:[],key:[],v:c.st.findIndex(s=>i>=s.a&&i<=s.b)};let cur=root;l.u.forEach((m,p)=>{cur=cur.k[m]=cur.k[m]||{i:n++,key:no+'.'+p,k:{}};l.nd.push(cur.i);l.key.push(cur.key);K2N.set(cur.key,cur.i)});return LX[no]=l});
  c.l=c.all;c.va=c.st.map(s=>({n:s.n,l:c.all.slice(s.a,s.b+1)}))});LN=j;layRoads()}
// the lines come from a file next to the page
async function loadLines(all,code){const o=all&&all.lines;if(o&&o.v==='4187077314c8'){setLines(o.j);return}
 const b=new Uint8Array(await(await fetch('lines.bin')).arrayBuffer()),W=crypto.subtle,E=new TextEncoder(),by=[[PZ.ratsma,2000],[PZ.seirawan,2000],[code&&code.toLowerCase().replace(/[^a-z0-9]/g,''),6e5]];
 for(let i=0;i<3;i++){const[x,n]=by[i],a=i*76;if(!x)continue;const base=await W.importKey('raw',E.encode(typeof x==='string'?x:x.map(p=>p.f).join('\n')),'PBKDF2',false,['deriveKey']),k=await W.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b.slice(a,a+16),iterations:n},base,{name:'AES-GCM',length:256},false,['decrypt']);
  let r;try{r=await W.decrypt({name:'AES-GCM',iv:b.slice(a+16,a+28)},k,b.slice(a+28,a+76))}catch(e){continue}
  const t=await W.decrypt({name:'AES-GCM',iv:b.slice(228,240)},await W.importKey('raw',r,'AES-GCM',false,['decrypt']),b.slice(240)),j=JSON.parse(new TextDecoder().decode(t));idbPut('lines',{v:'4187077314c8',j});setLines(j);lnErr=false;return}throw 0}
// positions and moves of a line, worked out when needed
function played1(l){if(!l.fens){const g=new Chess();l.fens=[g.fen()];l.mv=[];for(const u of l.u){l.mv.push(uciMove(g,u));l.fens.push(g.fen())}}return l}
const num=p=>(p>>1)+1+(p&1?'…':'.'),dots=t=>String(t||'').replace(/\.\.\./g,'…');
const noteOf=(l,p)=>LN.n[l.nd[p]]||{};
// "4…Bb4, then 9…Be7": the variation and the move where this line leaves the ones before it
function lineSub(l){const v=l.ch.va[l.v].n;if(l.kp<=p0(l))return v;played1(l);return v+', then '+num(l.kp)+l.mv[l.kp].san}
// cards of the lines: OP.c[number] = memory and colour of the stone, OP.b = big stones, OP.m = how often a move was found in a row
const opCard=l=>OP.c[l.no],rowDone=q=>q.l?(opCard(q.l)||{}).g||'':(OP.b[q.key]||{}).g||'';
const lineCount=c=>c.l.filter(opCard).length,dueLines=()=>LN?Object.values(LX).filter(l=>opCard(l)&&opCard(l).due<=Date.now()).sort((a,b)=>opCard(a).due-opCard(b).due):[];
const stLines=(c,q)=>q.st<0?c.l:c.st[q.st].mix,canMix=(c,q)=>stLines(c,q).every(opCard);
// the next stone: the first one not done. A big stone that you walked past is not asked for again
function nextRow(c){const R=c.rows;for(let r=0;r<R.length;r++)if(!rowDone(R[r])&&!(R[r].piece&&(!canMix(c,R[r])||R.slice(r+1).some(rowDone))))return r;return R.length}
const pawnRow=(c,n=nextRow(c))=>n>0&&n<c.rows.length&&c.rows[n].piece?n-1:n;
const chOf=id=>LN.ch.find(c=>c.id===id);
// with your own order a chapter rests when the lines you meet are learned and another one still has some
const metNext=c=>{const q=c.rows[nextRow(c)];return q?q.l?q.l.met:c.st[q.st]&&c.st[q.st].my?1:0:0},idle=c=>nextRow(c)>=c.rows.length||mine()&&!metNext(c)&&LN.ch.some(metNext);
function curCh(){let c=chOf(OP.ch)||chOrder()[0];if(idle(c)&&!OP.stay)c=mine()&&chOrder().find(metNext)||chOrder().find(x=>nextRow(x)<x.rows.length)||c;return c}
const setCh=id=>{OP.ch=id;OP.stay=idle(chOf(id));OP.upd=Date.now();touch('op')};
const LAND=()=>MAPS.LANDS[LN?curCh().land:'coast'];
function paintLand(){const L=LAND(),s=document.documentElement.style;s.setProperty('--lb',L.btn);s.setProperty('--lf',L.a);s.setProperty('--lt',L.tint);s.setProperty('--pg',L.page)}

// ---------- home ----------
const wantH=(id,k,html)=>{const e=$(id);if(e._k!==k){e._k=k;e.innerHTML=html()}}; // draws only when something changed
let hPawn=[0,0];
function renderHome(){renderWeek();paintLand();
 const c=LN&&curCh(),N=c?nextRow(c):0,pr=c?pawnRow(c,N):0,R=c?c.rows:Array.from({length:31},(_,i)=>({n:i+1})),land=c?c.land:'coast',q=R[N];
 const at=i=>{const q=R[pr+i];return q?{n:q.n,piece:q.piece,done:c?rowDone(q):'',now:i===0}:null},k=land+pr+'/'+N+JSON.stringify([-1,0,1,2,3,4].map(at));
 if($('hMap')._k!==k){$('hMap')._k=k;const m=MAPS.home(land,at,4,pr,N-pr);hPawn=m.pawn;$('hMap').innerHTML='<svg width="402" height="640" viewBox="0 0 402 640">'+m.svg+'</svg><svg class="nxt" width="402" height="640" viewBox="0 0 402 640">'+(q||!c?m.bubble:'')+'</svg>'}
 const d=dueLines().length,nx=!c?'':q?q.l?'line '+q.n:q.st<0?'the last test':'mixed lines':'';
 $('hLine').textContent=!c?lnErr?LNTXT[0]+'.':'\u00a0':(c.short+': '+(d&&nx?d+' to review, then '+nx:d?d+' to review':nx?q.l?nx+' is next':nx+' next':'all lines learned'));$('bLines').disabled=!c&&!lnErr;
 const any=live().length>0;let pic='mate';if(any){const x=todayTxt();pic=x.tot?'mate':'three';$('hPz').innerHTML=x.html;$('bStart').className=(x.tot?'primary':'quiet')+' go';$('bStart').querySelector('span').textContent=x.btn}
 else{$('hPz').innerHTML='No books on<br>this device yet';$('bStart').className='primary go';$('bStart').querySelector('span').textContent='Add your books'}
 wantH('hPic',pic,()=>'<svg viewBox="0 0 402 230">'+MAPS[pic]()+'</svg>');wantH('hFloor',1,()=>MAPS.tiles(402,288,120))}
// what today's puzzles look like, for Home and Tactics
function todayTxt(){const k=counts(),tot=k.due+k.nw,n=tot||nextPuzzle();return{tot,html:tot?[k.due?k.due+' to review':'',k.nw?k.nw+' new':''].filter(Boolean).join(', ')+'<br>About '+Math.max(1,Math.round(tot*.7))+' min':n?'Almost done':'Done for today'+(k.next?'<br>Next review '+whenTxt(k.next):''),btn:tot?'Train puzzles':'Extra puzzles'}}
const trainPuzzles=from=>{mixed=free=true;go(null,from)};
$('bStart').onclick=()=>live().length?trainPuzzles('home'):show('tac');
$('bLines').onclick=()=>LN?trainLines('home'):bootLines();

// ---------- tactics ----------
const TILE='fpks';
function renderTac(){$('bBooks2').hidden=!!(PZ.ratsma&&PZ.seirawan);const ls=live(),any=ls.length>0;$('tHero').hidden=$('tTh').hidden=$('hBooks').hidden=!any;$('hEmpty').hidden=any;wantH('tFloor',1,()=>MAPS.tiles(402,350,114));
 if(any){const x=todayTxt();$('tT').textContent=x.tot?x.tot+' for today':'Done for today';$('tD').innerHTML=x.tot?x.html:x.html.replace(/^Done for today(<br>)?/,'')||'Extra puzzles go on without a limit';$('tGo').className=(x.tot?'primary':'quiet')+' go';$('tGo').querySelector('span').textContent=x.btn;const pic=x.tot?'mate':'three';wantH('tPic',pic,()=>'<svg viewBox="0 0 402 230">'+MAPS[pic]()+'</svg>');
  const own=countThemes(),top=[...four.filter(c=>own[c]),...Object.keys(own).filter(c=>!four.includes(c)&&MOT.find(m=>m[0]===c)[2]===1).sort((a,b)=>own[b]-own[a])].slice(0,4);$('tTh').hidden=!Object.keys(own).length;
  wantH('tFour',top.join(''),()=>top.map(c=>'<button class="g" data-m="'+c+'"><span class="ti">'+sign(c)+'</span>'+moName(c)+'</button>').join(''));
  $('hSets').innerHTML=ls.map(s=>{const a=PZ[s.id],l=learned(a),d=dueNow(a);return '<button class="row'+(s.on===false?' off':'')+'" data-s="'+esc(s.id)+'"><span>'+esc(s.name)+'</span><span>'+l+' / '+a.length+'</span>'+(s.on===false?'<small>New puzzles are off</small>':'')+'<span class="bar"><i style="width:'+100*l/a.length+'%"></i></span></button>'}).join('')}
 const b=Object.entries(M.best).filter(([k])=>k.startsWith('3|')).map(e=>e[1]);$('hStorm').textContent=b.length?'Best '+Math.max(...b):'3 minutes';$('hKnight').textContent=M.best.knight?'Best '+M.best.knight.toFixed(1)+' s':'10 pawns'}
const four=['Fork','Pin','Skewer','Deflection'].map(n=>MOT.find(m=>m[1]===n)).filter(Boolean).map(m=>m[0]);
$('tGo').onclick=()=>trainPuzzles('tac');$('tFour').onclick=e=>{const b=e.target.closest('[data-m]');if(b){mixed=free=true;go({mo:b.dataset.m},'tac')}};

// ---------- openings: the map ----------
let oSel=null,oKey='',oGeo=null,oAnim=null,oBusy=0;
const subTxt=(c,k=0)=>lineCount(c)-k+' of '+c.l.length+' lines'+(c.gm.n?', met in '+nGames(c.gm.n):'');
const oRow=()=>oGeo.c.rows[oSel];
const viewRow=(q,now)=>({n:q.n,piece:q.piece,met:q.l&&q.l.met,done:rowDone(q),now});
function drawMap(c,was){ // was: {r, pawn} = show the stone r as it was before the last line
 const L=MAPS.LANDS[c.land],N=nextRow(c),pr=was?was.pawn:pawnRow(c,N),rows=c.rows.map((q,r)=>{const v=viewRow(q,r===pr);if(was&&was.r===r)v.done=was.done;return v});
 const signs=c.st.map((s,k)=>({row:s.a+k,name:s.n,sub:c.l.slice(s.a,s.b+1).filter(opCard).length+' of '+(s.b-s.a+1)})),m=MAPS.build(c.land,rows,signs);
 const w=$('vOpen').clientWidth||innerWidth,OX=(w-402)/2+210,OY=160,box='left:0;top:0;width:'+(w+420)+'px;height:'+(m.H+320)+'px" viewBox="'+-OX+' -160 '+(w+420)+' '+(m.H+320)+'"',px=(x,y)=>'left:'+(OX+x)+'px;top:'+(OY+y)+'px;';
 $('oMap').style.height=m.H+320+'px';
 $('oMap').innerHTML='<svg class="base" style="'+box+'>'+m.still+'</svg><svg class="base" id="oRoad" style="'+box+'>'+m.road+'</svg>'
  +m.live.map((l,i)=>{const[bx,by,bw,bh]=l.box,k=l.mv.replace(/\d/,''),n=+(l.mv.match(/\d/)||[0])[0];return '<svg class="mv '+k+'" style="'+px(l.x+bx,l.y+by)+'width:'+bw+'px;height:'+bh+'px;transform-origin:'+-bx+'px '+-by+'px;animation-delay:'+-(n*1.7+i*.6)+'s" viewBox="'+l.box.join(' ')+'">'+l.s+'</svg>'}).join('')
  +'<svg id="oRing" width="120" height="110" viewBox="-60 -55 120 110"></svg><svg id="oPawn" width="140" height="230" viewBox="-70 -180 140 230"></svg><div id="oBub"><svg class="nxt" width="60" height="44" viewBox="-30 -32 60 44">'+MAPS.bubble(L)+'</svg></div>';
 oGeo={...m,c,L,OX,OY,N,pr,rows};oKey=mapKey(c);putPawn(pr);putBub(N);if(oSel===null)oSel=Math.min(N,c.rows.length-1);return oGeo}
const mapKey=c=>c.id+'|'+c.rows.map(q=>(rowDone(q)||'-')[1]||'-').join('')+($('vOpen').clientWidth||innerWidth);
const pos=(r,dy=0)=>[oGeo.OX+oGeo.X(r),oGeo.OY+oGeo.Y(r)+dy],put=(e,x,y)=>{e.style.transform='translate3d('+x+'px,'+y+'px,0)'};
function putPawn(r,q){const p=q||{x:pos(r)[0],y:pos(r)[1]-1,sx:1,sy:1,rot:0,z:0},e=$('oPawn');put(e,p.x-70,p.y-180);e.innerHTML=MAPS.pawnAt(p.sx,p.sy,p.rot,p.z)}
function putBub(N){const e=$('oBub'),q=oGeo.c.rows[N];e.hidden=!q;if(q){const nx=oGeo.c.rows[N+1];e.firstChild.innerHTML=MAPS.bubble(oGeo.L,nx&&nx.l&&nx.l.met?MAPS.tri(N+1)>MAPS.tri(N)?-14:14:0);const[x,y]=pos(N,q.piece?-93:-70);put(e,x-30,y-32)}}
function select(r,move){const c=oGeo.c;oSel=Math.max(0,Math.min(c.rows.length-1,r));const q=oRow(),[x,y]=pos(oSel,-4);put($('oRing'),x-60,y-55);$('oRing').innerHTML=MAPS.sel(oGeo.L,!!q.piece);renderPan();if(move)camera(oSel,true)}
// the row r at its place in the window: a little below the middle of what is free between heading and panel
const camAt=r=>{const vh=$('vOpen').clientHeight,a=$('oHead').offsetHeight,b=vh-$('oPan').offsetHeight-14;return Math.max(0,Math.min(oGeo.H-vh,oGeo.Y(r)-(a+(b-a)*.66)))};
function camera(r,smooth){const s=$('oScroll'),t=camAt(r);if(smooth){const y=oGeo.Y(r)-s.scrollTop,a=$('oHead').offsetHeight+60,b=$('vOpen').clientHeight-$('oPan').offsetHeight-60;if(y>a&&y<b)return;s.scrollTo({top:t,behavior:calm()?'auto':'smooth'})}else s.scrollTop=t}
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function renderOpen(){paintLand();if(!LN){$('oName').textContent='Openings';$('oSub').textContent='';$('oT').textContent=lnErr?LNTXT[0]:'Loading…';$('oD').textContent='';$('oGo').querySelector('span').textContent=LNTXT[1];$('oGo').disabled=!lnErr;$('oPrev').disabled=$('oNext').disabled=true;return}
 if(oBusy)return;const c=curCh();$('oName').textContent=c.name;$('oSub').textContent=subTxt(c);
 if(oKey!==mapKey(c)){const same=oGeo&&oGeo.c===c;drawMap(c);if(!same||oSel===null)oSel=Math.min(oGeo.N,c.rows.length-1);if(!same)camera(Math.min(oGeo.pr,c.rows.length-1));select(oSel)}else renderPan()}
function renderPan(){const c=oGeo.c,q=oRow(),s=rowDone(q),b=$('oGo'),k=q.l?opCard(q.l):null;let t,d,g,ok=true;
 if(q.l){t='Line '+q.n;d=lineSub(q.l);if(!k){g='Learn this line';if(q.l.met)d+=', met '+times(q.l.met)}else if(k.due<=Date.now()){g='Review this line';d+='. Time to review'}else{g='Play again';d+='. Comes back '+whenTxt(k.due)}}
 else{const a=stLines(c,q),l=a.filter(opCard).length;t=q.st<0?'End of the chapter':'Mixed lines';ok=l===a.length;const S=c.st[q.st],my=S&&S.my,of=my?' you meet':S?' of '+S.n:'';d=!ok?'Learn all '+a.length+' lines'+of+' first, '+l+' done':!S?Math.min(12,a.length)+' lines from the whole chapter':(a.length>12?'12 of the ':'All ')+a.length+' lines'+of;g=s?'Play again':q.st<0?'Take the test':'Play mixed lines'}
 $('oT').textContent=t;$('oD').textContent=d;b.querySelector('span').textContent=g;b.disabled=!ok;b.className=(s&&!(k&&k.due<=Date.now())?'quiet':'primary')+' go';$('oPrev').disabled=oSel<=0;$('oNext').disabled=oSel>=c.rows.length-1}
// drawn in advance while Home is open, so that the first tap on the tab is quick
const early=()=>setTimeout(()=>{if(view==='home'&&LN&&!oGeo&&!gl)drawMap(curCh());newGames()},1200);
$('oPrev').onclick=()=>select(oSel-1,true);$('oNext').onclick=()=>select(oSel+1,true);
$('oMap').onclick=e=>{const g=e.target.closest('[data-r]');if(g&&!oBusy)select(+g.dataset.r)};
$('oGo').onclick=()=>{if(!LN)return bootLines();const q=oRow(),c=oGeo.c;if(oBusy)oBusy.stop();if(q.l)startLines([{l:q.l}],'open');else startLines(mixRun(c,q),'open')};
$('bChs').onclick=()=>LN&&show('chs');
new ResizeObserver(()=>{if(view==='open'&&oGeo&&!oBusy&&oKey!==mapKey(oGeo.c)){oKey='';oGeo=null;renderOpen()}}).observe($('vOpen'));

// after a line: the stone turns gold (or green), the pawn hops on and the camera follows. Small pictures lie on top of the map while it moves
const sg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,sine=u=>.5-.5*Math.cos(Math.PI*u),outc=u=>1-Math.pow(1-u,3),popu=u=>u<=0?0:u>=1?1:1-Math.exp(-6.5*u)*Math.cos(9.5*u)*(1-u*.15);
function celebrate(a){const c=a.c,g0=drawMap(c,{r:a.r,done:'',pawn:a.pawn}),q=c.rows[a.r],P0=a.pawn,N=nextRow(c),P1=pawnRow(c,N),hop=P1>P0,big=!!q.piece,done=rowDone(q),end=c.rows.length-1;
 $('oBub').hidden=true;select(a.r);camera(Math.min(P0,end));
 const fin=()=>{oBusy=0;cancelAnimationFrame(id);cam.forEach(x=>x.cancel());for(const e of $('oMap').querySelectorAll('.fx'))e.remove();
  for(const r of new Set([a.r,P0,P1])){const o=$('oRoad').querySelector('[data-r="'+r+'"]');if(o){o.innerHTML=MAPS.stone(oGeo.L,viewRow(c.rows[r],r===P1),r);o.style.visibility=''}}
  oGeo.N=N;oGeo.pr=P1;oKey=mapKey(c);putPawn(P1);putBub(N);oSel=null;select(Math.min(N,end));if(shift)$('oScroll').scrollTop=y0-shift;renderOpen()};
 const y0=$('oScroll').scrollTop,shift=hop||N!==a.r&&N<=end?y0-camAt(Math.min(Math.max(P1,big||N>=end?0:P1),end)):0,cam=[];let id=0;
 if(calm())return fin();
 const fx=r=>{const e=document.createElementNS('http://www.w3.org/2000/svg','svg'),[x,y]=pos(r,-4);e.setAttribute('class','fx');e.setAttribute('width',260);e.setAttribute('height',260);e.setAttribute('viewBox','-130 -150 260 260');put(e,x-130,y-150);$('oMap').insertBefore(e,$('oRing'));const o=$('oRoad').querySelector('[data-r="'+r+'"]');if(o)o.style.visibility='hidden';return(f,dy)=>e.innerHTML='<g transform="translate(0 '+(dy||0).toFixed(2)+')">'+(c.rows[r]?MAPS.stone(oGeo.L,{...viewRow(c.rows[r]),done:f.done||''},r,f):'')+'</g>'};
 // farther stones first, so that a nearer one lies on top
 const A=[...new Set([a.r,...(hop?[P0,P1]:[])])].filter(r=>r<=end).sort((x,y)=>y-x),F={};for(const r of A)F[r]=fx(r);
 const T0=big?.62:.3,TH=T0+(big?.42:.34),D=big?.9:.68,H=big?78:40,T1=TH+D,TE=hop?T1+.75:T0+1.15,[ax,ay]=pos(P0),[bx,by]=pos(P1);
 const step=t=>{for(const r of A){const f={done:rowDone(c.rows[r])};let dy=0;
   if(r===a.r){f.done=done;f.gold=sine(sg(t,T0,T0+.5));f.ring=outc(sg(t,T0+.12,T0+1));dy=2.6*Math.sin(Math.PI*sg(t,T0-.05,T0+.4));if(big){const k=t-.1;f.fall=k<=0?0:k<.52?Math.pow(k/.52,2.3):1-.085*Math.abs(Math.sin((k-.52)*13))*Math.exp(-(k-.52)*6);if(k>.52)dy+=3*Math.exp(-8*(k-.52))*Math.cos(20*(k-.52))}
    else{f.num=r===P0?0:1-sg(t,T0,T0+.2);f.chk=r!==P0?popu(sg(t,T0+.35,T0+.97)):hop?popu(sg(t,TH+.3,TH+.92)):0}}
   else if(r===P0){f.num=0;f.chk=popu(sg(t,TH+.35,TH+.97))}
   if(r===P1&&hop){f.num=1-io(sg(t,T1-.28,T1));if(t>T1)dy+=4.2*Math.exp(-8*(t-T1))*Math.sin(18*(t-T1))}
   F[r](f,dy);f.dy=dy;F[r].dy=dy}
  if(hop){let x=ax,y=ay,z=0,sx=1,sy=1,rot=0;if(t<TH){const k=sg(t,TH-.16,TH),s=Math.sin(k*Math.PI/2);sy=1-.13*s;sx=1+.08*s;y+=F[P0]?F[P0].dy||0:0}
   else if(t<T1){const u=(t-TH)/D,v=Math.abs(1-2*u)*sine(Math.min(1,u/.2)),rel=Math.max(0,1-u/.16);x=ax+(bx-ax)*u;y=ay+(by-ay)*u;z=4*H*u*(1-u);sy=(1+.075*v)*(1-.13*rel);sx=(1-.045*v)*(1+.08*rel);rot=(bx>ax?1:-1)*2.7*Math.sin(2*Math.PI*u)}
   else{const k=t-T1,sq=Math.exp(-7.5*k)*Math.sin(19*k),e=Math.exp(-26*k);x=bx;y=by+(F[P1]?F[P1].dy||0:0);sy=1+.075*e-.2*sq;sx=1-.045*e+.13*sq}
   putPawn(0,{x,y:y-1,sx,sy,rot,z})}
  else if(P0===a.r&&F[P0].dy)putPawn(0,{x:ax,y:ay-1+F[P0].dy,sx:1,sy:1,rot:0,z:0})};
 let t0=0,said=false;oBusy={stop:fin};
 step(0);const loop=now=>{if(!oBusy)return;if(!t0)t0=now;const t=(now-t0)/1000;step(t);
  if(t>T0+.05&&!said){said=true;sfx(big?'ok':'pt');$('oBub').hidden=true;$('oSub').textContent=subTxt(c);
   if(shift)cam.push($('oMap').animate([{transform:'none'},{transform:'translateY('+shift+'px)'}],{duration:1100,delay:Math.max(0,(TH-t+.05)*1000),easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'}));
   $('oRing').innerHTML=''}
  if(t>=TE)return fin();id=requestAnimationFrame(loop)};id=requestAnimationFrame(loop)}

// ---------- your own games: which lines do you really meet? Public games as White from Lichess and Chess.com, or from a PGN file ----------
// Only the last 6 months count, older games drop out by themselves.
// GM.a = accounts {l: Lichess, c: Chess.com, f: file} with u = name, t = read at, n = games seen, d = how many of them on each day; GM.g = the Vienna games only:
// {i: id, t: seconds, r: w/l/d, m: first moves, c: chapter, b: Black's moves that are in the lines, o: Black's first move that is not}
const SITE={l:'Lichess',c:'Chess.com',f:'PGN file'},PLY=30,SINCE=()=>{const d=new Date();d.setMonth(d.getMonth()-6);return d.getTime()};
const times=n=>n===1?'once':n===2?'twice':n+' times',nGames=n=>pl(n,'game');
let CNT=new Map(),K2N=new Map();
const p0=l=>2*parseInt(l.ch.va[l.v].n)-1,hits=i=>CNT.get(i)||0;
// where a line leaves the ones before it: the first move of Black that they do not have. That move decides how often a line is met
const keyPly=(l,cov)=>{for(let p=p0(l);p<l.u.length;p+=2)if(!cov.has(l.nd[p]))return p;return -1};
const cover=(l,cov)=>{for(let p=p0(l);p<l.u.length;p+=2)cov.add(l.nd[p])};
// what is older than 6 months goes; true if a game went
function trim(){const s=SINCE(),n=GM.g.length;GM.g=GM.g.filter(g=>g.t*1000>=s);for(const a of Object.values(GM.a))if(a.d){for(const k in a.d)if((+k+1)*DAY<=s)delete a.d[k];a.n=Object.values(a.d).reduce((x,y)=>x+y,0)}return GM.g.length<n}
function countGames(){CNT=new Map();const by={};for(const g of GM.g){for(const k of(g.b||'').split(' ')){const i=K2N.get(k);if(i!==undefined)CNT.set(i,hits(i)+1)}const x=by[g.c]=by[g.c]||{n:0,w:0,l:0,d:0};x.n++;x[g.r]++}
 for(const c of LN.ch)c.gm=by[c.id]||{n:0,w:0,l:0,d:0}}
// the road of each chapter. Course order: variation by variation. My games: first the lines that are met, then what is left of each variation
const mine=()=>GM.by==='my'&&!!GM.ord,chOrder=on=>on||mine()?[...LN.ch].sort((a,b)=>b.gm.n-a.gm.n||a.i-b.i):LN.ch;
function layRoads(){if(trim()&&mine())reorder();countGames();for(const c of LN.ch){const left=new Set(c.all),S=[];
  if(mine())for(const t of String(GM.ord[c.id]||'').split(';')){const[k,a]=t.split(':'),L=(a||'').split(',').map(n=>LX[n]).filter(l=>l&&l.ch===c&&left.delete(l));if(L.length)S.push(k==='m'?{n:'You meet',my:true,key:c.id+':m',piece:'queen',l:L,mix:L}:{v:+k,l:L})}
  c.va.forEach((v,k)=>{const L=v.l.filter(l=>left.has(l)),s=S.find(s=>s.v===k);if(s)s.l.push(...L);else if(L.length)S.push({v:k,l:L})});
  c.l=[];c.rows=[];c.st=S.map((s,k)=>{const x=s.my?s:{n:c.va[s.v].n,key:c.id+':'+s.v,piece:PCS[s.v],l:s.l,mix:c.va[s.v].l};x.a=c.l.length;for(const l of x.l){l.st=k;l.i=c.l.length;c.l.push(l);c.rows.push({l,n:c.l.length})}x.b=c.l.length-1;c.rows.push({key:x.key,st:k,piece:x.piece,n:null});return x});
  c.rows.push({key:c.id+':k',st:-1,piece:'king',n:null});
  const cov=new Set();for(const l of c.l){l.kp=keyPly(l,cov);l.met=l.kp<0?0:hits(l.nd[l.kp]);cover(l,cov)}}
 oKey='';oGeo=null;oSel=null}
// a new order: learned lines keep their place in front, then always the line that starts with the most common position not covered yet
function orderOf(c){const old=String((GM.ord||{})[c.id]||'').split(/[;,]/).map(n=>LX[n.split(':').pop()]).filter(Boolean),now=[...new Set([...old,...c.all])],left=new Set(c.all),cov=new Set(),m=[];
 const vec=l=>{const p=keyPly(l,cov),o=[];if(p>=0)for(let q=p;q<l.u.length;q+=2)o.push(hits(l.nd[q]));return o},more=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d>0}return false},take=l=>{left.delete(l);m.push(l);cover(l,cov)};
 for(const l of now)if(opCard(l)&&vec(l)[0])take(l);
 for(;;){let best=null,bv=[];for(const l of c.all)if(left.has(l)&&!opCard(l)){const v=vec(l);if(v[0]&&(!best||more(v,bv))){best=l;bv=v}}if(!best)break;take(best)}
 const no=L=>L.map(l=>l.no).join(','),rest=c.va.map((v,k)=>({k,n:hits(v.l[0].nd[p0(v.l[0])]),l:[...now.filter(l=>l.v===k&&left.has(l)&&opCard(l)),...v.l.filter(l=>left.has(l)&&!opCard(l))]})).filter(x=>x.l.length).sort((a,b)=>b.n-a.n||a.k-b.k);
 return[...(m.length?['m:'+no(m)]:[]),...rest.map(x=>x.k+':'+no(x.l))].join(';')}
function reorder(){countGames();const o={};for(const c of LN.ch)o[c.id]=orderOf(c);GM.ord=o}
const saveGM=()=>{GM.upd=Date.now();touch('gm')};
function setOrder(my){GM.by=my?'my':'';if(my)reorder();saveGM();layRoads();if(my){OP.ch='';OP.stay=false;setCh(curCh().id)}early()}

// one game -> null (not this opening) or what is kept of it
const SAN=s=>s.replace(/^\d+\.+/,'').replace(/[+#!?]+$/,'').replace(/^0-0-0/,'O-O-O').replace(/^0-0/,'O-O');
const isOp=m=>{const w=[m[0],m[2]],b=[m[1],m[3]];return w.includes('e4')&&b.includes('e5')&&(w.includes('Nc3')||w.includes('Bc4')&&m[4]==='Nc3')};
let TREE=null;const fkey=f=>f.split(' ').slice(0,3).join(' ');
async function tree(){if(TREE)return TREE;const pos=new Map(),kid=new Map(),chs=new Map();let t=Date.now(); // position -> [line, ply]
 for(const l of Object.values(LX)){played1(l);l.u.forEach((_,p)=>{const k=fkey(l.fens[p+1]);if(!pos.has(k))pos.set(k,[]);pos.get(k).push([l,p]);const a=fkey(l.fens[p]);if(!kid.has(a))kid.set(a,new Set());kid.get(a).add(SAN(l.mv[p].san));if(!chs.has(l.nd[p]))chs.set(l.nd[p],new Set());chs.get(l.nd[p]).add(l.ch.id)});if(Date.now()-t>24){await wait(0);t=Date.now()}}
 return TREE={pos,kid,own:i=>chs.get(i).size===1}}
function match(g){const T=TREE,m=g.m.split(' '),b=new Set(),c=new Chess();let ch=null,d=0,dk='',off='';
 const add=(l,p)=>{for(let q=p&1?p:p-1;q>0;q-=2)if(T.own(l.nd[q]))b.add(l.key[q])};
 for(let p=0;p<m.length;p++){const from=fkey(c.fen());let mv=null;try{mv=c.move(m[p])}catch(e){}if(!mv)break;const at=T.pos.get(fkey(c.fen()));
  if(!at&&!off&&(p&1)&&p>=3&&T.kid.has(from))off=(p>3?num(p-2)+m[p-2]+' ':'')+num(p-1)+m[p-1]+' '+m[p];
  if(!at)continue;for(const[l,q]of at){if(!ch&&(q&1)&&T.own(l.nd[q])){ch=l.ch;d=p;dk=fkey(c.fen())}if(ch&&l.ch===ch)add(l,q)}}
 // White left the line: Black's own moves still tell which line would have come
 if(ch)for(const l of ch.all){const q0=l.nd.findIndex((n,q)=>(q&1)&&T.own(n));if(fkey(l.fens[q0+1])===dk)for(let q=q0;q<l.u.length;q+=2){if(SAN(l.mv[q].san)!==m[d+q-q0])break;b.add(l.key[q])}}
 g.c=ch?ch.id:'';g.b=[...b].join(' ');if(off)g.o=off;else delete g.o;return g}
async function matchAll(list){await tree();let t=Date.now();for(const g of list){match(g);if(Date.now()-t>24){await wait(0);t=Date.now()}}}

// ---------- reading them. newest first, back to 6 months ago
const oops=(k,t)=>Object.assign(Error(k),{k,t});
function taker(src,since,tick,count=since){const now=Date.now(),R={g:[],n:0,d:{},from:now};
 // false = enough
 R.add=(id,t,r,m)=>{if(t<since)return false;if(t>=count){const k=Math.floor(t/DAY);R.n++;R.d[k]=(R.d[k]||0)+1}R.from=Math.min(R.from,t);if(isOp(m))R.g.push({i:src+':'+id,t:Math.round(t/1000),r,m:m.slice(0,PLY).join(' ')});tick(R.n,R.g.length,(now-t)/(now-since));return true};return R}
async function get(url,sig,opt,tries=3){for(let i=0;;i++){let r=null;try{r=await fetch(url,{signal:sig,credentials:'omit',...opt,...(i?{cache:'no-store'}:{})})}catch(e){if(sig.aborted)throw e}
  if(r&&r.ok)return r;if(r&&(r.status===404||r.status===410))throw oops('name');if(i+1>=tries)throw oops(r&&r.status===429?'busy':'net');await wait(r&&r.status===429?i?60000:15000:700*(i+1));if(sig.aborted)throw oops('stop')}}
// a break on the way (the phone locks, the train enters a tunnel) goes on where it stopped
async function readLichess(u,since,sig,R){for(let k=0,n=-1;;k++){try{return await lichessPart(u,since,R.n?R.from-1:0,sig,R)}catch(e){if(sig.aborted||e.k||k>7||R.n===n)throw e;n=R.n;await wait(800)}}}
async function lichessPart(u,since,until,sig,R){const r=await get('https://lichess.org/api/games/user/'+encodeURIComponent(u)+'?color=white&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence&since='+Math.max(1356998400070,Math.round(since))+(until?'&until='+until:''),sig,{headers:{Accept:'application/x-ndjson'}});
 const line=s=>{if(!s.trim())return true;const g=JSON.parse(s),me=((g.players||{}).white||{}).user;if(!me||me.name.toLowerCase()!==u.toLowerCase()||g.initialFen||!g.moves)return true;return R.add(g.id,g.createdAt,g.winner?g.winner==='white'?'w':'l':'d',g.moves.split(' ').map(SAN))};
 if(!r.body||!r.body.getReader){for(const s of(await r.text()).split('\n'))if(!line(s))return;return}
 const rd=r.body.getReader(),dec=new TextDecoder();let rest='';for(;;){const{done,value}=await rd.read();rest+=done?dec.decode():dec.decode(value,{stream:true});const a=rest.split('\n');rest=done?'':a.pop();for(const s of a)if(!line(s)){rd.cancel().catch(()=>{});return}if(done)return}}
async function readChesscom(u,since,sig,R){const base='https://api.chess.com/pub/player/'+encodeURIComponent(u.toLowerCase())+'/games/',A=(await(await get(base+'archives',sig)).json()).archives;if(!Array.isArray(A))throw oops('net');const a=A.map(x=>x.match(/(\d{4})\/(\d\d)$/)).filter(Boolean).reverse();
 for(const[,y,m]of a){if(Date.UTC(+y,+m,2)<since)return;const j=await(await get(base+y+'/'+m,sig)).json();
  for(const g of(j.games||[]).reverse()){const w=g.white||{},b=g.black||{};if(g.rules!=='chess'||!g.pgn||String(w.username).toLowerCase()!==u.toLowerCase()||/\[(FEN|SetUp) /.test(g.pgn))continue;
   if(!R.add(String(g.url||g.uuid).split('/').pop(),g.end_time*1000,w.result==='win'?'w':b.result==='win'?'l':'d',sans(g.pgn)))return}}}
// the first moves of a PGN game
function sans(p){const i=p.lastIndexOf(']\n\n'),b=(i<0?p.replace(/^\s*\[[^\n]*\]\s*$/gm,''):p.slice(i+3)).replace(/\{[^}]*\}/g,' ');let s=b.replace(/;[^\n]*/g,' ');while(/\([^()]*\)/.test(s))s=s.replace(/\([^()]*\)/g,' ');
 return s.split(/\s+/).filter(t=>t&&!/^(\d+\.+|\$\d+|1-0|0-1|1\/2-1\/2|\*)$/.test(t)).slice(0,PLY).map(SAN).filter(Boolean)}
async function readFiles(files,R){let txt='';for(const f of files)txt+=PGN.decode(await f.arrayBuffer()).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n\n';
 const G=txt.split(/\n(?=\[Event )/).filter(s=>s.includes('[White ')),tag=(s,k)=>(s.match(new RegExp('^\\['+k+' "([^"]*)"','m'))||[])[1]||'',who={};
 for(const s of G)for(const k of['White','Black']){const n=tag(s,k);who[n]=(who[n]||0)+1}const me=Object.keys(who).filter(n=>n&&n!=='?').sort((a,b)=>who[b]-who[a])[0];if(!me)throw oops('file');
 let t=Date.now();const L=[];for(const s of G){if(tag(s,'White')!==me||tag(s,'FEN'))continue;const v=tag(s,'Variant');if(v&&!/standard/i.test(v))continue;const d=Date.parse((tag(s,'UTCDate')||tag(s,'Date')).replace(/\./g,'-').replace(/\?\?/g,'01')+'T'+(tag(s,'UTCTime')||'12:00:00')+'Z')||Date.now(),x=tag(s,'Result'),url=tag(s,'Link')||tag(s,'Site'),id=url.match(/lichess\.org\/(\w{8})/),cc=url.match(/chess\.com\/.*?(\d{6,})/),m=sans(s);
  L.push([id?'l:'+id[1]:cc?'c:'+cc[1]:'f:'+d+m.length+m.slice(0,12).join(''),d,x==='1-0'?'w':x==='0-1'?'l':'d',m]);if(Date.now()-t>24){await wait(0);t=Date.now()}}
 for(const[i,d,r,m]of L.sort((a,b)=>b[1]-a[1]))if(!R.add('',d,r,m))break;else if(R.g.length&&isOp(m))R.g[R.g.length-1].i=i;return me}
const READ={l:readLichess,c:readChesscom};
// takes new games in; true if there are any
async function takeIn(src,name,R,add){const old=GM.a[src]||{};if(!add)GM.g=GM.g.filter(g=>g.s!==src);const have=new Set(GM.g.map(g=>g.i)),nw=R.g.filter(g=>!have.has(g.i));for(const g of nw)g.s=src;await matchAll(nw);
 GM.g=[...GM.g,...nw].sort((a,b)=>b.t-a.t).slice(0,1500);const d=add?{...old.d}:{};for(const k in R.d)d[k]=(d[k]||0)+R.d[k];GM.a[src]={u:name,t:Date.now(),n:0,d};trim();return nw.length}
// once a day the app looks for new games, quietly
let peek=0;async function newGames(){const a=['l','c'].filter(k=>GM.a[k]);if(!LN||inClaude()||AB||!a.length||navigator.onLine===false||Date.now()-peek<36e5||a.every(k=>GM.a[k].d&&Date.now()-GM.a[k].t<72e6))return;peek=Date.now();let n=trim()?1:0;
 for(const k of a){const o=GM.a[k],all=!o.d,s=all?SINCE():Math.max(SINCE(),o.t-2*DAY),R=taker(k,s,()=>{},all?s:Math.max(s,o.t)),ab=new AbortController();try{await READ[k](o.u,s,ab.signal,R);if(AB||GM.a[k]!==o)return;n+=await takeIn(k,o.u,R,!all)+(all?1:0)}catch(e){}}
 if(!n){GM.upd=Date.now();return touch('gm')}saveGM();const lay=()=>{if(LS||oAnim||oBusy||view==='open'||view==='chs'||gl)return setTimeout(lay,3000);if(GM.ord)reorder();saveGM();layRoads();refresh();early()};lay()}
const inClaude=()=>!!window.claude;

// ---------- the page: names, reading, what you meet
let AB=null,acFrom='chs',acMsg='';
const acPart=p=>{for(const k of['acForm','acBusy','acRes'])$(k).hidden=k!==p;$('bAcEdit').hidden=p!=='acRes';$('acT').textContent=p==='acRes'?LN.name:'Your games'};
const acFoot=b=>{$('acF').innerHTML=b.map((x,i)=>'<button data-b="'+i+'" class="'+x.c+'">'+(x.c.includes('go')?'<span>'+x.t+'</span><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>':x.t)+'</button>').join('');$('acF').onclick=e=>{const q=e.target.closest('[data-b]');if(q)b[+q.dataset.b].f()}};
function openAcc(from){if(!LN){bootLines();return}acFrom=from;acMsg='';show('acc');GM.g.length?acResults():acStart()}
const FAIL={name:s=>SITE[s]+' has no player with this name.',busy:s=>SITE[s]+' is busy. Wait a minute and try again.',net:s=>SITE[s]+' did not answer. Check the name and your internet, then try again.',file:()=>'No games found in this file.'};
function acStart(err){acPart('acForm');const no=inClaude();$('acNet').hidden=no;$('acNo').hidden=!no;if(!no&&!err){$('acL').value=(GM.a.l||{}).u||'';$('acC').value=(GM.a.c||{}).u||''}$('acErr').textContent=err||'';
 if(!$('acPic').firstChild)$('acPic').innerHTML='<svg viewBox="10 176 372 136" preserveAspectRatio="xMidYMid slice">'+(()=>{const m=MAPS.home('coast',i=>i<-1?null:{n:6+i,done:i<0?'gold':'',now:!i},4,0,0);return m.svg})()+'</svg>';
 acFoot(no?[{t:'Choose a PGN file',c:'primary go',f:()=>$('fGam').click()}]:[{t:'Find my lines',c:'primary go',f:acGo},{t:'Use a PGN file instead',c:'plain',f:()=>$('fGam').click()}])}
const acWork=(t,k)=>{acPart('acBusy');$('acWhat').textContent=t;$('acNum').textContent='';$('acBar').style.width=(k||3)+'%';acFoot([{t:'Stop',c:'plain',f:()=>{acStop();acStart()}}])};
const acEnd=()=>{AB=null;if(awake)awake.release().catch(()=>{});awake=null},acStop=()=>{if(AB)AB.abort();acEnd()};
let awake=null;const stayOn=ab=>{try{navigator.wakeLock.request('screen').then(l=>{if(AB===ab)awake=l;else l.release()}).catch(()=>{})}catch(e){}}; // the screen stays on while the games are read
async function acGo(){const todo=[['l',$('acL')],['c',$('acC')]].map(([k,e])=>[k,e.value.trim().replace(/^@/,'').replace(/^.*\//,'')]).filter(x=>x[1]);if(!todo.length){$('acErr').textContent='Type at least one username.';$('acL').focus();return}
 document.activeElement&&document.activeElement.blur();acStop();const ab=AB=new AbortController(),bad=[];stayOn(ab);let good=0;for(const k of['l','c'])if(GM.a[k]&&!todo.some(t=>t[0]===k)){delete GM.a[k];GM.g=GM.g.filter(g=>g.s!==k)}
 for(const[i,[k,u]]of todo.entries()){let sh=0;acWork('Reading your games on '+SITE[k],100*i/todo.length);let last=0;const say=(n,v)=>{last=Date.now();$('acNum').textContent=nGames(n)+' as White, '+v+' with the Vienna';$('acBar').style.width=100*(i+sh)/todo.length+'%'},since=SINCE(),R=taker(k,since,(n,v,y)=>{sh=.96*Math.min(1,y);if(Date.now()-last>80)say(n,v)});
  try{await READ[k](u,since,ab.signal,R);if(ab.signal.aborted)return;sh=.97;say(R.n,R.g.length);$('acWhat').textContent='Comparing them with your lines';await takeIn(k,u,R);good+=R.g.length}catch(e){if(ab.signal.aborted)return;bad.push([e.k==='name'||e.k==='busy'?e.k:'net',k])}}
 if(AB===ab)acEnd();saveGM();acDone(good,bad.length>1&&bad.every(x=>x[0]==='net')?'Lichess and Chess.com did not answer. Check your internet, then try again.':bad.map(x=>FAIL[x[0]](x[1])).join(' '),'on '+todo.map(t=>SITE[t[0]]).join(' and '))}
$('fGam').onchange=async e=>{const f=[...e.target.files];if(!f.length)return;acStop();const ab=AB=new AbortController();acWork('Reading your file',30);let last=0;const R=taker('f',SINCE(),(n,v)=>{if(Date.now()-last<80)return;last=Date.now();$('acNum').textContent=nGames(n)+', '+v+' with the Vienna'});
 try{const me=await readFiles(f,R);if(ab.signal.aborted)return;await takeIn('f',me,R);if(ab.signal.aborted)return;acEnd();saveGM();acDone(R.g.length,'','in this file')}catch(x){if(ab.signal.aborted)return;AB=null;acStart(FAIL.file())}e.target.value=''};
function acDone(n,bad,where){if(!GM.g.length||bad&&!n){const none=bad?bad:'No games with the Vienna from the last 6 months found '+where+'.';if(mine()&&!GM.g.length){GM.by='';GM.ord=null;saveGM()}layRoads();early();return view==='acc'?acStart(none):undefined}
 acMsg=bad;if(mine()){reorder();saveGM()}layRoads();early();if(view==='acc')acResults()}
function acResults(){acPart('acRes');countGames();const all=GM.g.length,C=chOrder(true),mx=Math.max(1,...C.map(c=>c.gm.n)),off={};for(const g of GM.g)if(g.o)off[g.o]=(off[g.o]||0)+1;
 const un=Object.entries(off).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,3),res=g=>[g.w+' won',g.l+' lost',g.d?g.d+' drawn':''].filter(Boolean).join(', ');
 $('acRes').innerHTML=(acMsg?'<p class="err">'+esc(acMsg)+'</p>':'')+'<p class="aci">What Black played against you in '+pl(all,'Vienna game')+' from the last 6 months.</p>'
  +C.map(c=>{const L=MAPS.LANDS[c.land];return '<div class="br" style="--lb:'+L.bar+'"><div><b>'+esc(c.name)+'</b><span>'+nGames(c.gm.n)+'</span></div><span class="bar"><i style="width:'+100*c.gm.n/mx+'%"></i></span><small>'+(c.gm.n?res(c.gm)+'. ':'')+lineCount(c)+' of '+c.l.length+' lines learned</small></div>'}).join('')
  +(un.length?'<h2 class="sec">Not in your lines yet</h2>'+un.map(([m,n])=>'<div class="un"><b>'+esc(m)+'</b><span>'+nGames(n)+'</span></div>').join(''):'')
  +'<p class="muted small acw">'+Object.entries(GM.a).map(([k,a])=>esc(SITE[k]+(k==='f'?'':': '+a.u))+(a.d?', '+nGames(a.n)+' as White':'')).join('<br>')+'</p>';$('acScr').scrollTop=0;
 const go=()=>{show('open')};acFoot(mine()?[{t:'Open the map',c:'primary go',f:go},{t:'Use the course order',c:'plain',f:()=>{setOrder(false);go()}}]:[{t:'Put common lines first',c:'primary go',f:()=>{setOrder(true);go()}},{t:'Keep the course order',c:'plain',f:()=>{setOrder(false);go()}}])}
$('bAcX').onclick=()=>{acStop();if(acFrom==='set'){show('home');$('bSet').click()}else show(acFrom)};$('bAcEdit').onclick=()=>{acMsg='';acStart()};$('gAcc').onclick=()=>{$('dSet').close();openAcc('set')};
for(const i of['acL','acC'])$(i).onkeydown=e=>{if(e.key==='Enter')acGo()};

// ---------- openings: all chapters ----------
function renderChs(){$('cName').textContent=LN.name;const cur=curCh(),has=GM.g.length>0;$('cAsk').hidden=has;$('cOrd').hidden=$('bChG').hidden=!has;for(const b of $('cOrd').children)b.setAttribute('aria-pressed',(b.dataset.o==='my')===mine());
 $('cList').innerHTML=chOrder().map(c=>{const L=MAPS.LANDS[c.land],n=lineCount(c),d=c.l.filter(l=>opCard(l)&&opCard(l).due<=Date.now()).length;return '<button class="cc" data-c="'+c.id+'" style="--lt:'+L.tint+'"'+(c===cur?' aria-current="true"':'')+'>'+MAPS.cardPic(c.land)+'<div><b>'+esc(c.name)+'</b><small>'+n+' of '+c.l.length+' lines'+(d?', '+d+' to review':'')+(c.gm.n?'<br>Met in '+nGames(c.gm.n):'')+'</small><span class="bar"><i style="width:'+100*n/c.l.length+'%"></i></span></div></button>'}).join('')}
$('cOrd').onclick=e=>{const b=e.target.closest('[data-o]');if(b&&(b.dataset.o==='my')!==mine()){setOrder(b.dataset.o==='my');renderChs()}};$('cAsk').onclick=$('bChG').onclick=()=>openAcc('chs');
$('cList').onclick=e=>{const b=e.target.closest('[data-c]');if(b){setCh(b.dataset.c);oKey='';oGeo=null;oSel=null;show('open')}};$('bChX').onclick=()=>show('open');

// ---------- openings: one line on the board ----------
const lBoard=Board($('lBoard'),Chess);$('lBoard').insertAdjacentHTML('beforeend','<svg class="shp" viewBox="0 0 8 8" aria-hidden="true"></svg>');
let LS=null,LR=null; // LS: the lines of this round, LR: the line on the board
const wait=ms=>new Promise(r=>setTimeout(r,ms)),shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const mixRun=(c,q)=>{const a=shuf(stLines(c,q)).slice(0,12),grp={c,q,n:a.length,bad:0};return a.map(l=>({l,grp}))};
function trainLines(from){const c=curCh(),q=c.rows[nextRow(c)],d=dueLines().map(l=>({l})),nx=!q?[]:q.l?[{l:q.l}]:mixRun(c,q);if(!d.length&&!nx.length){show('open');toast('All lines are learned. Tap a stone to play it again.');return}if(chOf(OP.ch)!==c)setCh(c.id);startLines([...d,...nx],from)}
function startLines(q,from){LS={q,i:0,from};show('line');runLine()}
// arrows and marks of a note: a4b5g = from, to, colour; a - behind it means dashed; e5#g marks a square
const COL={g:'#16a34a',r:'#e11d48',b:'#2563eb',n:'#94a3b8'};
function shapes(list){const xy=n=>{const f=n.charCodeAt(0)-97,r=+n[1]-1;return lBoard.orient==='w'?[f+.5,7.5-r]:[7.5-f,r+.5]},n3=v=>v.toFixed(3);
 $('lBoard').querySelector('.shp').innerHTML=(list||[]).map(s=>{if(s[2]==='#'){const[x,y]=xy(s);return '<rect x="'+(x-.47)+'" y="'+(y-.47)+'" width=".94" height=".94" fill="'+COL[s[3]]+'" fill-opacity=".16" stroke="'+COL[s[3]]+'" stroke-width=".06"/>'}
  const c=COL[s[4]]||COL.g,ds=s[5]==='-',[x1,y1]=xy(s),[x2,y2]=xy(s.slice(2)),dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,sh=L<1.6,hl=sh?.3:.36,hw=sh?.17:.2,eo=sh?.08:.12,ex=x2-ux*eo,ey=y2-uy*eo,bx=ex-ux*hl,by=ey-uy*hl,so=sh?.12:.2;
  return '<g opacity=".88"><line x1="'+n3(x1+ux*so)+'" y1="'+n3(y1+uy*so)+'" x2="'+n3(bx+ux*.06)+'" y2="'+n3(by+uy*.06)+'" stroke="'+c+'" stroke-width="'+(ds?.08:.11)+'" stroke-linecap="round"'+(ds?' stroke-dasharray=".1 .17"':'')+'/><path d="M'+n3(ex)+' '+n3(ey)+'L'+n3(bx-uy*hw)+' '+n3(by+ux*hw)+'L'+n3(bx+ux*.07)+' '+n3(by+uy*.07)+'L'+n3(bx+uy*hw)+' '+n3(by-ux*hw)+'Z" fill="'+c+'" stroke="'+c+'" stroke-width=".03" stroke-linejoin="round"/></g>'}).join('')}
const lSay=h=>{$('lTxt').innerHTML=h;$('lInfo').scrollTop=0},sent=t=>esc(dots(t)).split('|').join(' ');
function lFoot(b,cls){$('lF').className=cls||(b.length>1?'two':'');$('lF').innerHTML=b.map((x,i)=>'<button data-b="'+i+'" class="'+(x.c||'')+'"'+(x.a?' aria-label="'+x.a+'"':'')+'>'+x.t+'</button>').join('');LR.btn=b.map(x=>x.f)}
$('lF').onclick=e=>{const b=e.target.closest('[data-b]');if(b&&LR&&LR.btn[+b.dataset.b])LR.btn[+b.dataset.b]()};
// the moves so far, one quiet row above the text
function lMoves(i,tag){const v=LR.l.mv;let h='';const a=Math.max(0,(i-7)&~1);for(let p=a;p<i;p++)h+=(p&1?p===a?num(p):'':num(p))+(p===i-1?'<b>'+esc(v[p].san)+'</b>':esc(v[p].san))+' ';$('lMv').innerHTML=(a?'… ':'')+h+(tag?'<em>'+tag+'</em>':'')}
function lAt(i,o={}){LR.i=i;const m=i?LR.l.mv[i-1]:null;lBoard.set(LR.l.fens[i],{last:m?[m.from,m.to]:null,...o,anim:o.anim?m:null});shapes(o.sh);lMoves(i,o.tag);if(o.anim)moveSfx()}
const known=p=>OP.m[LR.l.key[p]]||0;
function runLine(){const q=LS.q[LS.i],l=played1(q.l),my=++token,old=opCard(l),me=LN.side;
 LR={l,q,my,old,mode:q.grp?'mix':!old?'learn':old.due<=Date.now()?'rev':'more',miss:0,help:0,bad:new Set(),again:false,todo:[],chunk:[],i:0,btn:[],me};
 $('lT').textContent=sideName(me==='w'?'b':'w')+' plays '+l.ch.va[l.v].n;$('lS').textContent=l.ch.short+', line '+(l.i+1)+(LS.q.length>1?', '+(LS.i+1)+' of '+LS.q.length:LR.mode==='learn'?', new':'');
 lBoard.onMove=null;lBoard.set(l.fens[0],{orient:me});$('lMv').innerHTML='';
 const own=l.u.map((_,p)=>p).filter(p=>(p&1)===(me==='w'?0:1));LR.own=own;
 if(LR.mode==='learn'){const nw=own.filter(p=>!known(p));if(nw.length){for(let i=0;i<nw.length;){const left=nw.length-i,n=left<=4?left:left<=6?Math.ceil(left/2):4;LR.chunk.push(nw.slice(i,i+n));i+=n}lSay('<h2>New line</h2><p>'+sent(l.th)+'</p>');lFoot([{t:'Start',c:'primary',f:()=>teach(LR.chunk.shift(),0)}]);const p=nw[0];lAt(Math.max(0,p-1));return}}
 // moves you know well play by themselves, the last four are always asked
 const first=own.find(p=>known(p)<2),tail=own[Math.max(0,own.length-4)],s=first===undefined?tail:Math.min(first,tail);test(own.filter(p=>p>=s))}
const ok=my=>LR&&LR.my===my&&my===token;
// play the known moves up to position b
async function walk(b,my,ms){if(b-LR.i>6||b<LR.i)lAt(Math.max(0,b-6),{fade:true}),await wait(260);while(ok(my)&&LR.i<b){lAt(LR.i+1,{anim:true});if(LR.i<b)await wait(ms||300)}}
// new moves: first Black's move, then mine with its reason
async function teach(c,k){const my=LR.my,p=c[k],l=LR.l;lFoot([{t:'Next move',c:'primary'}]);$('lF').firstChild.disabled=true;await walk(p,my,340);if(!ok(my))return;const o=p?noteOf(l,p-1):{},n=noteOf(l,p);
 if(p>1){lSay('<p class="was new">'+num(p-1)+esc(l.mv[p-1].san)+'. '+sent(o.t)+'</p>');await wait(k?620:420)}else await wait(250);if(!ok(my))return;
 lAt(p+1,{anim:true,sh:(n.s||'').split(' ').filter(Boolean)});lSay('<div class="new"><h2>'+num(p)+esc(l.mv[p].san)+'</h2><p>'+sent(n.t)+'</p>'+(n.m?'<p class="was">'+sent(n.m)+'</p>':'')+'</div>'+(p>1?'<p class="was">'+num(p-1)+esc(l.mv[p-1].san)+': '+sent((o.t||'').split('|').slice(0,2).join('|'))+'</p>':''));
 lFoot([{t:k+1<c.length?'Next move':'Now you',c:'primary',f:()=>k+1<c.length?teach(c,k+1):test(c)}])}
function test(list){LR.todo=[...list];ask()}
async function ask(){const my=LR.my,p=LR.todo[0],l=LR.l;lBoard.onMove=null;if(p===undefined)return nextPart();
 lSay('<div class="yt"><h2>Your turn</h2><p>'+(p?'What do you play after '+num(p-1)+esc(l.mv[p-1].san)+'?':'How do you start?')+'</p></div>');turnFoot(true);
 if(LR.i!==p||!LR.live){const j=Math.max(0,p-1);if(LR.i!==j){if(LR.i>j||j-LR.i>4){lAt(j,{fade:true});await wait(420)}else{await wait(260);if(ok(my))await walk(j,my,260);await wait(240)}}else await wait(LR.live?330:200);if(!ok(my))return;if(p)lAt(p,{anim:true});await wait(0)}
 if(!ok(my))return;LR.live=true;LR.hinted=false;lAt(p,{interactive:true,tag:LR.again?'Once more':''});turnFoot();lBoard.onMove=m=>{if(ok(my))moved(m,p)}}
function turnFoot(off){lFoot([{t:'Hint',f:hint},{t:'Show move',f:showIt}]);if(off)for(const b of $('lF').children)b.disabled=true}
function hint(){const p=LR.todo[0],n=noteOf(LR.l,p);if(!lBoard.interactive)return;slip(p);LR.help++;LR.hinted=true;lBoard.hint(LR.l.u[p].slice(0,2));$('lF').firstChild.disabled=true;lSay('<h2>Your turn</h2><p>'+sent(n.h||(n.t||'').split('|')[0])+'</p>')}
function showIt(){const p=LR.todo[0];if(!ok(LR.my))return;slip(p);if(!LR.hinted)LR.help++;LR.hinted=true;if(!lBoard.interactive)lAt(p,{interactive:true});lBoard.play(LR.l.u[p])}
const slip=p=>{LR.bad.add(p);LR.live=true;OP.m[LR.l.key[p]]=Math.min(1,known(p))};
function moved(m,p){const l=LR.l,u=m.from+m.to+(m.promotion||''),my=LR.my;moveSfx();lBoard.lock();lBoard.onMove=null;
 if(u===l.u[p]){if(!LR.bad.has(p)&&!LR.again)OP.m[l.key[p]]=Math.min(9,known(p)+1);LR.i=p+1;lMoves(p+1);LR.todo.shift();for(const b of $('lF').children)b.disabled=true;if(LR.hinted||LR.again){const n=noteOf(l,p);lSay('<h2>'+num(p)+esc(m.san)+'</h2><p>'+sent(n.t)+'</p>');shapes((n.s||'').split(' ').filter(Boolean));setTimeout(()=>{if(ok(my)){shapes();ask()}},1500)}else setTimeout(()=>{if(ok(my))ask()},LR.todo.length?60:420);return}
 const w=whyNot(l,p,u,m);
 if(w.good){lSay('<h2 class="alt">'+num(p)+esc(m.san)+' is good too</h2><p>This line plays another move. Look for it, no penalty.</p>');setTimeout(()=>{if(ok(my)&&!lBoard.onMove){lAt(p,{interactive:true,tag:LR.again?'Once more':''});lBoard.onMove=x=>{if(ok(my))moved(x,p)}}},1100);return}
 slip(p);LR.miss++;lBoard.flash('no');sfx('no');lBoard.tint('bd');lSay('<h2 class="no">Not '+num(p)+esc(m.san)+'</h2><p>'+w.txt+'</p>');
 let open=true;const back=()=>{open=false;lAt(p,{interactive:true,fade:true,tag:LR.again?'Once more':''});LR.hinted=false;lSay('<h2>Your turn</h2><p>'+(p?'What do you play after '+num(p-1)+esc(l.mv[p-1].san)+'?':'How do you start?')+'</p>');turnFoot();lBoard.onMove=x=>{if(ok(my))moved(x,p)}};
 lFoot([{t:'Show move',f:()=>{back();showIt()}},{t:'Try again',c:'primary',f:back}]);
 // the answer is played on the board, with a red arrow
 if(w.st)setTimeout(()=>{if(ok(my)&&open){lBoard.set(w.st.fen,{last:[w.st.mv.from,w.st.mv.to],anim:w.st.mv});moveSfx();shapes(w.sh)}},700)}
function nextPart(){if(LR.chunk.length){LR.live=false;return teach(LR.chunk.shift(),0)}
 const bad=[...LR.bad].sort((a,b)=>a-b);if(bad.length){LR.bad.clear();LR.again=true;LR.live=false;LR.slips=(LR.slips||0)+bad.length;LR.todo=bad;return ask()}
 endLine()}
// one memory card for each line. Days only: a new line comes back tomorrow
function gradeLine(old,clean,now){const s={...old||{reps:0,lapses:0},...memory(old,clean?3:1,now)};s.reps++;if(old&&!clean)s.lapses++;s.last=now;s.st='review';s.ivl=old?Math.max(1,ivlFor(s.S)):1;s.due=dayStart(s.ivl);s.g=clean?'gold':'green';return s}
function endLine(){const l=LR.l,now=Date.now(),clean=!LR.miss&&!LR.help,c=l.ch,grp=LR.q.grp,row=c.rows.findIndex(q=>q.l===l),pawn=pawnRow(c),was=rowDone(c.rows[row]);
 for(const p of LR.own)if(!known(p))OP.m[l.key[p]]=1;
 const keep=LR.old&&LR.old.due>now&&clean;if(!keep)OP.c[l.no]=gradeLine(LR.old,clean,now);else if(LR.old.g!=='gold')LR.old.g='gold';
 const t=dstr(),d=M.days[t]=M.days[t]||{n:0,ok:0};d.l=(d.l||0)+1;let big=null;if(!was)oAnim={c,r:row,pawn};
 if(grp){if(!clean)grp.bad++;if(LS.i+1>=LS.q.length||LS.q[LS.i+1].grp!==grp){big=grp;const p0=pawnRow(grp.c),r=grp.c.rows.indexOf(grp.q),w=rowDone(grp.q);OP.b[grp.q.key]={g:grp.bad?'green':'gold',last:now};if(!w)oAnim={c:grp.c,r,pawn:p0}}}
 OP.upd=now;touch('op','meta');
 lBoard.lock();lBoard.onMove=null;if(LR.i!==l.u.length)lAt(l.u.length,{fade:true});lBoard.flash(clean?'win':'ok');sfx(clean?'win':'ok');shapes();
 const more=LS.i+1<LS.q.length,nq=more&&LS.q[LS.i+1],nn=LR.miss,hh=LR.help,k=OP.c[l.no],sum=clean?'No mistakes.':[nn?pl(nn,'mistake'):'',hh?(nn?'used help':'Used help'):''].filter(Boolean).join(', ')+'.';
 lSay('<div class="fin new"><h2>'+(big?big.q.st<0?'Chapter finished':'Mixed lines done':LR.mode==='learn'?'Line learned':clean?'You know this line':'Line repeated')+'</h2><p>'+(big?(big.n-big.bad)+' of '+big.n+' without a mistake.':sum)+'</p>'+(LR.mode==='learn'||!clean?'<p class="was">'+sent(l.th)+'</p>':'')+'<span class="tick" style="--tk:'+(clean?'#d99a2b':'#5f9f3f')+'"><svg viewBox="0 0 24 24"><path d="M6 12.500l4 4 8-9"/></svg></span></div>'+(big?'':'<div class="back"><span>Comes back</span><span>'+whenTxt(k.due)+'</span></div>'));lMoves(l.u.length);
 const map={t:'Back to the map',c:'primary',f:toMap};
 if(more)lFoot([{t:'<svg viewBox="0 0 24 24"><path d="M9 4L3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"/></svg>',c:'icon',a:'Back to the map',f:toMap},{t:nq.grp?'Next line':opCard(nq.l)?'Next review':'Learn line '+(nq.l.i+1),c:'primary',f:()=>{LS.i++;runLine()}}],'nx');else lFoot([map])}
function toMap(){const c=oAnim?oAnim.c:LR?LR.l.ch:null;if(c&&curCh()!==c)setCh(c.id);oGeo&&oGeo.c!==c&&(oGeo=null);show('open')}
$('bLnX').onclick=()=>{touch('op');if(oAnim)return toMap();show(LS?LS.from:'home')};$('bLnFlip').onclick=()=>{lBoard.flip();shapes()};
document.addEventListener('keydown',e=>{if(view!=='line'||e.key!=='Enter'||e.target.tagName==='BUTTON'||document.querySelector('dialog[open]'))return;const b=$('lF').querySelector('.primary');if(b&&!b.disabled)b.click()});

// why a move is worse than the one in the line. Every move was checked before with Stockfish, so no engine runs here. v: White's points in centipawns, pv: what follows
const engAt=i=>{let x=LN.e[i];if(!x)return null;if(typeof x==='string'){const[b,l]=x.split('|'),m={};for(const s of l.split(' ')){const u=unpack(s.slice(0,s[2]==='*'?4:2))[0],r=s.slice(s[2]==='*'?4:2);if(r==='+')m[u]={good:true};else{const[v,pv]=r.split(':');m[u]={v:+v,pv:unpack(pv)}}}x=LN.e[i]={b:+b,m}}return x};
const many=['','','two','three','four','five'],thing=o=>{const a=[];for(const t of 'qrbnp')if(o[t]>0)a.push(o[t]===1?'a '+PN[t]:many[Math.min(5,o[t])]+' '+PN[t]+'s');return a.join(' and ').replace('a queen','the queen')};
function whyNot(l,p,u,m){const D=engAt(p?l.nd[p-1]+1:0),r=D&&D.m[u],me=LN.side,op=me==='w'?'b':'w',A=sideName(me),Bk=sideName(op),k=me==='w'?1:-1;if(!r)return{good:!D,txt:'The line plays another move here.'};if(r.good)return{good:true};
 const v=r.v*k,b=D.b*k,g=new Chess(l.fens[p]),cnt=()=>{const o={};for(const x of g.board())for(const q of x)if(q)o[q.color+q.type]=(o[q.color+q.type]||0)+1;return o},c0=cnt();uciMove(g,u);const S=[];let quiet=null,first=null;
 for(let i=0;i<r.pv.length;i++){let q;try{q=uciMove(g,r.pv[i])}catch(e){break}if(!q)break;S.push(q);if(!i)first=g.fen();const n=r.pv[i+1],calmNow=n?!g.get(n.slice(2,4)):!q.captured;if(calmNow){quiet=cnt();if(i>=3)break}}
 const rep=S[0],s=[],c1=quiet||cnt(),lost={},won={};let bal=0;for(const t of 'qrbnp'){const a=(c0[me+t]||0)-(c1[me+t]||0),z=(c0[op+t]||0)-(c1[op+t]||0),x=a-z;bal+=x*VAL[t];if(x>0)lost[t]=x;else if(x<0)won[t]=-x}
 const said=rep?num(p+1)+esc(rep.san):'',mate=n=>n===1?'and it is mate':'and it is mate in '+n;let sh=rep?[rep.from+rep.to+'r']:[];
 if(v<-9e4){s.push(Bk+' plays '+said+' '+mate(1e5+v)+'.')}
 else{if(b>9e4&&v<9e4)s.push('There was a forced mate here.');
  const big=bal>0&&b-v>=60?(lost.r===1&&(won.b===1||won.n===1)&&!lost.q?'the exchange':thing(lost)+(Object.keys(won).length?' for '+thing(won):'')):'';
  if(rep){const g1=new Chess(first),hit=[];for(const row of g1.board())for(const q of row)if(q&&q.color===me&&q.type!=='k'&&g1.attackers(q.square,op).includes(rep.to)&&(VAL[q.type]>VAL[rep.promotion||rep.piece]||!g1.attackers(q.square,me).length))hit.push(q);hit.sort((a,z)=>VAL[z.type]-VAL[a.type]);const h=hit.slice(0,2);
   if(big)s.push(Bk+' plays '+said+' and wins '+big+'.');else if(h.length){s.push(Bk+' plays '+said+(rep.san.includes('+')?', a check that also':', which')+' attacks the '+h.map(q=>PN[q.type]+' on '+q.square).join(' and the ')+'.');sh=sh.concat(h.filter(q=>q.square!==rep.to).map(q=>rep.to+q.square+'r'))}else s.push(Bk+' plays '+said+(rep.san.includes('+')?' with check':'')+'.')}
  const W=x=>Math.abs(x)<50?0:Math.abs(x)<150?1:Math.abs(x)<400?2:3,sg=x=>x>0?1:-1,wv=W(v),wb=W(b);
  if(v>9e4)s.push('It still wins, but slower.');else if(wv&&v<0)s.push('Then '+Bk+' is '+['','a bit better','clearly better','winning'][wv]+'.');else if(!wv)s.push(wb&&b>0?A+"’s advantage is gone.":'The game is level, the line gives more.');else s.push(wv<wb?A+' keeps only '+['','a small edge','a clear edge'][wv]+'.':A+' is still better, but the line move is stronger.')}
 return{txt:s.join(' '),st:rep?{fen:first,mv:rep}:null,sh}}
async function bootLines(){try{await loadLines();oKey='';refresh()}catch(e){$('bBooks').onclick()}}

// ---------- from tab to tab. Only transform and opacity move, that is what a phone can do smoothly ----------
// Home and Openings: the pawn stays on its stone while the small map becomes the whole one. Home and Tactics: the page glides down to the puzzles.
// All others slide next to each other.
const bez=(x1,y1,x2,y2)=>x=>{if(x<=0)return 0;if(x>=1)return 1;let a=0,b=1,t=x;const f=(p,q,t)=>3*p*t*(1-t)**2+3*q*t*t*(1-t)+t**3;for(let i=0;i<30;i++){t=(a+b)/2;if(f(x1,x2,t)<x)a=t;else b=t}return f(y1,y2,t)};
const EM=bez(.4,0,.12,1),SL=bez(.25,.7,.2,1),smo=(x,a,b)=>{x=sg(x,a,b);return x*x*(3-2*x)};
let gl=null;
function glide(a,b){const A=$(VIEWS[a]),B=$(VIEWS[b]),W=B.clientWidth,rc=e=>e.getBoundingClientRect(),H=$('vHome'),L=[],pair=[a,b].sort().join();let ms=560,ez=EM,mode='slide',back=false;
 const add=(e,f)=>e&&L.push([e,f]);A.classList.add('gl'); // f(e) = [x, y, opacity], e goes from 0 to 1
 if(pair==='home,open'&&oGeo&&LN){const h=rc($('hMap').firstChild),o=rc($('oPawn')),dx=o.left+70-h.left-hPawn[0],dy=o.top+181-h.top-hPawn[1];
  if(Math.abs(dx)<205&&Math.abs(dy)<150){mode='map';back=a==='open';H.classList.add('gt');
   add($('oScroll'),e=>[-dx*(1-e),-dy*(1-e),1]);add($('hMap'),e=>[dx*e,dy*e,1-smo(e,.12,.62)]);for(const c of['.hf1','.hf2'])add(H.querySelector(c),e=>[0,0,1-smo(e,0,.55)]);
   add($('hHead'),e=>[0,-46*e,1-smo(e,0,.4)]);add($('hz1'),e=>[0,60*e,1-smo(e,0,.35)]);add($('hz2'),e=>[0,190*e,1-smo(e,0,.45)]);add($('hMel'),e=>[0,190*e,1-smo(e,.05,.6)]);
   add($('oHead'),e=>[0,-70*(1-e),smo(e,.35,.9)]);add($('oPan'),e=>[0,90*(1-e),smo(e,.35,.9)])}}
 if(pair==='home,tac'&&live().length&&$('tScroll').scrollTop<2&&!H.scrollTop){mode='tac';back=a==='tac';$('vTac').classList.add('gt');
  const U=rc($('hPic')).top-rc($('tPic')).top,X=rc($('hz2').querySelector('h2')).top-rc($('tT')).top,G=rc($('bStart')).top-rc($('tGo')).top;
  for(const e of[$('hMap'),H.querySelector('.hf1'),H.querySelector('.hf2'),$('hMel')])add(e,e=>[0,-U*e,1]);add($('hHead'),e=>[0,-U*e,1-smo(e,.02,.22)]);add($('hz1'),e=>[0,-U*e,1-smo(e,.02,.5)]);
  add($('hz2').querySelector('h2'),e=>[0,-X*e,1-smo(e,.15,.5)]);for(const i of['hPic','hPz','bStart'])add($(i),()=>[0,0,0]);
  add($('tFloor'),e=>[0,U*(1-e),smo(e,.1,.75)]);add($('tHead'),e=>[0,60*(1-e),smo(e,.5,1)]);add($('tPic'),e=>[0,U*(1-e),1]);add($('tT'),e=>[0,X*(1-e),smo(e,.35,.75)]);add($('tD'),e=>[0,X*(1-e),1]);add($('tGo'),e=>[0,G*(1-e),1]);
  [...$('tScroll').querySelectorAll('.tsec')].forEach((r,i)=>add(r,e=>[0,(U+i*14)*(1-e),smo(e,.05+i*.03,.6+i*.05)]))}
 if(mode==='slide'){ms=400;ez=SL;const d=TABS.indexOf(b)>TABS.indexOf(a)?1:-1,lag=Math.min(.32*W,150);add(A,e=>[-d*W*e,0,1]);add(B,e=>[d*W*(1-e),0,1]);
  const slow={home:$('hMap'),open:$('oScroll')};add(slow[a],e=>[d*lag*e,0,1]);add(slow[b],e=>[-d*lag*(1-e),0,1])}
 const n=Math.round(ms/16.7),T=Array.from({length:n+1},(_,i)=>{const e=ez(i/n);return back?1-e:e});
 const an=L.map(([e,f])=>{const x=e.animate(T.map(e=>{const[x,y,o]=f(e);return{transform:'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)',opacity:o.toFixed(3)}}),{duration:ms,fill:'both'});x.pause();return x});
 const end=()=>{if(!gl||gl.end!==end)return;gl=null;clearTimeout(to);an.forEach(x=>x.cancel());A.classList.remove('gl');H.classList.remove('gt');$('vTac').classList.remove('gt')};let to=0;
 // two frames for the new page to be painted, then all parts start together
 gl={end};requestAnimationFrame(()=>requestAnimationFrame(()=>{if(gl&&gl.end===end){an.forEach(x=>x.play());to=setTimeout(end,ms+30)}}));to=setTimeout(end,ms+400)}

// ---------- start ----------
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(fT);flush()}else{if(AC)AC.resume().catch(()=>{});refresh();newGames();if(synced&&Date.now()-lastPull>60000)pull()}});
setInterval(()=>{if(view==='home'&&!document.querySelector('dialog[open]'))renderHome()},60000);
(async()=>{applySet();await idbOpen();const all=await idbAll(),ks=Object.keys(all).sort((a,b)=>rank(a)-rank(b));for(const k of ks)if(rank(k)<3)mergeDoc(k,all[k]);assemble();for(const k of ks)if(rank(k)===3)mergeDoc(k,all[k]);assemble();applySet();const ln=loadLines(all).catch(()=>{lnErr=true});await Promise.race([ln,wait(1500)]);show('home');ln.then(()=>{refresh();early()});
 syncText()})();


// ---------- the two books, locked with a code (AES-GCM) ----------
async function unlockBooks(code){const b=new Uint8Array(await(await fetch('books.bin')).arrayBuffer()),W=crypto.subtle;
 const base=await W.importKey('raw',new TextEncoder().encode(code.toLowerCase().replace(/[^a-z0-9]/g,'')),'PBKDF2',false,['deriveKey']);
 const key=await W.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b.slice(0,16),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt']);
 let t;try{t=await W.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28))}catch(e){return false}
 for(const s of JSON.parse(new TextDecoder().decode(t)).sets.reverse())if(!PZ[s.id])addSet(s.id,s.name,s.ch,s.pz);if(!LN)try{await loadLines(null,code)}catch(e){}oKey='';return true}
$('bBooks').onclick=$('bBooks2').onclick=()=>{$('bkErr').textContent='';$('bkCode').value='';$('dBooks').showModal()};
$('bkClose').onclick=()=>$('dBooks').close();$('bkCode').onkeydown=e=>{if(e.key==='Enter')$('bkGo').click()};
$('bkGo').onclick=async()=>{if(!$('bkCode').value.trim()){$('bkErr').textContent='Type the code first.';return}$('bkGo').disabled=true;$('bkErr').textContent='';
 try{if(await unlockBooks($('bkCode').value)){$('dBooks').close();refresh();toast('Books and lines added')}else $('bkErr').textContent='That code is not right.'}catch(e){$('bkErr').textContent='The books could not be loaded. Try again with internet.'}$('bkGo').disabled=false};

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
const VER='28 December 2026, 09:21';try{const o=localStorage.getItem('pt-ver');if(o!==VER){localStorage.setItem('pt-ver',VER);if(o)toast('App updated')}}catch(e){}
// the screen size is added only when the app does not reach the bottom edge
const verText=()=>{$('gVer').textContent='Version '+VER+(navigator.standalone&&innerHeight<screen.height-1?'. Height '+innerHeight+' of '+screen.height:'')};verText();addEventListener('resize',verText);
// if the iPhone did not let the app grow, a page of 100vh could be scrolled by the missing strip
if(navigator.standalone)setTimeout(()=>{const e=document.documentElement;if(e.scrollHeight>innerHeight+1){e.classList.add('short');scrollTo(0,0)}},3000);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
