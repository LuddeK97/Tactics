{
const {Chess}=window.ChessLib||ChessLib;
const $=id=>document.getElementById(id),MIN=60000,DAY=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PN={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'},VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const sideName=c=>c==='w'?'White':'Black',pl=(n,w)=>n+' '+w+(n===1?'':'s');
const dstr=(o=0)=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayStart=k=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()+k,4).getTime()};
const uciMove=(g,u)=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});

// ---------- state. Documents: meta, mp (maps), mi (own games), set-<id>, pz-<id>-<k> (puzzles), pr-<id>-<k> (progress); op and gm belong to the openings, which are not in the app any more ----------
const CH=100; // puzzles per document
const SET0={newPer:10,ret:90,order:'book',sound:true,slide:true,fall:true,train:{by:'r',mo:''},storm:{t:3,mo:''},clock:{t:30,mo:''},dots:true};
let M={upd:0,set:{...SET0},days:{},nd:{d:'',n:0},best:{},runs:[]}; // best: high scores of the two games, runs: the latest storm runs
let OP={upd:0,ch:'',c:{},b:{},m:{}},GM={upd:0,by:'',a:{},g:[],ord:null}; // progress in the opening lines and the games for it: only kept, saved and backed up
let MP={upd:0,cur:'',b:{},l:{}}; // maps: the book you are in, finished stones per book {key: {g: gold or green, t: when, n: puzzles}}, the land of a book
let MI={upd:0,a:{},off:false}; // own games: accounts {l: Lichess, c: Chess.com, f: file} with u = name, t = read at; off = the check rests
let EP={upd:0,r:1100,k:{},s:[]}; // Endgames: r = your level, k = the ones to know that you have played {id: [when, 1 = right first time]}, s = positions seen lately
let TM={upd:0,l:[]}; // Beat the clock: [when, themes, milliseconds] of the latest 400 puzzles that were solved
const EXTRA=['op','gm','mp','mi','tm','eg'];
let SETS={},PZ={},C={}; // sets, puzzles per set, cards per set
const live=()=>Object.values(SETS).filter(s=>!s.del&&PZ[s.id]).sort((a,b)=>b.ts-a.ts||(a.id<b.id?-1:1));
const cut=(sid,k)=>PZ[sid].slice(k*CH,k*CH+CH);
const docOf=key=>{const [t,sid,k]=key.split('~');
 if(t==='meta')return M;if(t==='op')return OP;if(t==='gm')return GM;if(t==='mp')return MP;if(t==='mi')return MI;if(t==='tm')return TM;if(t==='eg')return EP;if(t==='set')return SETS[sid];if(!PZ[sid])return null;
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
const lesBk=id=>id[0]==='r'?'ratsma':'seirawan';
// takes out of a maps document what is older than the last reset of a book
function lzCut(x,z){const f=(o,ok)=>o&&Object.fromEntries(Object.entries(o).filter(([k,v])=>!(z[lesBk(k)]>0)||ok(k,v,z[lesBk(k)])));x.le=f(x.le,(k,v,t)=>v>t);x.lc=f(x.lc,(k,v,t)=>(v[2]+1)*MIN>t);x.ls=f(x.ls,k=>((x.lz||{})[lesBk(k)]||0)===z[lesBk(k)]);return x}
function mergeDoc(key,r){ // take a stored document into memory; true if memory now knows more than it
 const [t,sid,k]=key.split('~');
 if(t==='op'){const a=OP,b=JSON.parse(JSON.stringify(r)),nw=(b.upd||0)>(a.upd||0)?b:a,c=b.c||{},g=b.b||{},m=b.m||{};let more=!!a.ch&&nw===a&&a.ch!==b.ch;for(const k in a.c)if(!c[k]||a.c[k].last>c[k].last){c[k]=a.c[k];more=true}for(const k in a.b)if(!g[k]||a.b[k].last>g[k].last){g[k]=a.b[k];more=true}for(const k in a.m)if(!(m[k]>=a.m[k])){m[k]=a.m[k];more=true}OP={upd:nw.upd||0,ch:nw.ch||'',c,b:g,m};return more}
 if(t==='gm'){if((r.upd||0)>GM.upd){GM={by:'',a:{},g:[],ord:null,...JSON.parse(JSON.stringify(r))};delete GM.k;return false}return GM.upd>(r.upd||0)}
 if(t==='mi'){if((r.upd||0)>MI.upd){MI={a:{},off:false,...JSON.parse(JSON.stringify(r))};delete MI.k;return false}return MI.upd>(r.upd||0)}
 if(t==='eg'){const a=EP,b=r,n=(b.upd||0)>a.upd?b:a,k={...b.k};let more=a.upd>(b.upd||0);for(const i in a.k)if(!k[i]||a.k[i][0]>k[i][0]||a.k[i][1]>k[i][1]){k[i]=[Math.max(a.k[i][0],k[i]?k[i][0]:0),Math.max(a.k[i][1],k[i]?k[i][1]:0)];more=true}EP={upd:n.upd||0,r:n.r||1100,s:[...(n.s||[])],k:JSON.parse(JSON.stringify(k))};return more}
 if(t==='tm'){const a=TM.l,b=r.l||[],m=new Map([...b,...a].map(x=>[x[0],x]));TM={upd:Math.max(TM.upd,r.upd||0),l:[...m.values()].map(x=>[...x]).sort((x,y)=>x[0]-y[0]).slice(-400)};return a.some(x=>!b.some(y=>y[0]===x[0]))}
 if(t==='mp'){const lz={...(r.lz||{})};for(const k in MP.lz||{})if(Math.abs(MP.lz[k])>=Math.abs(lz[k]||0))lz[k]=MP.lz[k];const a=lzCut({...MP},lz),b=lzCut({upd:0,cur:'',b:{},l:{},...JSON.parse(JSON.stringify(r))},lz),n=b.upd>a.upd?b:a,o=n===b?a:b;let more=a.upd>b.upd;for(const s in a.b){const x=b.b[s]=b.b[s]||{};for(const k in a.b[s])if(!x[k]||a.b[s][k].t>x[k].t){x[k]=a.b[s][k];more=true}}MP={upd:n.upd,cur:n.cur||o.cur,b:b.b,l:{...o.l,...n.l},le:{...o.le,...n.le},ls:Object.fromEntries([...new Set([...Object.keys(o.ls||{}),...Object.keys(n.ls||{})])].map(k=>{const x=(o.ls||{})[k]||'',y=(n.ls||{})[k]||'';return[k,Array.from({length:Math.max(x.length,y.length)},(_,i)=>x[i]>0||y[i]>0?'1':'0').join('')]})),lc:lcMerge(o.lc,n.lc),or:orMerge(o.or,n.or),...(Object.keys(lz).length?{lz}:{})};return more}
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
// of each lesson card the one with the latest review
const lcMerge=(a,b)=>{const r={...a};for(const k in b||{})if(!r[k]||b[k][2]>=r[k][2])r[k]=b[k];return r};
let PARTS={};
function assemble(){for(const sid in SETS){const s=SETS[sid];if(s.del){delete PZ[sid];delete C[sid];continue}
  if(PARTS[sid]&&(!PZ[sid]||PZ[sid].length<s.n)){const out=[];let ok=true;for(let k=0;k*CH<s.n;k++){if(!PARTS[sid][k]){ok=false;break}out.push(...JSON.parse(PARTS[sid][k]))}if(ok)putPz(sid,out)}
  C[sid]=C[sid]||{};for(const id in C[sid])if(C[sid][id].last<=(s.reset||0))delete C[sid][id]}PARTS={}}
function putPz(sid,arr){arr.forEach((p,i)=>{p.s=undefined;p.i=i});PZ[sid]=arr;arr.forEach(p=>Object.defineProperty(p,'sid',{value:sid,configurable:true}));C[sid]=C[sid]||{}}
// more puzzles at the end of a book. The ones that are there stay where they are
function grow(id,add){const a=PZ[id],s=SETS[id],have=new Set(a.map(p=>p.id)),n0=a.length;for(const p of add)if(!have.has(p.id)){have.add(p.id);p.s=undefined;p.i=a.length;Object.defineProperty(p,'sid',{value:id,configurable:true});a.push(p)}
 if(a.length>n0){s.n=a.length;s.upd=Date.now();touch(...keysOf(s).filter(k=>k.startsWith('set')||k.startsWith('pz')&&+k.split('~')[2]>=Math.floor(n0/CH)))}return a.length-n0}
const rank=k=>['meta','set','pz','pr'].indexOf(k.split('~')[0]); // op, mp and unknown ones: -1, first
const keysOf=s=>{const o=['set~'+s.id];for(let k=0;k*CH<s.n;k++)o.push('pz~'+s.id+'~'+k,'pr~'+s.id+'~'+k);return o};
async function pull(){if(!col)return;lastPull=Date.now();let snap;
 for(let i=0;;i++){try{snap=await col.limit(1000).get()}catch(e){syncErr=e&&e.code||'error';syncText();return setTimeout(pull,15000)}
  if(!snap.metadata||!snap.metadata.fromCache)break;if(i>4){syncText();return setTimeout(pull,20000)}await new Promise(r=>setTimeout(r,1500))}
 const docs=snap.docs.map(d=>d.data()).filter(d=>d&&d.k).sort((a,b)=>rank(a.k)-rank(b.k)),have=new Set(docs.map(d=>d.k)),push=[];
 for(const d of docs.filter(d=>rank(d.k)<3))if(mergeDoc(d.k,d))push.push(d.k);
 assemble();
 fixMine();for(const d of docs.filter(d=>rank(d.k)===3))if(mergeDoc(d.k,d))push.push(d.k);
 assemble();
 for(const s of Object.values(SETS)){if(s.del){keysOf(s).slice(1).forEach(k=>{if(have.has(k))push.push(k);idbPut(k,null)});if(!have.has('set~'+s.id))push.push('set~'+s.id)}
  else if(PZ[s.id])for(const k of keysOf(s)){idbPut(k,docOf(k));if(!have.has(k)&&(k[1]!=='r'||docOf(k).json!=='{}'))push.push(k)}}
 idbPut('meta',M);if(!have.has('meta')&&M.upd)push.push('meta');for(const k of EXTRA){idbPut(k,docOf(k));if(!have.has(k)&&docOf(k).upd)push.push(k)}
 for(const sid in LB)fixBook(sid);synced=true;push.forEach(k=>dirty.add(k));flush();applySet();syncText();refresh()}
function syncText(){$('gSync').textContent=!idb||saveBad?'Your progress cannot be saved here. Save a backup before you close the app.':'Saved on this phone only. Save a backup now and then.'}

// ---------- FSRS-5 with learning steps ----------
const W0=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621];let W=W0; // W0: the standard values, W: the ones in use, own ones after Optimize
const DECAY=-0.5,FACTOR=19/81,LEARN=[1,10],RELEARN=[10],clampD=d=>Math.min(10,Math.max(1,d)),D0=G=>clampD(W[4]-Math.exp(W[5]*(G-1))+1);
const ivlFor=s=>{const r=Math.min(.97,Math.max(.7,(+M.set.ret||90)/100));return Math.min(36500,Math.max(1,Math.round(s/FACTOR*(Math.pow(r,1/DECAY)-1))))};
// one review with the values w: changes Z (S 0 = new). Same sums as memory(), without making objects
const Z={S:0,D:0,t:0};let d4=0;const useP=w=>{d4=clampD(w[4]-Math.exp(w[5]*3)+1)};
function step(w,G,now){if(!Z.S){Z.S=w[G-1];Z.D=clampD(w[4]-Math.exp(w[5]*(G-1))+1);Z.t=now;return}const S=Z.S,D=Z.D,t=Math.max(0,(now-Z.t)/DAY);let s;
 if(t<1)s=S*Math.exp(w[17]*(G-3+w[18]));else{const R=Math.pow(1+FACTOR*t/S,DECAY);s=G===1?Math.min(S,w[11]*Math.pow(D,-w[12])*(Math.pow(S+1,w[13])-1)*Math.exp(w[14]*(1-R))):S*(Math.exp(w[8])*(11-D)*Math.pow(S,-w[9])*(Math.exp(w[10]*(1-R))-1)*(G===2?w[15]:1)*(G===4?w[16]:1)+1)}
 Z.S=Math.max(.01,s);Z.D=clampD(w[7]*d4+(1-w[7])*(D-w[6]*(G-3)*(10-D)/9));Z.t=now}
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
function schedAll(old,now,extra){if(old&&old.h&&(old.v||0)!==(M.set.wv||0))old={...old,...replay(old,W)};const r=[1,2,3,4].map(G=>logged(sched1(old,G,now),old,extra&&old?G+5:G,now)),rv=g=>r[g-1].st==='review';
 if(rv(2)&&rv(3))r[1].ivl=Math.min(r[1].ivl,r[2].ivl);if(rv(3)&&old&&old.st==='review'&&rv(2))r[2].ivl=Math.max(r[2].ivl,r[1].ivl+1);if(rv(4)&&rv(3))r[3].ivl=Math.max(r[3].ivl,r[2].ivl+1);
 r.forEach(s=>{if(s.st==='review')s.due=dayStart(s.ivl)});return r}
const fmtIvl=s=>{if(!s.ivl){const m=Math.max(1,Math.round((s.due-s.last)/MIN));return m+' min'}const f=x=>x.toFixed(1).replace('.0','');return s.ivl<30?s.ivl+' d':s.ivl<365?f(s.ivl/30)+' mo':f(s.ivl/365)+' y'};

// ---------- history and own values ----------
// Every card keeps its reviews: h = [minutes since 1970 * 10 + grade, ...], 0 = an extra puzzle that was solved (changes nothing), grade + 5 = an extra puzzle that got a grade. b = [S, D, last] when the history begins, for cards that are older than it
// v = which values S and D were worked out with. After a change they are worked out again from the history at the next review, the dates stay
const HMAX=40,OPT_MIN=1000,enc=(t,g)=>Math.floor(t/MIN)*10+g;
function useW(){const w=M.set.w;W=Array.isArray(w)&&w.length===19&&w.every(Number.isFinite)?w:W0}
// S and D after the reviews in the history
function replay(c,w){useP(w);if(c.b){Z.S=c.b[0];Z.D=c.b[1];Z.t=c.b[2]}else Z.S=0;for(const x of c.h){const g=x%10,t=Math.floor(x/10)*MIN;if(g)step(w,g>5?g-5:g,t)}return{S:Z.S,D:Z.D}}
function logged(s,old,g,now){let h=old&&old.h?[...old.h]:[],b=old?old.b||(old.h?null:[old.S,old.D,old.last||now]):null;h.push(enc(now,g));
 while(h.length>HMAX){const r=replay({b,h:[h[0]]},W);b=[r.S,r.D,Math.floor(h[0]/10)*MIN];h.shift()}s.h=h;if(b)s.b=b;else delete s.b;if(M.set.wv)s.v=M.set.wv;else delete s.v;return s}
// the reviews to learn from: the first one of a day for each puzzle, not the very first time and no extras
function histories(){const out=[];let n=0;for(const s of live())for(const id in C[s.id]){const c=C[s.id][id];if(!c.h)continue;let day=c.b?dstr0(c.b[2]):'';const e=[];let k=0;
   for(const x of c.h){const g=x%10,t=Math.floor(x/10)*MIN;if(!g)continue;const G=g>5?g-5:g,d=dstr0(t),use=g<=5&&!!day&&d!==day;if(use)k++;day=d;e.push([t,G,use])}
   n+=k;if(k)out.push({b:c.b,e})}return{l:out,n}}
const dstr0=t=>{const d=new Date(t);return d.getFullYear()*400+d.getMonth()*32+d.getDate()};
// how far off the forecasts are (log loss), only for reviews from lo up to hi
function misfit(L,w,lo,hi,each){useP(w);let sum=0,n=0;for(const c of L){if(c.b){Z.S=c.b[0];Z.D=c.b[1];Z.t=c.b[2]}else Z.S=0;
  for(const[t,G,use]of c.e){if(t>=hi)break;if(use&&t>=lo){const R=Math.min(.9999,Math.max(.0001,Math.pow(1+FACTOR*Math.max(0,t-Z.t)/DAY/Z.S,DECAY))),x=-Math.log(G>1?R:1-R);sum+=x;n++;if(each)each.push(x)}step(w,G,t)}}return n?sum/n:0}
const LO=[.01,.01,.01,.01,1,.01,.01,0,0,0,.01,.1,.01,.01,.01,0,1,0,0],HI=[100,100,100,100,10,4,4,.75,4.5,.8,3.5,5,.25,.9,4,1,6,2,2],SD=[6.4,9.7,17.6,27.9,.57,.28,.6,.12,.39,.18,.33,.3,.09,.16,.57,.25,1.03,.31,.32]; // limits of FSRS-5, and how much people usually differ
async function fit(L,hi,n,tick){const w=[...W0],m=w.map(()=>0),v=w.map(()=>0),N=Math.round(Math.min(150,Math.max(60,450000/n))),h=SD.map(s=>s*.002);let best=Infinity,bw=[...w],t0=Date.now();
 const cost=x=>{let p=0;for(let i=0;i<19;i++){const d=(x[i]-W0[i])/SD[i];p+=d*d/2}return misfit(L,x,0,hi)+p/n};
 for(let k=1;k<=N;k++){const c0=cost(w);if(c0<best){best=c0;bw=[...w]}const lr=.06*(1+Math.cos(Math.PI*k/N))/2+.002,g=[];
  for(let i=0;i<19;i++){const x=w[i],d=x+h[i]>HI[i]?-h[i]:h[i];w[i]=x+d;g[i]=(cost(w)-c0)/d*SD[i];w[i]=x;if(Date.now()-t0>24){await new Promise(r=>setTimeout(r));t0=Date.now()}}
  for(let i=0;i<19;i++){m[i]=.9*m[i]+.1*g[i];v[i]=.99*v[i]+.01*g[i]*g[i];w[i]=Math.min(HI[i],Math.max(LO[i],w[i]-lr*SD[i]*m[i]/(1-.9**k)/(Math.sqrt(v[i]/(1-.99**k))+1e-8)))}
  for(let i=1;i<4;i++)w[i]=Math.max(w[i],w[i-1]);if(tick)tick(k/N)}
 if(cost(w)<best)bw=[...w];return bw.map(x=>+x.toFixed(5))}
// Own values have to forecast later reviews better than the standard ones do: learn from the first part, compare on the part after it, three times
async function optimize(tick){const{l,n}=histories();if(n<OPT_MIN)return{n};const T=[];for(const c of l)for(const[t,,u]of c.e)if(u)T.push(t);T.sort((a,b)=>a-b);const a=[],b=[],q=[.4,.6,.8].map(x=>T[Math.floor(x*n)]);q.push(Infinity);
 for(let i=0;i<3;i++){const k=T.findIndex(t=>t>=q[i])||1,w=await fit(l,q[i],k,x=>tick((i+x)/4));misfit(l,w,q[i],q[i+1],a);misfit(l,W0,q[i],q[i+1],b)}
 const d=b.map((x,i)=>x-a[i]),mean=d.reduce((s,x)=>s+x,0)/d.length,se=Math.sqrt(d.reduce((s,x)=>s+(x-mean)**2,0)/d.length/d.length),std=b.reduce((s,x)=>s+x,0)/b.length;
 return{n,ok:mean>se,gain:mean/std,w:await fit(l,Infinity,n,x=>tick((3+x)/4))}}

// ---------- queue ----------
let RN=null; // the stone that is played now: {q, l: its puzzles, i: at which one, bad: how many with a mistake}
let only=null; // the switch in Train puzzles. 'rev': only puzzles whose day has come, 'xrev': known ones as extras, 'new': only new ones, 'more': new ones past the number for today
let allR=false; // All replies: after each puzzle the other side's other answers (the What if ones) are played too, and a miss there counts like a miss in the puzzle
let tMode=null; // side of the switch while a theme is chosen: 'rev', 'new' or null (both)
let scope=null,mixed=false,free=false; // {sid, c?} while training one file or chapter, {mo} for themes. mixed: new puzzles in random order. free: goes on with extra puzzles when today's list is done
const inScope=p=>!scope||(scope.sid?(scope.c===undefined||p.c===scope.c)&&(!scope.mo||motOf(p).includes(scope.mo)):[...motOf(p)].some(c=>scope.mo.includes(c)));
const scopeSets=()=>scope&&scope.sid?[SETS[scope.sid]]:live();
const card=p=>p.guest?undefined:C[p.sid][p.id];
const newLeft=()=>Math.max(0,(+M.set.newPer||0)-(M.nd.d===dstr()?M.nd.n:0));
function* pool(){for(const s of scopeSets()){if(!s||!PZ[s.id])continue;for(const p of PZ[s.id])if(inScope(p))yield p}}
function counts(){const now=Date.now(),eod=dayStart(1);let due=0,later=0,nw=0,next=0;
 for(const p of pool()){const c=card(p);if(!c){if(scope&&scope.sid||SETS[p.sid].on!==false)nw++;continue}if(c.due<=now)due++;else{if(!c.ivl&&c.due<eod)later++;if(!next||c.due<next)next=c.due}}
 return{due,later,nw:scope?nw:Math.min(newLeft(),nw),next}}
function pickNew(){let best=null,bx=2;const mix=M.set.order==='mix'||mixed;for(const s of scopeSets()){if(!s||!PZ[s.id]||!(scope&&scope.sid)&&s.on===false)continue;const a=PZ[s.id];
  for(let i=0;i<a.length;i++){const p=a[i];if(card(p)||!inScope(p))continue;const x=mix?(Math.imul(i+1,2654435761)>>>0)/4294967296:(i+.5)/a.length;if(x<bx){bx=x;best=p}if(!mix)break}}return best}
// a puzzle that waits for its next step (1 or 10 min) is never shown before its time: that would let it jump to days
function nextPuzzle(avoid){const now=Date.now();let best=null;
 for(const p of pool()){const c=card(p);if(!c)continue;if(c.due<=now&&p!==avoid&&(!best||c.due<card(best).due))best=p}
 if(only)return only==='rev'?best:only==='xrev'?best||pickFree(avoid):only==='more'||newLeft()>0?pickNew():null;
 return best||((scope||newLeft()>0)&&pickNew())||(free&&pickFree(avoid))||null}
// said when a list is empty; ask before the page changes, because that forgets the scope
const emptyTxt=a=>{const n=counts().next;return n?a+' Next review '+whenTxt(n)+'.':a};
// extra puzzles: any puzzle at random. First the ones not seen today, then the ones done today, never the ones that wait for their next step
const played=new Set();
function pickFree(avoid){const a=[[],[],[]],t0=dayStart(0);for(const p of pool()){const c=card(p);if(!c&&(only==='xrev'||!scope&&SETS[p.sid].on===false)||c&&!c.ivl&&c.due>Date.now())continue;a[p===avoid?2:played.has(p)||c&&c.last>=t0?1:0].push(p)}const x=a.find(x=>x.length);return x?x[Math.random()*x.length|0]:null}

// ---------- sounds ----------
// an iPhone can stop the sound system (another app, a call, the lock screen) and it does not always start again when asked.
// So every tap looks if it is alive: after an interruption, or when its clock has stood still for a second, a new one is made
let AC=null,acOld=false,acC=0,acT=0;
const wake=()=>{try{const now=performance.now();
 if(AC){if(AC.currentTime!==acC){acC=AC.currentTime;acT=now}if(acOld||AC.state==='closed'||now-acT>1000){const a=AC;AC=mBuf=null;a.onstatechange=null;if(a.state!=='closed')a.close().catch(()=>{})}}
 if(!AC){const a=AC=new (window.AudioContext||window.webkitAudioContext)();acOld=false;acC=a.currentTime;acT=now;a.onstatechange=()=>{if(a.state==='interrupted')acOld=true}}
 if(AC.state!=='running')AC.resume().catch(()=>{})}catch(e){}};
document.addEventListener('pointerup',wake,true);
function sfx(kind){if(!M.set.sound||!AC)return;const t0=AC.currentTime+.01,out=AC.createGain();out.gain.value=.5;out.connect(AC.destination);
 const tone=(f,t,d,v,type='sine')=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)};
 const pling=(f,t,v,d)=>{tone(f,t,d,v);tone(f*1.0035,t,d*.9,v*.55);tone(f*2,t,d*.45,v*.22);tone(f*2.76,t,d*.22,v*.07)};
 if(kind==='ok')pling(1760,t0,.2,1.8);else if(kind==='win'){[1318.5,1661.2,1975.5].forEach((f,k)=>pling(f,t0+k*.08,.15,1.6));pling(2637,t0+.26,.16,2.6)}else if(kind==='pt')tone(1174.7,t0,.22,.12);else if(kind==='mate'){tone(150,t0+.6,.28,.6);tone(74,t0+.6,.4,.7);tone(220,t0+.72,.12,.18,'triangle')}else{tone(311,t0,.32,.22,'triangle');tone(233,t0+.13,.34,.22,'triangle')}}
// ---------- the sounds of the road and the lessons. Bells and wood, made here, with a little room around them. FXB: everything goes through it
let FXB=null,fxNo=null;
function fxBus(){if(FXB&&FXB.context===AC)return FXB;const b=FXB=AC.createGain(),c=AC.createConvolver(),w=AC.createGain(),sr=AC.sampleRate,n=Math.floor(sr*.9),h=AC.createBuffer(2,n,sr);
 for(let k=0;k<2;k++){const x=h.getChannelData(k);let l=0;for(let i=0;i<n;i++){l+=.35*((Math.random()*2-1)-l);x[i]=l*Math.pow(1-i/n,3.2)}}
 fxNo=AC.createBuffer(1,sr,sr);const x=fxNo.getChannelData(0);for(let i=0;i<sr;i++)x[i]=Math.random()*2-1;
 b.gain.value=.62;w.gain.value=.3;c.buffer=h;b.connect(AC.destination);b.connect(c);c.connect(w);w.connect(AC.destination);return b}
const FXS={
 tone(o,t,f,v,d,at=.004,type='sine'){const s=AC.createOscillator(),g=AC.createGain();s.type=type;s.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+at+d);s.connect(g);g.connect(o);s.start(t);s.stop(t+at+d+.03)},
 air(o,t,f0,f1,q,v,d,at){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=fxNo;s.loop=true;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(o);s.start(t,Math.random()*.5);s.stop(t+d+.03)},
 bell(o,t,f,v,d=.9){this.tone(o,t,f,v,d);this.tone(o,t,f*2.001,v*.3,d*.55);this.tone(o,t,f*3.93,v*.13,d*.2);this.tone(o,t,f*.5,v*.16,d*.7)},
 wood(o,t,f,v){this.tone(o,t,f,v,.11,.0015);this.tone(o,t,f*2.42,v*.42,.05,.0015);this.tone(o,t,f*4.6,v*.16,.025,.001);this.tone(o,t,f*.5,v*.5,.13,.002);this.air(o,t,1900,700,.9,v*.5,.03,.001)}};
// plays what `make` puts on a channel of its own. The answer stops it
function fxPlay(make,wait=0){if(!M.set.sound||!AC)return null;const o=AC.createGain(),t=AC.currentTime+.015+Math.max(0,wait);o.connect(fxBus());make(FXS,o,t);return()=>{try{o.gain.setTargetAtTime(0,AC.currentTime,.03)}catch(e){}}}
const FXK={
 gold:(X,o,t)=>[1046.5,1318.5,1568,2093].forEach((f,i)=>X.bell(o,t+i*.075,f,i>2?.2:.15,i>2?1.1:.7)),
 green:(X,o,t)=>[784,1046.5].forEach((f,i)=>X.bell(o,t+i*.1,f,.17,.7)),
 // the king: tips over, lands, and once more
 king:(X,o,t)=>{X.air(o,t+.1,300,900,1.2,.12,.5,.4);X.wood(o,t+.62,175,.42);X.tone(o,t+.62,70,.3,.26,.003);X.wood(o,t+.865,205,.28);X.wood(o,t+1.1,220,.1)},
 gate:(X,o,t)=>{[[523.25,0],[659.25,.09],[784,.18],[1046.5,.27],[1318.5,.27]].forEach(([f,d],i)=>X.bell(o,t+d,f,i>2?.17:.15,1.5));X.tone(o,t+.27,261.6,.13,1.4,.05)},
 map:(X,o,t)=>{X.air(o,t,500,1700,.8,.07,.3,.1);X.bell(o,t+.09,784,.05,.4)},
 right:(X,o,t)=>[880,1318.5].forEach((f,i)=>X.bell(o,t+i*.08,f,.24,.6)),
 done:(X,o,t)=>{[784,988,1174.7,1568].forEach((f,i)=>X.bell(o,t+i*.1,f,.22,i>2?1.6:.8));X.tone(o,t+.3,392,.12,1.4,.04)}};
const fx1=k=>fxPlay(FXK[k]);
// the start: the stone lands, a swish and a soft knock for the king, and a swish when the logo flies down. ms = where the picture is now,
// only later sounds are set. cut = how much of the picture a tap has skipped before the flight.
// auto: nobody has touched the screen yet. Browsers that do not allow sound then stay silent
function startSfx(ms,auto,cut=0){if(auto&&!AC){if(!M.set.sound)return null;wake();if(!AC||AC.state!=='running')return null}
 return fxPlay((X,o,t)=>{o.gain.value=.5;const at=(w,f)=>{const d=(w-ms-(w>1300?cut:0))/1080;if(d>=0)f(t+d)};
  at(210,t=>{X.wood(o,t,147,.3);X.tone(o,t,62,.24,.3,.003)});
  at(750,t=>X.air(o,t,420,2400,1.5,.3,.22,.14));at(1350,t=>X.air(o,t,1500,520,.9,.2,.5,.22));
  at(930,t=>{X.wood(o,t,165,.2);X.tone(o,t,73.4,.2,.3,.004)})})}
// all sounds of one walk are set at once, on the same clock as the picture
function roadSfx({at,T0,big,gold,J,gate}){return fxPlay((X,o,t)=>{if(big)FXK.king(X,o,t);FXK[gold?'gold':'green'](X,o,t+T0+.04);
 J.forEach((j,i)=>{X.air(o,t+j.t,500,1300+j.H*6,1.1,.09+.0006*j.H,.2,.05);X.wood(o,t+j.t+j.D,(j.last?300:262)*Math.pow(2,Math.min(i,6)*2/12),j.last?.42:.3)});if(gate)FXK.gate(X,o,t+gate.t+gate.D*.45)},at)}
const MODES=[[166,.385,.0058],[317,.199,.0072],[468,.886,.0066],[602,.5,.005],[705,.469,.0047],[925,1,.0056],[1065,.453,.0052],[1313,.478,.0055],[1577,.05,.0166],[1846,.146,.0049],[1959,.074,.0064],[2444,.117,.003]];let mBuf=null;
function moveSfx(){if(!M.set.sound||!AC)return;if(!mBuf){const sr=AC.sampleRate,n=Math.floor(sr*.16);mBuf=AC.createBuffer(1,n,sr);const x=mBuf.getChannelData(0);MODES.forEach(([f,a,tau],j)=>{for(let i=0;i<n;i++){const t=i/sr;x[i]+=a*Math.sin(6.2832*f*t+j*1.7)*Math.exp(-t/tau)*Math.min(1,t/.0008)}});let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));for(let i=0;i<n;i++)x[i]*=.85/pk}
 const s=AC.createBufferSource(),g=AC.createGain();s.buffer=mBuf;g.gain.value=.3;s.connect(g);g.connect(AC.destination);s.start()}

// ---------- views ----------
let view='home',P=null,token=0,openSet=null,tT=null;
const board=Board($('board'),Chess);
const toast=(t,undo)=>{const e=$('toast');e.textContent=t;e.classList.toggle('un',!!undo);e.style.bottom=view==='acc'?$('acF').offsetHeight+12+'px':'';if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{clearTimeout(tT);e.hidden=true;undo()};e.append(b)}e.classList.remove('bye');e.hidden=false;clearTimeout(tT);tT=setTimeout(()=>{e.classList.add('bye');tT=setTimeout(()=>e.hidden=true,220)},undo?10000:2700)};
const VIEWS={home:'vHome',open:'vOpen',acc:'vAcc',tac:'vTac',prog:'vProg',set:'vSet',play:'vPlay',train:'vTrain',storm:'vStorm',run:'vRun',end:'vEnd',knight:'vKnight',clock:'vClock',ckend:'vCkEnd',find:'vFind',les:'vLes',less:'vLess',fend:'vFEnd',ends:'vEnds',games:'vGames',gend:'vGEnd'},TABS=['home','tac','prog'];
// how many pages deep a page lies; the map keeps the tab bar
const DEEP={set:1,train:1,storm:1,knight:1,clock:1,ends:1,find:3,les:3,less:1,fend:4,ckend:4,open:2,acc:2,games:2,gend:4,play:3,run:4,end:4},depth=v=>DEEP[v]||0,hasBar=v=>TABS.includes(v)||v==='open';
// stay: the page that is left goes on being shown, because it slides away. It must never be hidden in between, or its own animations start again
function reveal(v,stay){if(stay&&v!==view)$(VIEWS[view]).classList.add('gl');view=v;for(const k in VIEWS)$(VIEWS[k]).hidden=k!==v;$('tabs').hidden=!hasBar(v)}
function show(v){if(view!==v)gAt=null;token++;const a=view;if(gl)gl.end();if(oBusy)oBusy.stop();if(v!=='run')stopRun();if(v!=='knight')stopKnight();if(v!=='acc')acStop();const slide=a!==v&&!calm();reveal(v,slide);const tab=v==='open'?'tac':v;
 for(const b of $('tabs').children){const on=b.dataset.v===tab;b.classList.toggle('pop',on&&a!==v&&TABS.includes(a)&&TABS.includes(v));b.setAttribute('aria-current',on?'page':'false')}
 if(v!=='find')EG=null;if(v==='ends'){Nova.stop();renderEnds();$('vEnds').querySelector('.scroll').scrollTop=0}if(v!=='les')LE=null;if(v==='less')renderLess();if(v!=='play'){closeAna();if(v!=='find')Nova.stop();if(!looking)Seek.stop();stopClock();P=null;scope=null;RN=null;if(v!=='gend')GR=null;mixed=free=allR=false;only=null;Engine.clear()}if(v==='tac'&&TABS.includes(a)&&a!=='tac')$('tScroll').scrollTop=0;if(v==='set'&&a==='tac')$('vSet').querySelector('.scroll').scrollTop=0;
 if(slide&&v==='open'&&oAnim)oLate=430;refresh();if(view!==v)return;if(v==='open'&&a!=='open'&&!oBusy)place(a==='play');
 if(slide){if(a==='run'||v==='run'||v==='end'||a==='fend'||v==='fend'||v==='ckend'||v==='gend'||a==='gend')soft(v);else if(TABS.includes(a)&&TABS.includes(v)||[a,v].sort().join()==='home,open')glide(a,v);else if(depth(a)!==depth(v))push(a,v);else soft(v);if(!gl||gl.soft)$(VIEWS[a]).classList.remove('gl')}if(v!=='play'){if(v!=='gend')while(late.length)putMine(...late.pop()),saveMG();look()}}
const refresh=()=>{if(view==='home')renderHome();else if(view==='open'){if(oAnim){const a=oAnim;oAnim=null;celebrate(a)}else renderOpen()}else if(view==='tac')renderTac();else if(view==='prog')renderProg();else if(view==='set')renderSet();else if(view==='games')renderGames()};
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
const dayDone=v=>[v.n?pl(v.n,'puzzle')+', '+Math.round(100*v.ok/v.n)+' % right':'',v.l?pl(v.l,'opening line'):''].filter(Boolean).join(', ')||'No training';
let gAt=null;
function renderProg(){const ls=live();let ok=0,n=0,l=0,lr=0,all=0,w0=0,w1=0;const wk=[0,0,0,0,0,0,0];for(let i=0;i<30;i++){const d=M.days[dstr(-i)];if(d){ok+=d.ok;n+=d.n;if(i<7)w0+=d.n+(d.l||0);else if(i<14)w1+=d.n+(d.l||0)}}
 for(const s of ls)for(const p of PZ[s.id]){all++;const c=card(p);if(!c)continue;if(c.st==='review')l++;else lr++;for(let i=0;i<7;i++)if(c.due<dayStart(i+1)){wk[i]++;break}}
 const st=streak();wantH('gFloor',1,()=>MAPS.tiles(402,350,114));
 $('hStats').innerHTML=[[st,st===1?'day in a row':'days in a row'],[n?Math.round(100*ok/n)+' %':'–','right first try'],[l,l===1?'puzzle learned':'puzzles learned']].map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('');
 const dow=(new Date().getDay()+6)%7;
 {wantH('gArt',1,()=>'<svg viewBox="0 0 402 230">'+MAPS.climb()+'</svg>');
  const WK=15,cell=[];let mon='',pm=-1;for(let c=0;c<WK;c++){const first=-(WK-1-c)*7-dow,d=new Date();d.setDate(d.getDate()+first);const m=d.getMonth();mon+='<span>'+(m!==pm&&(c<WK-1)?d.toLocaleDateString('en',{month:'short'}):'')+'</span>';pm=m;
   for(let r=0;r<7;r++){const o=first+r,v=o<=0&&M.days[dstr(o)]||{n:0,ok:0},x=v.n+(v.l||0);cell.push(o>0?'<i class="f"></i>':'<button class="q'+(x?x<5?1:x<12?2:x<25?3:4:0)+'" data-o="'+o+'" aria-label="'+dayTxt(o)+', '+dayDone(v)+'"></button>')}}
  $('gMon').innerHTML=mon;$('gHeat').innerHTML=cell.join('');$('gDay').innerHTML='<b>Last 7 days: '+w0+'</b><span>'+(w1?'Week before: '+w1:'')+'</span>';if(gAt)$('gHeat').onclick({target:$('gHeat').querySelector('[data-o="'+gAt+'"]')})}
 renderPer();
 // the books, in their own colours
 $('gBk').innerHTML=ls.map(s=>{const a=PZ[s.id],L=MAPS.LANDS[landFor(s.id)].lit.base;let g=0,h=0;for(const p of a){const c=card(p);if(c)c.st==='review'?g++:h++}return'<button class="gbk" data-s="'+s.id+'" style="--c:'+L+'"><span class="gbs">'+MAPS.bookStone(landFor(s.id))+'</span><span class="gbn">'+esc(nameOf(s))+'</span><b>'+(g+h)+'<small> / '+a.length+'</small></b><span class="gbb"><i style="width:'+100*g/a.length+'%"></i><i class="h" style="width:'+100*h/a.length+'%"></i></span></button>'}).join('')||'<p class="muted">No books on this device yet.</p>';
 // themes, weakest first
 const th=themeStats();$('gThemes').innerHTML=(allTh?th:th.slice(0,6)).map(x=>{const q=Math.round(100*(x.n-x.ok)/x.n);return'<button class="g gwt" data-m="'+x.k+'"><span class="ti">'+sign(x.k)+'</span><span class="tn">'+moName(x.k)+'<small>Missed '+(x.n-x.ok)+' of '+x.n+'</small></span><i style="width:'+q+'%"></i></button>'}).join('')||'<p class="muted">Solve at least three puzzles with the same theme and it shows up here, weakest first.</p>';$('bThAll').hidden=th.length<7;$('bThAll').firstChild.data=allTh?'Weakest six':'All '+th.length+' themes';
 $('gBk').onclick=e=>{const b=e.target.closest('[data-s]');if(b){openSet=b.dataset.s;show('set')}};$('gGames').onclick=e=>{const b=e.target.closest('[data-v]');if(b)$(b.dataset.v==='storm'?'bStorm':'bKnight').click()};
 $('gWeek').innerHTML=wk.map((x,i)=>'<div'+(i?'':' class="on"')+'><b>'+x+'</b><i></i><span>'+(i?dayTxt(i,{weekday:'short'}):'Today')+'</span></div>').join('');
 const rs=M.runs.slice(-12),mr=Math.max(1,...rs.map(r=>r.s)),b3=Math.max(0,...Object.entries(M.best).filter(([k])=>!/^(knight$|kn60$|t\|)/.test(k)).map(e=>e[1])),ic=id=>$(id).querySelector('svg').outerHTML;
 $('gGames').innerHTML='<button class="g grc" data-v="storm">'+ic('bStorm')+'<span>Puzzle storm</span><b>'+(b3||'–')+'</b><span class="grr">'+(rs.length>1?rs.map(r=>'<i'+(r.s===mr?' class="on"':'')+' style="height:'+Math.round(3+27*r.s/mr)+'px"></i>').join(''):'')+'</span></button><button class="g grc" data-v="knight">'+ic('bKnight')+'<span>Knight dash</span><b>'+(kBest()||'–')+'</b><span class="grr t">pawns in a minute</span></button>'}
// how many mistakes of your own there are in a game, oldest games on the left, in the three phases of a game
const PHN=['Opening','Middlegame','Endgame'],phase=(g,p)=>{const i=plyOf(p);return i>=g.h[1]?2:i>=g.h[0]?1:0};
// where the middlegame and the endgame begin, by the rules of Lichess. Worked out once for each game
async function halves(l){let t=performance.now(),n=0;for(const x of l){if(x.h)continue;const c=new Chess(),F=[c.fen()];for(const s of x.m.split(' ')){try{if(!c.move(s))break}catch(e){break}F.push(c.fen())}const e=GAMES.ending(F),m0=GAMES.middle(F),m=m0<0?1/0:m0;x.h=[Math.min(m,e),e].map(v=>v===1/0||v<0?9999:v);n++;if(performance.now()-t>12){await wait(0);t=performance.now()}}if(n)saveMG()}
async function renderPer(){const g=MG.filter(g=>g.t).sort((a,b)=>a.t-b.t),n=g.length,own=ownOf(),on=!!PZ.mine;$('gPerT').hidden=$('gPer').hidden=!on;if(!on)return;
 if(n<10){$('gPer').innerHTML='<p class="muted">When ten of your games are checked, you see here if you make fewer mistakes.</p>';return}
 if(g.some(x=>!x.h)){$('gPer').innerHTML='<p class="muted">Counting your mistakes…</p>';await halves(g);if(view!=='prog')return}const sum=l=>{const o=[0,0,0];for(const x of l)for(const p of own[x.i]||[])o[phase(x,p)]++;return o.map(x=>x/l.length)},all=o=>o[0]+o[1]+o[2],t1=x=>x.toFixed(1),k=Math.min(6,Math.floor(n/5)),h=Math.min(20,Math.floor(n/2)),a=sum(g.slice(-h)),b=sum(g.slice(-2*h,-h));
 const B=Array.from({length:k},(_,i)=>g.slice(Math.round(i*n/k),Math.round((i+1)*n/k))).map(l=>({l,o:sum(l)}));const mx=Math.max(.1,...B.map(x=>all(x.o))),day=t=>new Date(t*1000).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
 $('gPer').innerHTML='<div class="ph"><div><b>'+t1(all(a))+'</b><span>latest '+h+' games</span></div><div><b>'+t1(all(b))+'</b><span>'+h+' games before</span></div></div><div class="pb" style="--n:'+k+'">'+B.map(x=>'<div role="img" aria-label="'+day(x.l[0].t)+', '+t1(all(x.o))+' mistakes a game"><small>'+t1(all(x.o))+'</small>'+[2,1,0].map(j=>'<i class="p'+j+'" style="height:'+(108*x.o[j]/mx).toFixed(1)+'px"></i>').join('')+'<span>'+day(x.l[0].t)+'</span></div>').join('')+'</div><div class="key3 gkr">'+PHN.map((t,j)=>'<span><i class="p'+j+'"></i>'+t+'<b>'+t1(a[j])+'</b></span>').join('')+'</div>'}
$('gHeat').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;gAt=b.dataset.o;const o=+b.dataset.o,v=M.days[dstr(o)]||{n:0,ok:0};$('gHeat').querySelectorAll('.at').forEach(x=>x.classList.remove('at'));b.classList.add('at');$('gDay').innerHTML='<b>'+(o?dayTxt(o,{weekday:'short',day:'numeric',month:'short'}):'Today')+'</b><span>'+dayDone(v)+'</span>'};
$('bThAll').onclick=()=>{allTh=!allTh;renderProg()};
$('gThemes').onclick=e=>{const b=e.target.closest('[data-m]');if(b){mixed=true;go({mo:b.dataset.m},'prog')}};
$('hSets').onclick=e=>{const b=e.target.closest('[data-s]');if(b){openSet=b.dataset.s;show('set')}else if(e.target.closest('[data-g]'))openAcc('tac');else if(e.target.closest('[data-a]'))openAdd()};
let fontsIn=0;if(document.fonts)document.fonts.load('27px News').then(()=>{fontsIn=1;if(view==='tac')refresh()}).catch(()=>{});
const nameOf=s=>s.id==='ratsma'&&/^Beginner.s Guide to Chess Tactics$/.test(s.name)?'Beginner’s Guide':s.name;
const solved=a=>a.filter(card).length; // tried at least once
// the bookmark: which book Home goes on with
function markBtn(s){const on=s===curBook();$('bMark').setAttribute('aria-pressed',on);$('bMark').style.setProperty('--mk',MAPS.LANDS[landFor(s.id)].lit.base)}
$('bMark').onclick=()=>{const s=SETS[openSet];if(!s||s===curBook()&&MP.cur===s.id)return toast('Home already goes on with this book');if(!openBook(s))return toast('This book is finished');setCur(s.id);markBtn(s);toast('Home now goes on with this book')};
function renderSet(){const s=SETS[openSet];if(!s||!PZ[openSet])return show('tac');const a=PZ[openSet],n=solved(a),land=landFor(s.id),own=s.id==='mine';$('sName').textContent=nameOf(s);$('sSum').textContent=own?pl(a.length,'puzzle')+' from your own games, '+n+' solved':pl(a.length,'puzzle')+', '+n+' solved, '+(a.length-n)+' not started';$('sOn').checked=s.on!==false;markBtn(s);
 $('sMap').style.setProperty('--lt',MAPS.LANDS[land].tint);wantH('sPic',land,()=>MAPS.cardPic(land));$('sGames').hidden=$('sWalk').hidden=!own;{const e=$('sLess');e.hidden=!anyLes(s.id);if(!e.hidden)e.innerHTML=lesRow(s.id)}if(own)$('sWalk').innerHTML=walkRow();if(own)$('sGames').innerHTML=gamesRow();renderMiss(own);renderLR(a.length>n);
 $('sCh').innerHTML=s.ch.map((c,i)=>{const x=a.filter(p=>p.c===i);if(!x.length)return'';const l=solved(x);return '<button class="row" data-c="'+i+'"><span>'+esc(chName(s,i))+'</span><span>'+l+' of '+x.length+'</span><span class="bar"><i style="width:'+100*l/x.length+'%"></i></span></button>'}).join('')}
$('bSetBack').onclick=()=>show('tac');$('sMap').onclick=()=>{fx1('map');openMap(openSet,'set')};$('sGames').onclick=()=>openAcc('set');$('sWalk').onclick=()=>openGames();
$('sOn').onchange=e=>{const s=SETS[openSet];s.on=e.target.checked;s.upd=Date.now();touch('set~'+s.id)};
let backTo='home';const go=(sc,b)=>{scope=sc;backTo=b;wasExtra=null;Engine.start();let p=nextPuzzle();if(!p&&sc&&sc.sid){free=true;p=nextPuzzle()}if(!p){const t=emptyTxt('Nothing left right now.');scope=null;mixed=free=allR=false;only=null;toast(t);return}enter(p)};
// from any page to the board
function enter(p){const a=view;if(gl)gl.end();if(oBusy)oBusy.stop();reveal('play',!calm());startPuzzle(p);if(a!=='play'&&!calm())push(a,'play')}
$('sCh').onclick=e=>{const b=e.target.closest('[data-c]');if(b)openMap(openSet,'set',+b.dataset.c)};
// every book: Learn = only new puzzles, Review = only known ones (extra ones when none is waiting). White = reviews are waiting
function renderLR(nw){const s0=scope,o0=only,b=$('bRev');scope={sid:openSet};const k=counts();only='xrev';const any=nextPuzzle();scope=s0;only=o0;
 b._o=k.due?'rev':'xrev';b.disabled=!any;b.classList.toggle('primary',!!k.due);$('bLearn').disabled=!nw}
$('bLearn').onclick=()=>{only='more';go({sid:openSet},'set')};$('bRev').onclick=()=>{only=$('bRev')._o;free=only==='xrev';go({sid:openSet},'set')};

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
function renderTrain(){const t=M.set.train;markThemes($('tMot'),t.mo||' ');scope={mo:t.mo};const k=t.mo?counts():{due:0,nw:0};only=themeOnly(k);free=true;const n=t.mo&&nextPuzzle();free=false;only=scope=null;
 const a=Object.keys(ownMot).length?t.mo?moText(t.mo):'Choose one or more':'Your books have no theme names',b=t.mo?tMode==='rev'?k.due?k.due+' to review':n?'Nothing to review, extra puzzles':k.next?'Next review '+whenTxt(k.next):'Nothing to review yet':tMode==='new'?n?k.nw+' new':'You have started them all':k.due+k.nw?(k.due?k.due+' to review, ':'')+k.nw+' new':n?'Extra puzzles':k.next?'Next review '+whenTxt(k.next):'Nothing left right now':'';
 $('tSum').innerHTML='<span>'+esc(a)+'</span><span>'+esc(b)+'</span>';$('bTrGo').disabled=!n}
const themeOnly=k=>tMode==='rev'?k.due?'rev':'xrev':tMode==='new'?'more':null;
let thFrom='tac';const openThemes=(from,mode)=>{thFrom=from;tMode=mode||null;ownMot=countThemes();const t=M.set.train;M.set.train={by:'m',mo:[...t.mo].filter(c=>ownMot[c]).join('')};themeMenu($('tMot'),c=>ownMot[c]||0);show('train');renderTrain()};$('bThemes').onclick=()=>openThemes('tac');
$('tMot').onclick=e=>{if(jumpTo($('tMot'),e))return;const b=e.target.closest('.th');if(b){M.set.train={...M.set.train,mo:flip(M.set.train.mo,b.dataset.m)};saveSet();renderTrain()}};
$('bTrGo').onclick=()=>{scope={mo:M.set.train.mo};only=themeOnly(counts());mixed=true;free=!only||only==='xrev';go(scope,'train')};$('bTrX').onclick=()=>show(thFrom);
$('bQuit').onclick=()=>{if(P&&P.eg)return egFrom();if(WQ){const o=WQ;wqOff();o.c.back({anim:undefined})}if(PO){if(!PO.w)return poEnd();poEnd();return wiEnd()}if(AN)return closeAna(true);if(WI)return wiEnd();if(GR)return show('games');if(CK&&CK.log.length)return ckEnd();if(RN&&RN.done)return toMap();show(backTo);if(backTo==='train')renderTrain()};$('bFlip').onclick=()=>{board.flip();if(AN)aSet();else if(WQ)WQ.l&&whyArrows(WQ.l,WQ.at);else if(P&&P.p.j&&!P.done&&board.interactive){aDraw('');badMove()}};

// ---------- play ----------
// in the two books every other move that is just as good was worked out before (field a, and this list), so a wrong move needs no engine
const ALSO={};for(const x of 'R3-3 4 b7c7|R4-11 4 c3e1|R4-43 10 g7b2 g7h6|R4-44 0 h6h4 a6a5 e8e7 b8a7 e6e7 b8a8 e6e4 b7b6 e6f6 c7c5 g6e4|R5-37 8 a1d1 a2a4|R7-19 6 h2h3 d2e4|R10-16 2 c3e4|R12-14 0 d2d1|R13-15 0 g6g1 c8c6 g6c6 g6e6 c8g8 g6d3|R15-6 2 d4d5|R15-7 2 g2f3|R16-17 2 f8f7|R17-8 4 d5e5 d5e6 d5c6 d5d6|R17-21 12 f2f1|R18-12 0 f5f2|R20-2 0 c1g5|R20-13 0 a8b8|R23-6 2 b1b2 b3b4 a2a3 f1f3 f1f2 c2c4 f1h1 f1e1 f1c1 f1d1|R23-8 0 h1c1|R24-4 2 h7h6 d8c7 e6e5|R24-6 2 g4f5|R24-7 2 f8c5|R24-11 2 a1a4 h2h3 e2c1 b2b4|R24-12 2 b2b4|R24-14 6 a3d6|R25-3 2 a2e2 a2a4 a2b2|R25-3 4 b1a1 a2a1 a2c2 a2b2 e3f1 e3g2 e3d1 e3c2|R25-4 0 b4b5 a2a4 h3h4 b2b3 b1d1|R25-4 2 b1c1|R25-7 0 e1f3 d1d3 a1a2 g2g1|R25-7 2 f1e1 h2h4 d1d2 d1c1 a1c1 f2f3 d1c2 h2h3 a1a2 a4a5 f1g1 d1b1 g2h1 g2g1|R25-9 2 c8b7 g7g5|R25-13 2 g2e3|R25-14 0 g1f1 e2e1 g2g3 g1h2 e2e3 c2c3|R25-15 0 f3d2 g2g3 f1e2 e1c1 e1b1 f3g1|R25-15 4 f1e1 f3h2 c2c4|R25-15 6 d2b1 d2f3 c2c3|R25-18 4 c2c4|R25-19 0 f8c8 a8c8|R25-21 0 h7h5 e6c8 d8g8|R25-21 2 d8f8|R25-21 4 g7g6 d8d7 e7f8|R25-21 6 g7g6 a8b8 d8d7 d8f8 f7f6 h7h5 d8b8 e7f8 d8h8 d8e8 d8g8 c6b8 e7e6 e7f6 e7e8 e7d7 c6a5|R25-22 4 e4e7|R25-24 4 a1d1|R26-6 0 g3g4|R27-3 6 h4h5|R27-13 2 c3a4|R28-7 0 g2d5|R28-10 8 d5c3|R28-12 0 e2c3|R28-13 0 b2b3|R28-14 2 d3d5 d3d4|R28-19 8 e3f5 e3f1|R28-21 6 g7h6|R28-24 0 d1g4|R28-28 12 g7c7 g7e7|R28-30 0 g3h4 a4a5|R28-33 2 e4d5|S12 4 c6b7 c6a8|S13 0 f4f5|S16 0 c6a5|S29 6 a7a6|S29 8 h7g8|S32 0 d1a4|S33 0 f3e1 g1h1 g1f2 c1e1 c1a3 c1b2 c1e3 b5f1 b5e2 b5d3|S33 4 c3c5 b5f1 b5e2|S33 6 c1a1 c1d2 c1e1 c1f1 c1b1 g2g3 f3e1 c1d1 g1f2 a4b5 g1f1|S50 4 g4g3 g4h5|S51 2 h5g6|S63 0 c4c5 d3d6|S68 0 b8c6 f8e8|S70 0 a8b8|S70 2 a8a7 a8b7 a8b8|S74 2 h5g5|S88 0 g1h1 f3e1 f3g5 b3c3|S90 4 g4g5 b4b3 b4a4 b4a3|S98 0 c7c8q|S112 0 g4f3|S118 0 f3h1|S126 2 a3h3 g4e6|S129 0 c1g1 c1c2 e2e1 c1e1 c1d1 c1a1|S129 2 e2h2 f7f8n e2a2 e2e1 e2d2 e2c2 c1d1 c1a1 c1e1|S130 4 c6d7|S134 0 g7h6 a6a5 c8c5 g8h8 g8f8 b7b6 g7h8 c8c6 c8f8 c8e8 f7f5 c8a8 c8b8 g6g5'.split('|')){const [id,i,...u]=x.split(' ');ALSO[id+' '+i]=u}
const KNOWN=['ratsma','seirawan','storm','mine'];
// the next puzzle is there at once, nothing fades or slides in (Ludde, 29 December 2026)
function startPuzzle(p,go){closeAna();whyOff();const my=++token;born=performance.now();Engine.clear();const all=p.u.split(' '),k=p.k?1:0;let n=all.length;if((n-1)%2!==k)n--; // end on my own move
 const g=new Chess(p.f),fens=[g.fen()],mv=[];for(const u of all.slice(0,Math.max(n,k+1))){mv.push(uciMove(g,u));fens.push(g.fen())}
 P={p,k,u:all.slice(0,mv.length),mv,fens,ply:0,miss:0,help:0,wrong:[],done:false,view:0,best:{},old:card(p)};
 const me=firstSide(p);P.me=me;$('pTurn').querySelector('i').className=me==='b'?'b':'';$('pTurn').querySelector('span').textContent=sideName(me)+' to play';
 const c=counts(),tot=c.due+c.nw,now=Date.now();P.extra=RN||CK||GR?!!P.old&&P.old.due>now:free&&!(P.old?P.old.due<=now:scope||newLeft()>0);$('pLeft').textContent=GR?(GR.i+1)+' / '+GR.l.length:RN?RN.l.length-RN.i+' left':only==='more'?'New puzzle':only&&!P.extra?(only==='new'?c.nw:c.due)+' left':P.extra?'Extra puzzle':(tot||1)+' left';
 if(!RN&&!CK&&!GR&&P.extra&&wasExtra===false)toast("Today's list is done. These are extra.");wasExtra=P.extra;played.add(p);$('bNext').textContent=GR?(GR.i+1===GR.l.length?'Finish':'Next mistake'):CK&&CK.i+1===CK.l.length?'See the result':'Next puzzle';
 $('pMsg').innerHTML='';aDraw('');if(p.j){askBetter();$('pMsg').firstChild.style.animation='none'}walkOn();$('pAfter').hidden=true;$('fSolve').hidden=false;$('fDone').hidden=true;$('bHint').disabled=$('bShow').disabled=false;$('pInfo').scrollTop=0;
 board.calmDown();if(p.j)board.prime();board.onMove=m=>onMove(m,my);board.set(p.f,{orient:me,interactive:!k});
 if(CK){$('vPlay').classList.add('ck');$('vPlay').classList.remove('late');$('pLeft').textContent=mmss(CK.t);$('ckBar').getAnimations().forEach(a=>a.cancel());if(!k)ckStart()}
 badMove();if(k)setTimeout(()=>{if(my===token)reply()},600);else warm()}
// a mistake of your own: the move that was played, in red
function askBetter(){const p=P.p,x=label(0,p.y.s).replace(' ','');msg('',p.guest?x+' was played':'You played '+x,'Find a better move for '+sideName(P.me)+'.')}
function badMove(){if(P&&P.p.j&&!P.done&&!AN&&!P.ply)aDraw(aArrow(P.p.y.u,'#d5483f'))}
const setAt=(i,o={})=>board.set(P.fens[i],{last:i?[P.mv[i-1].from,P.mv[i-1].to]:null,...o});
function reply(){P.ply++;if(CK&&P.k&&P.ply===1)ckStart();setAt(P.ply,{interactive:true,anim:P.mv[P.ply-1]});moveSfx();warm()}
const msg=(cls,t,b,x)=>{$('pMsg').innerHTML='<div class="msg '+cls+'"><b>'+esc(t)+'</b>'+(b?'<span>'+esc(b)+'</span>':'')+(x||'')+'</div>'};
// engine score after a move, seen from the side that moved. Mate = 100000 - moves
async function after(fen,depth,ms){const g=new Chess(fen);if(g.isCheckmate())return{v:1e5,pv:[]};if(g.isStalemate()||g.isInsufficientMaterial())return{v:0,pv:[]};const r=await Engine.eval(fen,depth,ms);if(!r)return null;return{v:r.mate!==undefined?(r.mate>0?-1e5+r.mate:1e5+r.mate):-r.cp,pv:r.pv}}
// files of your own: look for all good moves while you think
let wasExtra=null,born=0;
// a double tap on "Next puzzle" must not land on Hint or Show move, which come to the same place
const tooSoon=()=>performance.now()-born<350;
const LR=6; // 6: everything reaches depth 18. 4: the other side plays what Maia expects. 5: a line may go on to half move 15 when much more is won there
// a mistake in the endgame is one move, as in Lichess' "Learn from your mistakes": no line and no other answers, only the ones you added yourself
const isEnd=p=>isMis(p)&&(!!p.eg||GAMES.few(p.f));
// what was found with an older rule, without Maia or with a rating that was only guessed is looked for again
function mxFit(p){if(!isMis(p)||!p.j)return;if(p.lr!==LR){for(const k of['pl','pq','qd','wl','wi','mp'])delete p[k];p.lr=LR}else if(p.mp?p.mp.g&&p.y.l&&Math.abs(lvl(p)[1]-p.mp.e[1])>75:p.wi&&!Maia.bad&&!p.guest){delete p.wl;delete p.wi;delete p.mp}if(isEnd(p)){p.pl='';p.wi=[]}}
function warm(){mxFit(P.p);if(isMis(P.p)&&!P.p.j){delete P.p.pl;delete P.p.wl}if(isMis(P.p)&&!P.p.j&&!CK&&P.ply===P.k)repl(P.p);if(P.p.j){const E=Best();E.start();E.clear();if(!CK)poAhead(P.p);return}if(!KNOWN.includes(P.p.sid))P.best[P.ply]=Engine.best(P.fens[P.ply])}
const isM=v=>Math.abs(v)>9e4;
// The verdict on a move in your own games: 1 right (at most 4 points of winning chance worse than the best one), 2 close (at most 8), 0 wrong.
// It always comes from depth 18, and what was found stays on the card (jg): how many points a move costs, and what a position is worth. So the same move always gets the same answer, and nothing is calculated twice
const jgKey=(f,u)=>{let h=5381;for(const c of f.split(' ').slice(0,4).join(' '))h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)+u},jgV=n=>n<=100*GAMES.FINE?1:n<=200*GAMES.FINE?2:0,jgGet=(k,p=P.p)=>p.jg?p.jg[k]:undefined,jgOf=(f,u,p)=>{const n=jgGet(jgKey(f,u),p);return n===undefined?n:jgV(n)};
function jgSave(k,v,p=P.p){p.jg=Object.fromEntries(Object.entries({...p.jg,[k]:v}).slice(-90));if(!p.guest)touch('pz~'+p.sid+'~'+Math.floor(p.i/CH))}
function jgPut(f,u,d,p){const n=Math.max(0,Math.round(d*1e3)/10);jgSave(jgKey(f,u),n,p);return jgV(n)}
// what the position itself is worth, for the side to move: {cp} or {mate}
const jgWorth=(f,p)=>{const t=jgGet(jgKey(f,'='),p);return t?t[0]==='m'?{mate:+t.slice(1)}:{cp:+t.slice(1)}:null};
// Lichess' rule for your own mistakes: every move that keeps nearly all of your chances is right, the one from the game never is
async function goodToo(u,fen){const v=P.p.v,f0=P.fens[P.ply],me=P;if(u===P.p.y.u||!v)return 0;const o=jgOf(f0,u);if(o!==undefined)return o;
 // the position after your move is weighed against the score the game had there
 let r=null;for(let k=0;k<4&&!r&&P===me;k++){const E=Best();E.start();E.clear();r=await GAMES.after({eval:f=>E.exact(f).a},Chess,fen);if(!r)await wait(120)}if(r&&r.pv&&P===me)(P.rv=P.rv||{})[u]=r;return r&&P===me?jgPut(f0,u,GAMES.drop(v,r)):0}
async function alsoWorks(u,fen){const alt=P.p.a&&P.p.a[P.ply];if(alt&&alt.split(' ').includes(u)||(ALSO[P.p.id+' '+P.ply]||[]).includes(u))return true;const j=P.best[P.ply],want=P.u[P.ply];if(!j||!Engine.ready)return false;
 for(let t=0;t<300&&!j.done&&j.at<8;t+=30)await new Promise(x=>setTimeout(x,30));
 const val=x=>x.mate!==undefined?(x.mate>0?1e5-x.mate:-1e5-x.mate):x.cp,find=u=>j.top.find(x=>x.pv[0]===u),as=(b,m)=>isM(b)&&b>0?isM(m)&&m>0:m>=b-40,L=j.top;if(!L.length)return false;
 const b=val(find(want)||L[L.length-1]),m=find(u);if(m)return as(b,val(m));if(!as(b,val(L[L.length-1]))||L.length<j.n)return false;
 // more good moves than the engine listed: ask about this one
 Engine.clear();const r=await after(fen,10,400);return!!r&&as(b,r.v)}
async function onMove(m,my){if(my!==token||P.done)return;if(P.p.j)aDraw('');moveSfx();const u=m.from+m.to+(m.promotion||''),i=P.ply;
 // in your own games every good last move counts, but a mate has to be the fastest one
 const take=()=>{if(u!==P.u[i]){P.u=P.u.slice(0,i).concat(u);P.mv=P.mv.slice(0,i).concat(m);P.fens=P.fens.slice(0,i+1).concat(board.fen)}};
 if(u===P.u[i]||m.san.includes('#')||(P.p.guest||P.p.sid==='mine')&&(P.p.j||P.p.c||P.p.kd)&&i===P.u.length-1&&P.p.a&&(P.p.a[i]||'').split(' ').includes(u)){take();
  P.ply++;if(P.ply>=P.u.length)return finish();$('pMsg').innerHTML='';$('bHint').disabled=false;board.lock();setTimeout(()=>{if(my===token)reply()},420);return}
 board.lock();walkOff();$('bHint').disabled=$('bShow').disabled=true;const slow=setTimeout(()=>{if(my===token)msg('',P.p.j?'Evaluating your move':'Checking your move…')},500);
 const ck=P.p.j&&CK,t0=performance.now();if(ck){ck.hold=true;if(ck.an)ck.an.pause()}const lk=P.p.j?look1(m):()=>{},ok=await(P.p.j?goodToo:alsoWorks)(u,board.fen);lk();clearTimeout(slow);if(ck){ck.hold=false;if(ck.on){ck.on+=performance.now()-t0;if(ck.an&&!ck.late)ck.an.play()}}if(my!==token)return;const mid=P.p.j&&ok===2;if(ok&&P.p.j&&!mid){take();P.ply++;return finish()}
 if(mid)msg('alt',m.san+' is good','But there is a better move. Look for it.');else if(ok)msg('alt',m.san+' also works','This puzzle wants a different move. Look for it.');
 else{P.miss++;if(!P.wrong.some(w=>w.i===i&&w.u===u))P.wrong.push({i,u,san:m.san});board.flash('no');sfx('no');board.tint('bd');P.p.j?msg('no','You can do better','Try another move for '+sideName(P.me)+'.'):msg('no','Not '+m.san,'Try again.',CK?'':whyB)}
 // the piece goes back by itself, or at once when you touch the board
 let back=false;const own=P.p.j&&P.p.v&&!CK&&!mid,say=()=>own?msg('no','You can do better','Try another move for '+sideName(P.me)+'.',whyB):msg('no','Not '+m.san,'Try again.',whyB),h=board.fen;if(!ok&&!CK)BW={f:P.fens[i],h,m,pre:P.mv.slice(0,i),was:own?P.p.v:null,t:own?'You can do better':'Not '+m.san,back(a){if(my!==token||P.done)return;back=true;say();again(a)}};
 const undo=()=>{if(back||my!==token||P.done||WQ)return;back=true;if(own){whyOff();aDraw('');say()}again({anim:{from:m.to,to:m.from}})},again=a=>{setAt(i,{interactive:true,...a});badMove();walkOn();if($('bHint').disabled=!GR&&P.hint===i)board.hint(P.u[i].slice(0,2));$('bShow').disabled=false};board.onBusy=undo;if(own)whyNot(u,undo);else setTimeout(undo,ok?900:450)}
// one tap marks the piece that has to move, and names the theme below the board
$('bHint').onclick=()=>{if(!P||P.done||!board.interactive||tooSoon())return;if(GR)return grNext();P.help++;const i=P.ply;P.hint=i;board.hint(P.u[i].slice(0,2));$('bHint').disabled=true;if(P.p.j){const c=motOf(P.p)[0];return msg('',c?moName(c):'This piece has a better move','')}
 const ch=SETS[P.p.sid].ch[P.p.c],nt=i===P.k&&P.p.m&&P.p.m[0]||'';msg('',ch&&ch!=='All puzzles'?ch:P.p.t||'Look for checks and captures',nt||(ch!=='All puzzles'&&P.p.t!==ch?P.p.t:''))};
$('bShow').onclick=()=>{if(!P||P.done||!board.interactive||tooSoon())return;P.help++;P.sol=!!GR;P.shw=true;board.play(P.u[P.ply])};
function finish(){whyOff();const p=P.p,clean=!P.miss&&!P.help,mate=board.mate();if(mate&&M.set.fall)sfx('mate');P.done=true;walkOff();if(GR)GR.s.add(p.id);if(CK)ckDone(clean);P.now=Date.now();board.lock();board.onMove=null;Engine.clear();if(p.j)Best().clear();const best=p.j&&(P.u[0]===p.u?'':'Best was '+label(0,sanOf(p.f,p.u)).replace(' ','')+'.');
 const po=poCan()||brCan(),fq=p.j&&!CK?'q':'';if(clean){if(po);else{board.flash('win',fq);sfx('win')}msg('win',mate?'Checkmate':p.j?'Good move':'Solved',mate||!p.j?'First try, no help.':best)}else{if(po);else{board.flash('ok',fq);sfx('ok')}if(p.guest)msg('',P.sol?'Solution':mate?'Checkmate':'Good move',best);else msg('',P.sol?'Solution':mate?'Checkmate':p.j?'Good move':'Line finished',p.j?mate?'':best:[P.miss?pl(P.miss,'wrong move'):'',P.help?(P.miss?'used help':'Used help'):''].filter(Boolean).join(', ')+'. It comes back soon.')}
 // saved right away, so closing the app loses nothing; a different grade replaces it
 if(p.guest){P.keep=true;$('pGrades').hidden=true}else{P.all=schedAll(P.old,P.now,P.extra);P.keep=P.extra&&!!P.old&&clean;if(P.keep){const c=C[p.sid][p.id];if(c){const x=logged({},c,0,P.now);c.h=x.h;if(x.b)c.b=x.b;touch('pr~'+p.sid+'~'+Math.floor(p.i/CH))}}$('pGrades').hidden=P.keep;if(P.keep)msg('win',mate?'Checkmate':p.j?'Good move':'Solved',(p.j&&!mate?best:'First try, no help.')+' Next review still '+whenTxt(P.old.due)+'.');else setGrade(clean?CK&&CK.late?2:3:1);const t=dstr();if(!P.old&&(!scope||RN)){if(M.nd.d!==t)M.nd={d:t,n:0};M.nd.n++}const d=M.days[t]=M.days[t]||{n:0,ok:0};d.n++;if(clean)d.ok++;touch('meta');if(RN){if(!clean)RN.bad++;if(RN.i+1>=RN.l.length)endRow()}else if(!P.old)closeRow(p)}
 $('fSolve').hidden=true;$('fDone').hidden=false;$('pAfter').hidden=false;$('pInfo').scrollTop=0;if(!calm())for(const[e,d]of[[$('pAfter'),90],[$('fDone'),0]])e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,delay:d,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
 const s=SETS[p.sid];$('pMeta').textContent=p.guest?'Your opponent’s '+(p.c?'mistake':'blunder'):[s.name,s.ch[p.c]!=='All puzzles'?s.ch[p.c]:'',p.t!==s.ch[p.c]?p.t:''].filter(Boolean).join(' · ');
 // what was played in the game can be tried on the board too
 if(p.y&&!P.wrong.some(w=>!w.i&&w.u===p.y.u))P.wrong=[{i:0,u:p.y.u,san:p.y.s},...P.wrong];$('wChips').innerHTML=P.wrong.map((w,k)=>'<button data-k="'+k+'">'+esc(label(w.i,w.san))+'?</button>').join('');$('pWhy').hidden=false;P.left=$('pLeft').textContent;wiRow();P.view=P.u.length;if(p.j&&p.v)whyStart();else renderAfter();if(P.wi&&!P.aq&&!P.p.guest&&(repOn()||!CK&&P.wi.some(x=>x[4])))setAq();if(po)P.u[0]===p.u?brGo():poStart(0,true)}
function setGrade(G){P.grade=G;C[P.p.sid][P.p.id]=P.all[G-1];touch('pr~'+P.p.sid+'~'+Math.floor(P.p.i/CH));$('pGrades').innerHTML=['Again','Hard','Good','Easy'].map((l,k)=>'<button data-g="'+(k+1)+'" aria-pressed="'+(G===k+1)+'">'+l+'<small>'+fmtIvl(P.all[k])+'</small></button>').join('')}
$('pGrades').onclick=e=>{const b=e.target.closest('[data-g]');if(b)setGrade(+b.dataset.g)};
// the finger goes down on Next: no new move starts, and the one that is under way arrives before the next puzzle comes
$('bNext').addEventListener('pointerdown',()=>{if(!$('bNext').disabled&&P&&P.done&&!PO){clearTimeout(wyT);board.hurry()}});
$('bNext').onclick=()=>{if(P&&P.aq&&P.aq.length)return wiGo(P.aq[0]);if(GR)return grNext();if(CK)return ckNext();if(RN){if(RN.done)return toMap();RN.i++;return startPuzzle(RN.l[RN.i],true)}const n=nextPuzzle(P&&P.p);if(n)startPuzzle(n,true);else{const b=backTo,t=only==='new'?"Today's new puzzles are done.":only==='more'?'You have started them all.':emptyTxt(only?'Reviews done.':'Done for now.');show(b);if(b==='train')renderTrain();toast(t)}};
// your own games: what you played, and where
const SITE={l:'Lichess',c:'Chess.com',f:''},cap=t=>t?t[0].toUpperCase()+t.slice(1):'';
function gameNote(p){const y=p.y,d=y.t?new Date(y.t*1000):null,day=d?d.toLocaleDateString('en-GB',{day:'numeric',month:'long',...(d.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})}):'';
 return '<div class="gm"><b>You played '+esc(label(0,y.s).replace(' ',''))+' in the game</b><small>'+esc([[cap(y.v)||'Game',SITE[y.w]?'on '+SITE[y.w]:''].filter(Boolean).join(' '),day].filter(Boolean).join(', '))+'</small></div>'}
const sanOf=(f,u)=>{try{return uciMove(new Chess(f),u).san}catch(e){return''}};
// how the game could go on after the best move
function lineTxt(p){const g=new Chess(p.f),b=p.f.split(' ')[1]==='b'?1:0;let o='';[p.u,...p.n.split(' ').slice(0,4)].every((u,i)=>{let m=null;try{m=uciMove(g,u)}catch(e){}if(!m)return false;o+=(o?' ':'')+(!i||!((i+b)%2)?label(i,m.san).replace(' ',''):m.san);return true});return'Best line: '+o}
const label=(i,san)=>{const f=P.p.f.split(' '),k=i+(f[1]==='b'?1:0);return (+f[5]||1)+Math.floor(k/2)+(k%2?'…':'.')+' '+san};
function renderAfter(){$('wyS').hidden=$('wyR').hidden=!WY;if(WY)return whyDraw();$('pAfter').classList.toggle('mis',isMis(P.p));let h='';P.mv.forEach((m,i)=>{const b=(i+(P.p.f.split(' ')[1]==='b'?1:0))%2;const n=!b||!i;h+=(n?'<div class="mn"><span>'+label(i,'')+'</span>':'')+'<button data-i="'+(i+1)+'"'+(P.view===i+1?' class="cur"':'')+'>'+esc(m.san)+'</button>'+(n?'</div>':'')});$('pMoves').innerHTML=h;
 const n=P.p.m&&P.p.m[P.view];$('pNote').innerHTML=n?'<p>'+esc(n)+'</p>':P.p.y?(P.p.j&&P.p.n?'<p class="bl">'+esc(lineTxt(P.p))+'</p>':'')+(P.p.j?gameNote(P.p).replace(/<b>.*?<\/b>/,''):gameNote(P.p)):'';$('bPrev').disabled=P.view<=0;$('bFwd').disabled=P.view>=P.u.length;
 $('wTry').disabled=Engine.broken}
// the moves from the start of the puzzle to what the board shows, and the way from there to another position
const baseMv=x=>{if(!isMis(P.p))return P.mv.slice(0,x[0]+1);const g=new Chess(P.p.f);return P.p.u.split(' ').slice(0,x[0]+1).map(u=>uciMove(g,u))};
const trail=()=>PO&&PO.w&&!PO.L?[...baseMv(P.wi[PO.w.j]),PO.w.m,PO.w.a]:WI&&!PO&&WI.L?WI.L.m.slice():PO?(PO.L?PO.L.m.slice(0,PO.i):P.mv.slice()):AN?AN.m.slice(0,AN.at):WI?[...baseMv(P.wi[WI.j]),WI.m,...(WI.done?[WI.a]:[])]:WY?WY.l?WY.l.m.slice(0,Math.max(0,WY.at)):[]:P.mv.slice(0,P.view);
let WFR=null; // where the board comes from, for the next position that is set
const way=to=>{const a=WFR;WFR=null;if(!a)return null;let n=0;while(n<a.length&&n<to.length&&a[n].from===to[n].from&&a[n].to===to[n].to&&a[n].promotion===to[n].promotion)n++;const s=[...a.slice(n).reverse().map(m=>({m,back:true})),...to.slice(n).map(m=>({m}))];return s.length>14?null:s};
function viewAt(i){if(WY){clearTimeout(wyT);return whyAt(i)}P.view=Math.max(0,Math.min(P.u.length,i));wTok++;setAt(P.view,{interactive:true,steps:way(P.mv.slice(0,P.view))});const at=P.view;board.onMove=m=>openAna(at,m.from+m.to+(m.promotion||''));renderAfter()}
$('pMoves').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&P&&P.done){viewAt(+b.dataset.i)}};
$('bPrev').onclick=()=>{if(P&&P.done){viewAt(P.view-1)}};$('bFwd').onclick=()=>{if(P&&P.done){viewAt(P.view+1)}};

// ---------- Stockfish after a puzzle: walk through the line, play any move for either side, see the three best moves in every position ----------
let AN=null; // {f: positions, m: moves between them, at, br: from which move on the line is not the puzzle's, tk, th: threat shown, lines: cache by position}
const aWhite=(x,fen)=>{const k=fen.split(' ')[1]==='w'?1:-1;return x.mate!==undefined?{m:x.mate*k}:{c:x.cp*k}};
const aTxt=v=>v.m!==undefined?(v.m<0?'−':'')+'#'+Math.abs(v.m):(v.c<0?'−':v.c>0?'+':'')+(Math.abs(v.c)/100).toFixed(1);
const aPart=v=>v.m!==undefined?(v.m>0?100:0):Math.max(4,Math.min(96,50+50*(2/(1+Math.exp(-.00368208*v.c))-1)));
const aSay=v=>{if(v.m!==undefined)return sideName(v.m>0?'w':'b')+(v.m?' mates in '+Math.abs(v.m):' has won');const a=Math.abs(v.c),s=sideName(v.c>0?'w':'b');return a<50?'About equal':s+(a<150?' is a bit better':' is winning')};
const aArrow=(u,c)=>arrowOn(board,u,c);
const aDraw=h=>{$('board').querySelectorAll('.shp').forEach(x=>x.remove());if(h)$('board').firstChild.insertAdjacentHTML('beforeend',h)};
function openAna(i,u){if(!P||!P.done||WI&&!WI.done)return;Engine.start();if(Best()===Nova)Nova.start();wTok++;clearTimeout(wyT);const l=WY&&WY.l;const W=WI,wl=W&&wiLine();AN={wi:W?{W,fw:$('fWi').hidden,pl:$('pLeft').textContent,wl}:null,f:wl?wl.f.slice():(l?l.f:P.fens).slice(),m:wl?wl.m.slice():(l?l.m:P.mv).slice(),at:wl?wl.m.length:i,br:1/0,tk:0,th:false,lines:{},my:token,ab:new AbortController()};$('vPlay').classList.add('an');if(W){$('vPlay').classList.remove('wi');$('wiB').hidden=$('fWi').hidden=true}$('pInfo').scrollTop=0;$('pLeft').textContent='Stockfish';$('fDone').hidden=true;$('fAna').hidden=false;rise($('fAna'));rise($('pAna'));aSet();if(u)board.play(u)}
// the moves up to the reply and my answer to it
function wiLine(){if(WI.L)return{f:WI.L.f.slice(),m:WI.L.m.slice()};const x=P.wi[WI.j],g=new Chess(P.p.f),o={f:[P.p.f],m:[]};for(const u of(isMis(P.p)?P.p.u.split(' '):P.u).slice(0,x[0]+1)){o.m.push(uciMove(g,u));o.f.push(g.fen())}o.m.push(WI.m,WI.a);o.f.push(WI.f,WI.e);return o}
function closeAna(back){const S=back&&AN&&AN.wi,tr=back&&P&&AN?trail():null;if(!S)wiOff();if(!AN)return;const at=Math.min(AN.at,AN.br,WY&&WY.l?WY.l.m.length:P?P.u.length:0);AN.ab.abort();AN=null;Best().clear();aDraw('');$('vPlay').classList.remove('an');$('fAna').hidden=true;if(S){$('vPlay').classList.add('wi');$('wiB').hidden=false;{const c=$('wiB').querySelector('.wc'),h=wiWc();if(c)c.outerHTML=h;else if(h)$('wiB').firstChild.insertAdjacentHTML('beforeend',h)}$('fWi').hidden=S.fw;$('fDone').hidden=!S.fw;$('pLeft').textContent=S.pl;$('pInfo').scrollTop=0;rise($('wiB'));rise($(S.fw?'fDone':'fWi'));board.onMove=null;WFR=tr;board.set(S.W.e,{last:[S.W.a.from,S.W.a.to],steps:way(trail())});board.lock()}else if(back&&P){$('fDone').hidden=false;$('pLeft').textContent=P.left;rise($('fDone'));rise($('pAfter'));WFR=tr;if(WY)WY.at=-9;viewAt(at)}}
// shows the position AN.at. o.anim: the move that led to it slides
function aSet(anim){const A=AN,i=A.at;A.tk++;A.th=false;aDraw('');board.set(A.f[i],{last:i?[A.m[i-1].from,A.m[i-1].to]:null,anim,interactive:true});board.onMove=aMove;aMoves();aThink()}
function aMove(m){const A=AN,i=A.at,x=A.m[i];if(x&&x.from===m.from&&x.to===m.to&&x.promotion===m.promotion){A.at++}else{A.f.length=i+1;A.m.length=i;A.f.push(board.fen);A.m.push(m);if(i<A.br)A.br=i;A.at++}moveSfx();
 if(board.mate()&&M.set.fall)sfx('mate');A.tk++;A.th=false;aDraw('');board.interactive=true;aMoves();aThink()}
const aGo=d=>{const A=AN,n=A.at+d;if(n<0||n>A.m.length)return;A.at=n;if(d>0)moveSfx();aSet(d>0?A.m[n-1]:{from:A.m[n].to,to:A.m[n].from})};
function aMoves(){const A=AN,b0=P.p.f.split(' ')[1]==='b'?1:0;let h='';A.m.forEach((m,i)=>{const n=!((i+b0)%2)||!i;h+=(n?'<div class="mn"><span>'+label(i,'')+'</span>':'')+'<button data-i="'+(i+1)+'" class="'+(A.at===i+1?'cur':'')+(i>=A.br?' own':'')+'">'+esc(m.san)+'</button>'+(n?'</div>':'')});$('aMv').innerHTML=(A.at?'':'<i></i>')+h;$('aBack').disabled=!A.at;$('aFwd').disabled=A.at>=A.m.length;if(A.br<1/0)$('aMv').insertAdjacentHTML('beforeend','<button class="rs" data-r>Reset</button>');aRep()}
// a reply of the other side that is on the board in the analysis: {i: after which of my moves, u, san, h: the position after it}
function repAt(){const A=AN;if(!A||!P||P.eg||P.p.guest)return null;const S=isMis(P.p)?P.p.u.split(' '):P.u,k=P.p.k?1:0;for(const d of[2,3]){const i=A.at-d;if(i<k||(i-k)%2||i>=S.length)continue;const u=m=>m.from+m.to+(m.promotion||'');if(!S.slice(0,i+1).every((x,n)=>u(A.m[n])===x))continue;const m=A.m[i+1];if(S[i+1]===u(m)||new Chess(A.f[i+2]).isGameOver())return null;return{i,u:u(m),san:m.san,f:A.f[i+1],h:A.f[i+2]}}return null}
const repHas=r=>{const id=r.i+':'+r.u;return!!P.wi&&P.wi.some(x=>!x.gone&&wiId(x)===id)};
function aRep(){const b=$('aAdd'),r=repAt(),was=b.hidden;b.hidden=!r;if(!r||AN.add)return;const on=repHas(r);b.disabled=false;b.classList.toggle('on',on);b.innerHTML=on?'<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg><span>'+esc(r.san)+' is on this card</span><small>Remove</small>':'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Add '+esc(r.san)+' to this card</span>';if(was)rise(b)}
function repSave(r,x){const k=orKey(P.p),o=(MP.or||{})[k]||{a:[],r:[]},id=r.i+':'+r.u,a=o.a.filter(y=>wiId(y)!==id),d=o.r.filter(y=>y!==id);if(x&&x[4])a.push(x);if(!x)d.push(id);MP.or={...MP.or,[k]:{a,r:d,t:Date.now()}};nowMP()}
$('aAdd').onclick=async()=>{const A=AN,r=repAt(),Q=P;if(!r||A.add)return;const id=r.i+':'+r.u,old=P.wi&&P.wi.findIndex(x=>wiId(x)===id);
 if(repHas(r)){P.wi[old].gone=true;if(P.aq&&P.aq.includes(old)){P.aq=P.aq.filter(j=>j!==old);P.an--}repSave(r,null)}
 else if(old>=0){delete P.wi[old].gone;repSave(r,P.wi[old])}
 else{// your best answers to it, all that are nearly as good as the best
  A.add=true;const b=$('aAdd');b.disabled=true;b.querySelector('span').textContent='Finding your best answer…';A.tk++;aHalt();let T=[];for(let k=0;k<3&&!T.length&&AN===A;k++)T=(await Best().top(r.h,10,16,1500)||[]).filter(Boolean);A.add=false;if(AN!==A||P!==Q)return;if(!T.length){b.disabled=false;b.querySelector('span').textContent='The engine gave no answer. Try again';return aThink()}
  const g=T.filter(x=>GAMES.drop(T[0],x)<=GAMES.FINE),x=[r.i,r.u,g.map(x=>x.pv[0]).join(' '),whyLine(r.h,g[0].pv,g[0],false).say.replace('a rook and a rook','two rooks').replace('a queen and a queen','two queens')+'.',1,r.f];repSave(r,x);if(!P.wi){P.wi=[];P.wiS=new Set()}P.wi.push(x.slice());aThink()}
 $('pWhy').classList.add('w2');$('wiR').hidden=false;$('wiR').classList.remove('new');wiDraw();if(P.aq)arRow();aRep();if(!calm())$('aAdd').animate([{opacity:.4},{opacity:1}],{duration:180,easing:'ease-out'})};
// moves of an engine line in words, first at most n of them
function aSans(fen,pv,n=6){const g=new Chess(fen),o=[];for(const u of pv){if(o.length>=n||!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u))break;let m=null;try{m=uciMove(g,u)}catch(e){}if(!m)break;o.push(m)}return o}
// what a line wins, in words: the men both sides take, without the ones that cancel out
const aName={q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
function aWins(fen,pv,all){const M=aSans(fen,pv,14);let n=0;for(let i=0;i<M.length;i++){if(M[i].captured||M[i].promotion||M[i].san.includes('#'))n=i+1;else if(i>=n+2)break}if(all)n=M.length;const T={w:[],b:[]};for(const m of M.slice(0,n)){if(m.captured)T[m.color].push(m.captured);if(m.promotion)T[m.color].push('+'+m.promotion)}
 // equal men cancel out, and so do a knight and a bishop. A new queen that is taken at once was only a pawn
 for(const[a,b]of[[T.w,T.b],[T.b,T.w]])for(const x of a.filter(x=>x[0]==='+')){const i=b.indexOf(x[1]);if(i>=0){b[i]='p';a.splice(a.indexOf(x),1)}}
 for(const c of[...T.w]){const i=T.b.findIndex(x=>x===c||'bn'.includes(x)&&'bn'.includes(c));if(i>=0){T.b.splice(i,1);T.w.splice(T.w.indexOf(c),1)}}
 const v=l=>l.reduce((s,x)=>s+(x[0]==='+'?VAL[x[1]]-1:VAL[x]),0),say=l=>{const o=[],p=l.filter(x=>x==='p').length;for(const x of l.sort((a,b)=>(VAL[b[b.length-1]]||0)-(VAL[a[a.length-1]]||0)))if(x[0]==='+')o.push('a new '+aName[x[1]]);else if(x!=='p'){const t='a '+aName[x];if(o[o.length-1]===t)o[o.length-1]='two '+aName[x]+'s';else o.push(t)}if(p)o.push(p>1?p+' pawns':'a pawn');return o.length>2?o.slice(0,-1).join(', ')+' and '+o[o.length-1]:o.join(' and ')};
 const a=v(T.w),b=v(T.b);if(a===b)return'';const[c,x,y]=a>b?['w',T.w,T.b]:['b',T.b,T.w];return sideName(c)+(x[0]&&x.every(z=>z[0]==='+')?' gets ':' wins ')+say(x)+(y.length?' for '+say(y):'')}
// a short line can stop in the middle of an exchange: words that say the opposite of the number are not shown
function aWord(t,fen){const v=aWhite(t,fen);if(v.m!==undefined)return aSay(v);const s=aWins(fen,t.pv);if(Math.abs(v.c)>=150&&!s.startsWith(sideName(v.c>0?'w':'b')))return aSay(v);return s||'No material is won'}
const aLab=(fen,k,san)=>{const f=fen.split(' '),j=(+f[5]||1)*2+(f[1]==='b'?1:0)+k;return(!k||j%2===0?(j>>1)+(j%2?'…':'.'):'')+san};
function aShow(v){$('aEv').textContent=v?aTxt(v):'';$('aSay').textContent=v?aSay(v):'Thinking…';if(v)$('aBar2').style.transform='scaleX('+(board.orient==='w'?aPart(v):100-aPart(v))/100+')';$('aBarB').classList.toggle('b',board.orient==='b')}
async function aThink(){const A=AN,tk=A.tk,fen=A.f[A.at],g=new Chess(fen),ok=()=>AN===A&&A.tk===tk;aHalt();aFrom();$('aThr').setAttribute('aria-pressed','false');$('aThr').disabled=g.isGameOver()||g.inCheck();
 if(g.isGameOver()){const mate=g.isCheckmate(),v=mate?{m:g.turn()==='w'?-0:0}:{c:0};$('aEv').textContent=mate?'#':'0.0';$('aSay').textContent=mate?sideName(g.turn()==='w'?'b':'w')+' has mated':'Draw';$('aBar2').style.transform='scaleX('+(mate?+((g.turn()==='b')===(board.orient==='w')):.5)+')';$('aLn').innerHTML='';return}
 const pz=A.at<P.u.length&&A.at<=A.br?P.mv[A.at]:null; // what the puzzle plays here
 const draw=(T,x,end)=>{if(!ok())return;aShow(T[0]?aWhite(T[0],fen):null);
  const row=(t,pre,cls)=>{const s=aSans(fen,t.pv,7);return s.length?'<button class="al '+cls+'" data-u="'+s[0].from+s[0].to+(s[0].promotion||'')+'"><b>'+aTxt(aWhite(t,fen))+'</b><span>'+(pre||'')+s.map((m,k)=>(k?'':'<em>')+esc(aLab(fen,k,m.san))+(k?'':'</em>')).join(' ')+'</span><i>'+esc(aWord(t,fen))+'</i></button>':''};
  const pu=pz&&pz.from+pz.to+(pz.promotion||''),inn=T.some(t=>t.pv[0]===pu);
  $('aLn').innerHTML=(pz&&!inn&&x?T.slice(0,2):T).map(t=>row(t,t.pv[0]===pu?'<small>Puzzle</small>':'',t.pv[0]===pu?'pz':'')).join('')+(pz&&!inn&&x?row(x,'<small>Puzzle</small>','pz'):'');if(end&&T[0]&&!A.th)aDraw(aArrow(T[0].pv[0],'#3f9be0'))};
 const c=A.lines[fen];if(c){draw(c.T,c.x,true);return aFrom(c)}$('aLn').innerHTML='';aShow(null);
 // Lichess and the phone start at the same time. A saved analysis that is deep enough ends the phone's own work
 const sig=A.ab.signal;let cl=null,E=Best(),j=E.best(fen,3,...aLim(E));Cloud(fen,sig).then(r=>{if(r&&r.at>=18)cl=r});
 const want=Math.min(3,g.moves().length),full=()=>cl&&cl.top.length>=want;let at=-1;
 while(ok()){if(full())break;if(j.done){if(j.top.length||E===Engine||E.ready)break;E=Best();if(E===Nova)break;j=E.best(fen,3,...aLim(E));continue} // Stockfish 19 did not start: go on with 10
  if(j.at>5&&j.at!==at){at=j.at;draw(j.sn.filter(Boolean),null)}await new Promise(r=>setTimeout(r,30))}
 if(!ok())return;if(full())E.clear();
 const own=(j.sn||j.top).filter(Boolean),T=cl?[...cl.top,...own.filter(t=>!cl.top.some(c=>c.pv[0]===t.pv[0]))].slice(0,want):own,src=cl?{li:true,d:cl.at}:{d:j.at};
 if(!T.length){$('aSay').textContent=E.broken?'The engine is not available right now.':'The engine gave no answer.';return}let x=null;
 // the puzzle's own move is always shown, also when it is not among the three best: that is often the question
 if(pz&&!T.some(t=>t.pv[0]===pz.from+pz.to+(pz.promotion||''))){draw(T,null);const h=new Chess(fen),m=uciMove(h,pz.from+pz.to+(pz.promotion||''));let r=null;
  if(h.isGameOver())r=h.isCheckmate()?{mate:0,pv:[]}:{cp:0,pv:[]};else{const q=await Cloud(h.fen(),sig);if(!ok())return;r=q&&q.at>=18?q.top[0]:await E.eval(h.fen(),18,1500);if(!ok())return}
  if(r){x=r.mate!==undefined?{mate:r.mate>0?-r.mate:1-r.mate}:{cp:-r.cp};x.pv=[m.from+m.to+(m.promotion||''),...r.pv]}}
 A.lines[fen]={T,x,...src};draw(T,x,true);aFrom(src)}
// how deep and how long: Stockfish 19 gets further in less time
const aLim=E=>E===Nova?[24,4000]:[17,5000],aHalt=()=>{Nova.clear();Engine.clear();if(AN){AN.ab.abort();AN.ab=new AbortController()}};
const aFrom=c=>{$('pLeft').textContent=c&&c.d?(c.li?'Lichess':'Stockfish')+', depth '+c.d:'Stockfish'};
// what would the other side do if it could move twice?
async function aThreat(){const A=AN,fen=A.f[A.at],tk=++A.tk,ok=()=>AN===A&&A.tk===tk;A.th=!A.th;$('aThr').setAttribute('aria-pressed',A.th);if(!A.th)return aThink();aDraw('');const f=fen.split(' ');if(f[1]==='b')f[5]=+f[5]+1;f[1]=f[1]==='w'?'b':'w';f[3]='-';const nf=f.join(' ');aHalt();aFrom();$('aSay').textContent='Looking for the threat…';$('aEv').textContent='';$('aLn').innerHTML='';
 const T=await Best().top(nf,1,16,1500);if(!ok())return;if(!T.length){$('aSay').textContent='The engine gave no answer.';return}const s=aSans(nf,T[0].pv,5),v=aWhite(T[0],nf);$('aEv').textContent='';$('aSay').textContent=sideName(f[1])+' threatens '+s[0].san;aDraw(aArrow(T[0].pv[0],'#e11d48'));
 $('aLn').innerHTML='<div class="al"><b>'+aTxt(v)+'</b><span>If '+sideName(f[1])+' could move again: '+s.map((m,k)=>(k?'':'<em>')+esc(aLab(nf,k,m.san))+(k?'':'</em>')).join(' ')+'</span></div>'}
$('aLn').onclick=e=>{const b=e.target.closest('[data-u]');if(b&&AN)board.play(b.dataset.u)};
$('aMv').onclick=e=>{if(AN&&e.target.closest('[data-r]'))return aReset();const b=e.target.closest('[data-i]');if(b&&AN){AN.at=+b.dataset.i;aSet()}};
$('aBack').onclick=()=>aGo(-1);$('aFwd').onclick=()=>aGo(1);$('aThr').onclick=aThreat;$('aDone').onclick=()=>P&&P.eg?egFrom():closeAna(true);
// away from your own moves, back to the ones of the puzzle
function aReset(){const A=AN;const l=WY&&WY.l;A.f=(l?l.f:P.fens).slice();A.m=(l?l.m:P.mv).slice();A.at=Math.min(A.br,A.m.length);A.br=1/0;aSet()}
let wTok=0;

// ---------- what if the other side plays something else? The point of a puzzle in one line and up to three other answers, to be beaten on the board ----------
let WI=null; // {j: which answer, g: the position after it, done, seen: the ones that are beaten}
const ptOf=p=>LB[p.sid]&&LB[p.sid].pts&&!p.guest?LB[p.sid].pts[p.id]:null,isMis=p=>p.j||p.sid==='mine',wiFen=x=>isMis(P.p)?playOn(P.p.f,...P.p.u.split(' ').slice(0,x[0]+1)):P.fens[x[0]+1],wiSan=x=>{const g=new Chess(wiFen(x));return label(x[0]+1,uciMove(g,x[1]).san).replace(' ','')};
const playOn=(f,...u)=>{const g=new Chess(f);for(const x of u)uciMove(g,x);return g.fen()};
// your own mistakes have no prepared answers: Stockfish looks for them, first while you think and then after the puzzle. They are kept with the puzzle (field wi).
// A reply counts when it is nearly as good for the other side as its best one, and when only a few moves of yours are right against it. A plain recapture is left out
const repOn=()=>allR||isMis(P.p)&&!P.p.guest&&!CK; // the replies come before the grade
// replies you added or took away yourself. An added one: [ply, reply, right answers, text, 1, position before it]
const orMerge=(a={},b={})=>{const r={...a};for(const k in b)if(!r[k]||b[k].t>=r[k].t)r[k]=b[k];return r},orKey=p=>p.sid+'~'+p.id,wiId=x=>x[0]+':'+x[1];
const wiAll=(p,l)=>{const o=(MP.or||{})[orKey(p)];if(!o)return l;return[...(l||[]).filter(x=>!o.r.includes(wiId(x))),...o.a.filter(x=>{try{return wiFen(x)===x[5]}catch(e){return false}})]};
// which ones are asked before the grade: all of them, or in an ordinary book review only your own
const setAq=()=>{P.aq=P.wi?P.wi.map((x,j)=>j).filter(j=>!P.wi[j].gone&&(repOn()||P.wi[j][4])):[];P.an=P.aq.length;arRow()};
const RP=new WeakMap(),repl=p=>{if(p.wi)return Promise.resolve(p.wi);let q=RP.get(p);if(!q){q=(p.j&&isMis(p)&&!p.guest&&!Maia.bad?mxRepl(p).then(l=>l===false?findRepl(p):l):findRepl(p)).catch(()=>null).then(l=>{if(l){p.wi=l;if(!p.guest)touch('pz~'+p.sid+'~'+Math.floor(p.i/CH))}else RP.delete(p);return l});RP.set(p,q)}return q};
async function findRepl(p){const D=GAMES.drop,here=()=>P&&P.p===p&&view==='play',out=[];
 // the engine is shared: when something else needs it, the question is dropped and asked again
 const ask=async(fen,n,ms)=>{for(let k=0;k<200&&here();k++){const E=Best();if(!AN&&!document.hidden){E.start();const d=E===Nova,j=d?E.best(fen,n,12,0):E.best(fen,n,16,ms);while(!j.done&&here())await wait(40);const t=j.sn||[];if(j.done&&t.length&&(!j.dead||j.at>=9)){if(!d||n>5)return t;const A=await mxFull(p,fen,t,E);if(A)return A}if(!here())return null;if(E.broken&&E===Best())return null}await wait(250)}return null};
 // after each of my moves in the line; most have one
 const U=p.u.split(' ');for(let i=p.k?1:0;i<U.length&&out.length<3;i+=2){const f=playOn(p.f,...U.slice(0,i+1)),main=U[i+1]||(p.n||'').split(' ')[0];if(new Chess(f).isGameOver())break;
 const R=await ask(f,6,700);if(!R)return null;
 for(const r of R){const u=r.pv[0];if(out.length>2)break;if(u===main||D(R[0],r)>.12)continue;const g=new Chess(f);uciMove(g,u);if(g.isGameOver())continue;const h=g.fen(),A=await ask(h,5,600);if(!A)return null;
  const ok=A.ok||A.filter(x=>D(A[0],x)<=GAMES.FINE),a=ok[0].pv[0];if(ok.length>3||A.length<2||ok.length===A.length||a.slice(2,4)===u.slice(2,4))continue;
  out.push([i,u,A.ok?mxSure(p,h,ok):ok.map(x=>x.pv[0]).join(' '),whyLine(h,ok[0].pv,ok[0],false).say.replace('a rook and a rook','two rooks').replace('a queen and a queen','two queens')+'.'])}}
 return out}
function misRow(){const Q=P,p=P.p,wt=repOn()&&!p.wi;$('vPlay').classList.toggle('nw',repOn()&&!!poIs());let late=false;if(wt){const lt=()=>{if(P===Q&&PO)return setTimeout(lt,1500);if(P===Q&&P.done&&!P.aq){late=true;if($('wiR').querySelector('.w'))$('wiR').innerHTML=wiWait();P.aq=[];wakeN();arRow()}};setTimeout(lt,7000);$('bNext').disabled=true;$('bNext').textContent=poIs()?'Looking for other answers…':'Looking for other replies…';$('pGrades').hidden=true}
 if(!p.wi){const w=$('pWhy'),r=$('wiR');w.classList.add('w2');r.hidden=false;r.innerHTML=wt?'<span>What if</span>'+'<button class="w" disabled aria-hidden="true">&nbsp;</button>'.repeat(2):wiWait()}
 if(!p.wi&&poIs()&&repOn()&&!(MP.or||{})[orKey(p)]){const tell=l=>{if(P!==Q||!P.done||WI||PO&&PO.w)return;if(!P.wi){wiChips(l.map(x=>x.slice()));P.more=true;if($('bNext').disabled)wakeN();setAq()}},t=FOUND.get(p);if(t&&t.l)tell(t.l);else FOUND.set(p,{tell})}
 repl(p).then(l=>{if(P!==Q||!P.done)return;if(P.more){P.more=false;const k=P.wi.length;for(const x of(l||[]).slice(k))P.wi.push(x.slice());for(let j=k;j<P.wi.length;j++)P.aq.push(j);P.an+=P.wi.length-k;wiDraw();if($('bNext').disabled)wakeN();late=true;wiOf();return}const o=wiAll(p,l||[]);if(isEnd(p)&&!o.length)l=null;else if(l||o.length)l=o.map(x=>x.slice());if(!l){$('pWhy').classList.toggle('w2',isEnd(p)&&repOn());$('wiR').hidden=true}else if(!l.length){$('pWhy').classList.add('w2');$('wiR').hidden=false;$('wiR').innerHTML='<em>'+((MP.or||{})[orKey(p)]?'No replies on this card':'No other reply is worth trying')+'</em>';$('wiR').classList.add('new')}const n=l&&l.length&&(!P.wi||!WI&&!P.wiS.size);if(n){wiChips(l);$('wiR').classList.add('new')}if(repOn()&&!late&&(wt||n)){if(wt)wakeN();setAq()}})}
const wakeN=()=>{const b=$('bNext');b.disabled=false;if(!calm())b.animate([{opacity:.45},{opacity:1}],{duration:220,easing:'ease-out'})},wiWait=()=>'<span>What if</span><em>Looking for other replies…</em>';
function wiRow(){const w=$('pWhy'),r=$('wiR'),pt=ptOf(P.p);$('bNext').disabled=false;P.nx=$('bNext').textContent;$('vPlay').classList.remove('nw');r.classList.remove('new');w.classList.remove('w2');r.hidden=true;if(isMis(P.p)&&!CK)return misRow();if(CK||GR)return;if(pt){const s=$('pMsg').querySelector('.msg span'),t=pt[0]+(P.keep&&P.old?' Next review '+whenTxt(P.old.due)+'.':'');if(s)s.textContent=t;else $('pMsg').firstChild.insertAdjacentHTML('beforeend','<span>'+esc(t)+'</span>')}
 const l=wiAll(P.p,pt?pt.slice(1):[]).filter(x=>x[0]+1<P.fens.length&&x[0]<P.u.length).map(x=>x.slice());if(l.length)wiChips(l)}
function wiChips(l){const w=$('pWhy'),r=$('wiR');P.wi=l;P.wiS=new Set();w.classList.add('w2');r.hidden=false;wiDraw()}
function wiDraw(){const l=P.wi.filter(x=>!x.gone);$('wiR').innerHTML=l.length?'<span>What if</span><div class="wr">'+P.wi.map((x,j)=>x.gone?'':'<button data-j="'+j+'"'+(P.wiS.has(j)?' style="border-color:#4fae74"':'')+'>'+esc(wiSan(x))+'</button>').join('')+'</div>':'<em>No replies on this card</em>'}
const wiWc=()=>P.wi.filter(x=>!x.gone).length>1?'<div class="wc">'+P.wi.map((y,k)=>y.gone?'':'<button data-j="'+k+'"'+(P.wiS.has(k)?' class="dn"':'')+'>'+esc(wiSan(y))+(P.wiS.has(k)?' ✓':'')+'</button>').join('')+'</div>':'';
$('wiR').onclick=e=>{const b=e.target.closest('button');if(!b||!P||!P.done)return;wiGo(+b.dataset.j)};
const wiSay=(h,t,c,x)=>{$('wiB').innerHTML='<div class="in"><h2'+(c?' class="'+c+'"':'')+'>'+esc(h)+'</h2><p>'+esc(t)+'</p>'+(x||'')+'</div>'};
// All replies. P.aq: the answers that are left. The grades wait until they are through
function arRow(){const n=P.aq.length;$('bNext').textContent=n?'Continue':P.nx;const g=$('pGrades'),h=g.hidden;g.hidden=!!n||P.keep;if(h&&!g.hidden&&!$('fDone').hidden)rise(g)}
const rise=e=>{if(!calm())e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.7,.2,1)'})};
function arMiss(){const j=WI.j;if(!WI.q||P.wiS.has(j)||P.arBad)return;P.arBad=true;if(P.miss||P.help)return;P.keep=false;setGrade(1);if(RN){RN.bad++;if(RN.done&&RN.old!=='gold'){const q=book(RN.q.b.sid).rows.find(q=>q.key===RN.q.key);if(q)setMark(q,'green')}}const d=M.days[dstr()];if(d&&d.ok)d.ok--;touch('meta');const s=$('pMsg').querySelector('.msg span');if(s){const q=ptOf(P.p);s.textContent=q?q[0]:s.textContent.replace(/(First try, no help\. ?)?Next review still.*$/,'')}}
const e6Off=()=>{const e=WI&&WI.e6;if(e&&!e.done)e.E.drop(e)};
const wiOf=()=>{if(WI&&WI.q&&poIs())$('pLeft').textContent=(P.p.mp?'Typical reply ':'Other answer ')+(WI.no||1)+(P.more?'':' of '+P.an)};
function wiGo(j){const tr=trail(),mi=poIs();poDrop();e6Off();board.calmDown();const q=!!P.aq&&P.aq.includes(j);if(q)P.aq=P.aq.filter(x=>x!==j);$('vPlay').classList.remove('wl','wd');$('bWiX').textContent=q||P.ml?'Skip':'Back';$('bWiX').classList.toggle('primary',$('bWiX').textContent==='Back');$('bWiX').classList.toggle('wbk',$('bWiX').textContent==='Back');const x=P.wi[j],g=new Chess(wiFen(x)),m=uciMove(g,x[1]);wTok++;clearTimeout(wyT);if(WY&&!WY.l){WY.k='b';WY.l=WY.b}WI={j,q,f:g.fen(),m,done:false};if(poIs())WI.e6=ponder(WI.f);aDraw('');Engine.clear();const fr=$('fWi').hidden;$('vPlay').classList.add('wi');$('wiB').hidden=$('fWi').hidden=false;$('fDone').hidden=true;$('bWiS').hidden=false;$('fWi').classList.add('two');$('pInfo').scrollTop=0;WI.no=q?P.an-P.aq.length:0;$('pLeft').textContent=q?(mi?P.p.mp?'Typical reply ':'Other answer ':'Reply ')+WI.no+(P.more?'':' of '+P.an):'What if '+wiSan(x)+'?';
 wiSay(sideName(foe(P.me))+' plays '+m.san,(P.p.j&&!mi?'After '+label(0,sanOf(P.p.f,P.p.u)).replace(' ','')+'. ':'')+(mi?mxPct(P.p,x[1],' play this. ',' plays this. '):'')+'Find '+sideName(P.me)+'’s best move.','',mi?'<div class="pm">'+mvRow(P.p.f,[...baseMv(x),m])+'</div>':'');if(fr)rise($('fWi'));
 const W=WI,b=wiFen(x),go=()=>{if(WI!==W)return;wiSet(m);moveSfx()};if(board.fen===b||calm()||document.documentElement.classList.contains('noslide'))return go();board.onMove=null;const bm=baseMv(x),my=bm[bm.length-1];WFR=tr;const s=way(bm),st=s&&s.length>1?Math.min(190,900/(s.length-1)):190;
 // the moves are taken back one at a time, the board rests on your move, and then comes the next reply
 const T=board.set(b,{steps:s,beat:[st,st*.95]});let t1=0,t2=0;
 // a tap on the board or Show move does not wait for it
 const fast=W.fast=()=>{clearTimeout(t1);clearTimeout(t2);W.fast=null;go()};board.onBusy=fast;t1=setTimeout(()=>{if(WI!==W)return;board.set(b,{last:[my.from,my.to]});board.onBusy=fast},T);t2=setTimeout(fast,T+350)}
function wiSet(anim){const W=WI;board.set(W.f,{last:[W.m.from,W.m.to],anim,interactive:true});board.onMove=wiMove;if(poIs()&&!W.e6)W.e6=ponder(W.f)}
async function wiMove(m){const W=WI,x=P.wi[W.j],u=m.from+m.to+(m.promotion||''),L=x[2].split(' ');moveSfx();board.lock();
 if(poIs()&&!L.includes(u)&&!m.san.includes('#')){const slow=setTimeout(()=>{if(WI===W)wiSay('Evaluating '+m.san,'','',$('wiB').querySelector('.pm')?.outerHTML||'')},300),lk=look1(m),g=await poGood(u,board.fen,W.e6,W.f,()=>WI!==W);lk();clearTimeout(slow);if(WI!==W)return;if(g&&g.mid){wiSay(m.san+' is good','But there is a better move. Look for it.','','<div class="pm">'+mvRow(P.p.f,[...baseMv(x),W.m])+'</div>');setTimeout(()=>{if(WI===W&&!W.done)wiSet({from:m.to,to:m.from})},900);return}if(g){L.push(u);x[2]+=' '+u;const y=(P.p.wi||[]).find(y=>y[1]===x[1]);if(y&&y!==x)poKeep(P.p,'wi',P.p.wi.map(z=>z===y?Object.assign(z.slice(),{2:x[2]}):z))}}
 if(L.includes(u)||m.san.includes('#')){W.a1=m;if(poIs()&&!m.san.includes('#'))return wlGo(W,m,u);W.a=m;W.e=board.fen;fx1('right');const best=uciMove(new Chess(W.f),L[0]).san;
  wiDone(W,u===L[0]||m.san.includes('#')?'Right, '+m.san:m.san+' works too',(u===L[0]||m.san.includes('#')?'':'The clearest is '+best+'. ')+x[3]);if(board.mate()&&M.set.fall)sfx('mate');return}
 const say=()=>wiSay('Not '+m.san,'Try again. '+'Find '+sideName(P.me)+'’s best move.','no',whyB+(poIs()?'<div class="pm">'+mvRow(P.p.f,[...baseMv(x),W.m])+'</div>':''));BW={f:W.f,h:board.fen,m,pre:[...baseMv(x),W.m],was:poIs()?jgWorth(W.f):null,t:'Not '+m.san,back(a){if(WI!==W||W.done)return;say();board.set(W.f,{last:[W.m.from,W.m.to],interactive:true,...a});board.onMove=wiMove}};
 arMiss();sfx('no');board.flash('no');board.tint('bd');say();setTimeout(()=>{if(WI===W&&!W.done&&!WQ&&board.fen!==W.f)wiSet({from:m.to,to:m.from})},450)}
// the answer is beaten: the words, Analyse, and the way on
function wiDone(W,h,t){{W.done=true;$('vPlay').classList.add('wd');P.wiS.add(W.j);const mi=poIs();
  wiSay(h,t,'',(mi?'<div class="pm">'+mvRow(P.p.f,wiLine().m)+'</div>':'')+wiWc());$('bWiS').hidden=true;$('fWi').classList.remove('two');if(P.aq||P.ml){$('bWiX').classList.remove('wbk');$('bWiX').textContent='Continue';$('bWiX').classList.add('primary');if(!P.ml&&!P.aq.length){arRow();$('fWi').hidden=true;$('fDone').hidden=false;$('vPlay').classList.add('wl');rise($('fDone'))}}}}
$('wiB').onclick=e=>{const b=e.target.closest('[data-j]');if(b&&WI)wiGo(+b.dataset.j)};
$('bWiS').onclick=()=>{if(PO){if(!PO.busy&&board.interactive){PO.shown=true;poMiss(PO.i);board.play(uciOf(PO.L.m[PO.i]))}return}if(WI&&WI.fast)WI.fast();if(WI&&!WI.done&&board.interactive){arMiss();board.play(P.wi[WI.j][2].split(' ')[0])}};
function wiOff(){if(!WI)return;e6Off();WI=null;P.ml=false;$('vPlay').classList.remove('wi','wl','wd');$('wiB').hidden=$('fWi').hidden=true}
function wiEnd(){const tr=trail();const f=!WI||!WI.done||$('fDone').hidden;wiOff();for(const b of $('wiR').querySelectorAll('[data-j]'))b.style.borderColor=P.wiS.has(+b.dataset.j)?'#4fae74':'';$('fDone').hidden=false;if(P.aq)arRow();$('pLeft').textContent=P.left;$('pInfo').scrollTop=0;if(f)rise($('fDone'));rise($('pAfter'));if(WY)WY.at=-9;WFR=tr;viewAt(P.u.length)}
$('bWiX').onclick=()=>{const w=PO?PO.w:WI;if(w&&P.aq&&P.aq.length)return wiGo(P.aq[0]);if(w&&P.more){const b=$('bWiX'),Q=P;b.disabled=true;b.textContent='Looking for other replies…';const t=setInterval(()=>{if(P===Q&&P.more)return;clearInterval(t);b.disabled=false;if(P===Q&&(PO?PO.w:WI))b.onclick()},60);return}if(w&&P.ml)return mlGo();PO?poEnd():wiEnd()};

// ---------- the lesson before a chapter: every example of the book, played on the board ----------
// LB: by book {les: {chapter: {id, name, intro, steps, sum}}, fix: {puzzle: new line}, add: [puzzles], pts: {puzzle: [its point, then "what if" answers]}, gloss: [[word, meaning]]}. Comes from a file of its own because it holds the books' positions
// step: k key, n name, g group (gt its text), w players, f position (none: the start), pre moves that are played first, u the line (mine, theirs, mine ...), look nothing to play, s the task, m {ply: text before my move}, no {ply:move: words for a move that is not it, ! = good too}, al {ply: other good moves}, ar {ply: arrows after that move}, rs/rx the hint and the end in the review where they differ, hl {ply: [[colour, squares]]}, h/x said at the end. from: any move of this man, rep the answer
let LB={},LE=null; // LE {L, sid, c: chapter, i: step (-1 the list), p: ply, ok, end, n: counts the starts, bad, hint, rv: the review it belongs to, from: page to go back to}
const LKEY={"ratsma":"R1-8 R1-23 R1-38 R2-11 R2-26 R2-41 R3-5 R3-20 R4-5 R4-20 R4-36 R5-6 R5-21 R5-36 R6-14 R6-29 R7-5 R8-2 R9-6 R10-8 R11-6 R12-12 R13-10 R14-8 R15-7 R16-8 R16-23 R17-11 R18-2 R19-5 R20-10 R21-11 R22-11 R24-2 R25-2 R25-17 R26-7 R27-12 R28-13 R28-28","seirawan":"S3 S6 S9 S12 S15 S18 S21 S25 S30 S34 S37 S43 S46 S51 S58 S60 S63 S66 S70 S73 S76 S79 S82 S85 S91 S93 S96 S99 S102 S105 S108 S111 S114 S117 S120 S122 S125 S128 S132 S136"};
const readLB=async()=>{const o={},W=crypto.subtle;for(const s in LKEY)if(PZ[s]&&PZ[s].length)try{const m=new Map(PZ[s].map(p=>[p.id,p.f])),b=new Uint8Array(await(await fetch(s==='ratsma'?'lessons-1.bin':'lessons-2.bin')).arrayBuffer());
 const k=await W.importKey('raw',await W.digest('SHA-256',new TextEncoder().encode(LKEY[s].split(' ').map(i=>m.get(i)).join('|'))),'AES-GCM',false,['decrypt']);o[s]=JSON.parse(new TextDecoder().decode(await W.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))))}catch(e){}return o};
async function loadLB(){try{const j=await readLB();if(j)LB=j;lxMake();for(const sid in LB)fixBook(sid);if(view==='open'&&!oBusy)renderPan();else if(view==='tac'||view==='set')refresh();lesDot()}catch(e){}}
// puzzles whose answer was the author's example of a mistake get the right line, and the ones that were missing are put at the end of their chapter
function fixBook(sid){const b=LB[sid],a=PZ[sid];if(!b||!a)return;const T=new Set(),now=Date.now();for(const p of a){const x=b.fix[p.id];if(!x||p.u===x.u)continue;p.u=x.u;p.k=x.k;delete p.a;if(x.a)p.a=x.a;p.s=undefined;moCache.delete(p);const k='~'+sid+'~'+Math.floor(p.i/CH),c=C[sid]&&C[sid][p.id];T.add('pz'+k);if(c&&c.due>now){c.due=now;T.add('pr'+k)}}
 if(T.size)touch(...T);if(b.add.length&&grow(sid,b.add.map(p=>({...p}))))delete BK[sid]}
const leB=Board($('leB'),Chess),lesOf=(sid,c)=>LB[sid]&&LB[sid].les[c],HL={g:'#4fae74',r:'#dc5148',b:'#3f9be0',y:'#d9a63a'},leOff=()=>$('leB').querySelectorAll('.shp,.hq').forEach(x=>x.remove()),leDraw=t=>{leOff();for(const u of(t||'').split(' '))if(u)$('leB').firstChild.insertAdjacentHTML('beforeend',arrowOn(leB,u,'#3f9be0'))};
// coloured squares: the ones given for this ply, else the latest ones before it
const leMark=(s,p)=>{leOff();if(!s.hl)return;const h=[...(s.hl.a||[])];let q=[];for(let i=0;i<=p;i+=2)if(s.hl[i])q=s.hl[i];for(const[c,l]of[...h,...q])for(const n of l.split(' ')){const e=$('leB').querySelector('[data-sq="'+n+'"]');if(e)e.insertAdjacentHTML('afterbegin','<i class="hq" style="background:'+HL[c]+'"></i>')}};
const leSay=(h,t,c,w)=>{$('leS').innerHTML='<div class="in">'+(w?'<small>'+esc(w)+'</small>':'')+'<h2'+(c?' class="'+c+'"':'')+'>'+esc(h)+'</h2>'+t+'</div>';$('leS').parentNode.scrollTop=0},leBtn=(s,a,n,h)=>{$('bLeS').hidden=!s;$('bLeA').hidden=!a;$('bLeH').hidden=!h;$('bLeN').hidden=!n;if(n)$('bLeN').textContent=n;$('bLeS').textContent='Show move';$('bLeA').textContent=LE&&LE.rv?'Not yet':'Do it again'};
const leGot=L=>((MP.ls||{})[L.id]||'').padEnd(L.steps.length,'0'),leNext=L=>Math.max(0,leGot(L).indexOf('0')),leCount=L=>[...leGot(L)].slice(0,L.steps.length).filter(x=>x>0).length,leGroup=(L,i)=>{for(;i>=0;i--)if(L.steps[i].g)return L.steps[i].g.replace(/^\d+\. /,'');return''},tick='<svg viewBox="0 0 24 24" role="img" aria-label="Done"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const leTook=L=>{MP.le={...MP.le,[L.id]:Date.now()};nowMP()},lePage=c=>{$('vLes').classList.remove('end','ls','rv');if(c)$('vLes').classList.add(...c.split(' '))};
function lesStart(sid,c,from){LE={L:lesOf(sid,c),sid,c,i:-1,n:0,from:from||(PZ[oSid]?'open':'less')};leList();show('les')}
function leList(){const E=LE,L=E.L,N=L.steps.length,g=leGot(L),n=leCount(L),gl=(LB[E.sid].gloss||[]).length;E.i=-1;E.n++;E.end=E.words=false;lePage('ls');$('leT').textContent=!N?'':n?n+' of '+N+' done':pl(N,'example');
 $('leS').innerHTML='<h1>'+esc(L.name)+'</h1>'+L.intro.map(t=>'<p>'+t+'</p>').join('')+(N?'':'<ul class="lr">'+L.sum.map(x=>'<li>'+x+'</li>').join('')+'</ul>')+'<div class="ll">'+L.steps.map((s,i)=>(s.g?'<h3>'+esc(s.g)+'</h3>'+(s.gt?'<p>'+s.gt+'</p>':''):'')+'<button data-i="'+i+'"><i>'+(i+1)+'</i><span>'+esc(s.n)+'</span>'+(g[i]>0?tick:'')+'</button>').join('')+(gl?'<button data-w class="lw"><span>Words used in this book</span><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>':'')+'</div>';$('leS').parentNode.scrollTop=0;if(n<N)leBtn(0,0,n?'Continue':'Start');else{E.end=true;leBtn(0,N,'Start the puzzles')}}
$('leS').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('.xs')){e.preventDefault();e.target.click()}};
$('leS').onclick=e=>{const x=e.target.closest('.xs');if(x&&LE&&LE.main)return leShow(+x.dataset.v);const b=e.target.closest('button');if(!b||!LE)return;if(b.dataset.w!==undefined)return leWords();if(b.dataset.i&&LE.i<0){LE.i=+b.dataset.i;leStep()}};
function leWords(){const E=LE;E.words=true;E.n++;lePage('end wd');$('leT').textContent='';$('leS').innerHTML='<div class="in"><h2>Words used in this book</h2><dl>'+LB[E.sid].gloss.map(([a,b])=>'<dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl></div>';$('leS').parentNode.scrollTop=0;leBtn(0,0,'Back to the lesson')}
const leLive=(E,n)=>LE===E&&E.n===n,leText=t=>'<p>'+t+'</p>',chessOf=f=>{if(!f)return new Chess();try{return new Chess(f)}catch(e){return new Chess(f,{skipValidation:true})}};
function leStep(){const E=LE,L=E.L,s=L.steps[E.i],n=++E.n,g=chessOf(s.f),pre=(s.pre||'').split(' ').filter(Boolean),N=L.steps.length;E.ok=E.end=E.words=E.bad=E.hint=false;E.p=0;E.main=null;E.u=(s.u||'').split(' ').filter(Boolean);lePage(E.rv?'rv':'');
 const me=(g.turn()==='w')===(pre.length%2===0)?'w':'b';let f0=g.fen(),F=pre.map(u=>{const m=uciMove(g,u);return[g.fen(),m]});E.me=me;leOff();
 if(E.rv){$('leT').textContent=E.rv.q.length+' left';E.say='';leSay(sideName(me)+' to play',leText('Find the idea of this example.'),'','Lesson review');leBtn(1,0,'',1);if(F.length>1){f0=F[F.length-2][0];F=F.slice(-1)}}
 else{$('leT').innerHTML=N>14?(E.i+1)+' of '+N:'<span>'+L.steps.map((x,i)=>'<i class="'+(i<=E.i?'o':'')+'"></i>').join('')+'</span>';if(s.look)leSay(s.h,leEx(s),'',s.w||leGroup(L,E.i));else leSay(s.n,leText(s.s),'',s.w||leGroup(L,E.i));E.say=s.s;leBtn(!s.look,0,'')}
 const go=(f,last,anim)=>{if(s.look){leB.set(f,{last,anim,orient:me});leMark(s,0);return leOver()}leSet(f,last,anim,me)};
 if(!F.length||calm())return go(g.fen(),F.length?[F[F.length-1][1].from,F[F.length-1][1].to]:null,null);
 leB.set(f0,{orient:me});const dt=F.length>12?230:F.length>3?360:0;let k=0;E.skip=F.length>6?()=>{k=F.length-1}:null;if(E.skip)$('bLeS').textContent='Skip';const next=()=>{if(!leLive(E,n))return;const[f,m]=F[k++];if(k===F.length){E.skip=null;$('bLeS').textContent='Show move';go(f,[m.from,m.to],m)}else{leB.set(f,{last:[m.from,m.to],anim:m});setTimeout(next,dt)}moveSfx()};setTimeout(next,E.rv?420:650)}
function leSet(f,last,anim,o){leB.set(f,{interactive:true,last:last?[last.from||last[0],last.to||last[1]]:null,anim,...(o?{orient:o}:{})});leMark(LE.L.steps[LE.i],LE.p);leB.onMove=leMove}
// what my move attacks, when my next move takes it: from the man that gives check to the king, and from the man that will take to its target. Only shown when there are two of them, as the reason why the move works
function leWhy(E,m){const a=E.u[E.p+2],g=leB.game,o=[];if(!a||!g.inCheck||E.L.steps[E.i].hl)return'';if(g.inCheck()){const k=g.findPiece?g.findPiece({type:'k',color:g.turn()})[0]:null;if(k)for(const s of g.attackers(k,g.turn()==='w'?'b':'w'))o.push(s+k)}const x=g.get(a.slice(2,4)),y=g.get(a.slice(0,2));if(x&&y&&x.color===g.turn()&&y.color!==x.color&&a.slice(2,4)!==m.to&&a.slice(2,4)!==(E.u[E.p+1]||'').slice(2,4))o.push(a.slice(0,4));return o.length>1&&o.length<4?[...new Set(o)].join(' '):''}
function leOver(){const E=LE,L=E.L,s=L.steps[E.i];E.ok=true;if(E.rv)return rvOver();const g=leGot(L).split('');g[E.i]='1';MP.ls={...MP.ls,[L.id]:g.join('')};if(LX[L.id+'.'+s.k]&&!(MP.lc||{})[L.id+'.'+s.k])lcGrade(L.id+'.'+s.k,E.bad?1:3);nowMP();if(!s.look){fx1('right');leSay(s.h,leEx(s),'',s.w||leGroup(L,E.i))}leAuto(E);leBtn(0,0,E.i+1<L.steps.length?'Next':'What to remember')}
// the explanation on the board: words in [ ] can be tapped, v holds what they show: p the position after that many half moves (none: the end) or f another position, u moves from there, b and r arrows (yours, theirs), q coloured squares
const leEx=(s,t=s.x)=>{let k=0;return'<p>'+t.replace(/\[([^\]]+)\]/g,(m,x)=>'<span class="xs" role="button" tabindex="0" data-v="'+(k++)+'">'+x+'</span>')+'</p>'};
// the first one plays by itself when the text has been there for a moment
function leAuto(E){const s=E.L.steps[E.i],n=E.n,g=chessOf(s.f);E.vn=0;E.vj=-1;for(const u of(s.pre||'').split(' ').filter(Boolean))uciMove(g,u);E.main=[[g.fen()],...E.u.map(u=>{const m=uciMove(g,u);return[g.fen(),m]})];if(s.from)E.main=[E.main[0],...E.fr];E.at=E.main;if(s.v&&!E.rv&&!s.look)setTimeout(()=>{if(leLive(E,n)&&!E.vn)leShow(0)},E.at[E.at.length-1][1].san.includes('#')?2300:1500)}
function leShow(j){const E=LE,s=E.L.steps[E.i],n=E.n,t=++E.vn,live=()=>leLive(E,n)&&E.vn===t,v=j===E.vj?null:s.v[j];E.vj=v?j:-1;for(const e of $('leS').querySelectorAll('.xs'))e.classList.toggle('on',+e.dataset.v===E.vj);leOff();
 // the way from the position on the board to the one that is wanted: back to where they part, then forward
 let to=E.main;if(v){to=v.f?[[v.f]]:E.main.slice(0,(v.p===undefined?E.main.length-1:v.p)+1);const g=chessOf(to[to.length-1][0]);to=[...to,...(v.u||[]).map(u=>{const m=uciMove(g,u);return[g.fen(),m]})]}
 const at=E.at;let c=0;while(c<at.length&&c<to.length&&at[c][0]===to[c][0])c++;const W=[],put=(p,anim)=>()=>{leB.set(p[0],{last:p[1]?[p[1].from,p[1].to]:null,anim})};
 if(!c||calm())W.push([put(to[calm()?to.length-1:0]),[to[calm()?to.length-1:0]],520]);else for(let i=at.length-1;i>=c;i--)W.push([put(at[i-1],{from:at[i][1].to,to:at[i][1].from}),at.slice(0,i),at.length-c>4?130:240]);
 if(W.length&&to.length>Math.max(c,1))W[W.length-1][2]=520;if(!calm())for(let i=Math.max(c,1);i<to.length;i++)W.push([()=>{put(to[i],to[i][1])();moveSfx();leMate()},to.slice(0,i+1),620]);
 const end=()=>{if(!v)return leMark(s,E.u.length);for(const[k,l]of v.q||[])for(const q of l){const e=$('leB').querySelector('[data-sq="'+q+'"]');if(e)e.insertAdjacentHTML('afterbegin','<i class="hq" style="background:'+HL[k]+'"></i>')}for(const[k,col]of[['r','#dc5148'],['b','#3f9be0']])for(const u of v[k]||[])$('leB').firstChild.insertAdjacentHTML('beforeend',arrowOn(leB,u,col))};
 const go=()=>{if(!live())return;const x=W.shift();if(!x)return end();x[0]();E.at=x[1];setTimeout(go,W.length?x[2]:330)};go()}
// at once after the move, as in the puzzles: the board draws a mated king lying down until mate() lets it fall
const leMate=()=>{if(leB.mate()&&M.set.fall)sfx('mate')};
function leMove(m){const E=LE,L=E.L,s=L.steps[E.i],n=E.n,u=m.from+m.to+(m.promotion||''),p=E.p,want=E.u[p],late=(ms,f)=>setTimeout(()=>{if(leLive(E,n))f()},ms),front=()=>E.rv?leFront():leSay(s.n,leText(E.say),'',s.w||leGroup(L,E.i));moveSfx();leB.lock();leOff();
 if(s.from?m.from===s.from:u===want||p+2>E.u.length&&m.san.includes('#')){if($('leS').querySelector('.no,.also'))front();leBtn(0,0,'');if(s.from)E.fr=[[leB.fen,m]];const ar=!E.rv&&(s.ar?s.ar[p]:s.from?'':leWhy(E,m)),r=s.from?s.rep:E.u[p+1];if(ar)late(230,()=>leDraw(ar));
  if(!r){leMate();return void late(420,()=>{leMark(s,p);leOver()})}
  return void late(ar?1250:620,()=>{const g=chessOf(leB.fen),x=uciMove(g,r);leDraw(s.from&&s.ar?s.ar.r:'');leB.set(g.fen(),{last:[x.from,x.to],anim:x});moveSfx();leMate();if(s.from)E.fr.push([g.fen(),x]);if(s.from||p+2>=E.u.length)return void late(520,()=>{leMark(s,p);leOver()});
   E.p=p+2;if(!E.rv){E.say=(s.m&&s.m[p+2])||'Finish it.';leSay(sideName(x.color)+' plays '+x.san,leText(E.say),'',s.w||leGroup(L,E.i))}leBtn(1,0,'',E.rv&&!E.hint);leSet(g.fen(),x,x)})}
 const w=(s.no||{})[p+':'+u],soft=w?w[0]==='!':((s.al||{})[p]||[]).includes(u);if(!soft){E.bad=true;sfx('no');leB.flash('no');leB.tint('bd')}
 leSay(soft?m.san+' is good too':'Not '+m.san,leText(w?w.replace('!',''):soft?'This example shows another move. '+(E.rv?'':E.say):E.rv?'Look again, or take a hint.':s.hint||E.say),soft?'also':'no');leMate();late(m.san.includes('#')?1700:soft?900:450,()=>leSet(leB.back,null,{from:m.to,to:m.from}))}
$('bLeS').onclick=()=>{const E=LE;if(!E||!E.rv&&E.i<0||E.ok)return;if(E.skip)return E.skip();if(!leB.interactive)return;E.bad=true;const s=E.L.steps[E.i];leB.play(s.from?leB.game.moves({square:s.from,verbose:true}).map(m=>m.from+m.to)[0]:E.u[E.p])};
$('bLeN').onclick=()=>{const E=LE;if(!E)return;if(E.rv)return rvTap();if(E.words)return leList();const L=E.L;if(E.i<0&&!E.end){E.i=leGot(L).includes('0')?leNext(L):0;return leStep()}if(E.end){leTook(L);if(E.from!=='open')return openMap(E.sid,E.from,E.c);const b=book(E.sid),q=b.rows.find(q=>q.l&&q.ch.i===E.c&&!rowDone(q))||b.rows.find(q=>q.l&&q.ch.i===E.c);return q?playRow(q,'open'):show('open')}
 if(E.i+1<L.steps.length){E.i++;return leStep()}E.end=true;lePage('end');leTook(L);if(!(MP.lc||{})[L.id])lcGrade(L.id,3);nowMP();fx1('done');const x=lcOf(E.sid,L.id).filter(k=>(MP.lc||{})[k]).map(k=>MP.lc[k][3]).sort((a,b)=>a-b)[0];leSay(L.name+', what to remember','<ul>'+L.sum.map(x=>'<li>'+x+'</li>').join('')+'</ul>'+(x?'<p class="muted lc">These examples come back for review under Lessons in the Tactics tab, the first ones '+whenTxt(x*MIN)+'.</p>':''));leBtn(0,1,E.from==='open'?'Start the puzzles':'Open the map')};
$('bLeA').onclick=()=>{if(LE){if(LE.rv)return rvKnow(1);LE.i=0;leStep()}};$('bLeC').onclick=()=>{if(LE)leList()};$('bLeX').onclick=()=>show(LE&&LE.from||'open');

// ---------- the lessons come back: their own review, apart from the puzzles ----------
// MP.lc {card: [S, D, last, due, times, forgotten]}, times in minutes. A card is an example ("r4.203") or what to remember from a lesson ("r4"). LX: card -> {sid, c, i}, i -1 for the second kind
let LX={},LP={sid:null,from:'tac'};const RVN=20;
function lxMake(){LX={};for(const sid in LB)for(const c in LB[sid].les){const L=LB[sid].les[c];L.steps.forEach((s,i)=>{if(!s.look&&!s.from&&!s.nr)LX[L.id+'.'+s.k]={sid,c:+c,i}});if(L.steps.length)LX[L.id]={sid,c:+c,i:-1}}}
const lcAll=sid=>Object.keys(MP.lc||{}).filter(k=>LX[k]&&PZ[LX[k].sid]&&(!sid||LX[k].sid===sid)),lcOf=(sid,id)=>Object.keys(LX).filter(k=>k===id||k.startsWith(id+'.')),lcDue=sid=>{const t=Date.now()/MIN;return lcAll(sid).filter(k=>MP.lc[k][3]<=t).sort((a,b)=>MP.lc[a][3]-MP.lc[b][3])};
// G 1 not known, 2 with a hint, 3 known. Back tomorrow at the earliest
function lcGrade(k,G){const now=Date.now(),o=(MP.lc||{})[k],m=memory(o?{S:o[0],D:o[1],last:o[2]*MIN}:null,G,now),d=G===1?1:ivlFor(m.S);MP.lc={...MP.lc,[k]:[+m.S.toFixed(3),+m.D.toFixed(3),Math.floor(now/MIN),Math.floor(dayStart(d)/MIN),(o?o[4]:0)+1,(o?o[5]:0)+(o&&G===1?1:0)]};nowMP();return d}
const lesDot=()=>{const b=$('tabs').querySelector('[data-v=tac]');if(b)b.classList.toggle('dot',lcDue().length>0)},anyLes=sid=>Object.keys(LB).some(s=>PZ[s]&&(!sid||s===sid)),lesSub=sid=>{const n=lcAll(sid).length,d=lcDue(sid).length;return d?d+' to review':n?'Nothing to review, next '+whenTxt(Math.min(...lcAll(sid).map(k=>MP.lc[k][3]))*MIN):'Play through the examples'};
const lesRow=sid=>'<svg class="bk" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/></svg><span>Lessons<small'+(lcDue(sid).length?' class="on"':'')+'>'+esc(lesSub(sid))+'</small></span><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
function openLess(sid,from){LP={sid,from};$('vLess').querySelector('.scroll').scrollTop=0;show('less')}
function renderLess(){const sid=LP.sid,A=lcAll(sid),d=lcDue(sid),t=Date.now(),N=Math.min(RVN,d.length),books=live().filter(s=>LB[s.id]&&PZ[s.id]&&(!sid||s.id===sid)),wk=[0,0,0,0,0,0,0];for(const k of A)for(let i=0;i<7;i++)if(MP.lc[k][3]*MIN<dayStart(i+1)){wk[i]++;break}
 let nx=null;for(const s of books)for(const c of Object.keys(LB[s.id].les).map(Number).sort((a,b)=>a-b)){const L=LB[s.id].les[c];if(!nx&&L.steps.length&&leCount(L)<L.steps.length)nx={sid:s.id,c,L}}LP.nx=nx;
 $('lsT').innerHTML='<h2>'+(d.length?d.length+' to review':A.length?'Nothing to review':'Lessons that stay')+'</h2><p>'+(d.length?'About '+Math.max(1,Math.round(N*.6))+' min'+(d.length>RVN?' for the first '+RVN:'')+', mixed from '+pl(new Set(d.map(k=>k.split('.')[0])).size,'lesson')+'.':A.length?'The next ones come '+whenTxt(Math.min(...A.map(k=>MP.lc[k][3]))*MIN)+'. '+pl(A.filter(k=>k.includes('.')).length,'example')+' so far.':'Take a lesson, and its examples come back here for review. First after a few days, then less and less often, just before you would forget them.')+'</p>';
 const mx=Math.max(4,...wk);$('lsW').hidden=!A.length;$('lsW').innerHTML=wk.map((x,i)=>'<div'+(i?'':' class="on"')+'><small>'+(x||'')+'</small><i style="height:'+Math.round(2+46*x/mx)+'px"></i><span>'+(i?dayTxt(i,{weekday:'short'}):'Today')+'</span></div>').join('');
 $('lsL').innerHTML=books.map(s=>'<h2 class="sec">'+esc(nameOf(s))+'</h2><div class="g panel">'+Object.keys(LB[s.id].les).map(Number).sort((a,b)=>a-b).map(c=>{const L=LB[s.id].les[c],N=L.steps.length,n=leCount(L),w=d.filter(k=>k===L.id||k.startsWith(L.id+'.')).length;return '<button class="row" data-b="'+s.id+'" data-c="'+c+'"><span>'+esc(L.name)+'</span><span'+(w?' class="on"':'')+'>'+(w?w+' to review':!N?'':n?n+' of '+N:pl(N,'example'))+'</span><span class="bar"><i style="width:'+(N?100*n/N:0)+'%"></i></span></button>'}).join('')+'</div>').join('');
 const b=$('bLsR'),a=!d.length&&A.length>4;b.hidden=!d.length&&!a&&!nx;b.className=(d.length||!A.length?'primary':'')+' go';b.querySelector('span').textContent=d.length?'Review '+N:nx?(a?'Next lesson':(A.length?'Next lesson, ':'Start with ')+nx.L.name):'Practise 10 anyway';$('bLsX2').hidden=!(a&&nx);lesDot()}
$('bLessX').onclick=()=>{if(LP.from==='set'&&LP.sid)openSet=LP.sid;show(LP.from)};
$('lsL').onclick=e=>{const b=e.target.closest('[data-c]');if(b)lesStart(b.dataset.b,+b.dataset.c,'less')};
$('bLsR').onclick=()=>{const d=lcDue(LP.sid);if(d.length)rvStart(d.slice(0,RVN));else if(LP.nx)lesStart(LP.nx.sid,LP.nx.c,'less');else rvStart(rvWeak(),true)};$('bLsX2').onclick=()=>rvStart(rvWeak(),true);
$('bLess').onclick=()=>openLess(null,'tac');$('sLess').onclick=()=>openLess(openSet,'set');
// ten to practise when nothing is waiting: the ones that are closest to being forgotten
const rvWeak=()=>{const t=Date.now();return lcAll(LP.sid).map(k=>[k,Math.pow(1+FACTOR*Math.max(0,t-MP.lc[k][2]*MIN)/DAY/MP.lc[k][0],DECAY)]).sort((a,b)=>a[1]-b[1]).slice(0,10).map(x=>x[0])};
// RV {q: cards left, n done, ok: known at once, seen: cards that have had their grade, free: changes nothing}
function rvStart(keys,free){LE={rv:{q:shuf(keys),n:keys.length,ok:0,seen:new Set(),free:!!free},n:0,i:0,from:'less'};rvCard();show('les')}
function rvCard(){const E=LE,k=E.rv.q[0],x=LX[k];E.k=k;E.L=lesOf(x.sid,x.c);E.sid=x.sid;E.c=x.c;E.i=x.i;if(x.i>=0)leStep();else rvRule()}
// what to remember: say it yourself first, then look
function rvRule(){const E=LE;E.n++;E.ok=E.end=E.shown=false;lePage('rv end');$('leT').textContent=E.rv.q.length+' left';leSay(E.L.name,leText('What do you remember from this lesson? How do you spot it, and what makes it work? Say it to yourself first.'),'','Lesson review');leBtn(0,0,'Show the answer')}
function rvShow(){const E=LE;E.shown=true;leSay(E.L.name,'<ul>'+E.L.sum.map(x=>'<li>'+x+'</li>').join('')+'</ul>','','Lesson review');leBtn(0,1,'I knew it')}
const leFront=()=>{const E=LE,s=E.L.steps[E.i];leSay(sideName(E.me)+' to play',leText(E.hint?E.p&&s.m&&s.m[E.p]||s.rs||s.s:'Find the idea of this example.'),'',E.hint?'Hint':'Lesson review')};
$('bLeH').onclick=()=>{const E=LE;if(!E||!E.rv||E.ok||E.hint)return;E.hint=true;leFront();leBtn(1,0,'',0)};
// the grade counts once in a round; what was not known comes again at the end of it
function rvGrade(G){const E=LE,R=E.rv,k=E.k;let d=0;if(!R.seen.has(k)){R.seen.add(k);if(G===3)R.ok++;if(!R.free)d=lcGrade(k,G)}R.q.shift();if(G===1)R.q.push(k);lesDot();
 return '<p class="nx '+(G===1?'n1':G===2?'n2':'n3')+'"><b>'+(G===1?'Not yet':G===2?'With a hint':'You knew it')+'</b>'+(G===1?' Once more at the end of this round.':d?' Next time '+whenTxt(dayStart(d))+'.':'')+'</p>'}
function rvOver(){leAuto(LE);const E=LE,s=E.L.steps[E.i],x=rvGrade(E.bad?1:E.hint?2:3);fx1('right');leSay(s.h,leEx(s,s.rx||s.x)+x,'',E.L.name+(s.w?', '+s.w:''));leBtn(0,0,'Next')}
function rvNext(){const E=LE,R=E.rv;if(R.q.length)return rvCard();R.fin=true;E.n++;E.ok=true;lePage('rv end');$('leT').textContent='';fx1('done');const d=lcDue(LP.sid).length,x=lcAll(LP.sid).map(k=>MP.lc[k][3]).filter(t=>t*MIN>Date.now()),nt=x.length?Math.min(...x):0,nn=x.filter(t=>t===nt).length;
 leSay(d?'Round done':'All done','<ul><li>'+R.ok+' of '+R.n+' known at once</li>'+(R.free?'<li>Extra practice, the plan stays as it was</li>':'')+(d?'<li>'+d+' more to review today</li>':nt?'<li>'+(nn===1?'1 comes':nn+' come')+' back '+whenTxt(nt*MIN)+'</li>':'')+'</ul>','','Lesson review');leBtn(0,0,d?'Review '+Math.min(RVN,d)+' more':'Done')}
function rvTap(){const E=LE,R=E.rv;if(R.fin){const d=lcDue(LP.sid);return d.length?rvStart(d.slice(0,RVN)):show('less')}if(E.i<0&&!E.ok){if(!E.shown)return rvShow();return rvKnow(3)}rvNext()}
function rvKnow(G){LE.ok=true;if(G===3)fx1('right');rvGrade(G);rvNext()}

// ---------- why? What follows after a move is played on the board, with arrows from the man that wins something ----------
let WY=null,wyT=0,wyN=0; // WY: {k: 'b' best move or 'y' the move of the game, l: the line that is shown, b, y: both lines, at}
const whyMe=v=>v.mate!==undefined?{m:v.mate}:{c:v.cp},whyPc=v=>Math.round(aPart(whyMe(v)))+'%';
// fen: before the move, us: the move and what follows, v: score for the side that makes the move, bad: the other side is the one that wins something
function whyLine(fen,us,v,bad,all){const me=fen.split(' ')[1],X=bad?foe(me):me,s=bad?1:0,L=aSans(fen,us,15);let n=s;
 // as long as something is taken. Then the line is quiet and the rest says nothing
 for(let i=s;i<L.length;i++){if(L[i].captured||L[i].promotion||L[i].san.includes('#')){if(i>8&&!(L[i].captured&&L[i].to===L[i-1].to))break;n=i+1}else if(i>=n+(n>s?2:4))break}
 const mated=L.length&&L[L.length-1].san.includes('#')&&v.mate!==undefined;if(all||mated&&L.length<=9)n=L.length;if(n<=s)n=Math.min(L.length,s+3);const m=L.slice(0,n),g=new Chess(fen),f=[fen],sum=[0];
 for(const x of m){g.move({from:x.from,to:x.to,promotion:x.promotion});f.push(g.fen());sum.push(sum[sum.length-1]+(x.color===X?1:-1)*((x.captured?VAL[x.captured]:0)+(x.promotion?VAL[x.promotion]-1:0)))}
 // the capture that wins: from there on the side stays ahead
 let w=-1,key=Math.min(n,s+1);if(sum[n]>0&&!mated){let i=n;while(i>0&&sum[i-1]>0)i--;w=i-1}const ar={},col=bad?'#d5483f':'#3f9be0';
 if(mated&&n===L.length)key=n;
 else if(w>=0){key=Math.max(1,w);if(w>=1)ar[w]=[m[w].from+m[w].to];
  // the move before that attacks it, and what else it attacks: a fork
  for(let i=w-1;i>=s;i--){const x=m[i];if(x.color!==X)continue;const h=new Chess(f[i+1]),t=[];for(const r of h.board())for(const c of r)if(c&&c.color!==X&&h.attackers(c.square,X).includes(x.to)){const j=m.findIndex((y,j)=>j>i&&y.color===X&&y.to===c.square),gone=m.findIndex((y,j)=>j>i&&y.from===c.square);if(c.type==='k'||j>0&&(gone<0||gone>j))t.push(c.square)}
   if(t.includes(m[w].to)){ar[i+1]=t.map(q=>x.to+q);key=i+1}break}}
 // in words: only what fits the score
 const a=whyMe(v),wv=a.m!==undefined?{m:me==='w'?a.m:-a.m}:{c:me==='w'?a.c:-a.c};let say=a.m===undefined?aWins(fen,us.slice(0,n),true):'';if(say){const by=say.startsWith('White')?'w':'b';if(by!==X&&!((by===me?1:-1)*a.c>50))say=''}
 return{f,m,v,key,ar,col,mat:!!say&&(!bad||say.startsWith(sideName(X))),say:say||aSay(wv)}}
// the answer to a wrong move, from Stockfish. null: no answer
async function refute(u){const Q=P,R=Q.rf=Q.rf||{};if(R[u])return R[u];const g=new Chess(Q.p.f);uciMove(g,u);if(g.isGameOver())return R[u]=whyLine(Q.p.f,[u],{cp:0},true);
 for(let k=0;k<2;k++){const E=Best(),w=Q.rv&&Q.rv[u];E.start();const r=w?{pv:w.pv,...(w.mate!==undefined?{mate:-w.mate}:{cp:-w.cp})}:await(E===Nova?E.eval(g.fen(),18,0):E.eval(g.fen(),22,1200));if(r&&r.pv)return R[u]=whyLine(Q.p.f,[u,...r.pv],r.mate!==undefined?{mate:-r.mate}:{cp:-r.cp},true);if(E===Best()&&!E.broken)return null}return null}
// ---------- play it out: after your move you go on against the best defence, until the material is won and safe, or mate. The other answers are played out the same way ----------
let PO=null; // {L: the line from the start of the puzzle (f positions, m moves, say), i: moves played, bad: the ones of mine that went wrong, busy, w: the other answer it belongs to (WI), sub: the text under the title, t1: timer, fast: what a tap does not wait for, j: what the engine says about the position}
const uciOf=m=>m.from+m.to+(m.promotion||''),poGain=(L,n)=>{const me=L.f[0].split(' ')[1];let s=0;for(const m of L.m.slice(0,n))s+=(m.color===me?1:-1)*((m.captured?VAL[m.captured]:0)+(m.promotion?VAL[m.promotion]-1:0));return s},poMate=L=>L.m[L.m.length-1].san.includes('#');
// the engine is shared: a question that was dropped is asked again. null: no answer
// It is asked in the background while you think, so it may take its time; Seek is a second engine, so nothing on the board has to wait
const ups=p=>!!P&&view==='play'&&(P.p===p||P.nxt===p),bEng=()=>looking||HOT||novaBad||Seek.broken?Best():Seek;
const D18=new Map(),d18Put=(f,r)=>{if(D18.size>500)D18.clear();D18.set(f,r)};
async function poAsk(f,p=P.p,ms=1100){await 0;if(D18.has(f))return D18.get(f);for(let t=0;t<40;t++){if(!P||P.p!==p)await cool(p);if(!ups(p))return null;const E=bEng();if(!(AN&&E===Best())&&!document.hidden){E.start();const d=E===Nova||E===Seek,r=await(d?E.eval(f,18,0):E.eval(f,22,ms));if(r&&r.pv&&r.pv.length){if(d)d18Put(f,r);return r}}await wait(150)}return null}
// where the line ends: at mate, or where the most has been won, nothing is taken for two half moves and it is not taken back later. A small thing far away does not count. 0: nothing to play out after move number min; -1: not seen far enough yet
const poHit=m=>!!m&&!!(m.captured||m.promotion),poSums=(M,me)=>{const S=[0];for(const m of M)S.push(S[S.length-1]+(m.color===me?1:-1)*((m.captured?VAL[m.captured]:0)+(m.promotion?VAL[m.promotion]-1:0)));return S};
// far: also half moves 12 to 15, but only for a piece or more
function poCut(f,us,min,far){const N=far?15:11,M=aSans(f,us,N+5),S=poSums(M,f.split(' ')[1]),h=i=>poHit(M[i]),mt=M.findIndex(m=>m.san.includes('#')),calm=n=>h(n-1)&&!h(n)&&!h(n+1);if(mt>=0&&mt<N)return mt+1>min?mt+1:0;if(M.length<N+3)return -1;
 let had=0,c=0;for(let n=1;n<=N;n++){if(n<=min){if(h(n-1)&&!h(n))had=Math.max(had,S[n]);continue}if(!calm(n))continue;let low=S[n];for(let k=n+1;k<=N+3;k++)if(k<N+3?calm(k):!h(N+3))low=Math.min(low,S[k]);if(low-had<.6*(S[n]-had))continue;
  if(S[n]-(c?S[c]:had)>=(n>11?3:c?n-c>4?2:1:had>0||n>7?2.5:1))c=n}
 return c}
// does the score v (from your side) promise much more than what is on the board after n half moves?
function poWorth(f,us,n,v){if(v.mate!==undefined)return v.mate>0&&!aSans(f,us.slice(0,n),n).some(m=>m.san.includes('#'));const b=f.split(' ')[1]==='b';let x=0;for(const c of playOn(f,...us.slice(0,n)).split(' ')[0]){const l=c.toLowerCase();if(VAL[l]&&l!=='k')x+=(c===l)===b?VAL[l]:-VAL[l]}return v.cp/100-x>=3.5}
const poGot=(f,us)=>poSums(aSans(f,us,us.length),f.split(' ')[1]).pop();
// the end of the line; when next to nothing is won there and much more is still to come, it may come a little later than usual
function poFar(f,us,min,v){const n=poCut(f,us,min);if(n<0||n&&poGot(f,us.slice(0,n))>=3||!poWorth(f,us,n||min,v))return n;const m=poCut(f,us,min,true);return m<0?-1:m>11?m:n}
// nothing is won by force: the best moves go on for three or four moves of mine and stop where it is quiet. a: at least so many half moves
function poRest(f,us,v,a=5){const M=aSans(f,us,16),S=poSums(M,f.split(' ')[1]),h=i=>poHit(M[i]),c=[7,9,5].filter(n=>n>=a&&n<=M.length),n=c.find(n=>!h(n-1)&&!h(n)&&!h(n+1)&&S[n]>=0)||c.find(n=>!h(n)&&S[n]>=0)||c.find(n=>!h(n))||(a>5&&a<=M.length?a:0);if(!n)return null;const L=whyLine(f,us.slice(0,n),v,false,true),b=f.split(' ')[1]==='b';L.q=true;L.say=aSay(v.mate!==undefined?{m:b?-v.mate:v.mate}:{c:b?-v.cp:v.cp});return L}
// null: nothing to play out; undefined: interrupted. Where the saved line stops the engine carries on
async function poLine(us,v,min=2,o,p=P.p){let twice=false;for(let k=0;;k++){if(o)o.us=us;const old=()=>{const n=poCut(p.f,us,min);return n>0?whyLine(p.f,us.slice(0,n),v,false,true):null},n=poFar(p.f,us,min,v);if(n>0)return whyLine(p.f,us.slice(0,n),v,false,true);if(k>4)return old();
  // the score says that much is won, but the line does not show it: one longer look at how
  if(!n){if(twice||min!==2||!(v.mate>0||v.cp>=250))return null;twice=true;const h=us.slice(0,2),f=playOn(p.f,...h);if(new Chess(f).isGameOver())return null;const r=await poAsk(f,p,2600);if(!r)return;us=[...h,...r.pv];continue}
  const f=playOn(p.f,...us);if(new Chess(f).isGameOver())return old();const r=await poAsk(f,p);if(!r)return;us=[...us,...r.pv.slice(0,8)]}}
const poKeep=(p,k,v)=>{p[k]=v;touch('pz~'+p.sid+'~'+Math.floor(p.i/CH))};
// found while you think and kept on the card (pl, '' = nothing to win), so the line is the same every time
const PF=new WeakMap(),poFind=p=>{if(p.pl!==undefined)return Promise.resolve(p.pl?whyLine(p.f,p.pl.split(' '),p.v,false,true):null);let q=PF.get(p);if(!q){const o={};q=poLine([p.u,...(p.n||'').split(' ').filter(Boolean)],p.v,2,o,p).catch(()=>undefined).then(L=>{if(L===undefined){PF.delete(p);return null}const R=L?null:poRest(p.f,o.us,p.v);if(R)p.pq=R.m.map(uciOf).join(' ');poKeep(p,'pl',L?L.m.map(uciOf).join(' '):'');return L});PF.set(p,q)}return q};
// ----- the other side plays like people of its rating (Maia), you play Stockfish's best
// ratings of both as they would be at Lichess: [yours, the opponent's]. Not known: the middle of your other games
const lvl=p=>{const T=y=>y.l.map(r=>GAMES.level(r,y.w,y.v));if(p.y.l)return T(p.y);const a=(PZ.mine||[]).filter(x=>x.y&&x.y.l).map(x=>T(x.y)[0]).sort((a,b)=>a-b),m=a.length?a[a.length>>1]:1500;return[m,m]};
// games that were read before the app kept the ratings: ask for them once. y.l = 0: there are none
let lvP=null,lvT=0;function levels(){if(lvP)return lvP;const a=(PZ.mine||[]).filter(p=>p.j&&p.y.l===undefined&&(p.y.w==='l'||p.y.w==='c')),id=p=>p.id.slice(1,p.id.lastIndexOf('-')),T=new Set(),put=(p,l)=>{p.y.l=l&&l[0]&&l[1]?l:0;T.add('pz~mine~'+Math.floor(p.i/CH))},turn=(p,r)=>r&&(p.f.split(' ')[1]==='w'?r:[r[1],r[0]]);
 for(const p of a){const g=MG.find(g=>g.i===id(p));if(g&&g.l)put(p,g.l)}const l=a.filter(p=>p.y.l===undefined);if(!l.length||inClaude()||navigator.onLine===false||Date.now()-lvT<6e4){if(T.size)touch(...T);return Promise.resolve()}lvT=Date.now();
 return lvP=(async()=>{const L=l.filter(p=>p.y.w==='l'),I=[...new Set(L.map(id))].map(i=>i.slice(1));try{for(let k=0;k<I.length;k+=300){const c=new Set(I.slice(k,k+300)),R=await GAMES.rated([...c]);for(const p of L)if(c.has(id(p).slice(1)))put(p,turn(p,R[id(p)]))}}catch(e){}
  const u=(MI.a.c||GM.a.c||{}).u,C=l.filter(p=>p.y.w==='c'),ym=p=>new Date(p.y.t*1000).toISOString().slice(0,7).replace('-','/');if(u)try{for(const m of[...new Set(C.map(ym))].sort().reverse().slice(0,24)){const R=await GAMES.ratedC(u,m);for(const p of C)if(ym(p)===m)put(p,turn(p,R[id(p)]))}}catch(e){}
  if(T.size)touch(...T)})().catch(()=>{}).then(()=>{lvP=null})}
// the positions of the game before the mistake, newest first: Maia plays better when it sees how things came about
const before=p=>{const g=MG.find(g=>g.i===p.id.slice(1,p.id.lastIndexOf('-')));if(!g)return[];const c=new Chess(),F=[c.fen()];for(const s of g.m.split(' ').slice(0,plyOf(p))){try{if(!c.move(s))return[]}catch(e){return[]}F.unshift(c.fen())}return F[0].split(' ')[0]===p.f.split(' ')[0]?F.slice(1,8):[]};
// what the other side plays, [[move, how likely]…], the most likely first. F: the positions, newest first. null: Maia does not answer
async function mxAsk(F,e){const m=new Chess(F[0]).moves({verbose:true}).map(uciOf),x=m.length?await Maia.ask(F,m,e[1],e[0]):null;return x&&m.map((u,i)=>[u,x[i]]).sort((a,b)=>b[1]-a[1])}
const mxTop=async(p,f,n,ms)=>{for(let t=0;t<40&&ups(p);t++){await cool(p);if(!ups(p))return null;const E=bEng(),new19=E===Nova||E===Seek;if(!(AN&&E===Best())&&!document.hidden){E.start();const j=new19?E.best(f,n,12,0):E.best(f,n,18,ms);while(!j.done&&ups(p))await wait(30);const l=j.sn||[];
 if(j.done&&l.length&&!j.dead&&new19){const A=await mxFull(p,f,l,E);if(A)return A}else if(j.done&&l.length&&(!j.dead||j.at>=9)&&!new19)return l}await wait(150)}return null};
async function mxFull(p,f,l,E){const D=GAMES.drop,a=D18.get(f)||await E.eval(f,18,0);if(!a||!a.pv||!a.pv.length||!ups(p))return null;d18Put(f,a);jgSave(jgKey(f,'='),a.mate!==undefined?'m'+a.mate:'c'+a.cp,p);const A=[a,...l.filter(x=>x.pv[0]!==a.pv[0])];A.ok=[a,...A.slice(1).filter(x=>D(l[0],x)<=GAMES.FINE)];return A}
// the answers that reached depth 18: the best one, and those that were weighed before
const mxSure=(p,f,ok)=>ok.filter((x,i)=>!i||jgOf(f,x.pv[0],p)===1).map(x=>x.pv[0]).join(' ');
// your right move is played: up to three answers that at least one in ten would play. The best answer is not one of them, it comes last as the correct line. The most likely one always counts, the others when they are a mistake to punish or when only a few moves of yours are right.
// Kept on the card: wi (the answers) and mp {e: ratings as at Lichess, r: the opponent's rating as shown, g: guessed, m: {answer: percent}}. false: no Maia, null: interrupted
const FOUND=new WeakMap(); // what is found so far: {l: replies, tell: who wants to know}
async function mxRepl(p){FOUND.delete(p);const D=GAMES.drop,f=playOn(p.f,p.u);if(new Chess(f).isGameOver())return[];if(p.y.l===undefined&&levels())await Promise.race([levels(),wait(1500)]);
 const e=lvl(p),T=await mxAsk([f,p.f,...before(p)],e);if(!ups(p))return null;if(!T)return false;
 if(!p.n){const r=await poAsk(f,p);if(!r)return null;p.n=r.pv.slice(0,8).join(' ')}
 let tried=0;const top=p.n.split(' ')[0],m={},out=[];for(const[u,x]of T)if(x>=.005||u===top)m[u]=Math.round(100*x);const mp={e,r:p.y.l?p.y.l[1]:0,g:p.y.l?0:1,m};
 for(const[u,x]of T.slice(0,7)){if(x<.095||out.length>2)break;if(u===top)continue;const g=new Chess(f),q=uciMove(g,u);if(g.isGameOver())continue;const h=g.fen(),A=await mxTop(p,h,6,700);if(!A)return null;
  const ok=A.ok||A.filter(y=>D(A[0],y)<=GAMES.FINE),b=ok[0].pv[0],slip=D(A[0],p.v)>=.07;if(out.length+tried&&(A.length>1&&ok.length===A.length||ok.length>3&&!slip))continue;tried=1;
  const w=[0,u,A.ok?mxSure(p,h,ok):ok.map(y=>y.pv[0]).join(' '),whyLine(h,ok[0].pv,ok[0],false).say.replace('a rook and a rook','two rooks').replace('a queen and a queen','two queens')+'.'];
  // a forced or plain recapture is only worth it when the game goes on from there
  if(A.length<2||q.captured&&b.slice(2,4)===u.slice(2,4)){p.mp=mp;const L=await wlFind(p,w);if(!ups(p))return null;if(!L||L.q){tried=0;continue}}
  out.push(w);p.mp=mp;const t=FOUND.get(p)||{};t.l=out;FOUND.set(p,t);if(t.tell)t.tell(out)}
 p.mp=mp;return out}
// how many people play this move, in words
const mxPct=(p,u,many,one)=>{if(!p.mp)return'';const n=p.mp.m[u]||0,r=p.mp.r&&Math.round(p.mp.r/50)*50;return n?n+' % of '+(r?r+'-rated players':'players at your level')+many:(r?'Hardly any '+r+'-rated player':'Hardly anyone at your level')+one};
// a line that is still being found: past(n) waits until it is longer than n half moves or finished
const mxRun=f=>{let w=[];const R={us:null,v:null,fin:false,L:undefined},tick=()=>{const a=w;w=[];a.forEach(r=>r())};R.past=async n=>{while(!R.fin&&!(R.us&&R.us.length>n))await new Promise(r=>w.push(r))};R.all=f((us,v)=>{R.us=us.slice();R.v=v;tick()}).catch(()=>undefined).then(L=>{R.fin=true;R.L=L;tick();return L});return R};
// us: the moves so far, the last one is yours; v: the score before it; pv: what Stockfish sees after it. The line goes on while something can be won by force or pieces are being traded, and up to a mistake of the other side within its next three moves that you can use. null: it ends where it is, undefined: interrupted
async function mxLine(p,us,v,pv,tell){us=us.slice();const D=GAMES.drop,H=before(p),F=[p.f],g=new Chess(p.f),e=p.mp.e,sc0=v;let sc=v,won=false,mv=null,stop=0,scS=v,far=null,hasS=false;for(const u of us){mv=uciMove(g,u);F.unshift(g.fen())}
 // stop: so far nothing happens after that many half moves. What comes then is only kept when a mistake turns up
 for(;;){const n=us.length;if(g.isGameOver()){won=g.isCheckmate();if(won)stop=0;break}
  if(!pv||!pv.length){const r=await poAsk(F[0],p,900);if(!r)return;pv=r.pv;sc=r.mate!==undefined?{mate:-r.mate}:{cp:-r.cp}}
  const end=()=>n>5&&poGot(p.f,us)<3?poFar(p.f,[...us,...pv],3,sc):poCut(p.f,[...us,...pv],3);let c=end();for(let k=0;c<0&&k<(!stop?2:n>5?1:0);k++){const h=playOn(p.f,...us,...pv);if(new Chess(h).isGameOver())break;const r=await poAsk(h,p,900);if(!r)return;pv=[...pv,...r.pv.slice(0,8)];c=end()}if(c<0)c=poCut(p.f,[...us,...pv],3);
  if(c>0&&c<=n){won=true;stop=0;break}const has=()=>{const S=poSums(aSans(p.f,[...us,...pv],n+4),p.f.split(' ')[1]);return S[n]>=3&&Math.min(...S.slice(n))>=Math.max(3,.6*S[n])};if(n>=15||n>=11&&c<=n){won=has();break}if(n===11)far=[us.slice(),sc];if(c>0&&stop){stop=0;if(tell&&n<12)tell(us,sc0)}
  const T=await mxAsk([...F,...H],e);if(!T)return;const r=uciMove(g,T[0][0]);if(g.isGameOver())break;const f=g.fen();if(!(c>0)&&!stop){stop=n;scS=sc;hasS=has()}const A=await poAsk(f,p,stop?600:900);if(!A)return;
  if(stop){if(D(A,sc)>=.07||n===stop&&mv.captured&&r.captured&&r.to===mv.to)stop=0;else if(n>=7)break}
  us.push(T[0][0],A.pv[0]);F.unshift(f);mv=uciMove(g,A.pv[0]);F.unshift(g.fen());pv=A.pv.slice(1);sc=A;if(tell&&!stop&&us.length<12)tell(us,sc0)}
 // the win did not come after all: back to the usual end
 if(!won&&far)[us,sc]=far;
 if(stop){us=us.slice(0,stop);sc=scS;won=hasS}
 if(us.length<=3)return null;const L=whyLine(p.f,us,sc0,false,true);if(!won){L.q=true;const b=p.f.split(' ')[1]==='b';L.say=aSay(sc.mate!==undefined?{m:b?-sc.mate:sc.mate}:{c:b?-sc.cp:sc.cp})}return L}
// the same for the other answers: wl {answer: [score, the line, 1 when nothing was won in it]}
const WF=new WeakMap(),wlRun=(p,x)=>{const k=x[1],best=x[2].split(' ')[0],o=(p.wl||{})[k];if(o&&(!o[1]||o[1].split(' ')[2]===best)){const L=o[1]?whyLine(p.f,o[1].split(' '),wlV(o[0]),false,true):null;if(L&&o[2]){L.q=true;L.say=o[3]||L.say}return{fin:true,L,past:async()=>{},all:Promise.resolve(L)}}
 const M=WF.get(p)||WF.set(p,new Map()).get(p),id=k+best;let R=M.get(id);if(!R){R=mxRun(async tell=>{const r=await poAsk(playOn(p.f,p.u,k),p);if(!r)return;const v=r.mate!==undefined?{mate:r.mate+(r.mate>0?1:0)}:{cp:r.cp},same=r.pv[0]===best,L=p.mp?await mxLine(p,[p.u,k,best],v,same?r.pv.slice(1):null,tell):await poLine([p.u,k,...(same?r.pv.slice(0,10):[best])],v,3,undefined,p);if(L===undefined)return;poKeep(p,'wl',{...p.wl,[k]:[v.mate!==undefined?'m'+v.mate:v.cp,L?L.m.map(uciOf).join(' '):'',...(L&&L.q?[1,L.say]:[])]});return L});R.all.then(L=>{if(L===undefined)M.delete(id)});M.set(id,R)}return R},wlFind=(p,x)=>wlRun(p,x).all.then(L=>L||null),wlV=s=>typeof s==='string'?{mate:+s.slice(1)}:{cp:s};
// the line of O as far as it is known, longer than n half moves or finished
let HOT=0;const cool=async p=>{while(HOT&&ups(p))await wait(40)};
const poGrow=async(O,n)=>{const p=P.p,R=O.run;HOT++;try{await R.past(n)}finally{HOT--}return R.fin?R.L||null:whyLine(p.f,R.us,R.v,false,true)};
const poIs=()=>isMis(P.p)&&P.p.j&&P.p.v&&!P.p.guest&&!CK,poAny=p=>p.pl!==''||poOther(p)!==false,brN=p=>{const l=p.wi&&wiAll(p,p.wi);return l?l.length:null},brCan=()=>poIs()&&!P.sol&&P.u[0]===P.p.u&&brN(P.p)>0&&!board.game.isGameOver(),poCan=()=>poIs()&&!P.sol&&poAny(P.p)&&!board.game.isGameOver();
// the best line is always played, except in endgames, where one move is all, as at Lichess. When it wins nothing by force it goes on for some of the best moves (pq)
function poOther(p){return!isEnd(p)}
async function poQuiet(p,f){return isEnd(p)?null:f()}
// all of it is worked out while you think: the line, the other answers, and their lines
async function poAhead(p){if(P&&P.p===p&&p.y&&p.y.l===undefined)levels();await poAll(p);const n=nextUp();if(P&&P.p===p&&n&&n!==p&&isMis(n)&&n.j&&!n.guest&&!CK){P.nxt=n;mxFit(n);await poAll(n)}}
async function poAll(p){if(isEnd(p))return;const l=await repl(p);if(!ups(p)||!isMis(p)||p.guest||!p.v)return;for(const[j,x]of(wiAll(p,l||[])||[]).entries()){if(j===1)await poFind(p);if(!ups(p))return;await wlFind(p,x);if(!ups(p))return}await poFind(p)}
// the puzzle after this one, if it is known already: it gets ready while you are busy with this one
const nextUp=()=>!P||CK?null:GR?GR.l[GR.i+1]:RN?RN.l[RN.i+1]:free||only==='xrev'?null:nextPuzzle(P.p);
const KEEP=L=>L&&L.q?'Keep going with the best moves.':L&&poMate(L)?'Keep going until it is mate.':'Keep going until you have won something.';
function poOpen(){const O=PO={L:null,i:1,v:P.p.v,bad:new Set(),busy:true,sub:($('pMsg').querySelector('.msg span')||{}).textContent||''},V=$('vPlay'),fr=$('fWi').hidden,b0=P.best[0];if(b0&&b0.E&&!b0.done)b0.E.drop(b0);clearTimeout(wyT);wTok++;board.onMove=null;
 V.classList.remove('wl','wd');V.classList.add('wi','po');$('wiB').hidden=$('fWi').hidden=false;$('fDone').hidden=true;$('pInfo').scrollTop=0;poFoot();if(fr)rise($('fWi'));$('wiB').innerHTML='';return O}
// your right move is the point where everything branches: the other answers one after the other, and the correct line last. Not found in time: the line first, as with another good move
async function brGo(){const p=P.p,O=poOpen(),t=Date.now();P.ml=true;let done=false,said=false,lk=()=>{};repl(p).then(()=>done=true);poSay('Good move','');
 while(PO===O&&!P.aq&&!done){if(!said&&Date.now()-t>250){said=true;lk=look1(P.mv[0]);poSay('Evaluating '+P.mv[0].san,'Looking for '+sideName(foe(P.me))+'’s replies…')}await wait(30)}
 lk();if(PO!==O)return;if(P.aq&&P.aq.length){fx1('right');if(said)poSay('Good move','');return poWait(Math.max(said?200:350,560-(Date.now()-t)),()=>P.aq.length?wiGo(P.aq[0]):mlGo())}P.ml=false;poDrop();poStart(0,true)}
// back to your move the way it came, a short rest, and then the correct line
function mlGo(){const tr=trail(),b=P.fens[1],my=P.mv[0];P.ml=false;poDrop();e6Off();board.calmDown();aDraw('');Engine.clear();WI=null;$('pLeft').textContent=poAny(P.p)?P.p.mp?'Best defence':'Correct line':P.left;let T=0;
 if(board.fen!==b){board.onMove=null;if(calm()||document.documentElement.classList.contains('noslide'))board.set(b,{last:[my.from,my.to]});else{WFR=tr;const s=way(P.mv.slice(0,1)),st=s&&s.length>1?Math.min(190,900/(s.length-1)):190;T=board.set(b,{steps:s,beat:[st,st*.95]})||0;const Q=P;setTimeout(()=>{if(P===Q&&PO&&!PO.w&&PO.i===1&&PO.back)board.set(b,{last:[my.from,my.to]}),PO.fast&&(board.onBusy=PO.fast)},T)}}
 poStart(T+350)}
async function poStart(T=0,snd){const p=P.p,O=poOpen(),main=P.u[0]===p.u,h=T&&poAny(p)?p.mp?'Now the best defence':'Now the correct line':'Good move';O.back=!!T;
 const t=Date.now();if(main&&p.pl)O.L=await poFind(p);else{poSay(h,'');let lk=()=>{};const n=setTimeout(()=>{if(PO!==O||O.L)return;if(snd)lk=look1(P.mv[0]);poSay(snd?'Evaluating '+P.mv[0].san:h,'Looking at how it goes on…')},250),o={};let L=main?await poFind(p):await poLine([P.u[0]],p.v,2,o);if(!L&&PO===O)L=await poQuiet(p,()=>main?p.pq?poRest(p.f,p.pq.split(' '),p.v,p.pq.split(' ').length):null:o.us?poRest(p.f,o.us,p.v):null);clearTimeout(n);lk();if(PO!==O)return;O.L=L}
 if(PO!==O)return;if(snd&&O.L)fx1('right');const w=Date.now()-t;if(!O.L)return T?poWait(Math.max(0,T-w),()=>{board.set(P.fens[1],{last:[P.mv[0].from,P.mv[0].to]});poEnd()}):poEnd();poSay(h,KEEP(O.L));poWait(Math.max(350,560-w,T-w),poFoe)}
function poFoot(){$('fWi').classList.add('two');$('bWiS').hidden=false;$('bWiS').disabled=true;$('bWiX').textContent='Skip the rest';$('bWiX').classList.remove('primary')}
// a tap on the board does not wait for the pause
function poWait(ms,f){const O=PO,go=O.fast=()=>{clearTimeout(O.t1);O.fast=null;board.onBusy=null;if(PO===O)f()};O.t1=setTimeout(go,ms);board.onBusy=go}
// the moves so far. Only new ones are added, nothing else moves
const mvRow=(f,M)=>{const b0=f.split(' ')[1]==='b'?1:0;return M.map((m,i)=>'<b>'+(!((i+b0)%2)||!i?'<span>'+label(i,'').trim()+'</span>':'')+esc(m.san)+'</b>').join('')};
function poMvs(){const O=PO,e=$('wiB').querySelector('.pm'),M=O.L?O.L.m.slice(0,O.i):[];if(!e)return;const n=e.children.length;if(M.length>n)e.insertAdjacentHTML('beforeend',M.map((m,i)=>mvRow(P.p.f,M.slice(0,i+1)).split('</b>')[i]+'</b>').slice(n).join('').replaceAll('<b>','<b class="n">'))}
// the panel stays where it is, and the words change only when there is something new to say
function poSay(h,t,c,x){const b=$('wiB'),e=b.querySelector('.in'),n='<div class="in"><h2'+(c?' class="'+c+'"':'')+'>'+esc(h)+'</h2><p>'+(esc(t)||'&nbsp;')+'</p>'+(x||'')+'</div>';if(!b.querySelector('.pm'))b.innerHTML=n+'<div class="pm"></div>';else if(e._k!==h+'|'+t)e.outerHTML=n;b.querySelector('.in')._k=h+'|'+t;poMvs()}
function poFoe(){const O=PO,L=O.L;if(O.i>=L.m.length)return poEnd(true);const m=L.m[O.i];O.i++;const last=O.i>=L.m.length;board.set(L.f[O.i],{last:[m.from,m.to],anim:m,interactive:!last});moveSfx();if(O.i===2&&!O.w&&P.p.mp&&P.u[0]===P.p.u)poSay(sideName(foe(P.me))+' plays '+m.san,poMate(L)?'The best defence. '+KEEP(L):(P.p.mp.m[uciOf(m)]>=Math.max(9,...Object.values(P.p.mp.m))?'The best and most common defence. ':'The best defence. ')+mxPct(P.p,uciOf(m),' find it.',' finds it.'));else poSay('Your move',KEEP(L));if(last)return poLast(260);O.busy=false;$('bWiS').disabled=false;board.onMove=poMove;O.j=ponder(L.f[O.i])}
const poQuit=()=>{const j=PO&&PO.j;if(j&&!j.done)j.E.drop(j)};
// a small turning sign on the piece that was moved, while Stockfish looks at the move
function look1(m){const q=document.querySelector('#board [data-sq="'+m.to+'"]'),e=document.createElement('i');if(!q)return()=>{};e.className='jdg';e.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 5a7 7 0 0 1 7 7"/></svg>';q.append(e);return()=>e.remove()}
// what the best move is worth is worked out while you think, once for each position
const ponder=f=>{const w=jgWorth(f),E=Best(),me=P;if(w)return{E,done:true,a:Promise.resolve(w)};E.start();const x=E.exact(f);x.E=E;x.a.then(v=>{if(v&&P===me)jgSave(jgKey(f,'='),v.mate!==undefined?'m'+v.mate:'c'+v.cp)});return x};
// the same measure as for your first move: {pv, v} when it is just as good
async function poGood(u,h,j=PO.j,f0=PO.L.f[PO.i],gone=(O=>()=>PO!==O)(PO)){const o=jgOf(f0,u);if(o===0)return null;if(o===2)return{mid:true};
 let a=o===1||jgWorth(f0),b=null;for(let k=0;k<6&&!(a&&b)&&!gone();k++){a=a||await(!k&&j&&!j.dead&&j.a||ponder(f0).a);if(gone())return;const E=Best();E.start();b=b||await E.exact(h).a;if(!a||!b)await wait(120)}
 if(b)ANS.set(h,b);if(!a||!b||gone())return null;const v=b.mate!==undefined?{mate:-b.mate}:{cp:-b.cp},z=o===1?1:jgPut(f0,u,GAMES.drop(a,v));return z===1?{pv:[u,...(b.pv||[])],v}:z?{mid:true}:null}
async function poMove(m){const O=PO,L=O.L,i=O.i,u=uciOf(m),id=uciOf(L.m[i]),head=L.m.slice(0,i).map(uciOf),shown=O.shown;O.shown=false;moveSfx();board.lock();aDraw('');O.busy=true;$('bWiS').disabled=true;let nl=u===id?L:null,also=false,mid=false;
 if(!nl&&m.san.includes('#'))nl=whyLine(P.p.f,[...head,u],{mate:1},false,true);
 if(!nl){const slow=setTimeout(()=>{if(PO===O)poSay('Evaluating '+m.san,'')},300),lk=look1(m),g=await poGood(u,board.fen);lk();if(PO!==O)return clearTimeout(slow);
  if(g&&g.mid)also=mid=true;else if(g&&O.w&&P.p.mp){also=true;const p=P.p,R=mxRun(tell=>mxLine(p,[...head,u],g.v,g.pv.slice(1),tell));await R.past(i+1);if(PO!==O)return clearTimeout(slow);const x=R.fin?R.L:whyLine(p.f,R.us,R.v,false,true);
   // it ends here without a gain although the other move wins something: then it only counts as good
   if(x&&!(R.fin&&x.m.length===i+1&&x.q&&!L.q)){nl=x;O.run=R}}
  else if(g){also=true;const o={};let x=await poLine([...head,...g.pv],g.v,O.w?3:2,o).catch(()=>null);if(PO!==O)return clearTimeout(slow);if(L.q&&!(x&&x.m.length>i&&uciOf(x.m[i])===u)&&o.us)x=poRest(P.p.f,o.us,g.v,Math.max(5,i+1));if(x&&x.m.length>i&&uciOf(x.m[i])===u)nl=x}clearTimeout(slow)}
 // the end of what is known so far: wait for more
 if(nl===L&&O.run&&i+1>=nl.m.length){let lk=()=>{};const slow=setTimeout(()=>{if(PO===O){lk=look1(m);poSay('Evaluating '+m.san,'Looking at how it goes on…')}},400),x=await poGrow(O,i+1);clearTimeout(slow);lk();if(PO!==O)return;if(x&&x.m.length>i)nl=x}
 if(nl){poQuit();O.L=nl;O.i=i+1;const end=O.i>=nl.m.length;if(!shown&&!end)fx1('right');if(board.mate()&&M.set.fall)sfx('mate');poSay('Your move',also?m.san+' works just as well.':KEEP(nl));if(end)return poLast(110);return poWait(480,poFoe)}
 // a good move that does not win anything here costs nothing
 const bad=()=>poSay('Not '+m.san,'The arrow shows the move. Play it and go on.','no',whyB),h=board.fen,back=a=>{if(PO!==O||WQ)return;clearTimeout(O.t1);board.set(L.f[i],{last:[L.m[i-1].from,L.m[i-1].to],anim:{from:m.to,to:m.from},interactive:true,...a});board.onMove=poMove;O.busy=false;O.fast=null;$('bWiS').disabled=false;if(!also)aDraw(aArrow(id,'#3f9be0'))};
 if(mid)poSay(m.san+' is good','But there is a better move. Look for it.');else if(also)poSay(m.san+' is good too',poMate(L)?'But there is a mate here.':L.q?'But another move goes on here.':'But another move wins the material here.');else{poMiss(i);sfx('no');board.flash('no');board.tint('bd');bad();BW={f:L.f[i],h,m,pre:L.m.slice(0,i),was:jgWorth(L.f[i]),t:'Not '+m.san,back(a){if(PO!==O)return;$('wiB').innerHTML='';bad();back(a)}}}
 O.t1=setTimeout(back,also?900:450);board.onBusy=()=>back()}
// the first move and the first move against another answer decide Again; a miss further on makes it Hard
const poCl=()=>!P.miss&&!P.help&&!P.arBad&&!P.lm;
function poMiss(i){PO.bad.add(i);P.lm=true;if(!P.keep&&P.grade===3)setGrade(2)}
function poDrop(){const O=PO;if(!O)return;poQuit();clearTimeout(O.t1);PO=null;board.onBusy=null;aDraw('');$('bWiS').disabled=false;$('vPlay').classList.remove('po')}
function poOff(){if(!PO)return;poDrop();$('vPlay').classList.remove('wi');$('wiB').hidden=$('fWi').hidden=true}
const poTitle=L=>L.q?/ is winning$/.test(L.say)?'You are winning':'Line finished':poMate(L)?'Checkmate':/^(White|Black) wins /.test(L.say)?L.say.replace(/^(White|Black) wins /,'You won '):'Line finished';
// the piece lands, the board lights up, and the page changes while the light stands still, so that neither holds up the other
function poLast(ms){const O=PO;O.t1=setTimeout(()=>{if(PO!==O)return;if(!O.w){O.fin=true;poFin(poCl(),O.L)}O.t1=setTimeout(()=>{if(PO===O)poEnd(true)},O.w?0:130)},ms)}
function poFin(clean,L){board.flash(clean?'win':'ok','q');if(!L||!poMate(L)||!M.set.fall)sfx(clean?'win':'ok')}
function poEnd(all){const O=PO;if(!O)return;if(O.w)return wlEnd(all);P.ml=false;const L=O.L,n=O.bad.size,clean=poCl(),tr=L?L.m.slice(0,O.i):P.mv.slice();if((all||!L)&&!O.fin)poFin(clean,L);poOff();$('fDone').hidden=false;$('pLeft').textContent=P.left;$('pInfo').scrollTop=0;if(P.aq)arRow();rise($('fDone'));rise($('pAfter'));if(!L)return P.shw?whyRun(WY.b,WY.at,i=>whyAt(i),700):0;
 if(all&&n)L.note=pl(n,'missed move')+' in the line';WY.b=L;if(WY.k==='b')WY.l=L;WY.alt=P.u[0]!==P.p.u;WY.at=-9;WFR=tr;whyAt(tr.length);if(!all)return;
 msg(clean?'win':'',poTitle(L),O.sub);rise($('pMsg'))}
// ----- the other answers. Your first move against it was right: go on until something is won
async function wlGo(W,m,u){e6Off();const p=P.p,x=P.wi[W.j],O=PO={L:null,i:3,w:W,bad:new Set(),busy:true};W.a=m;W.e=board.fen;$('vPlay').classList.add('po');poFoot();P.wiS.add(W.j);
 let lk=()=>{};const t=Date.now(),n=setTimeout(()=>{if(PO!==O||O.L)return;lk=look1(m);poSay('Evaluating '+m.san,'Looking at how it goes on…')},250),o=(p.wl||{})[x[1]],R=O.run=isEnd(p)?null:u===x[2].split(' ')[0]?wlRun(p,x):mxRun(tell=>p.mp?mxLine(p,[p.u,x[1],u],o?wlV(o[0]):p.v,null,tell):poLine([p.u,x[1],u],o?wlV(o[0]):p.v,3)),L=R?await poGrow(O,3):null;clearTimeout(n);lk();if(PO!==O)return;O.L=L||null;fx1('right');if(!L)return wlEnd();poSay('Your move',KEEP(L));poWait(Math.max(250,480-(Date.now()-t)),poFoe)}
function wlEnd(all){const O=PO,L=O.L,W=O.w,n=O.bad.size;if(L)W.L={f:L.f.slice(0,O.i+1),m:L.m.slice(0,O.i)};if(all&&L){if(!poMate(L)||!M.set.fall)fx1('right');W.a=L.m[O.i-1];W.e=L.f[O.i]}else if(L){W.a=L.m[O.i-1];W.e=L.f[O.i]}poDrop();board.lock();board.onMove=null;wiDone(W,all&&L?poTitle(L):'Right, '+W.a1.san,all&&L?n?pl(n,'missed move')+' in the line.':'':wlSay(W))}
// nothing more to play: only what is on the board already counts as won
function wlSay(W){const p=P.p,x=P.wi[W.j],o=(p.wl||{})[x[1]];if(!o)return x[3];const l=whyLine(p.f,[p.u,x[1],uciOf(W.a1)],wlV(o[0]),false,true);return l.say.replace('a rook and a rook','two rooks').replace('a queen and a queen','two queens')+'.'}
function whyOff(){WQ=null;poOff();clearTimeout(wyT);wyN++;WY=null;$('fWhy').hidden=true}
// the last bad move: {f, h: the position before and after it, m: the move, pre: the moves before, was: what the position was worth, t: the title, back(how): the board and the words as they were}
let BW=null,WQ=null; // WQ: the explanation that is open: {c: the bad move, l: the line, at, ft: the buttons that come back}
const ANS=new Map(),whyB='<button class="why" data-why>Why?</button>';
const wqOff=()=>{const o=WQ;if(!o)return;WQ=null;wyN++;clearTimeout(wyT);o.lk();aDraw('');$('fWhy').hidden=true;o.ft.forEach(e=>e.hidden=false)};
function wqBack(){const o=WQ;if(!o)return;wqOff();const k=o.at;let a={anim:undefined};if(k===1)a={anim:{from:o.c.m.to,to:o.c.m.from}};else if(k>1){WFR=o.l.m.slice(0,k);a={anim:undefined,steps:way([])}}o.c.back(a)}
function wqSay(t){const o=WQ,c=o.c,l=o.l,b=WI||PO?$('wiB'):$('pMsg'),M=[...c.pre,...(l?l.m:[c.m])],n=c.pre.length,b0=P.p.f.split(' ')[1]==='b'?1:0;
 b.innerHTML=(WI||PO?'<div class="in"><h2 class="no">'+esc(c.t)+'</h2><p>'+esc(t)+'</p>':'<div class="msg no"><b>'+esc(c.t)+'</b><span>'+esc(t)+'</span>')+'<div class="pm wq">'+M.map((m,i)=>{const k=i-n+1,nr=!((i+b0)%2)||!i?'<span>'+label(i,'').trim()+'</span>':'';return k<1?'<b class="pr">'+nr+esc(m.san)+'</b>':'<b>'+nr+'<button data-q="'+k+'">'+esc(m.san)+'</button></b>'}).join('')+'</div></div>';wqCur()}
// nothing is taken: then the reason is what the best move would have given
function wqTxt(l,w,c){const pc='Winning chance '+whyPc(w)+(c.was?', it was '+whyPc(c.was):'')+'.',me=P.me,t=v=>{const m=whyMe(v),x=aSay(m.m!==undefined?{m:me==='w'?m.m:-m.m}:{c:me==='w'?m.c:-m.c});return x==='About equal'?'it is about equal':x};if(l.mat||!c.was)return l.say+'. '+pc;const a=t(w),b=t(c.was);const mine=aPart(whyMe(w));return'After '+c.m.san+' '+(a!==b?a+'. With the best move '+b+'. ':a.includes('equal')?'it is still about equal, but worse for '+sideName(me)+' than before. ':a.includes('mates')||a.includes('won')?a+'. ':mine>.5?a.replace(' is ',' is still ')+', but less clearly. ':a.replace(' is ',' is even more clearly ').replace('a bit ','')+'. ')+pc}
function wqCur(){for(const e of document.querySelectorAll('.wq [data-q]'))e.classList.toggle('cur',+e.dataset.q===WQ.at)}
function wqGo(i){const o=WQ;whySet(o.l,i,o.at,false);o.at=i;board.onBusy=wqBack;wqCur()}
// walks through to the end of the line, and rests where an arrow shows the point
function wqRun(){const o=WQ,i=o.at;clearTimeout(wyT);if(i<o.l.m.length)wyT=setTimeout(()=>{if(WQ!==o||AN)return;wqGo(i+1);wqRun()},o.l.ar[i]?1150:i===1?850:700)}
async function whyShow(){const c=BW,Q=P;if(!c||WQ||!P||AN)return;if(PO)clearTimeout(PO.t1);clearTimeout(wyT);const n=++wyN,o=WQ={c,l:null,at:1,lk:()=>{},ft:['fSolve','fWi','fWalk'].map($).filter(e=>e&&!e.hidden)};
 o.ft.forEach(e=>e.hidden=true);$('fWhy').hidden=false;$('bWyBack').onclick=wqBack;aDraw('');
 if(board.fen!==c.h){board.set(c.h,{last:[c.m.from,c.m.to],anim:c.m});moveSfx()}else board.lock();board.onBusy=wqBack;const u=uciOf(c.m);
 let v=ANS.get(c.h)||Q.rv&&Q.rv[u]&&!PO&&!WI&&(w=>({pv:w.pv,...(w.mate!==undefined?{mate:-w.mate}:{cp:-w.cp})}))(Q.rv[u]);
 if(!v){wqSay('Looking for the answer…');o.lk=look1(c.m);for(let k=0;k<5&&!v&&WQ===o;k++){const E=Best();E.start();v=await E.exact(c.h).a;if(!v)await wait(150)}if(v)ANS.set(c.h,v)}
 // what was there to win: known in your own games, looked at here in a book
 if(v&&!c.was){if(!document.querySelector('#board .jdg')){wqSay('Looking for the answer…');o.lk=look1(c.m)}const E=Best();E.start();const b=ANS.get(c.f)||await E.exact(c.f).a;if(b){ANS.set(c.f,b);c.was=b}}
 o.lk();if(WQ!==o||wyN!==n||P!==Q)return;if(!v)return wqBack();
 const w=v.mate!==undefined?{mate:-v.mate}:{cp:-v.cp};o.l=whyLine(c.f,[u,...(v.pv||[])],w,true);
 wqSay(wqTxt(o.l,w,c));whyArrows(o.l,1);wqRun()}
$('pInfo').addEventListener('click',e=>{const q=e.target.closest('[data-q]');if(e.target.closest('[data-why]'))return whyShow();if(q&&WQ&&WQ.l){clearTimeout(wyT);wqGo(+q.dataset.q)}});
const whyArrows=(l,i)=>aDraw((l.ar[i]||[]).map(u=>aArrow(u,l.col)).join(''));
function whySet(l,i,from,on){const near=from===i-1||from===i+1;if(!near&&!WFR&&from>=0)WFR=l.m.slice(0,from);const steps=near?null:way(l.m.slice(0,i));WFR=null;board.set(l.f[i],{steps,last:i?[l.m[i-1].from,l.m[i-1].to]:null,interactive:on,anim:from===i-1?l.m[i-1]:from===i+1?{from:l.m[i].to,to:l.m[i].from}:undefined});if(from===i-1)moveSfx();whyArrows(l,i)}
// walks on to the move that explains it
function whyRun(l,i,step,ms=650){const n=wyN;clearTimeout(wyT);if(i<(P&&isEnd(P.p)?Math.min(1,l.key):l.key))wyT=setTimeout(()=>{if(n!==wyN||AN||!P)return;step(i+1);whyRun(l,i+1,step)},ms)}
// after a wrong move
async function whyNot(u,undo){const n=++wyN,Q=P;msg('no','You can do better','Looking for the answer…');$('fSolve').hidden=true;$('fWhy').hidden=false;$('bWyBack').onclick=()=>undo();Best().clear();const l=await refute(u);if(n!==wyN||P!==Q||P.done)return;if(!l)return undo();
 msg('no','You can do better',wqTxt(l,l.v,{m:l.m[0],was:P.p.v}));let at=1;const go=i=>{whySet(l,i,at,false);board.onBusy=undo;at=i};whyArrows(l,1);whyRun(l,1,go,350)}
// after the right move or the solution
function whyStart(){const p=P.p,b=whyLine(p.f,[p.u,...(p.n||'').split(' ').filter(Boolean)],p.v,false);WY={k:'b',b,y:null,l:b,at:P.u[0]===p.u?1:0};if(P.u[0]!==p.u)P.view=0;renderAfter();const Q=P,n=wyN;
 (async()=>{await wait(0);while(P===Q&&PO)await wait(80);return P===Q&&n===wyN?refute(p.y.u):null})().then(l=>{if(P===Q&&WY&&n===wyN&&l){WY.y=l;if(WY.k==='y'&&!WY.l)whyTab('y');else if(!AN)renderAfter()}});if(P.sol||P.shw)whyRun(b,WY.at,i=>whyAt(i),1000)}
function whyAt(i){const l=WY.l;if(!l)return;i=Math.max(0,Math.min(l.m.length,i));wTok++;whySet(l,i,WY.at,true);WY.at=P.view=i;board.onMove=m=>openAna(i,m.from+m.to+(m.promotion||''));renderAfter()}
function whyTab(k){const w=WY;WFR=trail();clearTimeout(wyT);w.k=k;w.l=w[k];w.at=P.view=0;if(!w.l){renderAfter();const Q=P;refute(P.p.y.u).then(l=>{if(P!==Q||WY!==w||AN||w.k!=='y'||w.l)return;if(l){w.y=l;whyTab('y')}else $('wyR').innerHTML='<b>The engine gave no answer.</b>'});return}w.at=-9;whyAt(0);whyRun(w.l,0,i=>whyAt(i),500)}
function whyDraw(){const w=WY,l=w.l,b0=P.p.f.split(' ')[1]==='b'?1:0,own=P.p.guest?'Move played':'Your move';for(const b of $('wyS').children)b.setAttribute('aria-pressed',b.dataset.w===w.k);const pc=(k,t)=>esc(t)+(w[k]?'<small>'+whyPc(w[k].v)+'</small>':'');$('wyS').firstChild.innerHTML=pc('y',own);$('wyS').lastChild.innerHTML=pc('b',w.alt?'Good move':'Best move');$('pAfter').classList.add('mis');
 const pm=$('pMoves'),sx=pm._l===l?pm.scrollLeft:0;pm._l=l;$('pMoves').innerHTML=l?l.m.map((m,i)=>{const n=!((i+b0)%2)||!i;return(n?'<div class="mn"><span>'+label(i,'')+'</span>':'')+'<button data-i="'+(i+1)+'"'+(w.at===i+1?' class="cur"':'')+'>'+esc(m.san)+'</button>'+(n?'</div>':'')}).join(''):'';
 const at=$('pMoves').querySelector('.cur');pm.scrollLeft=sx;pm.scrollTo({left:at?at.offsetLeft-pm.clientWidth/2+at.offsetWidth/2:0,behavior:calm()?'auto':'smooth'});
 $('wyR').innerHTML=l?'<b>'+esc(l.note||l.say)+'</b>':'<b>Looking for the answer…</b>';
 $('pNote').innerHTML=gameNote(P.p);$('bPrev').disabled=!l||w.at<=0;$('bFwd').disabled=!l||w.at>=l.m.length;$('wTry').disabled=Engine.broken}
$('wyS').onclick=e=>{const b=e.target.closest('[data-w]');if(b&&WY&&!AN)whyTab(b.dataset.w)};
// a hand on the board stops the show
$('board').addEventListener('pointerdown',()=>clearTimeout(wyT),true);
$('wTry').onclick=()=>{if(P&&P.done)openAna(P.view)};
$('wChips').onclick=e=>{const b=e.target.closest('[data-k]');if(b&&P&&P.done){const w=P.wrong[+b.dataset.k];openAna(w.i,w.u)}};
document.addEventListener('keydown',e=>{if(view!=='play'||!P||!P.done||document.querySelector('dialog[open]'))return;if(AN){if(e.key==='ArrowLeft')aGo(-1);else if(e.key==='ArrowRight')aGo(1);else if(e.key==='Escape')$('aDone').click();return}if(P.eg)return;if(e.key==='Enter'&&e.target.tagName!=='BUTTON')$('bNext').click();else if(/^[1-4]$/.test(e.key)&&!P.keep)setGrade(+e.key);else if(e.key==='ArrowLeft')$('bPrev').click();else if(e.key==='ArrowRight')$('bFwd').click()});

// ---------- add a PGN ----------
let draft=null;
const addMode=m=>{for(const [k,id] of [['pick','aPick'],['busy','aBusy'],['prev','aPrev']])$(id).hidden=k!==m};
function openAdd(){draft=null;$('aErr').textContent='';addMode('pick');$('aT').textContent='Add a PGN';$('dAdd').showModal()}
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
function addSet(id,name,ch,pz){const now=Date.now(),old=SETS[id];putPz(id,pz);C[id]={};SETS[id]={id,name,ch,n:pz.length,ts:now,upd:now,on:true,reset:old?now-1:0};delete SETS[id].del;touch(...keysOf(SETS[id]).filter(k=>!k.startsWith('pr')));if(LB[id])fixBook(id);else if(id==='ratsma'||id==='seirawan')loadLB()}
$('bSaveSet').onclick=()=>{const first=$('aFirst').value==='opp',used=[...new Set(chosen().map(p=>p.c))].sort((a,b)=>a-b);const pz=chosen().map(p=>{const {info,...q}=p;q.c=used.indexOf(p.c);if(first)q.k=1;return q});
 addSet(Date.now().toString(36)+Math.random().toString(36).slice(2,6),$('aName').value.trim()||'Puzzles',used.map(i=>draft.ch[i]),pz);draft=null;$('aText').value='';try{sessionStorage.removeItem('pt-draft')}catch(e){}$('dAdd').close();show('tac');toast(pl(pz.length,'puzzle')+' added.')};

// ---------- edit file ----------
// what goes, in numbers, before anything happens
function sure(s,del,gm){const sid=s.id,n=Object.keys(C[sid]||{}).length,own=sid==='mine',L=LB[sid]?Object.values(LB[sid].les).filter(L=>L.steps.length&&(leCount(L)||(MP.le||{})[L.id])).length:0,k=lcAll(sid).length,it=[del?'':n?'<b>'+pl(n,'puzzle')+'</b> you have started, with all their reviews':'',!del&&L?'<b>'+pl(L,'lesson')+'</b> you have begun or finished':'',!del&&k?'<b>'+pl(k,'lesson review')+'</b>':''].filter(Boolean);
 $('suT').textContent=(del?'Delete ':'Reset ')+nameOf(s)+'?';$('suP').textContent=del?own?'All '+pl(PZ[sid].length,'puzzle')+' from your own games go, with their reviews and the list of checked games.':'The book goes, with its '+pl(PZ[sid].length,'puzzle')+(n?' and the reviews of the '+n+' you have started.':'.'):it.length?'This goes back to zero:':'There is no progress in this book yet.';$('suL').innerHTML=it.map(x=>'<li>'+x+'</li>').join('');$('suL').hidden=!it.length;
 $('suK').textContent=del?LB[sid]&&!inClaude()?'You can add the book again under Tactics. The lessons then remember where you were, the puzzles start over.':'':own?'The puzzles from your games and the replies you added stay. So do your streak and activity.':'The book itself stays, and so do your streak and activity.';if(gm){const m=PZ.mine.length;$('suT').textContent='Reset your analysed games?';$('suP').textContent='This goes back to zero:';$('suL').innerHTML='<li><b>'+nGames(MQ.d.length)+'</b> looked through</li><li><b>'+pl(m,'puzzle')+'</b> from them'+(n?', with the reviews of the '+n+' you have started':'')+'</li>';$('suL').hidden=false;$('suK').textContent=(inClaude()?'Then you can choose a file with your games again.':'Then you choose how many games to look through, and they are analysed from the start.')+' Your usernames, streak and activity stay.'}
 $('suNo').textContent=gm?'Keep my games':del?'Keep the book':it.length?'Keep my progress':'Close';$('suYes').textContent=gm?'Reset analysed games':del?'Delete book':'Reset all progress';$('suYes').hidden=!gm&&!del&&!it.length;
 $('suYes').onclick=()=>{$('dSure').close();$('dEdit').close();gm||del?setTimeout(gm?resetGames:delBook,230,s):resetBook(s)};$('dSure').showModal()}
$('suNo').onclick=()=>$('dSure').close();$('bResetSet').onclick=()=>sure(SETS[openSet]);$('bDelSet').onclick=()=>sure(SETS[openSet],true);$('bResetGm').onclick=()=>sure(SETS.mine,false,true);
function resetBook(s){const sid=s.id,now=Date.now(),ks=keysOf(s).filter(k=>!k.startsWith('pz')),bk=x=>Object.fromEntries(Object.entries(x||{}).filter(([k])=>lesBk(k)===sid)),o={C:C[sid],reset:s.reset,b:(MP.b||{})[sid],le:bk(MP.le),ls:bk(MP.ls),lc:bk(MP.lc),best:{}};s.reset=s.upd=now;C[sid]={};for(const k in M.best)if(k.startsWith('t|'+sid+'|')){o.best[k]=M.best[k];delete M.best[k]}
 if(MP.b)delete MP.b[sid];if(LB[sid]||sid==='ratsma'||sid==='seirawan'){for(const t of['le','ls','lc'])if(MP[t])MP[t]=Object.fromEntries(Object.entries(MP[t]).filter(([k])=>lesBk(k)!==sid));MP.lz={...MP.lz,[sid]:now}}nowMP();touch('meta',...ks);lesDot();refresh();
 toast('All progress reset',()=>{s.reset=o.reset;s.upd=Date.now();C[sid]=o.C;Object.assign(M.best,o.best);if(o.b)MP.b[sid]=o.b;if((MP.lz||{})[sid]){for(const t of['le','ls','lc'])MP[t]={...MP[t],...o[t]};MP.lz[sid]=-Date.now()}nowMP();touch('meta',...ks);lesDot();refresh();toast('Your progress is back')})}
// takes a book out; what comes back is the way to put it in again
function takeOut(s){const sid=s.id,ks=keysOf(s),own=sid==='mine',o={s:{...s},pz:PZ[sid],c:C[sid],g:own&&[MG,MQ,MI.a,MI.at,MI.off,GM.a]};s.del=true;s.upd=Date.now();delete PZ[sid];delete C[sid];touch(...ks);if(own)forget();
 return()=>{const s=SETS[sid]||o.s;for(const k in s)delete s[k];Object.assign(s,o.s,{upd:Date.now()});SETS[sid]=s;PZ[sid]=o.pz;C[sid]=o.c;if(own){acStop();if(RD)RD.abort();RD=null;[MG,MQ]=o.g;MI.a=o.g[2];if(o.g[3]!==undefined)MI.at=o.g[3];MI.off=o.g[4];GM.a=o.g[5];GM.upd=Date.now();saveMG();saveMQ();saveMI();touch('gm')}touch(...ks);lesDot();if(own)look()}}
function delBook(s){const back=takeOut(s);show('tac');toast('Book deleted',()=>{back();refresh();toast('The book is back')})}
// the games are forgotten, the names stay filled in and so does a name given to the book
function resetGames(s){const u={};for(const k of['l','c','f']){const x=MI.a[k]||GM.a[k];if(x&&x.u)u[k]={u:x.u}}const back=takeOut(s);s.keep=1;GM.a=u;touch('gm','set~'+s.id);openAcc('tac');toast('Analysed games reset',()=>{back();openSet='mine';show('set');toast('Your games are back')})}
$('bSetMenu').onclick=()=>{$('bResetGm').hidden=openSet!=='mine';$('eName').value=SETS[openSet].name;$('dEdit').showModal()};$('bEditClose').onclick=()=>$('dEdit').close();
$('bRename').onclick=()=>{const s=SETS[openSet],n=$('eName').value.trim();if(n){s.name=n;s.upd=Date.now();touch('set~'+s.id)}$('dEdit').close();renderSet()};

// ---------- settings ----------

function applySet(){const s=M.set;useW();$('gNew').value=s.newPer;$('gRet').value=s.ret;$('gOrder').value=s.order;$('gSound').checked=s.sound;$('gSlide').checked=s.slide;$('gFall').checked=s.fall;document.documentElement.classList.toggle('noslide',!s.slide);document.documentElement.classList.toggle('nofall',!s.fall);$('kDots').checked=s.dots}

const bind=(id,k,lo,hi)=>$(id).onchange=e=>{const t=e.target;if(lo!==undefined&&t.value.trim()==='')return applySet();M.set[k]=t.type==='checkbox'?t.checked:lo!==undefined?Math.min(hi,Math.max(lo,Math.round(+t.value||0))):t.value;M.upd=Date.now();touch('meta');applySet()};
bind('gNew','newPer',0,500);bind('gRet','ret',70,97);bind('gOrder','order');bind('gSound','sound');bind('gSlide','slide');bind('gFall','fall');bind('kDots','dots');
// own values: the button stays locked until there are enough reviews
let opBusy=false;const num=n=>n.toLocaleString('en-US'),optDay=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
function renderOpt(msg){const n=histories().n,own=W!==W0;$('gOpt').disabled=opBusy||n<OPT_MIN;if(!opBusy)$('gOpt').textContent='Optimize';$('gOpN').textContent=n<OPT_MIN?num(n)+' of '+num(OPT_MIN)+' reviews':num(n)+' reviews';$('gStd').hidden=!own||opBusy;
 $('gOpM').textContent=msg||(own?'In use since '+optDay(M.set.wv)+'.':n<OPT_MIN?'Opens at '+num(OPT_MIN)+' reviews. Until then the standard values are used.':'Fits the schedule to your own memory. Standard values are used now.')}
const setW=w=>{M.set.w=w;M.set.wv=w?Date.now():0;M.upd=Date.now();touch('meta');applySet()};
$('gOpt').onclick=async()=>{if(opBusy)return;opBusy=true;renderOpt('Your puzzles stay as they are while it works.');let m;try{const r=await optimize(x=>{$('gOpt').textContent=Math.round(x*100)+' %'});
  if(r.w&&r.ok){setW(r.w);m='Done. Your own values are in use from the next review of each puzzle.'}else if(r.w){if(M.set.w)setW(null);m='The standard values still fit you as well, so they are used. Try again in a month.'}}catch(e){m='That did not work. Nothing was changed.'}opBusy=false;renderOpt(m)};
$('gStd').onclick=()=>{setW(null);renderOpt('The standard values are used again.')};
$('bSet').onclick=()=>{$('gMsg').textContent='';renderOpt();syncText();$('dSet').showModal()};$('bSetClose').onclick=()=>$('dSet').close();$('dSet').addEventListener('close',refresh);
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)d.close()}));
let DL=null;
$('bExport').onclick=async()=>{const data=JSON.stringify({app:'pocket-tactics',meta:M,op:OP,gm:GM,mp:MP,mi:MI,tm:TM,eg:EP,sets:live().map(s=>({set:s,pz:PZ[s.id],cards:C[s.id]}))}),filename='tactics-backup-'+dstr()+'.json';
 const f=[new File([data],filename,{type:'application/json'}),new File([data],filename.replace('.json','.txt'),{type:'text/plain'})].find(f=>navigator.canShare&&navigator.canShare({files:[f]}));
 try{if(f&&matchMedia('(pointer:coarse)').matches)await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click()}$('gMsg').textContent='Backup made.'}catch(e){$('gMsg').textContent='The backup was not saved.'}};
$('bImport').onclick=()=>$('fBack').click();
$('fBack').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const r=JSON.parse(await f.text());
  if(r.app==='pocket-tactics'){for(const x of r.sets){const s=x.set;if(!PZ[s.id])addSet(s.id,s.name,s.ch,x.pz);else if(s.id==='mine')grow('mine',x.pz);if(s.id==='mine')fixMine();SETS[s.id].reset=0;Object.assign(C[s.id],Object.fromEntries(Object.entries(x.cards).filter(([id,c])=>!C[s.id][id]||C[s.id][id].last<c.last)));touch(...keysOf(SETS[s.id]).filter(k=>!k.startsWith('pz')))}mergeDoc('meta',r.meta);touch('meta');for(const k in MP.lz||{})MP.lz[k]=-Date.now();if(r.mp)delete r.mp.lz;for(const k of EXTRA)if(r[k]&&(k==='op'||r[k].upd)){mergeDoc(k,r[k]);touch(k)}$('gMsg').textContent='Backup loaded.'}
  else throw 0;applySet();refresh()}catch(x){$('gMsg').textContent='That is not a backup from this page.'}};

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
function pickStorm(ahead=0){const want=720+(R.list.length+ahead)*31,old=new Set(seen);let c=R.from.filter(p=>!R.used.has(p.i));if(!c.length)return null;const fresh=c.filter(p=>!old.has(p.i));if(fresh.length>=20)c=fresh;
 return c.map(p=>[Math.abs(p.r-want),p]).sort((a,b)=>a[0]-b[0]).slice(0,16)[Math.random()*Math.min(16,c.length)|0][1]}
// the next one is picked while you think, so nothing is worked out between two puzzles
function nextStorm(){const p=R.nx||pickStorm(),run=R,first=!R.list.length;R.nx=null;if(!p)return endRun();setTimeout(()=>{if(R===run&&!run.done&&!run.nx)run.nx=pickStorm(1)},650);R.used.add(p.i);seen.push(p.i);seen=seen.slice(-1500);
 const u=p.u.split(' '),me=p.f.split(' ')[1]==='w'?'b':'w';R.p={p,u,i:1,me};$('rTurn').querySelector('i').className=me==='b'?'b':'';$('rTurn').querySelector('span').textContent=sideName(me)+' to play';$('rTurn').querySelector('small').textContent=!R.on&&R.t?'Starts when you move':'';
 rBoard.onMove=stormMove;rBoard.set(p.f,{orient:me,cut:true});setTimeout(()=>{if(R===run&&!run.done)stormReply(u[0])},first?320:270)}
function stormReply(u){const g=new Chess(rBoard.fen),m=uciMove(g,u);rBoard.set(g.fen(),{last:[m.from,m.to],interactive:true,anim:m});moveSfx();R.lock=false}
function stormMove(m){const run=R;if(!R||R.done||R.lock)return;moveSfx();if(!R.on){R.on=performance.now();$('rTurn').querySelector('small').textContent=''}R.moves++;const q=R.p,u=m.from+m.to+(m.promotion||''),ok=u===q.u[q.i]||m.san.includes('#');R.lock=true;rBoard.lock();
 if(!ok)rBoard.tint('bd');if(ok){R.right++;R.combo++;R.top=Math.max(R.top,R.combo);const [nx,s]=nextBonus(R.combo-1);if(R.combo===nx&&R.t){R.left+=s*1000;bump('+'+s+' s','up')}
  q.i++;if(q.i>=q.u.length||m.san.includes('#')){R.score++;sfx('pt');logStorm(true);drawRun();rBoard.quick(120);setTimeout(()=>{if(R===run&&!run.done)nextStorm()},130);return}
  drawRun();setTimeout(()=>{if(R===run&&!run.done){q.i++;stormReply(q.u[q.i-1])}},190)}
 else{R.combo=0;if(R.t){R.left-=10000;bump('−10 s','down')}sfx('no');logStorm(false);drawRun();if(R&&!R.done)setTimeout(()=>{if(R===run&&!run.done)nextStorm()},220)}}
function logStorm(ok){R.list.push({p:R.p.p,ok});$('rLog').insertAdjacentHTML('beforeend','<i class="'+(ok?'y':'n')+'"></i>')}
function bump(t,c,id='rClock'){const e=$(id);e.classList.remove('up','down');e.dataset.b=t;void e.offsetWidth;e.classList.add(c)}
let last=null;
function endRun(){if(!R||R.done)return;const r=R;r.done=true;clearInterval(rIv);r.ms=runTime();rBoard.lock();try{localStorage.setItem('pt-seen2',JSON.stringify(seen))}catch(e){}
 const old=M.best[r.key]||0,nb=r.t&&r.score>old;if(nb){M.best[r.key]=r.score;sfx('win')}if(r.t&&r.moves){M.runs=[...M.runs,{t:Date.now(),s:r.score,k:r.key}].slice(-100);touch('meta')}last=r;show('end');
 $('eScore').textContent=r.score;$('eWord').textContent=r.score===1?'puzzle solved':'puzzles solved';$('eBest').textContent=moText(r.mo)+(r.t?', '+r.t+' min. '+(nb?'New best score.':'Best '+old+'.'):'.');$('eBest').classList.toggle('new',!!nb);
 const hard=Math.max(0,...r.list.filter(x=>x.ok).map(x=>x.p.r));$('eStats').innerHTML=[[r.moves?Math.round(100*r.right/r.moves)+' %':'–','right moves'],[r.top,'best combo'],[r.moves?(r.ms/r.moves/1000).toFixed(1)+' s':'–','per move'],[hard||'–','hardest solved']].map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('');
 $('eList').innerHTML=r.list.map((x,i)=>'<button class="'+(x.ok?'y':'n')+'" data-i="'+i+'" aria-label="Puzzle '+(i+1)+(x.ok?', solved':', missed')+'">'+(x.ok?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>':'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>')+x.p.r+'</button>').join('');
 const miss=r.list.filter(x=>!x.ok).length;$('bMiss').hidden=!miss;$('bMiss').disabled=false;$('bMiss').textContent='Add '+(miss===1?'the missed puzzle':'the '+miss+' missed puzzles')+' to your training'}
// missed puzzles become an ordinary file, so they come back with spaced repetition
$('bMiss').onclick=()=>{keepMissed(last.list.filter(x=>!x.ok).map(x=>x.p),'Missed in Puzzle storm');
 $('bMiss').disabled=true;$('bMiss').textContent='Added to your books'};
function keepMissed(l,name){const old=PZ.storm||[],have=new Set(old.map(p=>p.id)),add=l.map(p=>({id:'L'+hash(p.f+p.u),f:p.f,u:p.u,k:1,c:0,t:[...p.mo].slice(0,3).map(moName).join(', '),mo:p.mo})).filter(p=>!have.has(p.id));if(!add.length)return;
 if(!old.length)addSet('storm',name,['All puzzles'],add);else{const n0=Math.floor(old.length/CH),s=SETS.storm;putPz('storm',[...old,...add]);s.n=PZ.storm.length;s.upd=Date.now();touch(...keysOf(s).filter(k=>k.startsWith('set')||k.startsWith('pz')&&+k.split('~')[2]>=n0))}}
const hash=t=>{let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)^c}return(a>>>0).toString(36)+(b>>>0).toString(36)};
let V=null;
$('eList').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const {p,ok}=last.list[+b.dataset.i],g=new Chess(p.f),fens=[g.fen()],mv=[];for(const u of p.u.split(' ')){mv.push(uciMove(g,u));fens.push(g.fen())}V={p,fens,mv,i:1,me:p.f.split(' ')[1]==='w'?'b':'w'};
 $('vT').textContent=sideName(V.me)+' to play';$('vM').textContent=(ok?'Solved. ':'Missed. ')+'Level '+p.r+'. '+[...p.mo].map(moName).join(', ')+'.';$('dRev').showModal();viewStorm(1)};
function viewStorm(i){V.i=Math.max(0,Math.min(V.mv.length,i));const m=V.mv[V.i-1];vBoard.set(V.fens[V.i],{orient:V.me,last:m?[m.from,m.to]:null});let h='';V.mv.forEach((m,k)=>{h+='<button data-i="'+(k+1)+'"'+(V.i===k+1?' class="cur"':'')+'>'+esc(m.san)+'</button>'});$('vMoves').innerHTML=h;$('vPrev').disabled=V.i<=0;$('vFwd').disabled=V.i>=V.mv.length}
$('vPrev').onclick=()=>viewStorm(V.i-1);$('vFwd').onclick=()=>viewStorm(V.i+1);$('vMoves').onclick=e=>{const b=e.target.closest('[data-i]');if(b)viewStorm(+b.dataset.i)};$('vClose').onclick=()=>$('dRev').close();

// ---------- knight dash ----------
const KMS=60000,kBest=()=>M.best.kn60||0,pawns=n=>n+(n===1?' pawn':' pawns');let K=null,kIv=null; // as many pawns as you can in one minute. M.best.knight is the old record, the seconds for ten
$('kb').innerHTML=Array.from({length:64},(_,i)=>'<button data-n="'+i+'" class="'+((i%8+(i>>3))%2?'d':'')+'" aria-label="'+'abcdefgh'[i%8]+(8-(i>>3))+'"></button>').join('')+'<span id="kP" class="pc bP"></span><span id="kN" class="pc wN"></span>';
const kCan=(a,b)=>Math.abs(a%8-b%8)*Math.abs((a>>3)-(b>>3))===2,kPut=(id,n)=>$(id).style.transform='translate('+100*(n%8)+'%,'+100*(n>>3)+'%)';
function kDist(a,b){let f=[a],d=0;const s=new Set(f);while(!s.has(b)){d++;const g=[];for(const x of f)for(let y=0;y<64;y++)if(kCan(x,y)&&!s.has(y)){s.add(y);g.push(y)}f=g}return d}
function kPawn(){let n;do n=Math.random()*64|0;while(n===K.n||kCan(K.n,n));K.p=n;K.need=kDist(K.n,n);K.pj=0;K.off=false;K.min+=K.need;const e=$('kP');e.style.animation='none';void e.offsetWidth;e.style.animation=''}
const kSay=(a,b)=>{const [x,y]=[$('kMsg').querySelector('span'),$('kMsg').querySelector('small')];x.textContent=a;y.textContent=b};
function newKnight(){clearInterval(kIv);K={n:42,p:0,got:0,mv:0,min:0,t0:0,pen:0,row:0,end:false};$('kTime').classList.remove('up','down');kPawn();$('kMsg').classList.remove('new');kSay('Shortest way','Starts when you jump');drawKnight()}
// s seconds more or less on the clock
function kTimeBy(s){K.t0+=s*1000;if(s<0)K.pen-=s;bump((s<0?'−':'+')+Math.abs(s)+' s',s<0?'down':'up','kTime')}
const kTask=()=>kSay('Shortest way','Too many jumps −5 s');
function stopKnight(){clearInterval(kIv);K=null}
function drawKnight(){kPut('kN',K.n);kPut('kP',K.p);$('kP').hidden=K.end;for(const b of $('kb').querySelectorAll('button'))b.classList.toggle('m',M.set.dots&&!K.end&&kCan(K.n,+b.dataset.n)&&+b.dataset.n!==K.p);$('kGot').textContent=K.got;$('kGot').nextElementSibling.textContent=K.got===1?'pawn':'pawns';kClock()}
function kClock(){if(!K)return;const l=K.end?0:K.t0?KMS-(performance.now()-K.t0):KMS;if(l<=0&&!K.end)return kOver();$('kTime').textContent=mmss(l);$('kTime').classList.toggle('low',l<=10000);$('kTl').textContent=kBest()?'best '+kBest():'time left'}
function kOver(){K.end=true;clearInterval(kIv);const n=K.got,nb=n>kBest();if(nb){M.best.kn60=n;touch('meta')}sfx(nb?'win':'ok');$('kMsg').classList.toggle('new',nb);kSay((nb?'New best, ':'')+pawns(n),K.pen?K.mv+' jumps, −'+K.pen+' s':n?K.mv+' jumps':'');drawKnight()}
$('kb').onclick=e=>{const n=e.target.dataset&&+e.target.dataset.n;if(!K||K.end||isNaN(n)||!kCan(K.n,n))return;if(K.t0&&performance.now()-K.t0>=KMS)return kOver();if(!K.t0){K.t0=performance.now();kIv=setInterval(kClock,100)}
 const bad=kDist(n,K.p)>=kDist(K.n,K.p);K.n=n;K.mv++;K.pj++;moveSfx();$('kb').querySelectorAll('.kx').forEach(x=>x.classList.remove('kx'));if(bad)K.off=true;
 if(n===K.p){K.got++;$('kb').classList.remove('hit');void $('kb').offsetWidth;$('kb').classList.add('hit');if(K.off){const q=$('kb').querySelector('[data-n="'+n+'"]');q.classList.add('kx');sfx('no');kTimeBy(-5)}else sfx('pt');kPawn()}kTask();drawKnight()};
$('bKnight').onclick=()=>{show('knight');newKnight()};$('bKnBack').onclick=()=>show('home');$('bKnNew').onclick=newKnight;$('kDots').addEventListener('change',()=>{if(K)drawKnight()});

// ---------- themes in your own games: the puzzles made from your mistakes have no theme names, so look at what happens on the board ----------
const KDIR=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],NDIR=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],RAYS={b:KDIR.slice(4),r:KDIR.slice(0,4),q:KDIR};
const sqXY=n=>[n.charCodeAt(0)-97,+n[1]-1],sqN=(x,y)=>x<0||y<0||x>7||y>7?null:'abcdefgh'[x]+(y+1),foe=c=>c==='w'?'b':'w';
// the pieces a man on square n attacks. through: also the next one behind the first
function hits(g,n,through){const p=g.get(n);if(!p)return[];const[x,y]=sqXY(n),o=[];const D=RAYS[p.type];
 if(D){for(const[a,b]of D){let k=1,first=null,s;while(s=sqN(x+a*k,y+b*k)){k++;const q=g.get(s);if(!q)continue;if(!first){first={s,q};o.push({s,q});if(!through)break}else{o.push({s,q,by:first});break}}}return o}
 const L=p.type==='n'?NDIR:p.type==='k'?KDIR:[[1,p.color==='w'?1:-1],[-1,p.color==='w'?1:-1]];for(const[a,b]of L){const s=sqN(x+a,y+b),q=s&&g.get(s);if(q)o.push({s,q})}return o}
const PV={p:1,n:3,b:3,r:5,q:9,k:99};
// what a side wins on one square when both go on taking there with the cheapest man
function swap(g,n,c){const A={w:[],b:[]};for(const r of g.board())for(const q of r)if(q&&hits(g,q.square).some(h=>h.s===n))A[q.color].push(PV[q.type]);A.w.sort((a,b)=>a-b);A.b.sort((a,b)=>a-b);const v=g.get(n);if(!v)return 0;
 const go=(c,on)=>{const a=A[c].shift();if(a===undefined)return 0;if(a===99&&A[foe(c)].length)return 0;return Math.max(0,on-go(foe(c),a))};return go(c,PV[v.type])}
const loose=(g,n,by)=>swap(g,n,by)>=2;
function tagOf(p){const o=new Set(),u=p.j?[p.u,...(p.n||'').split(' ').filter(Boolean).slice(0,2)]:p.u.split(' '),g=new Chess(p.f);let me=g.turn(),k0=0;if(p.k){uciMove(g,u[0]);k0=1;me=foe(me)}
 const kind=p.sid==='mine'?p.kd===undefined?p.c:p.kd:-1;if(kind===0)o.add('m');if(kind===3)o.add('v');
 // a lost piece or a missed defence: what was wrong with the move that was played in the game?
 if(kind>1&&p.y){const h=new Chess(p.f);let m=null;try{m=uciMove(h,p.y.u)}catch(e){}if(m){const R=h.moves({verbose:true});if(R.some(x=>x.san.endsWith('#')))o.add('m');
   else{const L=[];for(const r of h.board())for(const q of r)if(q&&q.color===me&&q.type!=='k'&&q.type!=='p'&&loose(h,q.square,foe(me)))L.push(q);if(L.length)o.add('h');else for(const x of R){if(x.piece==='k'||x.captured)continue;const z=new Chess(h.fen());uciMove(z,x.from+x.to+(x.promotion||''));if(forks(z,x.to)){o.add('f');break}}}}}
 for(let i=k0;i<u.length;i+=2){const b4=new Chess(g.fen()),m=uciMove(g,u[i]),next=u[i+2],last=i+2>=u.length,to=m.to,mate=g.isCheckmate();
  if(m.promotion)o.add('P');
  if(mate){o.add('m');const k=find(g,foe(me));if(k&&'rq'.includes(m.piece)&&k[1]===(me==='w'?'8':'1')&&to[1]===k[1]){const up=k[1]==='8'?-1:1,[x,y]=sqXY(k),own=[-1,0,1].filter(d=>{const s=sqN(x+d,y+up),q=s&&g.get(s);return q&&q.color!==me}).length;if(own)o.add('b')}
   if(m.piece==='n'&&k&&KDIR.every(([a,b])=>{const s=sqN(sqXY(k)[0]+a,sqXY(k)[1]+b);return!s||g.get(s)&&g.get(s).color!==me}))o.add('S');break}
  if(i===k0&&m.captured&&PV[m.captured]>=3&&!b4.inCheck()&&swap(b4,to,me)>=PV[m.captured]-(PV[m.captured]>PV[m.piece]?PV[m.piece]:0)&&swap(b4,to,me)>=(kind<0?3:2))o.add('h');
  if(i===k0&&m.piece!=='p'&&m.piece!=='k'&&swap(g,to,foe(me))-(PV[m.captured]||0)>=2&&(last||u[i+1].slice(2,4)===to))o.add('F');
  if(i===k0&&!m.captured&&!g.inCheck()&&!o.size)for(const h of hits(g,to))if(h.q.color!==me&&'nbrq'.includes(h.q.type)&&trapped(g,h.s,me)&&(last||kind>=0||nt0(u,i,h.s)))o.add('t');
  const nt=next&&next.slice(2,4),nf=next&&next.slice(0,2);
  // a fork: two targets, and one of them is taken next (or the line ends here)
  if(m.piece!=='k'&&forks(g,to)&&(last||kind>=0||nf===to&&hits(g,to).some(h=>h.s===nt)))o.add('f');
  // discovered: another piece looks through the square that was left
  if(RAYS){for(const r of g.board())for(const q of r)if(q&&q.color===me&&RAYS[q.type]&&q.square!==to){const a=hits(b4,q.square).map(h=>h.s);for(const h of hits(g,q.square))if(h.q.color!==me&&!a.includes(h.s)&&(PV[h.q.type]>=5||h.q.type==='k'||loose(g,h.s,me))&&online(q.square,m.from,h.s)){if(h.q.type==='k'&&hits(g,to).some(z=>z.q.type==='k'&&z.q.color!==me))o.add('D');if(h.q.type==='k'||nf===q.square&&nt===h.s||last)o.add('d')}}}
  if(RAYS[m.piece]&&(last||nf===to))for(const h of hits(g,to,true))if(h.by&&h.q.color!==me&&h.by.q.color!==me){const A=PV[h.by.q.type],B=PV[h.q.type];if(A>B&&A>=5&&B>=3&&(last||nt===h.s))o.add('s')}
  // pinned: my man stands behind a piece that must not leave the line
  if(last||nt)for(const r of g.board())for(const q of r)if(q&&q.color===me&&RAYS[q.type])for(const h of hits(g,q.square,true))if(h.by&&h.q.color!==me&&h.by.q.color!==me&&h.by.q.type!=='p'&&PV[h.by.q.type]<PV[h.q.type]&&(q.square===to||nt===h.by.s)&&PV[h.by.q.type]>=3&&(h.q.type==='k'||PV[h.q.type]>PV[q.type]))if(nt===h.by.s||last&&q.square===to)o.add('p');
  if(u[i+1])uciMove(g,u[i+1])}
 return[...o].join('')}
// attacked, and every square it can go to loses it too
function trapped(g,n,by){if(!loose(g,n,by)||g.turn()===by)return false;return g.moves({square:n,verbose:true}).every(m=>{const z=new Chess(g.fen());uciMove(z,m.from+m.to+(m.promotion||''));return swap(z,m.to,by)-(PV[m.captured]||0)>=2})}
const nt0=(u,i,s)=>u[i+2]&&(u[i+2].slice(2,4)===s||u[i+1].slice(0,2)===s&&u[i+2].slice(2,4)===u[i+1].slice(2,4));
const find=(g,c)=>{for(const r of g.board())for(const q of r)if(q&&q.type==='k'&&q.color===c)return q.square};
const online=(a,b,c)=>{const[x,y]=sqXY(a),[u,v]=sqXY(b),[s,t]=sqXY(c);return(u-x)*(t-y)===(v-y)*(s-x)&&(u-x)*(s-x)>=0&&(v-y)*(t-y)>=0};
// a man on square n that is not simply lost there and attacks two things worth having
function forks(g,n){const p=g.get(n);if(!p||p.type==='k')return false;if(swap(g,n,foe(p.color))>=1&&!hits(g,n).some(h=>h.q.type==='k'&&h.q.color!==p.color))return false;return hits(g,n).filter(h=>h.q.color!==p.color&&(h.q.type==='k'||PV[h.q.type]>PV[p.type]||PV[h.q.type]>=3&&loose(g,h.s,p.color))).length>1}
// done in small steps, so nothing stutters. TG: which way of looking this was, a new number looks at every puzzle again
const TG=1;let tagging=false;
async function tagMine(){if(tagging||!PZ.mine)return;tagging=true;const a=PZ.mine,ks=new Set();let t=performance.now();
 for(const p of a){if(p.tg===TG)continue;try{p.mo=tagOf(p)}catch(e){p.mo=p.kd===0?'m':''}p.tg=TG;moCache.delete(p);ks.add('pz~mine~'+Math.floor(p.i/CH));if(performance.now()-t>7){await wait(16);t=performance.now()}if(PZ.mine!==a)break}
 tagging=false;if(ks.size&&PZ.mine===a){touch(...ks);if(view==='set'||view==='prog'||view==='tac')refresh()}}
// the three things you miss most often
function missMost(){const o={};for(const p of PZ.mine||[])for(const c of p.mo||'')if(!'v'.includes(c)&&(c!=='m'||!/[bSyuVH]/.test(p.mo)))o[c]=(o[c]||0)+1;return Object.entries(o).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,3)}
const thRow=(c,txt,w,x='')=>'<button class="tm'+x+'" data-m="'+c+'"><span class="ti">'+sign(c)+'</span><b>'+moName(c)+'</b><em>'+txt+'</em><span class="bar"><i style="width:'+Math.round(w)+'%"></i></span></button>';
function renderMiss(own){const l=own?missMost():[];$('sMiss').hidden=!l.length;if(!l.length)return;$('sMissL').innerHTML=l.map(([c,n])=>thRow(c,n+' of '+PZ.mine.length,100*n/l[0][1])).join('')}
$('sMissL').onclick=e=>{const b=e.target.closest('[data-m]');if(b)go({sid:'mine',mo:b.dataset.m},'set')};

// ---------- beat the clock: ten puzzles from your books, each with a time limit ----------
let CK=null,ckIv=null,ckCnt={}; // {t: limit in ms, l: puzzles, i, log: [[puzzle, ms, right]], on: started at, late}
const CKT=[15,30,60,120],ckTxt=s=>s<60?s+' s':s/60+' min';
// your mean time for each theme over the latest 400 timed puzzles, slowest first
function ckTimes(){const o={};for(const[,mo,ms]of TM.l)for(const c of mo)if(!'OMEwo'.includes(c)){const x=o[c]=o[c]||{c,n:0,s:0};x.n++;x.s+=ms}return Object.values(o).map(x=>({c:x.c,n:x.n,s:x.s/x.n/1000})).sort((a,b)=>b.s-a.s)}
const ckSlow=()=>{const a=ckTimes();return a.filter(x=>x.n>1&&ckCnt[x.c]).slice(0,3).map(x=>x.c).join('')};
function openClock(){show('clock');ckCnt=countThemes();themeMenu($('ckMot'),c=>ckCnt[c]||0,'Healthy mix','All your books');const s=ckSlow();if(s)$('ckMot').querySelector('.th').insertAdjacentHTML('afterend','<button class="th" data-m="*"><span class="ti">'+ico('M12 21a7.500 7.500 0 100-15 7.500 7.500 0 000 15M12 9.500v4l2.500 2M9.500 3h5')+'</span><span class="tn">Your slowest themes<small>'+esc([...s].map(moName).join(', '))+'</small></span><span class="tc"></span><span class="tk">'+ico('M5 12.500l4.500 4.500L19 7.500')+'</span></button>');renderClock()}
const ckMo=()=>{const m=M.set.clock.mo;return m==='*'?ckSlow():[...m].filter(c=>ckCnt[c]).join('')};
function renderClock(){const o=M.set.clock;$('ckTime').innerHTML=CKT.map(s=>'<button data-t="'+s+'" aria-pressed="'+(s===o.t)+'">'+ckTxt(s)+'</button>').join('');const star=o.mo==='*'&&ckSlow();markThemes($('ckMot'),star?' ':ckMo());const b=$('ckMot').querySelector('[data-m="*"]');if(b)b.setAttribute('aria-pressed',!!star);const n=Math.min(10,ckPool().length);$('ckSum').innerHTML='<span>'+pl(n,'puzzle')+'</span><span>At most '+mmss(n*o.t*1000)+'</span>';$('bCkGo').disabled=!n}
const ckPool=()=>{const mo=ckMo(),a=[];for(const s of live())for(const p of PZ[s.id])if((s.on!==false||card(p))&&(!mo||[...motOf(p)].some(c=>mo.includes(c))))a.push(p);return a};
// first what is due today, then puzzles you have seen before, then new ones
function ckPick(){const now=Date.now(),a=[[],[],[]];for(const p of ckPool()){const c=card(p);a[!c?2:c.due<=now?0:1].push(p)}return a.flatMap(shuf).slice(0,10)}
function startClock(){const l=ckPick();if(!l.length){toast('No puzzles to train here.');return}if(CK)stopClock();CK={t:M.set.clock.t*1000,l,i:0,log:[],on:0};scope=null;mixed=free=false;only=null;backTo='clock';wasExtra=null;Engine.start();enter(l[0])}
function stopClock(){clearInterval(ckIv);CK=null;if($('vPlay'))$('vPlay').classList.remove('ck','late')}
// the clock starts when it is your move
function ckStart(){const v=$('vPlay');v.classList.add('ck');v.classList.remove('late');CK.on=performance.now();CK.late=false;clearInterval(ckIv);const i=$('ckBar');i.getAnimations().forEach(a=>a.cancel());CK.an=i.animate([{transform:'none'},{transform:'scaleX(0)'}],{duration:CK.t,fill:'forwards'});ckIv=setInterval(ckTick,200);ckTick()}
function ckTick(){if(!CK||!CK.on||CK.hold)return;const l=CK.t-(performance.now()-CK.on);if(l<=0&&!CK.late){CK.late=true;$('vPlay').classList.add('late');clearInterval(ckIv)}$('pLeft').textContent=l>0?mmss(l):'Time is up, finish it anyway'}
function ckDone(clean){clearInterval(ckIv);const ms=Math.round(performance.now()-CK.on);if(CK.an)CK.an.pause();CK.late=ms>CK.t;CK.on=0;CK.log.push([P.p,ms,clean]);$('pLeft').textContent=(CK.i+1)+' of '+CK.l.length+', '+(ms/1000).toFixed(ms<9950?1:0)+' s';if(clean){TM.l=[...TM.l,[Date.now(),motOf(P.p),ms]].slice(-400);TM.upd=Date.now();touch('tm')}}
function ckNext(){if(++CK.i<CK.l.length)return startPuzzle(CK.l[CK.i],true);ckEnd()}
function ckEnd(){const L=CK.log,t=CK.t,ok=L.filter(x=>x[2]&&x[1]<=t).length,slow=L.filter(x=>x[2]&&x[1]>t).length;stopClock();show('ckend');sfx(ok===L.length?'win':'ok');$('ceN').textContent=ok;$('ceW').textContent='of '+L.length+' in time';$('ceS').textContent=ckTxt(t/1000)+' for each puzzle';
 $('ceStats').innerHTML=[[Math.round(L.reduce((s,x)=>s+x[1],0)/L.length/1000)+' s','average'],[slow,'too slow'],[L.length-ok-slow,'wrong or help']].map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join('');
 ckCnt=countThemes();const a=ckTimes().filter(x=>ckCnt[x.c]).slice(0,6),mx=Math.max(1,...a.map(x=>x.s));$('ceTh').hidden=!a.length;$('ceL').innerHTML=a.map(x=>thRow(x.c,(x.s<9.95?x.s.toFixed(1):Math.round(x.s))+' s',100*x.s/mx,x.s*1000>t?' slow':'')).join('');$('bCeSlow').textContent=ckSlow()?'Train slow ones':'Go again'}
$('bClock').onclick=openClock;$('bCkBack').onclick=$('bCeX').onclick=()=>show('tac');$('bCkGo').onclick=startClock;$('bCeSet').onclick=openClock;
const ckSet=o=>{M.set.clock={...M.set.clock,...o};saveSet()};
$('ckTime').onclick=e=>{const b=e.target.closest('[data-t]');if(b){ckSet({t:+b.dataset.t});renderClock()}};
$('ckMot').onclick=e=>{if(jumpTo($('ckMot'),e))return;const b=e.target.closest('.th');if(b){const m=b.dataset.m,old=M.set.clock.mo.replace('*','');ckSet({mo:m==='*'?'*':m?flip(old,m):''});renderClock()}};
$('bCeSlow').onclick=()=>{if(ckSlow())ckSet({mo:'*'});startClock()};$('ceL').onclick=e=>{const b=e.target.closest('[data-m]');if(b){ckSet({mo:b.dataset.m});startClock()}};

// ---------- endgames: play them out against the engine. Every move that keeps the result is right ----------
// endings.txt: the ones to know (id, position, 1 win / 0 draw, name, rule), an empty line, then positions from real games (rating, position, moves, P pawns / r rooks), all of them won.
// The positions with at most 7 men come from Puzzle storm (Lichess, CC0). Every result was checked with the Lichess tablebase
const arrowOn=(B,u,c)=>{const xy=n=>{const x=n.charCodeAt(0)-96.5,y=8.5-n[1];return B.orient==='w'?[x,y]:[8-x,8-y]},[x1,y1]=xy(u),[x2,y2]=xy(u.slice(2)),L=Math.hypot(x2-x1,y2-y1),a=(x2-x1)/L,b=(y2-y1)/L,h=L<1.6?.32:.4,w=L<1.6?.2:.23,ex=x2-a*.1,ey=y2-b*.1,bx=ex-a*h,by=ey-b*h;
 return '<svg class="shp" viewBox="0 0 8 8"><g opacity=".88" fill="'+c+'"><path d="M'+(x1+a*.15)+' '+(y1+b*.15)+'L'+(bx+a*.06)+' '+(by+b*.06)+'" stroke="'+c+'" stroke-width=".13" stroke-linecap="round"/><path d="M'+ex+' '+ey+'L'+(bx-b*w)+' '+(by+a*w)+'L'+(bx+b*w)+' '+(by-a*w)+'Z"/></g></svg>'};
const fBoard=Board($('fBoard'),Chess),EGG=[['p','g','Pawn endings'],['r','r','Rook endings'],['q','Q','Queen endings'],['b','B','Bishops and knights']],EGR=[['','E','Mixed','10 positions, the level follows you'],['P','g','Pawns','Only pawns'],['r','r','Rooks','Rooks and pawns']];
let ED=null,EG=null,egTok=0; // EG = the round: {k: kind, l: positions, i, log, real} and its position q: {p, g: result to keep, me, f, h: [[position, move]], n: right moves, clean, see}
const loadEnds=async()=>{if(!ED){const[a,b]=(await(await fetch('endings.txt')).text()).trim().split('\n\n').map(t=>t.split('\n').map(l=>l.split('\t')));ED={know:a.map(([id,f,g,n,t])=>({id,f:f+' 0 1',g:+g,n,t})),real:b.map(([r,f,m,c])=>({id:hash(f),r:+r,f:f+' 0 1',g:1,m:+m,c}))}}return ED};
const egBad=()=>toast('The endgames could not be loaded. Try again.'),egDone=id=>EP.k[id];
async function openEnds(){try{await loadEnds()}catch(e){return egBad()}show('ends')}
function renderEnds(){if(!ED)return;const row=(d,c,t,n,x)=>'<button class="eg" data-k="'+d+'"><span class="ti">'+sign(c)+'</span><b>'+t+'</b><em>'+n+'</em>'+x+'</button>';
 $('egK').innerHTML=EGG.map(([k,c,t])=>{const l=ED.know.filter(p=>p.id[0]===k),n=l.filter(p=>egDone(p.id)).length;return row(k,c,t,n+' of '+l.length,'<span class="bar"><i style="width:'+100*n/l.length+'%"></i></span>')}).join('');$('egR').innerHTML=EGR.map(([k,c,t,x])=>row('*'+k,c,t,'','<small>'+x+'</small>')).join('')}
$('vEnds').onclick=e=>{const b=e.target.closest('[data-k]');if(b)startEnds(b.dataset.k)};
function startEnds(k){let l,i=0;if(k[0]==='*'){const c=k.slice(1),old=new Set(EP.s),all=ED.real.filter(p=>!c||p.c===c),d=p=>Math.abs(p.r-EP.r)+Math.random()*260+(old.has(p.id)?2000:0);l=all.map(p=>[d(p),p]).sort((a,b)=>a[0]-b[0]).slice(0,10).map(x=>x[1]).sort((a,b)=>a.r-b.r)}
 else{l=ED.know.filter(p=>p.id[0]===k);i=Math.max(0,l.findIndex(p=>!egDone(p.id)))}
 EG={k,l,i,log:[],real:k[0]==='*'};show('find');Engine.start();if(Best()===Nova)Nova.start();egShow()}
const egMen=f=>f.split(' ')[0].replace(/[^a-z]/gi,'').length;
function egShow(fade){const p=EG.l[EG.i],me=p.f.split(' ')[1];EG.q={p,g:p.g,me,f:p.f,h:[],n:0,clean:true,see:null,wait:false,d0:egMat(new Chess(p.f),me).d};egTok++;$('fLeft').textContent=(EG.real?'':EGG.find(x=>x[0]===EG.k)[2]+', ')+(EG.i+1)+' of '+EG.l.length;$('fTurn').querySelector('i').className=me==='b'?'b':'';$('fTurn').querySelector('span').textContent=sideName(me)+' to play and '+(p.g?'win':'draw');$('fScr').scrollTop=0;egAsk();fBoard.onMove=egMove;fBoard.set(p.f,{orient:me,interactive:true,fade});egLook()}
// the two buttons below the board
const EGI={Hint:'hint','Show move':'show',Analyse:'look','Try again':'again','Play again':'again',Next:'next','See the result':'next'};
const egFoot=(...b)=>{$('fAsk').innerHTML=b.map(([t],i)=>'<button data-i="'+i+'" class="'+(EGI[t]?'icb i-'+EGI[t]:'')+(i?' primary':'')+'">'+t+'</button>').join('');$('fAsk').onclick=e=>{const x=e.target.closest('[data-i]');if(x)b[+x.dataset.i][1]()}};
function egAsk(){$('fTurn').hidden=false;$('fRes').innerHTML='';$('fTurn').querySelector('small').textContent=EG.q.g?'Any move that keeps the win is right':'Any move that keeps the draw is right';egFoot(['Hint',egHint],['Show move',egHelp]);$('fAsk').querySelector('.primary').classList.remove('primary')}
const egSay=(k,t,x)=>{$('fTurn').hidden=true;$('fRes').innerHTML='<div class="msg '+k+'"><b>'+esc(t)+'</b>'+esc(x)+'</div>'};
function fArrow(u){$('fBoard').querySelectorAll('.shp').forEach(x=>x.remove());if(u)$('fBoard').firstChild.insertAdjacentHTML('beforeend',arrowOn(fBoard,u,'#3f9be0'))}
// what a position is worth for the side to move: 1 win, 0 draw, -1 loss. m = all moves with their worth, when the answer comes from the Lichess tablebase, which is exact up to 7 men (only the position is sent).
// Without internet Stockfish 19 decides; in 746 positions with known result it was wrong 3 times
const TBW={'win':1,'syzygy-win':1,'maybe-win':1,'loss':-1,'syzygy-loss':-1,'maybe-loss':-1,'cursed-win':0,'blessed-loss':0,'draw':0},tbHad=new Map();let tbRest=0;
async function egTable(f){const k=f.split(' ').slice(0,4).join(' ');if(tbHad.has(k))return tbHad.get(k);if(egMen(f)>7||window.claude||navigator.onLine===false||Date.now()<tbRest)return null;const ab=new AbortController(),t=setTimeout(()=>ab.abort(),1500);
 try{const r=await fetch('https://tablebase.lichess.ovh/standard?fen='+encodeURIComponent(k+' 0 1'),{signal:ab.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===429)tbRest=Date.now()+60000;if(!r.ok)return null;const j=await r.json();if(!(j.category in TBW))return null;
  const o={c:TBW[j.category],m:j.moves.map(m=>({u:m.uci,san:m.san,c:-TBW[m.category],d:Math.abs(m.dtm||m.dtz||0)}))};if(o.m.some(m=>isNaN(m.c)))return null;tbHad.set(k,o);return o}catch(e){if(e.name==='AbortError'||e instanceof TypeError)tbRest=Date.now()+20000;return null}finally{clearTimeout(t)}}
const egTop=async(f,n,ms)=>{const run=async E=>{const j=E.best(f,n,E===Nova?26:16,ms);while(!j.done)await wait(15);return(j.sn||j.top).filter(Boolean)};let T=await run(Best());if(!T.length&&Best()===Engine)T=await run(Engine);return T};
const cp=x=>x.mate!==undefined?(x.mate>0?1e5:-1e5):x.cp;
async function egSee(f){const g=new Chess(f);if(g.isCheckmate())return{c:-1,m:[]};if(g.isStalemate()||g.isInsufficientMaterial())return{c:0,m:[]};const t=await egTable(f);if(t)return t;const T=await egTop(f,1,700);if(!T.length)return null;const v=cp(T[0]);return{c:v>=150?1:v<=-150?-1:0,pv:T[0].pv}}
// a good move here: the quickest win, the longest defence, or in a draw the one Stockfish likes among those that hold
async function egBest(f,see){if(see&&see.m){const top=Math.max(...see.m.map(m=>m.c)),l=see.m.filter(m=>m.c===top);if(!l.length)return'';if(top)return l.sort((a,b)=>top*(a.d-b.d))[0].u;if(l.length===1)return l[0].u;const T=await egTop(f,Math.min(5,see.m.length),450);const x=T.find(t=>l.some(m=>m.u===t.pv[0]));return x?x.pv[0]:l[0].u}
 if(see&&see.pv)return see.pv[0];const T=await egTop(f,1,700);return T.length?T[0].pv[0]:''}
const egLook=()=>{const q=EG.q,f=q.f;q.see=egSee(f)}; // looked up while you think, so help comes at once
// pieces of both sides, d = how much more you have
function egMat(g,me){const o={d:0,w:[],b:[]};for(const r of g.board())for(const p of r)if(p&&p.type!=='k'){o[p.color].push(p.type);o.d+=p.color===me?VAL[p.type]:-VAL[p.type]}return{d:o.d,my:o[me],op:o[foe(me)]}}
// is it over? In a won ending when the rest is easy, in a draw when nothing can happen any more
function egOver(q,g){const m=egMat(g,q.me);if(EG.real&&q.n>=q.p.m)return true;if(q.g)return m.my.some(t=>'qr'.includes(t))&&(!m.op.length||m.d>=Math.max(5,q.d0+4));return g.isGameOver()||q.n>=8||q.d0<0&&m.d>=0}
async function egMove(m){const q=EG&&EG.q;if(!q||q.wait)return;const tk=++egTok,on=()=>EG&&EG.q===q&&egTok===tk;q.wait=true;fArrow('');moveSfx();fBoard.lock();const f0=q.f,f=fBoard.fen,g=new Chess(f),key=f.split(' ').slice(0,4).join(' ');
 const small=$('fTurn').querySelector('small'),slow=setTimeout(()=>{if(on())small.textContent='Checking your move…'},600),before=await q.see,mv=before&&before.m&&before.m.find(x=>x.u===m.from+m.to+(m.promotion||''));let see=null,c=mv?mv.c:null;
 if(g.isCheckmate())c=1;else if(g.isStalemate()||g.isInsufficientMaterial())c=0;if(!g.isGameOver())see=await egSee(f);if(c===null)c=see?-see.c:null;clearTimeout(slow);if(!on())return;
 if(c===null){q.wait=false;fBoard.set(f0,{interactive:true});small.textContent='The engine gave no answer. Try the move again.';return}
 const again=q.g&&q.h.filter(x=>x[2]===key).length>1;
 if(c<q.g||again)return egWrong(q,m,f,see,c,again,on);
 q.h.push([f0,m,key]);q.n++;if(g.isCheckmate()||g.isGameOver())return egEnd(q);const u=await egBest(f,see);if(!on())return;await wait(330);if(!on())return;
 if(EG.real&&q.n>=q.p.m)return egEnd(q);const r=u&&uciMove(g,u);if(!r)return egEnd(q);q.h.push([f,r,'']);q.f=g.fen();fBoard.set(q.f,{last:[r.from,r.to],interactive:true,anim:r});moveSfx();q.wait=false;
 if(g.isGameOver()||egOver(q,g))return egEnd(q);small.textContent=q.g?'Any move that keeps the win is right':'Any move that keeps the draw is right';egLook()}
async function egWrong(q,m,f,see,c,again,on){q.clean=false;sfx('no');fBoard.flash('no');fBoard.tint('bd');const no=1+(q.h.length+(q.p.f.split(' ')[1]==='b'?1:0)>>1),b=q.me==='b',mine=no+(b?'…':'.')+m.san;let x='';
 if(again)x='The same position three times is a draw.';else{const u=c<1&&!new Chess(f).isGameOver()?await egBest(f,see):'';if(!on())return;const g=new Chess(f),r=u&&uciMove(g,u);x=!r?mine+' is stalemate.':mine+(c<0?' loses to ':' lets '+sideName(foe(q.me))+' hold with ')+(b?(no+1)+'.':no+'…')+r.san+'.';if(!r&&!g.isStalemate())x=mine+' leaves too few pieces to win.'}
 egSay('no',again||c===0?'That is only a draw':'That loses',x);egFoot(['Analyse',()=>egAna(q,m,f)],['Try again',()=>egBack(q)])}
function egBack(q){egTok++;q.wait=false;const l=q.h[q.h.length-1];egAsk();fBoard.set(q.f,{last:l?[l[1].from,l[1].to]:null,interactive:true})}
async function egHint(){const q=EG&&EG.q;if(!q||q.wait)return;const tk=egTok,u=await egBest(q.f,await q.see);if(!EG||EG.q!==q||egTok!==tk||q.wait||!u)return;q.clean=false;fBoard.hint(u.slice(0,2))}
async function egHelp(){const q=EG&&EG.q;if(!q||q.wait)return;const tk=egTok,u=await egBest(q.f,await q.see);if(!EG||EG.q!==q||egTok!==tk||q.wait||!u)return;q.clean=false;fArrow(u)}
function egEnd(q){egTok++;q.wait=true;fBoard.lock();fArrow('');fBoard.flash(q.clean?'win':'ok');sfx('win');if(!EG.log[EG.i]){EG.log[EG.i]=[q.p,q.clean];const t=dstr(),d=M.days[t]=M.days[t]||{n:0,ok:0};d.n++;if(q.clean)d.ok++;touch('meta');
  if(EG.real){EP.r=Math.round(Math.max(600,Math.min(2600,EP.r+(q.clean?40:-40))));EP.s=[...EP.s.filter(x=>x!==q.p.id),q.p.id].slice(-300)}}
 if(!EG.real){const o=EP.k[q.p.id];EP.k[q.p.id]=[Date.now(),q.clean||o&&o[1]?1:0]}EP.upd=Date.now();touch('eg');
 egSay('win',q.g?'Won':'Draw',q.p.t||(q.clean?'You kept the win with every move.':'You got there in the end.'));const last=EG.i+1>=EG.l.length;egFoot(['Play again',()=>egShow(true)],[last?EG.real?'See the result':'Done':'Next',()=>{if(!last){EG.i++;return egShow(true)}if(EG.real)egResult();else show('ends')}])}
function egResult(){const L=EG.log.filter(Boolean),n=L.filter(x=>x[1]).length,k=EG.k;show('fend');$('feN').textContent=n;$('feW').textContent='of '+L.length+' right first time';$('bFeAgain').onclick=()=>startEnds(k)}
// the analysis is the same as after a puzzle: it gets the moves so far, the wrong one last
function egAna(q,m,f){whyOff();const h=[...q.h,[q.f,m]],G=EG;P={eg:{G,q},done:true,p:{f:q.p.f,sid:'',id:''},fens:[...h.map(x=>x[0]),f],mv:h.map(x=>x[1]),u:[],wrong:[],view:h.length,ply:0};board.orient=fBoard.orient;for(const i of['pMsg','pMoves','pNote','wChips'])$(i).innerHTML='';$('fSolve').hidden=true;show('play');openAna(h.length)}
function egFrom(){const{G,q}=P.eg;closeAna();P=null;show('find');EG=G;egTok++;fBoard.orient=board.orient;const l=q.h[q.h.length-1];q.wait=false;egAsk();fBoard.set(q.f,{last:l?[l[1].from,l[1].to]:null,interactive:true})}
$('bEnds').onclick=openEnds;$('bEnX').onclick=()=>show('tac');$('bFX').onclick=()=>{if(EG&&EG.real&&EG.log.filter(Boolean).length)egResult();else show('ends')};$('bFFlip').onclick=()=>{fBoard.flip();fArrow('')};$('bFeX').onclick=$('bFeDone').onclick=()=>show('ends');

// ---------- the maps. Every book is one road: a stone holds up to 6 puzzles in the order of the book, a gate stands before each chapter, a king at its end is a mixed test ----------
const wait=ms=>new Promise(r=>setTimeout(r,ms)),shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const nowMP=()=>{MP.upd=Date.now();touch('mp')};
const chName=(s,i)=>String(s.ch[i]||'').replace(/^The /,'')||'Chapter '+(i+1);
// each book keeps its land. A book of your own gets one that is used least
const OWN={ratsma:'coast',seirawan:'town',mine:'desert'};
function landFor(sid){let l=OWN[sid]||MP.l[sid];if(!l||!MAPS.LANDS[l]){const u=live().map(s=>OWN[s.id]||MP.l[s.id]),n=x=>u.filter(y=>y===x).length;l=['forest','jungle','town','coast','desert'].reduce((a,b)=>n(b)<n(a)?b:a);MP.l[sid]=l;nowMP()}return l}
// the rows from the bottom up: {gap}, {gap, gate} or a stone {n: number, l: puzzles, ch, key} or {piece: 'king', ch, key}
const BK={};
function book(sid){const s=SETS[sid],a=PZ[sid],k=a.length+'|'+s.ch.join('|')+'|'+s.name;let b=BK[sid];if(b&&b.a===a&&b.k===k)return b;
 const by=s.ch.map(()=>[]),rows=[],chs=[],per=a.length<=1000?6:a.length<=2500?12:20;b=BK[sid]={sid,a,k,rows,chs};let n=0;for(const p of a)(by[p.c]||by[0]).push(p);
 by.forEach((l,i)=>{if(!l.length)return;const c={i,l,name:s.ch.length>1||s.ch[0]!=='All puzzles'?chName(s,i):'All puzzles',k:Math.ceil(l.length/per)};
  if(rows.length)rows.push({gap:1});rows.push({gap:1,gate:{n:c.name,s:s.ch.length>1?'Chapter '+(chs.length+1):pl(l.length,'puzzle')}},{gap:1},{gap:1});c.from=rows.length;
  for(let j=0;j<c.k;j++){const x=l.slice(j*per,j*per+per);rows.push({b,ch:c,j,n:++n,l:x,key:'s'+x[0].id})}
  if(c.k>1)rows.push({b,ch:c,piece:'king',key:'k'+i,n:null});chs.push(c)});return b}
const markOf=q=>{const m=(MP.b[q.b.sid]||{})[q.key];return m&&m.t>(SETS[q.b.sid].reset||0)&&(q.piece||m.n===q.l.length)?m:null};
const setMark=(q,g)=>{const x=MP.b[q.b.sid]=MP.b[q.b.sid]||{};x[q.key]={g,t:Date.now(),n:q.piece?0:q.l.length};nowMP()};
// '' while a puzzle of the stone was never solved, then gold, or green after a mistake
const rowDone=q=>{if(q.gap)return'';const m=markOf(q);if(q.piece)return m?m.g:'';const c=C[q.b.sid];return!q.l.every(p=>c[p.id])?'':m?m.g:q.l.some(p=>missed(c[p.id]))?'green':'gold'};
const canTest=(b,c,d)=>b.rows.every((q,r)=>!q.l||q.ch!==c||(d?d[r]:rowDone(q)));
// where you are: d = the colour of every row, N = the next stone, pr = the row of the pawn. A test that you walked past is not asked for again. not: this row counts as not done
function state(b,not=-1){const R=b.rows,d=R.map((q,r)=>r===not?'':rowDone(q));let last=-1,N=R.length;d.forEach((x,r)=>{if(x)last=r});for(let r=0;r<R.length;r++)if(!R[r].gap&&!d[r]&&!(R[r].piece&&(last>r||!canTest(b,R[r].ch,d)))){N=r;break}
 return{d,N,pr:N<R.length&&R[N].piece?N-1:N}}
const openBook=s=>PZ[s.id].length>0&&state(book(s.id)).N<book(s.id).rows.length;
// the book on Home: the one with the bookmark, or else the one you trained last
function curBook(){const L=live().filter(s=>PZ[s.id].length);if(!L.length)return null;const c=SETS[MP.cur];if(c&&L.includes(c)&&openBook(c))return c;
 const t=s=>Object.values(C[s.id]).reduce((x,c)=>Math.max(x,c.last||0),0);return L.filter(s=>s.on!==false&&openBook(s)).sort((a,b)=>t(b)-t(a))[0]||L.find(openBook)||(L.includes(c)?c:L[0])}
const setCur=sid=>{if(MP.cur!==sid){MP.cur=sid;nowMP()}};
const paint=(e,land)=>{const L=MAPS.LANDS[land],s=e.style;s.setProperty('--lb',L.btn);s.setProperty('--lf',L.a);s.setProperty('--lt',L.tint);s.setProperty('--pg',L.page)};
// play a stone: the puzzles that are left in it, or all of them once more. A test: 10 mixed puzzles of the chapter
const testOf=c=>Math.min(10,c.l.length);
function playRow(q,from){const x=q.piece?shuf(q.ch.l).slice(0,testOf(q.ch)):q.l.filter(p=>!card(p)),l=x.length?x:q.l;RN={q,l,i:0,bad:0,nw:l.filter(p=>!card(p)).length,old:rowDone(q)};scope={sid:q.b.sid};mixed=free=false;only=null;backTo=from;wasExtra=null;Engine.start();enter(l[0])}
// the last puzzle of the stone is solved. The book may have grown meanwhile, so the row is looked up again. Gold stays gold
let oAnim=null;
function endRow(){const b=book(RN.q.b.sid),r=b.rows.findIndex(q=>q.key===RN.q.key),q=b.rows[r];RN.done=true;$('bNext').textContent='Back to the map';if(!q||!q.piece&&!q.l.every(card))return;
 const g=RN.bad||!q.piece&&q.l.some(p=>!RN.l.includes(p)&&missed(card(p)))?'green':'gold';if(RN.old!=='gold')setMark(q,g);if(!RN.old)oAnim={sid:b.sid,r,pawn:state(b,r).pr,nw:RN.nw}}
// a puzzle from today's list was the last one of its stone
function closeRow(p){const q=book(p.sid).rows.find(q=>q.l&&q.l.includes(p));if(q&&q.l.every(card)&&!markOf(q))setMark(q,q.l.some(p=>missed(card(p)))?'green':'gold')}
// ---------- home ----------
const wantH=(id,k,html)=>{const e=$(id);if(e._k!==k){e._k=k;e.innerHTML=html()}}; // draws only when something changed
let hPawn=[0,0],hSp='';
const fitH=(e,t)=>{e.textContent=t;e.style.fontSize=t.length>30?'23px':t.length>23?'28px':''}; // long chapter names in one line
// the colours of this map for the next start of the app (splash.js). odd = the stone of the pawn is a dark one
const spLand=(land,odd)=>{const l=MAPS.LANDS[land];return{a:l.a,b:l.b,page:l.page,ink:l.ink,bar:l.bar,st:{...(odd?l.dim:{...l.lit,line:0}),sh:l.sh}}};
const keepSp=(land,odd)=>{const k=land+odd;if(hSp===k)return;hSp=k;try{localStorage.setItem('pt-sp-land',JSON.stringify(spLand(land,odd)))}catch(e){}};
// Home is drawn: the start animation may end on it. What is drawn in advance waits until it is over
function spReady(){if(!window.Splash)return early();try{const odd=+hSp.slice(-1);
 Splash.ready({pawn:hPawn,light:!!(Math.round((hPawn[0]-MAPS.MID-34)/MAPS.SX)&1),land:spLand(hSp.slice(0,-1),odd),sound:startSfx,after:early})}catch(e){early()}}
function renderHome(){renderWeek();const s=curBook(),b=s&&book(s.id),z=b&&state(b),R=b?b.rows:Array.from({length:31},(_,i)=>({n:i+1})),N=z?z.N:0,pr=z?z.pr:0,q=R[N],land=s?landFor(s.id):'coast',a=s?PZ[s.id]:[];paint($('vHome'),land);
 keepSp(land,pr&1);const at=i=>{const q=R[pr+i];return q&&!q.gap?{n:q.n,piece:q.piece,done:z?z.d[pr+i]:'',now:i===0}:null},k=land+pr+'/'+N+JSON.stringify([-1,0,1,2,3,4].map(at));
 if($('hMap')._k!==k){$('hMap')._k=k;const m=MAPS.home(land,at,4,pr,N-pr),lo=q&&N>pr?18:0,vb='viewBox="0 '+-lo+' 402 640">';hPawn=[m.pawn[0],m.pawn[1]+lo];$('hMap').innerHTML='<svg width="402" height="640" '+vb+m.svg+'</svg><svg class="nxt" width="402" height="640" '+vb+(q?m.bubble:'')+'</svg>'}
 const n=q&&b&&!q.piece?q.l.length-solved(q.l):0;fitH($('hCh'),!b?'Your first book':q?q.ch.name:'Book finished');$('hOpen').hidden=!b;
 $('hLine').innerHTML=!b?'Every book gets its own map':'<span>'+esc(nameOf(s))+'</span><span>, '+solved(a)+' of '+a.length+'</span>';$('bStone').querySelector('span').textContent=!b?'Add your books':!q?'Open the map':q.piece?'Take the test':n===1?'Next puzzle':'Next '+n+' puzzles';
 const any=!!b,x=any&&todayTxt(),pic=!any||x.tot?'mate':'three';$('hPz').innerHTML=any?x.html:'No books on<br>this device yet';$('hz2').classList.toggle('nob',!any);if(any)$('hBar').firstChild.style.transform='scaleX('+x.part+')';$('bStart').className=(any&&x.tot?'primary':'quiet')+' go';$('bStart').querySelector('span').textContent=any?x.btn:'Train puzzles';
 wantH('hPic',pic,()=>'<svg viewBox="0 0 402 230">'+MAPS[pic]()+'</svg>');wantH('hFloor',1,()=>MAPS.tiles(402,288,120))}
// what today's puzzles look like, for Home and Tactics
function todayTxt(){const k=counts(),tot=k.due+k.nw,dn=(M.days[dstr()]||{n:0}).n,min=Math.max(1,Math.round(tot*.7))+' min';
 return{tot,part:tot?dn/(dn+tot):1,html:tot?dn?dn+' of '+(dn+tot)+' done<br>About '+min+' left':[k.due?k.due+' to review':'',k.nw?k.nw+' new':''].filter(Boolean).join(', ')+'<br>About '+min:(k.later?'Almost done':'Done for today')+(k.next?'<br>Next review '+whenTxt(k.next):''),btn:tot?dn?'Continue':'Train puzzles':'Extra puzzles'}}
const trainPuzzles=()=>{mixed=free=true;go(null,'home')};
let trSide='rev';function renderTr(){const k=counts(),rev=trSide==='rev',per=+M.set.newPer||0;let t,o;for(const b of $('trSw').children)b.setAttribute('aria-pressed',b.dataset.m===trSide);
 if(rev){o=k.due?'rev':'xrev';only=o;const any=nextPuzzle();only=null;t=k.due?k.due+' to review, all books':any?'Nothing to review, extra puzzles':k.next?'Next review '+whenTxt(k.next):'Nothing to review yet';$('bTrRan').disabled=!any}
 else{const any=pickNew();o=k.nw?'new':'more';t=!any?'You have started them all':k.nw?k.nw+' new today, all books':per?"Today's "+per+' are done, learn more':'New puzzles, all books';$('bTrRan').disabled=!any}
 $('trS').textContent=t;$('bTrRan')._o=o;$('bTrAll').disabled=$('bTrRan').disabled}
$('trSw').onclick=e=>{const b=e.target.closest('[data-m]');if(b){trSide=b.dataset.m;renderTr()}};
$('bStart').onclick=()=>{const k=counts();trSide=k.due||!k.nw?'rev':'new';if(trSide==='rev'&&!k.due&&!k.next)trSide='new';renderTr();$('trI').innerHTML=sign('f');$('dTr').showModal()};
const trGo=all=>{$('dTr').close();allR=all;only=$('bTrRan')._o;mixed=true;free=only==='xrev';go(null,'home')};$('bTrRan').onclick=()=>trGo(false);$('bTrAll').onclick=()=>trGo(true);$('bTrTh').onclick=()=>{$('dTr').close();openThemes('home',trSide)};
$('bStone').onclick=()=>{const s=curBook();if(!s)return show('tac');const b=book(s.id),q=b.rows[state(b).N];if(q)playRow(q,'home');else openMap(s.id,'home')};
$('hOpen').onclick=()=>{const s=curBook();if(s){fx1('map');openMap(s.id,'home')}};

// ---------- tactics ----------
const TILE='fpks';
// the title gets a ground of its own only when something goes under it
$('tScroll').addEventListener('scroll',()=>$('vTac').classList.toggle('sc',$('tScroll').scrollTop>1),{passive:true});
function renderTac(){$('bBooks2').hidden=!!(PZ.ratsma&&PZ.seirawan);const ls=live(),any=ls.length>0;{const pic=!any||todayTxt().tot?'mate':'three';wantH('tPic',pic,()=>'<svg viewBox="0 0 402 230">'+MAPS[pic]()+'</svg>')}$('tTh').hidden=!any;{const e=$('bLess');e.hidden=!anyLes();if(!e.hidden)e.innerHTML=lesRow()}lesDot();$('hEmpty').hidden=any;wantH('tFloor',1,()=>MAPS.tiles(402,350,114));
 if(any){const own=countThemes(),top=[...four.filter(c=>own[c]),...Object.keys(own).filter(c=>!four.includes(c)&&MOT.find(m=>m[0]===c)[2]===1).sort((a,b)=>own[b]-own[a])].slice(0,4);$('tTh').hidden=!Object.keys(own).length;
  wantH('tFour',top.join(''),()=>top.map(c=>'<button class="g" data-m="'+c+'"><span class="ti">'+sign(c)+'</span>'+moName(c)+'</button>').join(''))}
 const bs=[...ls.filter(s=>s.id!=='mine'),...ls.filter(s=>s.id==='mine')].map(s=>({id:s.id,land:landFor(s.id),title:nameOf(s),done:solved(PZ[s.id]),of:PZ[s.id].length,now:s===curBook(),off:s.on===false}));if(!PZ.mine)bs.push({id:'',land:'desert',title:'My mistakes',tag:'Not started'});if(bs.length%3)bs.push('add');
 $('bAddH').hidden=bs.includes('add');wantH('hSets',JSON.stringify([bs,fontsIn]),()=>{const d=SHELF.draw(bs);return'<div class="shelf">'+d.svg+bs.map((b,i)=>'<button '+(b==='add'?'data-a aria-label="Add PGN"':(b.id?'data-s="'+esc(b.id)+'"':'data-g')+' aria-label="'+esc(b.title+(b.of?', '+b.done+' of '+b.of:'')+(b.off?', new puzzles are off':''))+'"')+' style="left:'+100*d.at[i][0]+'%;top:'+100*d.at[i][1]+'%;width:'+100*d.at[i][2]+'%;height:'+100*d.at[i][3]+'%"></button>').join('')+'</div><p class="snote" id="hNote"></p>'});
 {const on=MQ.g.length||fresh().length;$('hNote').textContent=on?'My mistakes: '+checkTxt():'';$('hNote').hidden=!on}}
const four=['Fork','Pin','Skewer','Deflection'].map(n=>MOT.find(m=>m[1]===n)).filter(Boolean).map(m=>m[0]);
$('tFour').onclick=e=>{const b=e.target.closest('[data-m]');if(b){mixed=free=true;go({mo:b.dataset.m},'tac')}};

// ---------- the map of a book ----------
let oSid=null,oFrom='tac',oWant=null,oSel=null,oKey='',oGeo=null,oBusy=0,oLate=0; // oWant: the chapter to go to, oLate: milliseconds to wait before the pawn moves
function openMap(sid,from,ch){oFrom=from;oSid=sid;oWant=ch===undefined?null:ch;show('open')}
function toMap(){const sid=RN.q.b.sid;if(backTo!=='open')oFrom=backTo;oSid=sid;oWant=null;show('open')}
$('bMapX').onclick=()=>{if(oFrom==='set')openSet=oSid;show(oFrom)};
const subTxt=(b,k=0)=>solved(b.a)-k+' of '+pl(b.a.length,'puzzle');
const oRow=()=>oGeo.b.rows[oSel],viewRow=(q,done,now)=>({n:q.n,piece:q.piece,done,now});
const mapW=()=>$('vOpen').clientWidth||innerWidth,mapKey=(b,z)=>b.sid+b.k+'|'+z.d.map(x=>x[1]||'-').join('')+mapW();
function drawMap(b,was){ // was: {r, pawn} = show the stone r as it was before its last puzzle
 const land=landFor(b.sid),z=state(b,was?was.r:-1),pr=was?was.pawn:z.pr,w=mapW(),v=b.rows.map((q,r)=>q.gap?q:viewRow(q,z.d[r],r===pr));oKey=mapKey(b,z);
 // the road is there already: only stones that look different are drawn again
 if(oGeo&&oGeo.b===b&&oGeo.w===w){v.forEach((q,r)=>drawStone(r,q));Object.assign(oGeo,{N:z.N,pr});putPawn(pr);putBub(z.N);return oGeo}
 const L=MAPS.landOf(land),m=MAPS.build(land,v),OX=(w-402)/2+210,OY=OVER;
 $('oMap').style.height=m.H+2*OVER+'px';
 $('oMap').innerHTML='<div id="oBase"></div><div id="oRoad"></div><div id="oLive"></div><svg id="oShade" width="80" height="60" viewBox="-40 -30 80 60">'+MAPS.pawnShade()+'</svg><svg id="oPawn" width="140" height="230" viewBox="-70 -180 140 230">'+MAPS.pawnBody()+'</svg><div id="oBub"><div><svg class="nxt" width="60" height="44" viewBox="-30 -32 60 44">'+MAPS.bubble(L)+'</svg></div></div>';
 // the parts lie from y0 to y1 on the map; e = their elements, once they have been near the window
 const parts=[];for(let y=-OVER;y<m.H+OVER;y+=PART)parts.push({y0:y,y1:Math.min(y+PART,Math.ceil(m.H)+OVER),e:null,on:false});
 oGeo={...m,b,L,OX,OY,N:z.N,pr,w,v,parts,at:-1e9};putPawn(pr);putBub(z.N);return oGeo}
const looks=q=>q.done+'|'+!!q.now;
function drawStone(r,q){if(q.gap)return;const o=$('oRoad').querySelector('[data-r="'+r+'"]'),same=looks(oGeo.v[r])===looks(q);oGeo.v[r]=q;if(o&&(!same||o.style.visibility)){o.innerHTML=MAPS.stone(oGeo.L,q,r);o.style.visibility='';if(r===oSel)ring()}}
// the white frame lies on the chosen stone, but under the piece on it and under every stone that is nearer
let ringE=null;function ring(){if(ringE)ringE.remove();ringE=null;const o=oGeo&&oSel!==null&&$('oRoad').querySelector('[data-r="'+oSel+'"]');if(!o)return null;ringE=document.createElementNS('http://www.w3.org/2000/svg','g');ringE.innerHTML=MAPS.sel(oGeo.L,!!oRow().piece);o.insertBefore(ringE,o.querySelector('.fig'));return ringE}
// a road can be 200 stones long. Only the parts near the window are drawn, and only they move
// OVER: the map reaches this far beyond the screen above and below (also in style.css), so that it can be moved as one picture
const PART=720,NEAR=600,OVER=240;
function addPart(q){const G=oGeo,{OX,OY,w}=G,m=G.part(q.y0,q.y1,-OX,w+420-OX),i=G.parts.indexOf(q),box='class="base" style="top:'+(OY+q.y0)+'px;width:'+(w+420)+'px;height:'+(q.y1-q.y0)+'px" viewBox="'+[-OX,q.y0,w+420,q.y1-q.y0].join(' ')+'">',px=(x,y)=>'left:'+(OX+x)+'px;top:'+(OY+y)+'px;';
 // one tree can be seen in two parts: its clip paths need names of their own there, a hidden part cannot lend them
 m.still=m.still.replace(/( id="|url\(#)([^")]+)/g,'$1$2p'+i);
 const el=[['oBase','<svg '+box+m.still+'</svg>'],['oRoad','<svg '+box+m.road+'</svg>'],['oLive','<div>'+m.live.map((l,n)=>{const[bx,by,bw,bh]=l.box,k=l.mv.replace(/\d/,''),d=+(l.mv.match(/\d/)||[0])[0];return'<svg class="mv '+k+'" style="'+px(l.x+bx,l.y+by)+'width:'+bw+'px;height:'+bh+'px;transform-origin:'+-bx+'px '+-by+'px;animation-delay:'+-(d*1.7+(i*3+n)*.6)+'s" viewBox="'+l.box.join(' ')+'">'+l.s+'</svg>'}).join('')+'</div>']];
 // the parts stay in order from the top down, so that a nearer stone lies over a farther one
 const next=G.parts.slice(i+1).find(x=>x.e);q.e=el.map(([id,h],k)=>{const t=document.createElement('div');t.innerHTML=h;return $(id).insertBefore(t.firstChild,next?next.e[k]:null)});q.on=true;if(oSel!==null&&!ringE?.isConnected)ring()}
// a and b: the heights on the map that have to be there. Without them: what the window shows, and a bit more on both sides
function cover(a,b,more=NEAR){if(!oGeo)return;const t=$('oScroll').scrollTop-oGeo.OY,h=$('vOpen').clientHeight+2*OVER,lo=Math.min(t-more,a??1e9),hi=Math.max(t+h+more,b??-1e9);oGeo.at=t;for(const q of oGeo.parts){const on=q.y1>lo&&q.y0<hi;if(on&&!q.e)addPart(q);else if(q.e&&q.on!==on){q.on=on;for(const e of q.e)e.style.display=on?'':'none'}}}
// when the page opens only what can be seen is drawn, the rest follows when the movement is over
let restT=0;const coverFirst=()=>{cover(undefined,undefined,0);clearTimeout(restT);restT=setTimeout(()=>{if(view==='open'&&!oBusy)cover()},620)};
const near=()=>{if(oGeo&&!oBusy&&Math.abs($('oScroll').scrollTop-oGeo.OY-oGeo.at)>200)cover()};
$('oScroll').addEventListener('scroll',near,{passive:true});
const pos=(r,dy=0)=>[oGeo.OX+oGeo.X(r),oGeo.OY+oGeo.Y(r)+dy],put=(e,x,y)=>{e.style.transform='translate3d('+x+'px,'+y+'px,0)'};
// the pawn and its shadow are two finished pictures, only moved. p = {x, y: the ground below it, z: height, sx, sy, rot}
const pawnTf=p=>'translate3d('+(p.x-70).toFixed(2)+'px,'+(p.y-180-p.z).toFixed(2)+'px,0) rotate('+p.rot.toFixed(2)+'deg) scale('+p.sx.toFixed(4)+','+p.sy.toFixed(4)+')',shadeTf=p=>'translate3d('+(p.x-40-p.z*.1).toFixed(2)+'px,'+(p.y-30).toFixed(2)+'px,0) scale('+((1-p.z*.006)*p.sx).toFixed(4)+','+(1-p.z*.006).toFixed(4)+')',shadeOp=p=>(1-p.z*.0075).toFixed(3);
function putPawn(r){const p={x:pos(r)[0],y:pos(r)[1],z:0,sx:1,sy:1,rot:0};$('oPawn').style.transform=pawnTf(p);$('oShade').style.transform=shadeTf(p)}
function putBub(N,soft){const e=$('oBub'),q=oGeo.b.rows[N];e.hidden=!q;let under='';if(q){const[x,y]=pos(N,q.piece?-MAPS.KTOP:-70);for(let r=N+1;r<N+4&&oGeo.b.rows[r];r++){const[a,b]=pos(r,-4);if(Math.abs(a-x)<42&&Math.abs(b-y+12)<34)under+='#oRoad [data-r="'+r+'"] text{display:none}'}$('oUnder').textContent=under;put(e,x-30,y-32);if(soft&&!calm()){e.animate([{opacity:0},{opacity:1}],{duration:180});e.firstChild.animate([{transform:'translateY(9px) scale(.7)'},{transform:'translateY(-2.500px) scale(1.04)',offset:.6},{transform:'translateY(-1.500px)'}],{duration:340,easing:'cubic-bezier(.3,.7,.3,1)'})}}}
// the nearest row with a stone, from r on in the direction d
const stoneAt=(r,d)=>{const R=oGeo.b.rows;r=Math.max(0,Math.min(R.length-1,r));while(R[r]&&R[r].gap)r+=d||1;return R[r]?r:-1};
// soft: the frame fades in, and the texts of another stone come in from its side
function select(r,move,soft){const d=oSel===null?0:Math.sign(r-oSel);oSel=r;const e=ring();renderPan();if((move||soft)&&!calm()){if(e)e.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});if(d)$('oTx').animate([{opacity:0,transform:'translateX('+d*14+'px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.7,.2,1)'})}if(move)camera(r,true)}
const nextSel=()=>stoneAt(oGeo.N,-1);
// the row r at its place in the window: a little below the middle of what is free between heading and panel
const camAt=r=>{const vh=$('vOpen').clientHeight,a=$('oHead').offsetHeight,b=vh-$('oPan').offsetHeight-14;return Math.round(Math.max(0,Math.min(oGeo.H-vh,oGeo.Y(r)-(a+(b-a)*.66))))};
function camera(r,smooth){const s=$('oScroll'),t=camAt(r);if(smooth){const y=oGeo.Y(r)-s.scrollTop,a=$('oHead').offsetHeight+60,b=$('vOpen').clientHeight-$('oPan').offsetHeight-60;if(y>a&&y<b)return;s.scrollTo({top:t,behavior:calm()?'auto':'smooth'})}else{s.scrollTop=t;coverFirst()}}
// when the page opens: at the pawn, or at a chapter: its next stone, or its first one when all are done
function place(back){if(!oGeo)return;const R=oGeo.b.rows,c=oWant;oWant=null;if(back&&oSel!==null&&R[oSel]&&!R[oSel].gap){select(oSel);return camera(oSel)}
 if(c!==null){const all=R.map((q,r)=>r).filter(r=>!R[r].gap&&R[r].ch.i===c&&R[r].l);if(all.length){const r=all.find(r=>!rowDone(R[r]))??all[0];select(r);return camera(r)}}
 select(nextSel());camera(Math.min(oGeo.pr,R.length-1))}
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function renderOpen(){if(oBusy)return;const s=SETS[oSid];if(!s||!PZ[oSid]||!PZ[oSid].length)return show('tac');const b=book(oSid),z=state(b);paint($('vOpen'),landFor(oSid));$('oName').textContent=nameOf(s);$('oSub').textContent=subTxt(b);
 if(oKey===mapKey(b,z)&&oGeo)return oSel===null?0:renderPan();
 // the same book again: what you look at stays where it is, also when the road has grown
 const same=oGeo&&oGeo.b.sid===b.sid&&oSel!==null,H=same?oGeo.H:0,key=same?oRow().key:'',y=same?oGeo.Y(oSel):0,top=$('oScroll').scrollTop;drawMap(b);
 if(same){let r=b.rows.findIndex(q=>q.key===key);if(r<0)r=nextSel();select(r);if(view==='open')$('oScroll').scrollTop=top+oGeo.Y(r)-y;coverFirst()}else oSel=null}
function renderPan(){const q=oRow(),b=$('oGo'),s=rowDone(q),k=q.l?q.l.length-solved(q.l):0,R=oGeo.b.rows;let d,g,ok=true;
 if(q.l){d=(k&&k<q.l.length?k+' of '+q.l.length+' left':pl(q.l.length,'puzzle'))+', stone '+(q.j+1)+' of '+q.ch.k;g=k?k===1?'Solve this one':'Solve these '+k:'Solve again'}
 else{const l=R.filter(x=>x.l&&x.ch===q.ch),n=l.filter(rowDone).length;ok=n===l.length;d=ok?'Test, '+testOf(q.ch)+' mixed puzzles':'Test. Finish all '+l.length+' stones first, '+n+' done';g=s?'Take it again':'Take the test'}
 $('oT').textContent=q.ch.name;$('oD').textContent=d;b.querySelector('span').textContent=g;b.disabled=!ok;b.className=(s?'quiet':'primary')+' go';
 {const e=$('oLes'),k=lesOf(q.b.sid,q.ch.i),dn=k&&(MP.le||{})[k.id];e.hidden=!k;if(k){e.classList.toggle('primary',!dn);if(!dn){b.className='quiet go';if(q.l&&!q.j&&!solved(q.ch.l))d='New chapter. Take the lesson first?'}}}$('oPrev').disabled=stoneAt(oSel-1,-1)<0||oSel<1;$('oNext').disabled=oSel>=R.length-1||stoneAt(oSel+1,1)<0}
// drawn in advance while Home is open, so that the first tap on the map is quick
const early=()=>setTimeout(()=>{if(view==='home'&&!gl&&!oGeo){const s=curBook();if(s){oSid=s.id;drawMap(book(s.id));oSel=null;const y=oGeo.Y(oGeo.pr)-500;cover(y,y+900)}}},1200);
const step1=d=>{if(oBusy)oBusy.stop();const r=stoneAt(oSel+d,d);if(r>=0)select(r,true)};$('oPrev').onclick=()=>step1(-1);$('oNext').onclick=()=>step1(1);
$('oMap').onclick=e=>{const g=e.target.closest('[data-r]');if(g&&!oBusy&&+g.dataset.r!==oSel)select(+g.dataset.r,false,true)};
$('oLes').onclick=()=>{if(oBusy)oBusy.stop();const q=oRow();lesStart(q.b.sid,q.ch.i)};
$('oGo').onclick=()=>{if(oBusy)oBusy.stop();playRow(oRow(),'open')};
new ResizeObserver(()=>{if(view==='open'&&oGeo&&!oBusy&&mapW()!==oGeo.w){oKey='';renderOpen()}}).observe($('vOpen'));

// after the last puzzle of a stone: it turns gold (or green), the pawn hops on and the camera follows. Small pictures lie on top of the map while it moves
const sg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,sine=u=>.5-.5*Math.cos(Math.PI*u),glideTo=u=>u*u*u*(10+u*(6*u-15)),outc=u=>1-Math.pow(1-u,3),popu=u=>u<=0?0:u>=1?1:1-Math.exp(-6.5*u)*Math.cos(9.5*u)*(1-u*.15);
// the places where the pawn touches the ground on its way from row a to row b: stones, and the step in front of a gate. Then it jumps over the gate
function wayOf(R,a,b){const w=[];for(let r=a+1;r<b;r++)if(R[r].l||R[r].gap&&!R[r].gate&&R[r+1]&&R[r+1].gate)w.push(r);if(w.length>4)w.length=0;return b>a?[...w,b]:[]}
// a long way on the map: both ends of it are put together, what lies between them is left out. The lower one fades in over the upper one.
// y0: the map at the top of the screen, shift: the whole way. Gives back how much is left out and the height where the ends meet: never on the screen at the start or at the end, best where both ends show the same scenery and no gate
function seam(y0,shift,vh){const G=oGeo,R=G.b.rows,a=Math.abs(shift),up=shift>0,N=Math.floor((a-vh)/360);let best=[0,0,(a-vh)/1400];
 for(let n=Math.max(1,N-3);n<=N;n++){const D=a-360*n,g=(up?1:-1)*360*n,lo=up?y0-(D-vh):y0+vh,hi=lo+D-vh;for(let r=0;r<R.length;r++){const y=G.Y(r)-4,r2=r+(up?8:-8)*n;if(y<lo||y>hi||r<5||r2<5||r>R.length-6||r2>R.length-6)continue;let c=(D-vh)/1400;
  for(let i=-3;i<4;i++){if(!((r+i)%4)&&G.bay(r+i)!==G.bay(r2+i))c+=(3.3-Math.abs(i))/3.3;if(R[r+i]?.gate||R[r2+i]?.gate)c+=(3.5-Math.abs(i))/6}if(c<best[2])best=[g,y,c]}}
 return best}
// gap: what is left out, ys: where the ends meet, lo and hi: what will be seen. Gives back what undoes it
function join(ys,gap,lo,hi){const up=gap>0,F=50,undo=[],cut=up?[ys-F,hi,lo-gap,ys+F-gap]:[lo,ys+F,ys-F-gap,hi-gap],hide=e=>{e.style.display='none';undo.push(()=>e.style.display='')};
 const half=(E,q,g,low)=>{const ok=y=>low?y+g>=ys:y+g<ys,t=ys-F-q.y0-g;if(low&&t>-2*F){const m='linear-gradient(to bottom,transparent '+t+'px,#000 '+(t+2*F)+'px)';E[0].style.webkitMaskImage=E[0].style.maskImage=m;undo.push(()=>E[0].style.webkitMaskImage=E[0].style.maskImage='')}
  for(const e of E[1].children){const m=/translate\(\S+ ([-\d.]+)\)/.exec(e.getAttribute('transform')||'');if(m&&!ok(+m[1]))hide(e)}
  for(const e of E[2].children)if(!ok(parseFloat(e.style.top)+parseFloat(e.style.transformOrigin.split(' ')[1])-oGeo.OY))hide(e)};
 for(const q of oGeo.parts){const a=q.y1>cut[0]&&q.y0<cut[1],b=q.y1>cut[2]&&q.y0<cut[3],on=a||b;if(on&&!q.e)addPart(q);if(q.e&&q.on!==on){q.on=on;for(const e of q.e)e.style.display=on?'':'none'}if(!on)continue;
  const B=!b?null:a?q.e.map(e=>{const c=e.cloneNode(true);if(up)e.before(c);else e.after(c);undo.push(()=>c.remove());return c}):q.e;
  if(B){for(const e of B)e.style.transform='translateY('+gap+'px)';undo.push(()=>{for(const e of B)e.style.transform=''});half(B,q,gap,!up)}if(a)half(q.e,q,0,up)}
 return undo}
function celebrate(a){oSid=a.sid;const b=book(a.sid),R=b.rows,late=oLate/1000;oLate=0;drawMap(b,{r:a.r,pawn:a.pawn});const z=state(b),q=R[a.r],P0=a.pawn,N=z.N,P1=z.pr,big=!!q.piece,end=R.length-1;let way=wayOf(R,P0,P1);
 paint($('vOpen'),landFor(a.sid));$('oName').textContent=nameOf(SETS[a.sid]);$('oSub').textContent=subTxt(b,a.nw);$('oBub').hidden=true;oWant=null;select(a.r);
 // a test far behind the pawn: look at the king first, then go back to the pawn
 const back=!way.length&&Math.abs(oGeo.Y(a.r)-oGeo.Y(Math.min(P0,end)))>170;camera(back?a.r:Math.min(P0,end));
 oSel=stoneAt(N,-1);renderPan(); // the panel is ready for the next stone at once
 const S=$('oScroll'),y0=S.scrollTop,shift=way.length||back||N!==a.r&&N<=end?y0-camAt(Math.min(P1,end)):0,vh=$('vOpen').clientHeight,[gap,ys]=seam(y0,shift,vh),go=shift-gap,mid=Math.abs(go)>OVER-10?go/2:0,wide=mid?Math.max(0,Math.ceil(Math.abs(mid))-OVER+16):0,an=[],undo=[],now=(r,on)=>viewRow(R[r],z.d[r],on);let id=0;if(gap&&way.length)way=[P1];
 let hush=null;const fin=()=>{if(oBusy.stop!==fin)return;oBusy=0;if(hush)hush();cancelAnimationFrame(id);an.forEach(x=>x.cancel());S.style.transform='';for(const f of undo)f();for(const e of $('oMap').querySelectorAll('.fx'))e.remove();
  for(const r of new Set([a.r,P0,P1]))if(R[r])drawStone(r,R[r].gap?R[r]:now(r,r===P1));
  oGeo.N=N;oGeo.pr=P1;oKey=mapW()===oGeo.w?mapKey(b,z):'';putPawn(P1);putBub(N,true);oSel=null;select(nextSel(),false,true);if(shift)S.scrollTop=y0-shift;cover();renderOpen()};
 oBusy={stop:fin};if(calm())return fin();
 // everything the camera will pass is drawn before it starts
 const lo=Math.min(y0,y0-go)-OVER,hi=Math.max(y0,y0-go)+vh+OVER;if(gap)undo.push(...join(ys,gap,lo,hi));else cover(lo,hi);
 // room for a longer movement: the window of the map grows on both sides, what it shows stays where it is
 if(wide){const M=$('oMap'),h=M.style.height;S.style.top=S.style.bottom=-OVER-wide+'px';M.style.marginTop=wide+'px';M.style.height=parseFloat(h)+wide+'px';S.scrollTop=y0;undo.push(()=>{S.style.top=S.style.bottom=M.style.marginTop='';M.style.height=h})}
 // a stone in motion, on top of the map: a few pictures over each other that are only moved, scaled and faded
 const fx=r=>{const e=document.createElement('div'),[x,y]=pos(r,r===P1&&r!==P0?gap-4:-4);e.className='fx';put(e,x-130,y-150);$('oMap').insertBefore(e,$('oShade'));const o=[...$('oRoad').querySelectorAll('[data-r="'+r+'"]')].find(o=>o.style.display!=='none');if(o)o.style.visibility='hidden';
  return{e,x:x-130,y:y-150,add:(done,f)=>{const v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','-130 -150 260 260');v.innerHTML=MAPS.stone(oGeo.L,{...now(r),done:done||''},r,f);e.appendChild(v);return v}}};
 // farther stones first, so that a nearer one lies on top
 const A=[...new Set([a.r,...(way.length?[P0,P1]:[])])].filter(r=>r<=end&&!R[r].gap).sort((x,y)=>y-x),F={};for(const r of A)F[r]=fx(r);
 // the jumps: from, to, start, length in seconds, height
 const T0=big?.62:.3,TH=T0+(big?.42:.34),J=[];let tj=TH,r0=P0;for(const r of way){const k=r-r0,fly=k>6,D=fly?Math.min(1.6,.78+Math.abs(go)/1900):.68+.1*(k-1);J.push({gate:R.slice(r0+1,r).some(q=>q.gate),a:pos(r0),b:pos(r,r===P1?gap:0),fly,t:tj,D,H:k<2?40:k<3?78:96+6*Math.min(6,k-3),last:r===P1});tj+=D+.1;r0=r}
 const L=J[J.length-1],T1=L?L.t+L.D:0,TE=L?T1+.75:T0+1.15,TC=L&&L.fly?L.D+.2:Math.max(1.25,T1-TH+.5,Math.min(2.6,1+Math.abs(shift)/1100)),TX=Math.max(TE,shift?TH+.08+TC:0);
 // how far the stone r is pressed down at the time t
 const dip=(r,t)=>{let y=0;if(r===a.r){y=2.6*Math.sin(Math.PI*sg(t,T0-.05,T0+.4));if(big&&t-.1>.52)y+=3*Math.exp(-8*(t-.62))*Math.cos(20*(t-.62))}if(r===P1&&L&&t>T1)y+=4.2*Math.exp(-8*(t-T1))*Math.sin(18*(t-T1));return F[r]?y:0};
 // what a stone looks like at each time
 const dress=r=>{const q=F[r],d=z.d[r],sc=f=>t=>({transform:'scale('+f(t).toFixed(4)+')'}),op=f=>t=>({opacity:f(t).toFixed(3)});
  if(r===a.r){q.add('',{part:'body',num:r===P0?0:1});bake(q.add(d,{part:'body',chk:0}),op(t=>sine(sg(t,T0,T0+.42))));bake(q.add(d,{part:'lit'}),op(t=>.34*Math.sin(Math.PI*sg(t,T0,T0+.6))));
   bake(q.add(d,{part:'ring'}),t=>{const k=outc(sg(t,T0+.12,T0+1));return{transform:'scale('+(.78+k*.5).toFixed(4)+')',opacity:k>0&&k<1?((1-k)*.95).toFixed(3):'0'}});
   // the king falls, lands twice and lies still
   if(big){const E=t=>{const k=t-.1,f=k<=0?0:k<.52?Math.pow(k/.52,2.3):k>1.6?1:1-.085*Math.abs(Math.sin((k-.52)*13))*Math.exp(-(k-.52)*6);return[f*82,Math.sin(Math.min(1,f)*Math.PI/2)]},at='translate(0px,3px) scale(1.02) ',x=v=>v.toFixed(2);
    bake(q.add('',{part:'figs'}),t=>{const[,e]=E(t);return{transform:at+'translate('+x(-3+e*4)+'px,4px) scale('+((20+e*13)/20).toFixed(4)+','+((15-e*3)/15).toFixed(4)+')'}});bake(q.add('',{part:'fig'}),t=>{const[a,e]=E(t);return{transform:at+'translate('+x(12-24*e)+'px,'+x(4+3*e)+'px) rotate('+x(a)+'deg) translate(-12px,-4px)'}})}
   else if(r!==P0||L){const c=r!==P0?T0+.35:TH+.3;bake(q.add(d,{part:'chk'}),sc(t=>Math.max(.001,popu(sg(t,c,c+.62)))))}}
  else if(r===P0){q.add(d,{part:'body',num:0,chk:0});if(d)bake(q.add(d,{part:'chk'}),sc(t=>Math.max(.001,popu(sg(t,TH+.35,TH+.97)))))}
  else{q.add(d,{part:'body',chk:0});if(d)bake(q.add(d,{part:'chk'}),op(t=>1-io(sg(t,T1-.28,T1))));else bake(q.add('',{part:'body',num:0}),op(t=>io(sg(t,T1-.28,T1))))}};
 const pawn=t=>{if(!L)return{x:pos(P0)[0],y:pos(P0)[1]+dip(P0,t),z:0,sx:1,sy:1,rot:0};
  const j=J.find(j=>t<j.t+j.D+(j.last?9:.1)),[ax,ay]=j.a,[bx,by]=j.b;let x=ax,y=ay,z=0,sx=1,sy=1,rot=0;
  if(t<j.t){const s=Math.sin(sg(t,j.t-.16,j.t)*Math.PI/2);sy=1-.13*s;sx=1+.08*s;if(j===J[0])y+=dip(P0,t)}
  else if(t<j.t+j.D){const u=(t-j.t)/j.D,v=Math.abs(1-2*u)*sine(Math.min(1,u/.2)),rel=Math.max(0,1-u/.16);x=ax+(bx-ax)*u;y=ay+(by-ay)*u;z=4*j.H*u*(1-u);sy=(1+.075*v)*(1-.13*rel);sx=(1-.045*v)*(1+.08*rel);rot=(bx>ax?1:-1)*2.7*Math.sin(2*Math.PI*u);if(j.fly){const s=u*u*(3-2*u),q=1+.16*Math.sin(Math.PI*u);x=ax+(bx-ax)*s;y=ay+(by-ay)*s;sx*=q;sy*=q}}
  // lands and springs, or lands and jumps on
  else{const k=t-j.t-j.D;x=bx;y=by;if(j.last){const sq=Math.exp(-7.5*k)*Math.sin(19*k),e=Math.exp(-26*k);y+=dip(P1,t);sy=1+.075*e-.2*sq;sx=1-.045*e+.13*sq}else{const s=Math.sin(Math.PI/2*Math.min(1,k/.1));sy=1.075-.205*s;sx=.955+.125*s}}
  return{x,y,z,sx,sy,rot}};
 // Everything that moves is worked out before the start and handed to the browser in one piece. So it stays smooth even when the phone is busy with something else
 const n=Math.ceil(TX*90),T=Array.from({length:n+1},(_,i)=>i/n*TX),bake=(e,f)=>{const K=T.map(f),s=K.map(k=>(k.transform||'')+k.opacity),x=e.animate(K.filter((k,i)=>(k.offset=i/n,!i||i===n||s[i]!==s[i-1]||s[i]!==s[i+1])),{duration:TX*1000,fill:'both'});x.pause();an.push(x)},W=T.map(pawn);
 bake($('oPawn'),(t,i)=>({transform:pawnTf(W[i])}));bake($('oShade'),(t,i)=>({transform:shadeTf(W[i]),opacity:shadeOp(W[i])}));for(const r of A){const q=F[r];bake(q.e,t=>({transform:'translate3d('+q.x+'px,'+(q.y+dip(r,t)).toFixed(2)+'px,0)'}));dress(r)}
 // the camera starts and stops without a jerk and moves in one piece with the pawn. For a long way it starts in the middle of what is drawn
 if(go){bake(S,t=>({transform:'translate3d(0,'+(go*glideTo(sg(t,TH-.06,TH-.06+TC))-mid).toFixed(2)+'px,0)'}));if(mid)S.scrollTop=y0-mid}
 let t0=0,said=false;const loop=tick=>{if(oBusy.stop!==fin)return;if(!t0){t0=tick+late*1000;an.forEach(x=>{x.play();x.startTime=t0});hush=roadSfx({at:(t0-performance.now())/1000,T0,big,gold:z.d[a.r]!=='green',J,gate:J.find(j=>j.gate)})}const t=(tick-t0)/1000;id=requestAnimationFrame(loop);if(t<0)return;
  if(t>T0+.05&&!said){said=true;$('oSub').textContent=subTxt(b)}if(t>=TX)fin()};id=requestAnimationFrame(loop)}

// ---------- My mistakes: a book made of your own games from Lichess, Chess.com or a PGN file. You choose how many of the latest games.
// MQ stays on this device: g = games still to check, d = ids of the checked ones, b = how many the current round has, w = new games that you have not added yet.
// Scout looks at them one by one while the app is open and adds what it finds to the book.
// MI goes to all devices: a = accounts {u: name, t: last look, g: time of the newest game that was added}, n = how many games you chose, at = last time games were added
let MQ={g:[],d:[],b:0,w:[]},looking=false;const MOST=500;
const saveMI=()=>{MI.upd=Date.now();touch('mi')},saveMQ=()=>idbPut('mq',MQ),nGames=n=>pl(n,'game'),inClaude=()=>!!window.claude;
const names=()=>['l','c','f'].map(k=>((MI.a[k]||GM.a[k])||{}).u).filter(Boolean),real=g=>g.m.split(' ').length>3;
// newest games first, bullet last: there most mistakes come from the clock
function enqueue(list){for(const g of list)if(MQ.d.includes(g.i))keepGame(g);const have=new Set([...MQ.d,...MQ.g.map(g=>g.i)]),nw=list.filter(g=>!have.has(g.i)&&real(g)&&have.add(g.i));MQ.b=(MQ.g.length?MQ.b:0)+nw.length;MQ.g=[...MQ.g,...nw].sort((a,b)=>(a.v==='bullet')-(b.v==='bullet')||b.t-a.t);saveMQ();return nw.length}
function forget(){MG=[];saveMG();MQ={g:[],d:[],b:0,w:[],v:3};MI.a={};MI.off=false;delete MI.at;GM.a={};GM.upd=Date.now();touch('gm');if(RD)RD.abort();RD=null;saveMI();saveMQ()}
const resting=()=>MI.off||!MQ.g.length||!!FO;
// what a game gave goes into the book. If the game was looked at the old way, its puzzles are replaced; one that is found again keeps its progress
function putMine(g,z){const a=PZ.mine;if(!a){if(z.length){const o=SETS.mine;addSet('mine',o&&o.del&&o.keep&&o.name||'My mistakes',GAMES.KIND,z)}return}
 const nw=new Map(z.map(p=>[p.id,p])),pre='m'+g.i+'-',old=a.filter(p=>p.id.startsWith(pre)),stay=new Set(old.filter(p=>nw.has(p.id)));
 if(old.length){const s=SETS.mine;for(const p of old){const q=nw.get(p.id);moCache.delete(p);if(q){for(const k in p)if(k!=='i'&&k!=='s')delete p[k];Object.assign(p,q);nw.delete(p.id)}}
  if(stay.size<old.length)putPz('mine',a.filter(p=>!old.includes(p)||stay.has(p)));s.n=PZ.mine.length;s.upd=Date.now();touch(...keysOf(s))}
 if(nw.size)grow('mine',[...nw.values()])}
// a miss that was repeated in the same game goes out of the book. What you had learned goes over to the first one
function oneEach(){const s=SETS.mine,a=PZ.mine;if(!s||!a||!a.length)return;const G={},out=new Set();for(const p of a){const i=p.id.slice(0,p.id.lastIndexOf('-'));(G[i]=G[i]||[]).push(p)}
 for(const i in G)if(G[i].length>1)for(const[p,q]of GAMES.again(G[i])){out.add(p);const c=C.mine[p.id],d=C.mine[q.id];if(c&&(!d||d.last<c.last)){C.mine[q.id]={...c};touch('pr~mine~'+Math.floor(q.i/CH))}}
 if(!out.size)return;putPz('mine',a.filter(p=>!out.has(p)));s.n=PZ.mine.length;s.upd=Date.now();touch(...keysOf(s))}
// 28 December 2026: mistakes are found as on Lichess. The book gets its two new chapters, and the games are read and looked through once more
function fixMine(){oneEach();const s=SETS.mine,l=(PZ.mine||[]).filter(p=>!p.j&&p.kd===undefined);if(!s||!PZ.mine||!l.length&&s.ch[0]===GAMES.KIND[0])return;for(const p of l){p.kd=p.c;p.c=0;p.t='';moCache.delete(p)}s.ch=GAMES.KIND;s.upd=Date.now();touch(...keysOf(s))}
function newWay(){fixMine();if(MQ.v===3)return;const n=MQ.d.length+MQ.g.length;MQ.v=3;
 const k=['l','c'].filter(k=>MI.a[k]);if(n&&k.length&&!inClaude()){const own=i=>k.includes(i[0]);MQ.d=MQ.d.filter(i=>!own(i));MQ.g=MQ.g.filter(g=>!own(g.i));MQ.w=[];MQ.b=MQ.g.length;MQ.rd=Math.min(MOST,MI.n||Math.min(100,n))}saveMQ()}
async function look(){tagMine();if(looking||document.hidden||resting())return;looking=true;let bad=0,off=0,E=novaBad||Seek.broken?Scout:Seek;E.start();
 try{while(!resting()&&!document.hidden){const g=MQ.g[0],z=await GAMES.scan(g,E,Chess,()=>!MI.off&&!FO&&!document.hidden&&MQ.g.includes(g),E===Seek);if(!MQ.g.includes(g))continue;
   if(z===null){if(MI.off||FO||document.hidden)break;if(++bad>2)break;const b=E.broken;E.stop();await wait(b?0:1500);if(b)E=Scout;E.start();continue}
   // no answer about the opening: this game waits at the end of the row until there is internet
   if(z==='net'){MQ.g=[...MQ.g.filter(x=>x!==g),g];saveMQ();if(++off>=Math.min(MQ.g.length,20))break;continue}
   bad=off=0;MQ.g=MQ.g.filter(x=>x!==g);MQ.d=[...MQ.d,g.i].slice(-6000);keepGame(g);putMine(g,z);saveMQ();found(z.length)}}
 catch(e){}looking=false;E.stop();found(0)}
addEventListener('online',()=>{look()});
// show it where it is seen, but never in the middle of a movement
function found(n){if(gl||oBusy)return void setTimeout(()=>found(n),700);if(view==='acc'){if(!$('bAcEdit').hidden)acState()}else if(view==='games')renderGames();else if(view==='tac'||view==='set'&&openSet==='mine'||n&&view==='home'||n&&view==='open'&&oSid==='mine')refresh()}
const fresh=()=>MQ.w.filter(g=>MI.a[g.s]&&g.t>since(MI.a[g.s])),since=o=>o.g||o.t/1000;
const checkTxt=()=>{const l=MQ.g.length,t=MQ.b,w=fresh().length;return l?(MI.off?'Paused, ':'Checking your games, ')+(t-l)+' of '+t:w?pl(w,'new game')+' to add':MQ.d.length?nGames(MQ.d.length)+' checked':''};
const accTxt=()=>['l','c'].filter(k=>MI.a[k]).map(k=>SITE[k]).join(', ')||(MI.a.f?'PGN file':'Lichess, Chess.com');
const gamesRow=()=>'<span>Your games<small>'+esc(checkTxt()||'From '+accTxt())+'</small></span><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
// Reading takes a while (Lichess sends about 20 games a second), so the games go into the queue 50 at a time and the check starts at once.
// x = {k: site, o: the account, L: read but not in the queue yet, all: everything read}. The account counts from the moment it is in MI.a
let RD=null;const queue=x=>{if(MI.a[x.k]===x.o&&x.L.length){enqueue(x.L);x.L=[]}};
async function readGames(x,max,sig,on){let on1=false;await GAMES.read[x.k](x.o.u,0,sig,g=>{const m=MI.a[x.k]===x.o;if(on1&&!m)return false;on1=m;if(!real(g))return true;x.L.push(g);x.all.push(g);if(x.L.length>=50)queue(x);if(on)on();return x.all.length<max})}
// both sites are read: only the latest ones of them together stay in the queue
function latest(X,max){const keep=new Set(X.flatMap(x=>x.all).sort((a,b)=>b.t-a.t).slice(0,max).map(g=>g.i)),n=MQ.g.length;MQ.g=MQ.g.filter(g=>keep.has(g.i));MQ.b-=n-MQ.g.length;delete MQ.rd;saveMQ()}
// the app was closed while it read your games: read them again. What is there already is not taken twice
async function goOn(){const max=MQ.rd,ab=RD=new AbortController(),X=['l','c'].filter(k=>MI.a[k]).map(k=>({k,o:MI.a[k],L:[],all:[]}));let ok=true;await Promise.all(X.map(async x=>{try{await readGames(x,max,ab.signal)}catch(e){ok=false}queue(x)}));if(RD===ab)RD=null;if(ab.signal.aborted)return;if(ok){for(const x of X)if(x.all.length)newest(x.o,x.all);latest(X,max);saveMI()}found(0);look()}
// a few times a day, and when you open the page, the app looks for games that you have played since. It only counts them: you add them yourself
let peek=0,peeking=false;async function newGames(now){look();askLichess(now);levels();const a=['l','c'].filter(k=>MI.a[k]);if(inClaude()||AB||RD||peeking||!a.length||navigator.onLine===false||Date.now()-peek<(now?3e4:6e5))return;peek=Date.now();if(MQ.rd)return goOn();peeking=true;
 for(const k of a){const o=MI.a[k];if(!now&&Date.now()-o.t<6*36e5)continue;const L=[],from=since(o);try{await GAMES.read[k](o.u,from*1000+1,new AbortController().signal,g=>{if(g.t<=from||MI.a[k]!==o)return false;if(real(g))L.push(g);return L.length<MOST});if(MI.a[k]!==o)continue;
   const seen=new Set([...MQ.d,...MQ.g.map(g=>g.i)]);if(!o.g)o.g=from;MQ.w=[...MQ.w.filter(g=>g.s!==k),...L.filter(g=>!seen.has(g.i))];o.t=Date.now();saveMI();saveMQ()}catch(e){}}
 peeking=false;found(0)}
const newest=(o,L)=>{o.g=L.reduce((m,g)=>Math.max(m,g.t),o.g||0)||Math.round(Date.now()/1000)};
function addNew(){const w=fresh();for(const k of['l','c'])if(MI.a[k])newest(MI.a[k],w.filter(g=>g.s===k));MQ.w=[];MI.off=false;MI.at=Date.now();enqueue(w);saveMI();acMsg='';acState();look()}

// the pages: names, reading, what was found
let AB=null,acFrom='tac',acPeople=null;
const acPart=p=>{for(const k of['acForm','acBusy','acRes'])$(k).hidden=k!==p;$('bAcEdit').hidden=p!=='acRes'};
const acFoot=b=>{$('acF').innerHTML=b.map((x,i)=>'<button data-b="'+i+'" class="'+x.c+'">'+(x.c.includes('go')?'<span>'+esc(x.t)+'</span><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>':esc(x.t))+'</button>').join('');$('acF').onclick=e=>{const q=e.target.closest('[data-b]');if(q)b[+q.dataset.b].f()}};
function openAcc(from){acFrom=from;show('acc');if(MQ.g.length||MQ.d.length||Object.keys(MI.a).length)acState();else acStart();newGames(true)}
const FAIL={name:s=>SITE[s]+' has no player with this name.',busy:s=>SITE[s]+' is busy. Wait a minute and try again.',net:s=>SITE[s]+' did not answer. Check the name and your internet, then try again.'};
// how many games: a button, or any number in the field
let nBtn=50;const nPick=()=>{const v=parseInt($('acO').value,10);return v>0?Math.min(MOST,v):nBtn};
function nShow(){const n=nPick(),own=$('acO').value.trim()!=='';for(const b of $('acN').querySelectorAll('button'))b.setAttribute('aria-pressed',!own&&+b.dataset.n===nBtn);$('acO').classList.toggle('on',own);$('acNt').textContent=own||document.activeElement===$('acO')?'Any number from 1 to '+MOST:'Often 3 to 5 puzzles in every game';const f=$('acF').querySelector('.go span');if(f&&!$('acForm').hidden&&!inClaude())f.textContent='Look through '+nGames(n)}
$('acN').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;nBtn=+b.dataset.n;$('acO').value='';$('acO').blur();nShow()};
$('acO').oninput=()=>{const e=$('acO'),v=e.value.replace(/\D/g,'').replace(/^0+/,'');e.value=+v>MOST?String(MOST):v;nShow()};$('acO').onfocus=$('acO').onblur=nShow;
function acStart(err){acPart('acForm');const no=inClaude(),n=MI.n||50;$('acNet').hidden=$('acLk').hidden=no;$('acNo').hidden=!no;if(!no&&!err){const n=k=>((MI.a[k]||GM.a[k])||{}).u||'';$('acL').value=n('l');$('acC').value=n('c')}if(!err){nBtn=[20,50,100].includes(n)?n:50;$('acO').value=nBtn===n?'':n}$('acErr').textContent=err||'';wantH('acPic',1,()=>MAPS.cardPic('desert'));
 acFoot(no?[{t:'Choose a PGN file',c:'primary go',f:()=>$('fGam').click()}]:[{t:'Look through',c:'primary go',f:acGo},{t:'Use a PGN file instead',c:'plain',f:()=>$('fGam').click()}]);$('acF')._k='';nShow()}
const acWork=(t,k)=>{acPart('acBusy');$('acWhat').textContent=t;$('acNum').textContent='';$('acBar').style.width=(k||3)+'%';acFoot([{t:'Stop',c:'plain',f:()=>{acStop();acStart()}}])};
const acEnd=()=>{AB=null;if(awake)awake.release().catch(()=>{});awake=null},acStop=()=>{if(AB)AB.abort();acEnd()};
let awake=null;const stayOn=ab=>{try{navigator.wakeLock.request('screen').then(l=>{if(AB===ab)awake=l;else l.release()}).catch(()=>{})}catch(e){}}; // the screen stays on while the games are read
async function acGo(){const todo=[['l',$('acL')],['c',$('acC')]].map(([k,e])=>[k,e.value.trim().replace(/^@/,'').replace(/\/+$/,'').replace(/^.*\//,'')]).filter(x=>x[1]);if(!todo.length){$('acErr').textContent='Type at least one username.';$('acL').focus();return}
 document.activeElement&&document.activeElement.blur();acStop();if(RD)RD.abort();const ab=AB=RD=new AbortController(),bad=[],max=nPick();MI.n=max;stayOn(ab);for(const k of['l','c'])if(MI.a[k]&&!todo.some(t=>t[0]===k&&t[1].toLowerCase()===MI.a[k].u.toLowerCase())){delete MI.a[k];MQ.g=MQ.g.filter(g=>g.s!==k)}
 acWork('Reading your games');const X=todo.map(([k,u])=>({k,o:{u,t:Date.now()},L:[],all:[]})),sum=()=>X.reduce((a,x)=>a+x.all.length,0),few=Math.min(30,max);let last=0,go;const first=new Promise(r=>go=r);
 // the first games are enough to begin, the rest is read behind the next page
 const see=()=>{if(X.every(x=>x.end||x.all.length>=few)||sum()>=200)return go();if(Date.now()-last>80){last=Date.now();$('acNum').textContent=nGames(Math.min(max,sum()));$('acBar').style.width=5+95*X.reduce((a,x)=>a+(x.end?1:Math.min(1,x.all.length/few)),0)/X.length+'%'}};
 const all=Promise.all(X.map(async x=>{try{await readGames(x,max,ab.signal,see);queue(x)}catch(e){x.bad=!x.all.length;x.cut=!x.bad;queue(x);if(x.bad)bad.push([e.k==='name'||e.k==='busy'?e.k:'net',x.k])}x.end=true;if(ab.signal.aborted)go();else see()}));
 await first;if(ab.signal.aborted)return;if(AB===ab)acEnd();if(X.some(x=>x.all.length)){MQ.g=[];MQ.b=0;MQ.w=[];MQ.rd=max;MI.at=Date.now()}for(const x of X)if(!x.bad){newest(x.o,x.all);MI.a[x.k]=x.o;queue(x)}MI.off=false;saveMI();saveMQ();
 const err=bad.length>1&&bad.every(x=>x[0]==='net')?'Lichess and Chess.com did not answer. Check your internet, then try again.':bad.map(x=>FAIL[x[0]](x[1])).join(' '),good=sum();
 // everything is read: keep the latest ones of both sites together
 all.then(()=>{if(RD===ab)RD=null;if(!good||ab.signal.aborted)return;latest(X,max);if(X.some(x=>x.cut))acMsg='The connection broke. '+nGames(Math.min(max,sum()))+' were read.';else if(!MQ.b)toast('You have already looked through these games');found(0)});if(view!=='acc')return look();if(!good)return acStart(err||'No games found on '+todo.map(t=>SITE[t[0]]).join(' and ')+'.');acMsg=err;acState();look()}
let acMsg='';
async function acFile(txt,who){const L=[];try{const r=await GAMES.file(txt,who||names(),g=>L.push(g));if(r.ask){acPart('acRes');$('bAcEdit').hidden=true;$('acRes').innerHTML='<h2>Which player are you?</h2><p class="aci">Both names are in this file equally often.</p>';acFoot([...r.ask.map(n=>({t:n,c:'',f:()=>acFile(txt,[n])})),{t:'Cancel',c:'plain',f:()=>acStart()}]);return}
  const n=L.filter(real);if(!n.length)return acStart('No games found in this file.');MI.n=nPick();MI.at=Date.now();MI.a.f={u:r.me,t:Date.now()};MI.off=false;saveMI();const add=enqueue(n.slice(0,MI.n));acMsg='';if(!add)toast('You have already looked through these games');acState();look()}catch(e){acStart('No games found in this file.')}}
$('fGam').onchange=async e=>{const f=[...e.target.files];if(!f.length)return;acStop();acWork('Reading your file',30);let t='';try{for(const x of f)t+=PGN.decode(await x.arrayBuffer()).replace(/^\uFEFF/,'')+'\n\n'}catch(x){}e.target.value='';acFile(t)};
// how far the check is and what it found
function acState(){if(AB||!$('acForm').hidden&&view==='acc'&&document.activeElement&&document.activeElement.tagName==='INPUT')return;acPart('acRes');const a=PZ.mine||[],l=MQ.g.length||+!!RD,w=l?0:fresh().length,row=(t,n)=>'<div class="row"><span>'+t+'</span><span>'+n+'</span></div>';
 $('acRes').innerHTML=(acMsg?'<p class="err">'+esc(acMsg)+'</p>':'')+'<h2>'+(l?MI.off?'The check is paused':'Checking your games':w?pl(w,'new game')+' to add':'All games checked')+'</h2><p class="aci">'+(l?(MQ.b-MQ.g.length)+' of '+nGames(MQ.b)+(RD?' so far':'')+(MI.off?'.':', newest first. You can train meanwhile. It goes on while the app is open.'):w?'You have played since the last time. Your puzzles and your progress stay as they are.':MI.a.l||MI.a.c?'When you have played more, you can add the new games here.':'Add a newer file when you have played more.')+'</p>'+(l?'<span class="bar"><i style="width:'+100*(MQ.b-MQ.g.length)/Math.max(1,MQ.b)+'%"></i></span>':'')
  +'<div class="g panel acK">'+row('Games looked through',MQ.d.length)+row('Puzzles in the book',a.length)+row('Solved',solved(a))+(MI.at?row('Last added',new Date(MI.at).toLocaleDateString('en-GB',{day:'numeric',month:'long'})):'')+'</div><h2 class="ach">Found so far</h2><div class="g panel acK">'+GAMES.KIND.map((k,i)=>row(k,a.filter(p=>p.c===i).length)).join('')+'</div><p class="muted small acw">'+Object.entries(MI.a).map(([k,x])=>esc(k==='f'?'PGN file: '+x.u:SITE[k]+': '+x.u)).join('<br>')+'</p>';
 const k=[a.length>0,l>0,w,MI.off,acFrom].join('|');if($('acF')._k===k&&$('acF').children.length)return;const other={t:'Choose another number',c:'plain',f:()=>acStart()};acFoot([w?{t:'Add '+pl(w,'new game'),c:'primary go',f:addNew}:a.length?{t:'Open the book',c:'primary go',f:()=>{openSet='mine';show('set')}}:{t:'Back to my books',c:'primary',f:()=>show('tac')},l?{t:MI.off?'Go on':'Pause the check',c:'plain',f:()=>{MI.off=!MI.off;saveMI();acState();look()}}:other]);$('acF')._k=k}
$('bAcX').onclick=()=>{acStop();if(acFrom==='cfg'){show('home');$('bSet').click()}else{if(acFrom==='set')openSet='mine';show(acFrom==='set'&&!PZ.mine?'tac':acFrom)}};$('bAcEdit').onclick=()=>acStart();$('gAcc').onclick=()=>{$('dSet').close();openAcc('cfg')};
for(const i of['acL','acC','acO'])$(i).onkeydown=e=>{if(e.key==='Enter'){if(i==='acO')e.target.blur();else acGo()}};

// ---------- one game at a time, as Lichess does it with "Learn from your mistakes" ----------
// MG = the games that were looked through, newest first: a game (see games.js) with o = your opponent, x = 1 won, 0 lost, .5 draw, q = the opponent's mistakes once you asked for them. Stays on this device
let MG=[],GR=null,FO=null,mgT=0,mgBusy=false; // GR = {g, me: your own mistakes or the opponent's, l, i, s: solved or seen}; FO = the game in which the opponent's mistakes are looked for
const saveMG=()=>{clearTimeout(mgT);mgT=setTimeout(()=>idbPut('gl',MG),300)};
function keepGame(g){if(MG.some(x=>x.i===g.i))return;const{r,...x}=g;MG.push(x);MG.sort((a,b)=>b.t-a.t);MG.length=Math.min(MG.length,1000);saveMG()}
const plyOf=p=>+p.id.slice(p.id.lastIndexOf('-')+1),ownOf=()=>{const o={};for(const p of PZ.mine||[])if(p.j){const i=p.id.slice(1,p.id.lastIndexOf('-'));(o[i]=o[i]||[]).push(p)}for(const i in o)o[i].sort((a,b)=>plyOf(a)-plyOf(b));return o};
const walkRow=()=>'<span>One game at a time<small>Your mistakes in the order they came</small></span><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
const gDay=g=>new Date(g.t*1000).toLocaleDateString('en-GB',{day:'numeric',month:'long',...(new Date(g.t*1000).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});
const gSub=g=>[g.x===1?'Won':g.x===0?'Lost':g.x===.5?'Draw':'',cap(g.v),g.t?gDay(g):''].filter(Boolean).join(', '),gFoe=g=>g.o||'Unknown player';
function openGames(){show('games');$('vGames').querySelector('.scroll').scrollTop=0;fillGames()}
// games that were looked through before the app kept them: read them once more, nothing is checked again
const known=()=>{const h=new Set(MQ.d);for(const i in ownOf())h.add(i);return h};
async function fillGames(){const h=known(),have=new Set(MG.map(g=>g.i)),miss=[...h].filter(i=>!have.has(i)),k=['l','c'].filter(k=>MI.a[k]&&miss.some(i=>i[0]===k));if(mgBusy||inClaude()||!k.length)return;mgBusy=true;renderGames();const left=new Set(miss);
 await Promise.all(k.map(async k=>{let n=0;try{await GAMES.read[k](MI.a[k].u,0,new AbortController().signal,g=>{if(left.delete(g.i))keepGame(g);return++n<Math.max(MI.n||50,h.size)&&[...left].some(i=>i[0]===k)})}catch(e){}}));mgBusy=false;if(view==='games')renderGames()}
function renderGames(){const own=ownOf(),l=MG;$('gmN').textContent=l.length?'Find a better move for each of your mistakes.':'';
 $('gmL').innerHTML=l.map(g=>{const a=own[g.i]||[],s=a.filter(card).length,n=a.length;return'<button class="gr" data-g="'+esc(g.i)+'"><i class="'+g.c+'"></i><b>'+esc(gFoe(g))+'</b><em>'+(!n?'No mistakes':s===n?'<svg viewBox="0 0 24 24" aria-label="All solved"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>':s?s+' of '+n:pl(n,'mistake'))+'</em><small>'+esc(gSub(g))+'</small></button>'}).join('');
 $('gmE').textContent=mgBusy?'Reading your games…':l.length?MQ.g.length?pl(MQ.g.length,'more game')+(MI.off?' waiting':' being checked'):'':inClaude()?'Add your PGN file again to see its games here.':'No games here yet. They appear when they are checked.'}
$('gmL').onclick=e=>{const b=e.target.closest('[data-g]'),g=b&&MG.find(g=>g.i===b.dataset.g);if(g)review(g,true)};$('bGmX').onclick=()=>{openSet='mine';show(PZ.mine?'set':'tac')};
function review(g,me){const l=me?ownOf()[g.i]||[]:g.q.map(p=>({...p,guest:1,sid:'guest'}));GR={g,me,l,i:0,s:new Set()};if(!l.length)return grEnd();backTo='games';wasExtra=null;Engine.start();const from=view;if(from==='play')startPuzzle(l[0]);else enter(l[0])}
function grNext(){GR.s.add(P.p.id);if(++GR.i>=GR.l.length)return grEnd();startPuzzle(GR.l[GR.i],true)}
// the end: once more, or the other side's mistakes
const grSide=me=>sideName(me?GR.g.c:foe(GR.g.c));
function grEnd(){const R=GR;show('gend');GR=R;grShow()}
function grShow(){const R=GR,n=R.l.length,own=ownOf(),nx=MG.slice(MG.findIndex(g=>g.i===R.g.i)+1).find(g=>(own[g.i]||[]).some(p=>!card(p)));$('geT').textContent=n?'Done reviewing '+grSide(R.me)+'’s mistakes':'No mistakes found for '+grSide(R.me);$('geS').textContent=(R.me?'You against '+gFoe(R.g):gFoe(R.g))+'. '+gSub(R.g);$('geK').className=(R.me?R.g.c:foe(R.g.c));
 $('bGeAgain').hidden=!n;$('bGeFoe').querySelector('span').textContent='Review '+grSide(!R.me)+'’s mistakes';$('geO').textContent=R.me?'What '+gFoe(R.g)+' missed':'Your own';$('bGeFoe').disabled=false;$('geP').hidden=true;$('geE').textContent='';$('bGeLi').hidden=R.g.s!=='l'||!!R.g.e||inClaude();$('bGeLi').href='https://lichess.org/'+R.g.i.slice(1);$('bGeNext').hidden=!nx;$('bGeNext').onclick=()=>review(nx,true)}
$('bGeLi').onclick=()=>{askT=0};
$('bGeAgain').onclick=()=>review(GR.g,GR.me);$('bGeX').onclick=$('bGeList').onclick=()=>{FO=null;show('games')};
$('bGeFoe').onclick=async()=>{const R=GR,g=R.g;if(!R.me)return review(g,true);if(g.q)return review(g,false);
 // looked for only now: Lichess' own analysis at once, otherwise Stockfish on the phone
 $('bGeFoe').disabled=true;$('geP').hidden=false;$('geB').style.width='2%';$('geE').textContent='';FO=g;for(let i=0;looking&&i<200;i++)await wait(50);const on=()=>FO===g&&GR===R&&view==='gend'&&!document.hidden;let z=null;
 if(on()&&!looking){looking=true;let E=novaBad||Seek.broken?Scout:Seek;try{for(let k=0;k<2&&!z&&on();k++){E.start();z=await GAMES.scan({...g,r:undefined,c:foe(g.c)},E,Chess,on,E===Seek,x=>{$('geB').style.width=2+98*x+'%'});E.stop();if(E.broken)E=Scout}}catch(e){}looking=false}
 const here=GR===R&&view==='gend';if(FO===g)FO=null;look();if(Array.isArray(z)){g.q=z;saveMG();if(here)review(g,false)}else if(here){grShow();$('geE').textContent=z==='net'?'This needs internet to look up the opening. Try again later.':'The check was interrupted. Try again.'}};
// Lichess games that Lichess has analysed after they were looked through here: its answer replaces ours
let askT=0,asking=false;async function askLichess(now){const l=MG.filter(g=>g.s==='l'&&!g.e).slice(0,300);if(inClaude()||asking||!l.length||navigator.onLine===false||Date.now()-askT<(now?2e4:36e5))return;asking=true;askT=Date.now();
 try{const A=await GAMES.analysed(l.map(g=>g.i.slice(1)));for(const g of l){const x=A[g.i];if(!x)continue;const z=await GAMES.scan({...g,...x,r:undefined},null,Chess);if(!Array.isArray(z))continue;Object.assign(g,x);delete g.q;if(GR&&GR.g===g||P&&(PZ.mine||[]).includes(P.p)){late.push([g,z]);continue}putMine(g,z);saveMG();found(1)}}catch(e){}asking=false}
const late=[]; // never change the book under the puzzle that is played
// ---------- while you look for a better move you can walk through the game
let WK=null;function walkOff(){$('gWalk').hidden=true;WK=null}
function walkOn(){const p=P.p,ok=GR&&!P.done;$('gWalk').hidden=!ok;$('fWalk').hidden=true;$('fSolve').hidden=!!P.done;$('fSolve').classList.toggle('gmd',!!GR);$('bHint').textContent=GR?'Skip this move':'Hint';$('bShow').textContent=GR?'View the solution':'Show move';if(!ok){WK=null;return}
 const at=plyOf(p);if(!WK||WK.g!==GR.g){const g=new Chess(),f=[g.fen()],m=[];for(const s of GR.g.m.split(' ')){let x=null;try{x=g.move(s)}catch(e){}if(!x)break;m.push(x);f.push(g.fen())}WK={g:GR.g,f,m}}WK.home=WK.at=at;walkTxt()}
function walkTxt(){const w=WK;$('gwT').innerHTML=w.at?((w.at+1)>>1)+(w.at%2?'. ':'… ')+esc(w.m[w.at-1].san):'Start';$('gwT').className=w.at===w.home?'':'off';$('gwB').disabled=!w.at;$('gwF').disabled=w.at>=w.m.length}
function walkTo(i){const w=WK;if(!w||!P||P.done||i<0||i>w.m.length)return;const d=i-w.at,home=i===w.home;if(w.at===w.home&&!board.interactive)return;w.at=i;const l=i?w.m[i-1]:null;
 board.set(w.f[i],{last:l?[l.from,l.to]:null,interactive:home,anim:d===1?l:d===-1?{from:w.m[i].to,to:w.m[i].from}:undefined});if(d===1)moveSfx();aDraw('');$('fSolve').hidden=!home;$('fWalk').hidden=home;if(home){askBetter();badMove()}else msg('','You browsed away','The mistake is at move '+label(0,P.p.y.s).replace(' ','')+'.');walkTxt()}
$('gwB').onclick=()=>walkTo(WK.at-1);$('gwF').onclick=()=>walkTo(WK.at+1);$('bResume').onclick=()=>walkTo(WK.home);

// ---------- from tab to tab. Only transform and opacity move, that is what a phone can do smoothly ----------
// Home and a map: the pawn stays on its stone while the small map becomes the whole one. 
// All others slide next to each other.
const bez=(x1,y1,x2,y2)=>x=>{if(x<=0)return 0;if(x>=1)return 1;let a=0,b=1,t=x;const f=(p,q,t)=>3*p*t*(1-t)**2+3*q*t*t*(1-t)+t**3;for(let i=0;i<30;i++){t=(a+b)/2;if(f(x1,x2,t)<x)a=t;else b=t}return f(y1,y2,t)};
const EM=bez(.4,0,.12,1),SL=bez(.25,.7,.2,1),smo=(x,a,b)=>{x=sg(x,a,b);return x*x*(3-2*x)};
let gl=null;
function glide(a,b){const A=$(VIEWS[a]),B=$(VIEWS[b]),W=B.clientWidth,rc=e=>e.getBoundingClientRect(),H=$('vHome'),L=[],pair=[a,b].sort().join();let ms=560,ez=EM,mode='slide',back=false;
 const add=(e,f)=>e&&L.push([e,f]);A.classList.add('gl'); // f(e) = [x, y, opacity], e goes from 0 to 1
 if(pair==='home,open'&&oGeo){const h=rc($('hMap').firstChild),o=rc($('oPawn')),dx=o.left+70-h.left-hPawn[0],dy=o.top+181-h.top-hPawn[1];
  if(Math.abs(dx)<205&&Math.abs(dy)<150){mode='map';back=a==='open';H.classList.add('gt');
   add($('oScroll'),e=>[-dx*(1-e),-dy*(1-e),1]);add($('hMap'),e=>[dx*e,dy*e,1-smo(e,.12,.62)]);for(const c of['.hf1','.hf2'])add(H.querySelector(c),e=>[0,0,1-smo(e,0,.55)]);
   add($('hHead'),e=>[0,-46*e,1-smo(e,0,.4)]);add($('hz1'),e=>[0,60*e,1-smo(e,0,.35)]);add($('hz2'),e=>[0,190*e,1-smo(e,0,.45)]);add($('hz3'),e=>[0,190*e,1-smo(e,0,.45)]);add($('hMel'),e=>[0,190*e,1-smo(e,.05,.6)]);
   add($('oHead'),e=>[0,-70*(1-e),smo(e,.35,.9)]);add($('oPan'),e=>[0,90*(1-e),smo(e,.35,.9)])}else return push(a,b)}
 if(pair==='home,tac'&&live().length&&$('tScroll').scrollTop<2&&!H.scrollTop){mode='tac';back=a==='tac';$('vTac').classList.add('gt');const Z=$('hz2');
  const hs=rc($('hPic').firstChild),ts=rc($('tPic').firstChild),U=hs.top-ts.top,X=hs.left-ts.left;
  for(const e of[$('hMap'),H.querySelector('.hf1'),H.querySelector('.hf2'),$('hMel')])add(e,e=>[0,-U*e,1]);add($('hHead'),e=>[0,-U*e,1-smo(e,.02,.22)]);add($('hz1'),e=>[0,-U*e,1-smo(e,.02,.5)]);add($('hz3'),e=>[0,-U*e,1-smo(e,.02,.4)]);
  add($('hPic'),()=>[0,0,0]);add($('tPic'),e=>[X*(1-e),U*(1-e),1]);for(const c of[Z.querySelector('h2'),$('hPz'),$('hBar'),$('bStart')])add(c,e=>[0,-U*e,1-smo(e,.04,.45)]);
  add($('tFloor'),e=>[0,U*(1-e),smo(e,.1,.75)]);add($('tHead'),e=>[0,60*(1-e),smo(e,.5,1)]);
  [...$('tScroll').querySelectorAll('.tsec,#bLess')].forEach((r,i)=>add(r,e=>[0,(U+i*14)*(1-e),smo(e,.22+i*.03,.75+i*.05)]))}
 if(mode==='slide'){ms=400;ez=SL;const d=TABS.indexOf(b)>TABS.indexOf(a)?1:-1,lag=Math.min(.32*W,150);add(A,e=>[-d*W*e,0,1]);add(B,e=>[d*W*(1-e),0,1]);
  if(a==='home')add($('hMap'),e=>[d*lag*e,0,1]);if(b==='home')add($('hMap'),e=>[-d*lag*(1-e),0,1])}
 const n=Math.round(ms/16.7),T=Array.from({length:n+1},(_,i)=>{const e=ez(i/n);return back?1-e:e});
 const an=L.map(([e,f])=>{const x=e.animate(T.map(e=>{const[x,y,o]=f(e);return{transform:'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)',opacity:o.toFixed(3)}}),{duration:ms,fill:'both'});x.pause();return x});
 const end=()=>{if(!gl||gl.end!==end)return;gl=null;clearTimeout(to);an.forEach(x=>x.cancel());A.classList.remove('gl');H.classList.remove('gt');$('vTac').classList.remove('gt')};let to=0;
 // two frames for the new page to be painted, then all parts start together
 gl={end};requestAnimationFrame(()=>requestAnimationFrame(()=>{if(gl&&gl.end===end){an.forEach(x=>x.play());to=setTimeout(end,ms+30)}}));to=setTimeout(end,ms+400)}

// one page deeper or back: the new page comes in from the right over the old one. The tab bar goes with the page it belongs to
function push(a,b){const A=$(VIEWS[a]),B=$(VIEWS[b]),back=depth(b)<depth(a),top=back?A:B,low=back?B:A,ht=hasBar(back?a:b),hl=hasBar(back?b:a),bar=$('tabs'),W=B.clientWidth||innerWidth,o={duration:back?340:400,easing:back?'cubic-bezier(.45,0,.6,.4)':'cubic-bezier(.25,.7,.2,1)',fill:'both',direction:back?'reverse':'normal'};
 A.classList.add('gl');top.style.zIndex=7;top.classList.add('over');bar.hidden=!ht&&!hl;const mv=[{transform:'none'},{transform:'translate3d('+-.27*W+'px,0,0)'}],inn=[{transform:'translate3d('+W+'px,0,0)'},{transform:'none'}],an=[top.animate(inn,o),low.animate(mv,o)];if(ht!==hl)an.push(bar.animate(ht?inn:mv,o));if(ht&&!hl)bar.style.zIndex=8;
 const end=()=>{if(!gl||gl.end!==end)return;gl=null;clearTimeout(to);an.forEach(x=>x.cancel());A.classList.remove('gl');top.classList.remove('over');top.style.zIndex=bar.style.zIndex='';bar.hidden=!hasBar(view)},to=setTimeout(end,o.duration+60);gl={end};an[0].onfinish=end}

// pages that are not one step deeper or back, such as the storm: the new one fades in
function soft(v){const x=$(VIEWS[v]).animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'}),end=()=>{if(gl&&gl.end===end){gl=null;x.cancel()}};gl={end,soft:true};x.onfinish=end;setTimeout(end,320)}

// a field that gets the focus while its page slides in must not pull everything sideways
addEventListener('scroll',()=>{if(scrollX)scrollTo(0,scrollY)},{passive:true});
// an iPhone pushes the page up for the keyboard and does not always bring it back
addEventListener('focusout',()=>setTimeout(()=>{const e=document.activeElement;if(scrollY&&!(e&&/INPUT|TEXTAREA|SELECT/.test(e.tagName)))scrollTo(0,0)},80));

// sheets slide down again when they are closed
for(const d of document.querySelectorAll('dialog')){const close=d.close.bind(d),open=d.showModal.bind(d);let t=0;const gone=()=>{clearTimeout(t);t=0;d.classList.remove('bye');close()};
 d.close=()=>{if(!d.open||t)return;if(calm())return close();d.classList.add('bye');t=setTimeout(gone,190)};d.showModal=()=>{if(t)gone();if(!d.open)open()}}

// ---------- start ----------
document.addEventListener('visibilitychange',()=>{if(document.hidden){acOld=true;clearTimeout(fT);flush()}else{if(AC)AC.resume().catch(()=>{});refresh();newGames();if(synced&&Date.now()-lastPull>60000)pull()}});
setInterval(()=>{if(view==='home'&&!document.querySelector('dialog[open]'))renderHome()},60000);
(async()=>{applySet();await idbOpen();const all=await idbAll(),ks=Object.keys(all).sort((a,b)=>rank(a)-rank(b));for(const k of ks)if(rank(k)<3)mergeDoc(k,all[k]);assemble();for(const k of ks)if(rank(k)===3)mergeDoc(k,all[k]);assemble();applySet();if(all.mq&&Array.isArray(all.mq.g)){const q=all.mq,d=q.d||[];MQ={g:q.g,d,b:q.b===undefined?q.g.length+d.length:q.b,w:q.w||[],v:q.v,...(q.rd?{rd:q.rd}:{})}}if(Array.isArray(all.gl))MG=all.gl;newWay();loadLB();show('home');spReady();setTimeout(newGames,2500);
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
 try{if(await unlockBooks($('bkCode').value)){$('dBooks').close();refresh();toast('Books added')}else $('bkErr').textContent='That code is not right.'}catch(e){$('bkErr').textContent='The books could not be loaded. Try again with internet.'}$('bkGo').disabled=false};

// ---------- offline ----------
const offText=t=>{$('gOff').textContent=t;$('hOff').textContent=t};
if('serviceWorker'in navigator){const sw=navigator.serviceWorker,at0=!!sw.controller;let had=at0,reg=null,fresh=false,asked=Date.now();
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r}).catch(()=>{if(!sw.controller)offText('Offline use could not be set up. Open the app again with internet.')});
 if(!at0)offText('Getting ready for offline use…');sw.ready.then(()=>offText('Ready to use offline.'));
 // An iPhone keeps the app asleep for days without loading it again, so look for a new version each time it wakes up. It is swapped in on the start page only.
 const swap=()=>{if(fresh&&!$('vHome').hidden&&!document.querySelector('dialog[open]')){try{sessionStorage.setItem('pt-nosp','1')}catch(e){}location.reload()}};
 sw.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}had=true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)return;swap();if(reg&&Date.now()-asked>60000){asked=Date.now();reg.update().catch(()=>{})}});
 new MutationObserver(swap).observe($('vHome'),{attributes:true,attributeFilter:['hidden']})}
else offText('This browser cannot keep the app offline.');
const VER='2 January 2027, 15:45';try{const o=localStorage.getItem('pt-ver');if(o!==VER){localStorage.setItem('pt-ver',VER);if(o)toast('App updated')}}catch(e){}
// the screen size is added only when the app does not reach the bottom edge
const verText=()=>{$('gVer').textContent='Version '+VER+(navigator.standalone&&innerHeight<screen.height-1?'. Height '+innerHeight+' of '+screen.height:'')};verText();addEventListener('resize',verText);
// if the iPhone did not let the app grow, a page of 100vh could be scrolled by the missing strip
if(navigator.standalone)setTimeout(()=>{const e=document.documentElement;if(e.scrollHeight>innerHeight+1){e.classList.add('short');scrollTo(0,0)}},3000);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
