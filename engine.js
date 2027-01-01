// Stockfish in workers. Everything still works if they cannot start.
// Two of them: Engine answers while you train, Scout looks through your own games in the background. Both are Stockfish 10 (asm.js), which runs everywhere.
const mkEngine=(file='stockfish.js',wasm='')=>{let w=null,ready=false,cur=null,q=[],started=false,tries=0,code='';
 function pump(){if(!ready||cur||!q.length)return;cur=q.shift();if(cur.dead){cur.res(null);cur=null;return pump()}cur.r=null;if(cur.fresh)w.postMessage('ucinewgame');w.postMessage('setoption name MultiPV value '+(cur.n||1));w.postMessage('position fen '+cur.fen);w.postMessage('go depth '+cur.depth+(cur.ms?' movetime '+cur.ms:'')+(cur.nodes?' nodes '+cur.nodes:''))}
 function line(s){s=String(s&&s.data!==undefined?s.data:s);
  if(s.startsWith('uciok')||s.startsWith('readyok')){ready=true;pump();return}
  if(!cur)return;
  if(s.startsWith('info')&&!/bound/.test(s)){const m=/ score (cp|mate) (-?\d+)/.exec(s),p=/ pv (.+)$/.exec(s);if(m&&p){const x={[m[1]]:+m[2],pv:p[1].trim().split(/\s+/)};if(cur.n){const k=/ multipv (\d+)/.exec(s);cur.top[(k?+k[1]:1)-1]=x;const d=/ depth (\d+)/.exec(s);if(d&&k&&+k[1]===cur.top.length){cur.at=+d[1];cur.sn=cur.top.slice()}}else cur.r=x}}
  else if(s.startsWith('bestmove')){const c=cur;cur=null;c.done=true;c.res(c.dead?null:c.r);pump()}}
 function boot(url){const me=w=new Worker(url+(wasm?'#'+encodeURIComponent(code):''));w.onmessage=e=>{if(w===me)line(e)};w.onerror=e=>{e.preventDefault&&e.preventDefault();if(w!==me)return;if(!ready&&tries++===0)viaBlob();else{ready=false;fail()}};w.postMessage('uci');
  // a WebAssembly that does not start says nothing at all, so give up after a while
  if(wasm)setTimeout(()=>{if(w===me&&!ready){w=null;me.terminate();fail()}},3000)}
 // the WebAssembly goes to the worker as a blob: then it does not matter how the server labels the file
 async function load(){try{const r=await fetch(wasm);if(!r.ok)throw 0;const b=await r.arrayBuffer();code=code||URL.createObjectURL(new Blob([b],{type:'application/wasm'}));if(started&&!w)boot(file)}catch(e){if(started)fail()}}
 async function viaBlob(){try{const t=await(await fetch(file)).text();if(started)boot(URL.createObjectURL(new Blob([t],{type:'text/javascript'})))}catch(e){fail()}}
 function fail(){const all=q.concat(cur||[]);q=[];cur=null;broken=!ready;all.forEach(j=>j.res(null))}
 let broken=false;
 return{start(){if(started)return;started=true;broken=false;if(wasm&&!code){load();return}try{boot(file)}catch(e){tries=1;viaBlob()}},
  get ready(){return ready},
  // true when it could not be started
  get broken(){return broken},
  // ends the worker and gives its memory back
  stop(){if(!started)return;const x=w;w=null;started=ready=false;tries=0;if(x)x.terminate();fail();broken=false},
  eval(fen,depth=12,ms=900,nodes=0){return new Promise(res=>{if(!started){res(null);return}q.push({fen,depth,ms,nodes,res});pump()})},
  // the score at a fixed depth, without a time limit and without what is left from earlier questions: the same position always gives the same score, on every phone. It comes in the promise a of the answer
  exact(fen){const x={fen,depth:wasm?18:12,ms:0,nodes:0,fresh:true,done:!started};x.a=new Promise(ok=>{x.res=v=>{x.done=true;ok(v)}});if(started){q.push(x);pump()}else x.res(null);return x},
  // the n best moves. The answer is an object that fills up while the engine works: top (best first), at (depth reached), sn (top when that depth was complete: in between a move can stand there twice), done
  best(fen,n=6,depth=12,ms=2500){const j={fen,n,depth,ms,top:[],at:0,done:!started,res(){j.done=true}};if(started){q.push(j);pump()}return j},
  // the same, but answered when it is done
  top(fen,n,depth,ms){return new Promise(res=>{if(!started){res([]);return}const j={fen,n,depth,ms,top:[],at:0,res:()=>res(j.dead?[]:j.top.filter(Boolean))};q.push(j);pump()})},
  // takes back one question, the others stay
  drop(j){const i=q.indexOf(j);j.done=true;if(i>=0){q.splice(i,1);if(j.fresh)j.res(null)}else if(cur===j&&!j.dead){cur.dead=true;w.postMessage('stop')}},
  clear(){q.forEach(j=>j.res(null));q=[];if(cur){cur.dead=true;w.postMessage('stop')}}}};
const Engine=mkEngine(),Scout=mkEngine();
// The analysis after a puzzle has Stockfish 19 (WebAssembly, small net): deeper in the same time, and it stops at once. Best is the one to use: 19 where it runs, otherwise 10
const Nova=mkEngine('sf19.js','sf19.wasm'),Seek=mkEngine('sf19.js','sf19.wasm'); // Seek looks through your own games, Scout does it where 19 does not run
// a tiny module with a SIMD instruction: false on an old browser, or where the page may not run WebAssembly
const canWasm=(()=>{try{return new WebAssembly.Module(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))&&true}catch(e){return false}})();
let novaBad=!canWasm;const Best=()=>{if(Nova.broken)novaBad=true;return novaBad?Engine:Nova};
// Analyses that others have saved at Lichess, often deeper than a phone gets. Answers in the shape of best(), or null: not there, no internet, too many questions
const Cloud=(()=>{const had=new Map();let rest=0,last=0;
 return async(fen,sig)=>{const k=fen.split(' ').slice(0,4).join(' ');if(had.has(k))return had.get(k);if(window.claude||navigator.onLine===false||Date.now()<rest)return null;
  try{ // someone who steps quickly through the moves only asks where they stop
   const w=last+350-Date.now();last=Date.now();if(w>0){await new Promise(r=>setTimeout(r,w));if(sig.aborted)return null}
   const r=await fetch('https://lichess.org/api/cloud-eval?multiPv=3&fen='+encodeURIComponent(fen),{signal:sig,credentials:'omit',referrerPolicy:'no-referrer'});
   if(r.status===429){rest=Date.now()+60000;return null}if(r.status===404){had.set(k,null);return null}if(!r.ok)return null;
   const j=await r.json(),me=fen.split(' ')[1]==='w'?1:-1,top=(j.pvs||[]).filter(p=>p.moves&&(p.cp!==undefined||p.mate!==undefined)).map(p=>({...(p.mate!==undefined?{mate:p.mate*me}:{cp:p.cp*me}),pv:fix(fen,p.moves.split(' '))})).filter(t=>t.pv.length),o=top.length?{top,at:+j.depth||0}:null;had.set(k,o);return o}
  catch(e){return null}};
 // Lichess writes castling as the king taking its own rook
 function fix(fen,l){const g=new ChessLib.Chess(fen),o=[];for(let u of l){const a=g.get(u.slice(0,2)),b=g.get(u.slice(2,4));if(a&&b&&a.type==='k'&&b.type==='r'&&a.color===b.color)u=u.slice(0,2)+(u[2]>u[0]?'g':'c')+u[3];try{if(!g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}))break}catch(e){break}o.push(u)}return o}})();
// Maia-3 (CSSLab, University of Toronto) says how likely people of a given rating are to play each move. A worker of its own, about 27 MB while it runs. No answer (null) where it cannot run
const Maia=(()=>{let w=null,on=null,bad=!canWasm,miss=0,n=0,idle=0;const Q=new Map();
 const stop=()=>{clearTimeout(idle);if(w)w.terminate();w=on=null;for(const r of Q.values())r(null);Q.clear()};
 const boot=(u,wasm,net)=>new Promise((ok,no)=>{const x=new Worker(u),out=()=>{clearTimeout(t);x.terminate();no(Error('maia'))},t=setTimeout(out,20000);x.onerror=e=>{e.preventDefault&&e.preventDefault();out()};
  x.onmessage=e=>{if(!e.data.ok)return out();clearTimeout(t);x.onerror=e=>{e.preventDefault&&e.preventDefault();stop()};x.onmessage=e=>{const r=Q.get(e.data.id);Q.delete(e.data.id);if(r)r(e.data.p||null)};ok(x)};x.postMessage({wasm,net})});
 const start=()=>on=on||(async()=>{try{const[a,b]=await Promise.all(['maia3.wasm','maia3.bin'].map(async f=>{const r=await fetch(f);if(!r.ok)throw Error(f);return r.arrayBuffer()}));
  try{w=await boot('maia.js',a,b)}catch(e){w=await boot(URL.createObjectURL(new Blob([await(await fetch('maia.js')).text()],{type:'text/javascript'})),a,b)}miss=0;return true}catch(e){on=null;bad=++miss>1;return false}})();
 return{get bad(){return bad},stop,start,
  // h: the positions, newest first (up to 8), m: the moves that can be played, s: rating of the side to move, o: of the other. The answer: how likely each move is
  async ask(h,m,s,o){if(bad||!await start()||!w)return null;const id=++n;clearTimeout(idle);idle=setTimeout(stop,12e4);return new Promise(r=>{Q.set(id,r);w.postMessage({id,h:h.slice(0,8),m,s,o});setTimeout(()=>{if(Q.delete(id))r(null)},8000)})}}})();
