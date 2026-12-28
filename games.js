// Your own games: read them from Lichess, Chess.com or a PGN file, and find the moves where something clear was missed.
// A game: {i: id, s: l Lichess / c Chess.com / f file, t: seconds, c: your colour, v: speed, m: 'e4 e5 …', e: evaluations if the site has them}
const GAMES=(()=>{
const DAY=864e5,wait=ms=>new Promise(r=>setTimeout(r,ms));
// only the last 6 months count
const since=()=>{const d=new Date();d.setMonth(d.getMonth()-6);return d.getTime()};
const oops=k=>Object.assign(Error(k),{k});
async function get(url,sig,opt,tries=3){for(let i=0;;i++){let r=null;try{r=await fetch(url,{signal:sig,credentials:'omit',...opt,...(i?{cache:'no-store'}:{})})}catch(e){if(sig.aborted)throw e}
  if(r&&r.ok)return r;if(r&&(r.status===404||r.status===410))throw oops('name');if(i+1>=tries)throw oops(r&&r.status===429?'busy':'net');await wait(r&&r.status===429?i?60000:15000:700*(i+1));if(sig.aborted)throw oops('stop')}}
const san=s=>s.replace(/^\d+\.+/,'').replace(/[!?]+$/,'').replace(/^0-0-0/,'O-O-O').replace(/^0-0/,'O-O');
// the moves of a PGN game
function sans(p){const i=p.lastIndexOf(']\n\n'),b=(i<0?p.replace(/^\s*\[[^\n]*\]\s*$/gm,''):p.slice(i+3)).replace(/\{[^}]*\}/g,' ');let s=b.replace(/;[^\n]*/g,' ');while(/\([^()]*\)/.test(s))s=s.replace(/\([^()]*\)/g,' ');
 return s.split(/\s+/).filter(t=>t&&!/^(\d+\.+|\$\d+|1-0|0-1|1\/2-1\/2|\*)$/.test(t)).map(san).filter(Boolean)}
const SPEED={ultraBullet:'bullet',correspondence:'daily'},same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
// add(game) is called for every game, newest first; false = far enough back
// a break on the way (the phone locks, the train enters a tunnel) goes on where it stopped
async function lichess(u,from,sig,add){let n=0,last=0,old=-1;const a=g=>{n++;last=g.t*1000;return add(g)};for(let k=0;;k++){try{return await part(u,from,n?last-1:0,sig,a)}catch(e){if(sig.aborted||e.k||k>7||old===n)throw e;old=n;await wait(800)}}}
async function part(u,from,until,sig,add){const r=await get('https://lichess.org/api/games/user/'+encodeURIComponent(u)+'?evals=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence&since='+Math.max(1356998400070,Math.round(from))+(until?'&until='+until:''),sig,{headers:{Accept:'application/x-ndjson'}});
 const line=s=>{if(!s.trim())return true;const g=JSON.parse(s),w=((g.players||{}).white||{}).user,b=((g.players||{}).black||{}).user,c=w&&same(w.name,u)?'w':b&&same(b.name,u)?'b':'';if(!c||g.initialFen||!g.moves||g.variant&&g.variant!=='standard')return true;
  const o={i:'l'+g.id,s:'l',t:Math.round(g.createdAt/1000),c,v:SPEED[g.speed]||g.speed||'',m:g.moves};if(Array.isArray(g.analysis)&&g.analysis.length>5)o.e=g.analysis.map(x=>x.mate!==undefined?'m'+x.mate:x.eval===undefined?'':x.eval).join(',');return add(o)};
 if(!r.body||!r.body.getReader){for(const s of(await r.text()).split('\n'))if(!line(s))return;return}
 const rd=r.body.getReader(),dec=new TextDecoder();let rest='';for(;;){const{done,value}=await rd.read();rest+=done?dec.decode():dec.decode(value,{stream:true});const a=rest.split('\n');rest=done?'':a.pop();for(const s of a)if(!line(s)){rd.cancel().catch(()=>{});return}if(done)return}}
async function chesscom(u,from,sig,add){const base='https://api.chess.com/pub/player/'+encodeURIComponent(u.toLowerCase())+'/games/',A=(await(await get(base+'archives',sig)).json()).archives;if(!Array.isArray(A))throw oops('net');const a=A.map(x=>x.match(/(\d{4})\/(\d\d)$/)).filter(Boolean).reverse();
 for(const[,y,m]of a){if(Date.UTC(+y,+m,2)<from)return;const j=await(await get(base+y+'/'+m,sig)).json();
  for(const g of(j.games||[]).reverse()){const w=g.white||{},b=g.black||{},c=same(w.username,u)?'w':same(b.username,u)?'b':'';if(g.rules!=='chess'||!g.pgn||!c||/\[(FEN|SetUp) /.test(g.pgn))continue;
   if(!add({i:'c'+String(g.url||g.uuid).split('/').pop(),s:'c',t:g.end_time,c,v:g.time_class||'',m:sans(g.pgn).join(' ')}))return}}}
const speed=(ev,tc)=>{const m=/bullet|blitz|rapid|classical|correspondence|daily/i.exec(ev);if(m)return{correspondence:'daily'}[m[0].toLowerCase()]||m[0].toLowerCase();if(/^\d+\/\d{5,}/.test(tc))return'daily';const t=/^(\d+)(?:\+(\d+))?$/.exec(tc);if(!t)return'';const s=+t[1]+40*(+t[2]||0);return s<180?'bullet':s<480?'blitz':s<1500?'rapid':'classical'};
// a PGN file. names = your names if they are known. Else the player who is in most games is you; {ask: [name, name]} if that is not clear
async function file(txt,names,add){const G=txt.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n(?=\[Event )/).filter(s=>s.includes('[White ')),tag=(s,k)=>(s.match(new RegExp('^\\['+k+' "([^"]*)"','m'))||[])[1]||'',who={};
 for(const s of G)for(const k of['White','Black']){const n=tag(s,k);if(n&&n!=='?')who[n]=(who[n]||0)+1}const by=Object.keys(who).sort((a,b)=>who[b]-who[a]);if(!by.length)throw oops('file');
 let me=by.filter(n=>names.some(x=>same(x,n)));if(!me.length){if(by[1]&&who[by[0]]===who[by[1]])return{ask:by.slice(0,2)};me=[by[0]]}
 let t=Date.now();const L=[];for(const s of G){const c=me.includes(tag(s,'White'))?'w':me.includes(tag(s,'Black'))?'b':'';if(!c||tag(s,'FEN'))continue;const v=tag(s,'Variant');if(v&&!/standard/i.test(v))continue;
  const d=Date.parse((tag(s,'UTCDate')||tag(s,'Date')).replace(/\./g,'-').replace(/\?\?/g,'01')+'T'+(tag(s,'UTCTime')||'12:00:00')+'Z')||0,url=tag(s,'Link')+' '+tag(s,'Site'),id=url.match(/lichess\.org\/(\w{8})/),cc=url.match(/chess\.com\/.*?(\d{6,})/),m=sans(s);
  L.push({i:id?'l'+id[1]:cc?'c'+cc[1]:'f'+(d/1000|0)+m.length+m.slice(0,30).join('').replace(/\W/g,''),s:id?'l':cc||/chess\.com/i.test(url)?'c':'f',t:Math.round(d/1000),c,v:speed(tag(s,'Event'),tag(s,'TimeControl')),m:m.join(' ')});if(Date.now()-t>24){await wait(0);t=Date.now()}}
 for(const g of L.sort((a,b)=>b.t-a.t))add(g);return{me:me[0],n:L.length}}

// ---------- what was missed in one game. Four kinds: 0 a mate, 1 a win, 2 a piece that was lost, 3 a defence
const KIND=['Missed mates','Missed wins','Lost pieces','Missed defences'],THEME=['m','','','v'];
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
// a score as a number, seen from the side to move: centipawns, mate in n = 100000 - n. win() = chance to win from -1 to 1, as on Lichess
const num=x=>x.mate!==undefined?(x.mate>0?1e5-x.mate:-1e5-x.mate):x.cp,win=v=>v>9e4?1:v<-9e4?-1:2/(1+Math.exp(-.00368208*Math.max(-1500,Math.min(1500,v))))-1;
const play=(g,u)=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}),uci=m=>m.from+m.to+(m.promotion||'');
const mat=(g,me)=>{let s=0;for(const r of g.board())for(const q of r)if(q)s+=q.color===me?VAL[q.type]:-VAL[q.type];return s};
// the score of a position for the side that has just moved
async function after(E,Chess,fen,depth,ms){const g=new Chess(fen);if(g.isCheckmate())return{v:1e5,pv:[]};if(g.isStalemate()||g.isInsufficientMaterial())return{v:0,pv:[]};const r=await E.eval(fen,depth,ms);return r?{v:-num(r),pv:r.pv}:null}
// go() is asked between the steps; when it says no the answer is null and the game is looked at again later
async function scan(g,E,Chess,go=()=>true){const c=new Chess(),F=[c.fen()],V=[],off={};let t=Date.now();
 for(const s of g.m.split(' ')){let m=null;try{m=c.move(s)}catch(e){}if(!m)break;V.push(m);F.push(c.fen());if(Date.now()-t>8){await wait(0);t=Date.now()}}
 const me=g.c==='w'?0:1,n=V.length,ev=g.e?g.e.split(','):null,over=c.isCheckmate(),memo=new Map();
 // the score of position p, where it is my turn
 const at=async p=>{if(memo.has(p))return memo.get(p);let v=null;if(p===n&&over)v=-1e5;else if(ev&&ev[p-1]){const x=ev[p-1],k=me?-1:1;v=x[0]==='m'?(d=>d*k>0?1e5-Math.abs(d):-1e5+Math.abs(d))(+x.slice(1)):x*k}else{const r=await E.eval(F[p],8,350);if(r)v=num(r)}memo.set(p,v);return v};
 const cand=[];for(let p=6+me;p<n;p+=2){if(!go())return null;const a=await at(p);if(a===null){if(E.broken||!go())return null;continue}
  let b;if(p+2<=n)b=await at(p+2);else if(over)b=1e5;else{const r=await after(E,Chess,F[p+1],8,350);b=r?r.v:a}
  if(b===null||a<-400)continue;const d=win(a)-win(b),mate=a>9e4&&a>=1e5-5&&b<9e4;if(mate||d>=.22)cand.push({p,d:mate?2+d:d})}
 // the worst ones first, at most three from one game
 const out=[];for(const{p}of cand.sort((a,b)=>b.d-a.d).slice(0,6)){if(out.length>2)break;if(!go())return null;const z=await puzzle(g,E,Chess,F,V,p);if(!z){if(E.broken||!go())return null;continue}if(!out.some(o=>Math.abs(o.p-p)<5&&o.z.u.split(' ')[0]===z.u.split(' ')[0]))out.push({p,z})}
 return out.sort((a,b)=>a.p-b.p).map(o=>o.z)}
// looks closer at the move p: is there one clear answer? Then it is a puzzle.
// CLEAR: every other move must either be as good as the best one (then it counts too) or worse by this much chance to win, else there is nothing to find
const SAME=.1,CLEAR=.25;
const rate=(T,my,mine)=>{const b=num(T[0]),bw=win(b),rest=T.slice(1);let ok;
 if(b>=1e5-5){if(mine>9e4||mine>800&&b<1e5-3)return null;ok=rest.filter(x=>num(x)>9e4);return{kind:0,ok}}
 const kind=b>=250?1:2,d=x=>bw-win(num(x));if(b<-250||bw-win(mine)<(kind<2?.3:.38)||kind>1&&mine>-250)return null;ok=rest.filter(x=>d(x)<=SAME);
 if(ok.some(x=>x.pv[0]===my)||ok.length>1||rest.some(x=>d(x)>SAME&&d(x)<CLEAR))return null;return{kind,ok}};
async function puzzle(g,E,Chess,F,V,p){const S=F[p],my=uci(V[p]);let r=await after(E,Chess,F[p+1],12,900);if(!r)return null;
 // a quick look first, a deep one only when that was promising
 let T,z;for(const[d,ms]of[[12,1500],[15,4000]]){T=await E.top(S,5,d,ms);if(!T.length)return null;const in5=T.find(x=>x.pv[0]===my);z=rate(T,my,in5?Math.max(r.v,num(in5)):r.v);if(!z)return null}
 let{kind,ok}=z;if(kind===2){const c=new Chess(F[p+1]),me=g.c,m0=mat(new Chess(S),me);let low=mat(c,me);for(let i=0,q=null;i<Math.min(7,r.pv.length);i++){try{q=play(c,r.pv[i])}catch(e){break}if(!q)break;const next=r.pv[i+1];if(!next||!c.get(next.slice(2,4)))low=mat(c,me)}if(r.v<-9e4||low-m0>-2)kind=3}
 const a={},put=(k,l)=>{if(l.length)a[k]=l.map(x=>x.pv[0]).join(' ')};put(0,ok);const u=[T[0].pv[0]],c=new Chess(S);play(c,u[0]);
 // a mate or a win goes on as long as there is only one good move
 if(kind<2)for(let k=1;k<(kind?4:5)&&!c.isGameOver();k++){const h=new Chess(c.fen()),q=await E.eval(h.fen(),13,900);if(!q||!q.pv)break;play(h,q.pv[0]);if(h.isGameOver())break;const Z=await E.top(h.fen(),3,13,1500);if(!Z.length)break;const z=num(Z[0]);
  if(!kind){if(z<9e4)break;put(u.length+1,Z.slice(1).filter(x=>num(x)>9e4))}else if(z<150||Z.slice(1).some(x=>win(z)-win(num(x))<CLEAR))break;
  u.push(q.pv[0],Z[0].pv[0]);play(c,q.pv[0]);play(c,Z[0].pv[0])}
 if(!kind&&!c.isCheckmate())return null;
 const o={id:'m'+g.i+'-'+p,f:S,u:u.join(' '),c:kind,t:KIND[kind],y:{u:my,s:V[p].san,w:g.s,t:g.t,v:g.v}};if(Object.keys(a).length)o.a=a;if(THEME[kind])o.mo=THEME[kind];return o}
return{since,read:{l:lichess,c:chesscom},file,scan,KIND,sans}})();
