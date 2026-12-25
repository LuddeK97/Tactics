// Stockfish 10 (asm.js build) in a worker. Everything still works if it cannot start.
const Engine=(()=>{let w=null,ready=false,cur=null,q=[],started=false,tries=0;
 function pump(){if(!ready||cur||!q.length)return;cur=q.shift();if(cur.dead){cur.res(null);cur=null;return pump()}cur.r=null;w.postMessage('setoption name MultiPV value '+(cur.n||1));w.postMessage('position fen '+cur.fen);w.postMessage('go depth '+cur.depth+' movetime '+cur.ms)}
 function line(s){s=String(s&&s.data!==undefined?s.data:s);
  if(s.startsWith('uciok')||s.startsWith('readyok')){ready=true;pump();return}
  if(!cur)return;
  if(s.startsWith('info')&&!/bound/.test(s)){const m=/ score (cp|mate) (-?\d+)/.exec(s),p=/ pv (.+)$/.exec(s);if(m&&p){const x={[m[1]]:+m[2],pv:p[1].trim().split(/\s+/)};if(cur.n){const k=/ multipv (\d+)/.exec(s);cur.top[(k?+k[1]:1)-1]=x;const d=/ depth (\d+)/.exec(s);if(d&&k&&+k[1]===cur.top.length)cur.at=+d[1]}else cur.r=x}}
  else if(s.startsWith('bestmove')){const c=cur;cur=null;c.done=true;c.res(c.dead?null:c.r);pump()}}
 function boot(url){w=new Worker(url);w.onmessage=line;w.onerror=e=>{e.preventDefault&&e.preventDefault();if(!ready&&tries++===0)viaBlob();else{ready=false;fail()}};w.postMessage('uci')}
 async function viaBlob(){try{const t=await(await fetch('stockfish.js')).text();boot(URL.createObjectURL(new Blob([t],{type:'text/javascript'})))}catch(e){fail()}}
 function fail(){const all=q.concat(cur||[]);q=[];cur=null;all.forEach(j=>j.res(null))}
 return{start(){if(started)return;started=true;try{boot('stockfish.js')}catch(e){tries=1;viaBlob()}},
  get ready(){return ready},
  eval(fen,depth=12,ms=900){return new Promise(res=>{if(!started){res(null);return}q.push({fen,depth,ms,res});pump()})},
  // the n best moves. The answer is an object that fills up while the engine works: top (best first), at (depth reached), done
  best(fen,n=6,depth=12,ms=2500){const j={fen,n,depth,ms,top:[],at:0,done:!started,res(){j.done=true}};if(started){q.push(j);pump()}return j},
  clear(){q.forEach(j=>j.res(null));q=[];if(cur){cur.dead=true;w.postMessage('stop')}}}})();
