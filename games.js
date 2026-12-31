// Your own games: read them from Lichess, Chess.com or a PGN file, and find the moves where something clear was missed.
// A game: {i: id, s: l Lichess / c Chess.com / f file, t: seconds, c: your colour, v: speed, m: 'e4 e5 …', e: evaluations if the site has them, l: [your rating, the opponent's]}
const GAMES=(()=>{
const DAY=864e5,wait=ms=>new Promise(r=>setTimeout(r,ms));
const oops=k=>Object.assign(Error(k),{k});
async function get(url,sig,opt,tries=3){for(let i=0;;i++){let r=null;try{r=await fetch(url,{signal:sig,credentials:'omit',...opt,...(i?{cache:'no-store'}:{})})}catch(e){if(sig.aborted)throw e}
  if(r&&r.ok)return r;if(r&&(r.status===404||r.status===410))throw oops('name');if(i+1>=tries)throw oops(r&&r.status===429?'busy':'net');await wait(r&&r.status===429?i?60000:15000:700*(i+1));if(sig.aborted)throw oops('stop')}}
const san=s=>s.replace(/^\d+\.+/,'').replace(/[!?]+$/,'').replace(/^0-0-0/,'O-O-O').replace(/^0-0/,'O-O');
// the moves of a PGN game
function sans(p){const i=p.lastIndexOf(']\n\n'),b=(i<0?p.replace(/^\s*\[[^\n]*\]\s*$/gm,''):p.slice(i+3)).replace(/\{[^}]*\}/g,' ');let s=b.replace(/;[^\n]*/g,' ');while(/\([^()]*\)/.test(s))s=s.replace(/\([^()]*\)/g,' ');
 return s.split(/\s+/).filter(t=>t&&!/^(\d+\.+|\$\d+|1-0|0-1|1\/2-1\/2|\*)$/.test(t)).map(san).filter(Boolean)}
const SPEED={ultraBullet:'bullet',correspondence:'daily'},same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const foeOf=p=>({o:p&&p.user?p.user.name:p&&p.aiLevel?'Stockfish level '+p.aiLevel:'Anonymous'});
const lv=(c,w,b)=>w>0&&b>0?{l:c==='w'?[+w,+b]:[+b,+w]}:{};
// Maia learned from Lichess games, so a rating counts as it would there. Chess.com: about 20,000 people who play on both (chessiro.com/chess-rating-converter, read in December 2026)
const CC={bullet:[550,1060,685,1180,840,1305,1010,1445,1195,1585,1385,1735,1590,1890,1795,2050,2110,2300,2530,2635,2915,2970],blitz:[500,1090,700,1225,900,1360,1100,1490,1300,1620,1500,1755,1700,1885,1900,2015,2200,2210,2600,2475,3000,2745],rapid:[815,1290,995,1425,1170,1555,1340,1680,1500,1795,1655,1905,1800,2015,1935,2115,2110,2260,2300,2445,2430,2615]};
const level=(r,s,v)=>{if(s==='c'){const T=CC[v]||CC.rapid;let i=0;while(i<T.length-4&&r>T[i+2])i+=2;r=T[i+1]+(r-T[i])*(T[i+3]-T[i+1])/(T[i+2]-T[i])}return Math.round(Math.max(600,Math.min(2600,r)))};
// the ratings of these games, {id: [White's, Black's]}: Lichess by their ids, Chess.com a month at a time
async function rated(ids){const r=await get('https://lichess.org/api/games/export/_ids?moves=false&tags=false&clocks=false',new AbortController().signal,{method:'POST',body:ids.join(','),headers:{Accept:'application/x-ndjson','Content-Type':'text/plain'}}),o={};for(const s of(await r.text()).split('\n'))if(s.trim()){const g=JSON.parse(s),p=g.players||{};o['l'+g.id]=[(p.white||{}).rating||0,(p.black||{}).rating||0]}return o}
async function ratedC(u,ym){const o={};for(const g of(await(await get('https://api.chess.com/pub/player/'+encodeURIComponent(u.toLowerCase())+'/games/'+ym,new AbortController().signal)).json()).games||[])o['c'+String(g.url||g.uuid).split('/').pop()]=[(g.white||{}).rating||0,(g.black||{}).rating||0];return o}
// add(game) is called for every game, newest first; false = far enough back
// a break on the way (the phone locks, the train enters a tunnel) goes on where it stopped
async function lichess(u,from,sig,add){let n=0,last=0,old=-1;const a=g=>{n++;last=g.t*1000;return add(g)};for(let k=0;;k++){try{return await part(u,from,n?last-1:0,sig,a)}catch(e){if(sig.aborted||e.k||k>7||old===n)throw e;old=n;await wait(800)}}}
const evs=a=>({e:a.map(x=>x.mate!==undefined?'m'+x.mate:x.eval===undefined?'':x.eval).join(','),b:Object.fromEntries(a.map((x,i)=>[i,x.variation&&x.variation.split(' ').slice(0,7).join(' ')]).filter(x=>x[1]))});
// which of these games Lichess has analysed: {id: {e, b}}
async function analysed(ids){const r=await get('https://lichess.org/api/games/export/_ids?evals=true',new AbortController().signal,{method:'POST',body:ids.join(','),headers:{Accept:'application/x-ndjson','Content-Type':'text/plain'}}),o={};for(const s of(await r.text()).split('\n'))if(s.trim()){const g=JSON.parse(s);if(Array.isArray(g.analysis)&&g.analysis.length)o['l'+g.id]=evs(g.analysis)}return o}
async function part(u,from,until,sig,add){const r=await get('https://lichess.org/api/games/user/'+encodeURIComponent(u)+'?evals=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence&since='+Math.max(1356998400070,Math.round(from))+(until?'&until='+until:''),sig,{headers:{Accept:'application/x-ndjson'}});
 const line=s=>{if(!s.trim())return true;const g=JSON.parse(s),w=((g.players||{}).white||{}).user,b=((g.players||{}).black||{}).user,c=w&&same(w.name,u)?'w':b&&same(b.name,u)?'b':'';if(!c||g.initialFen||!g.moves||g.variant&&g.variant!=='standard')return true;
  const o={i:'l'+g.id,s:'l',t:Math.round(g.createdAt/1000),c,v:SPEED[g.speed]||g.speed||'',m:g.moves,...foeOf(c==='w'?(g.players||{}).black:(g.players||{}).white),x:g.winner?+(g.winner[0]===c):.5,...lv(c,((g.players||{}).white||{}).rating,((g.players||{}).black||{}).rating)};if(Array.isArray(g.analysis)&&g.analysis.length)Object.assign(o,evs(g.analysis));return add(o)};
 if(!r.body||!r.body.getReader){for(const s of(await r.text()).split('\n'))if(!line(s))return;return}
 const rd=r.body.getReader(),dec=new TextDecoder();let rest='';for(;;){const{done,value}=await rd.read();rest+=done?dec.decode():dec.decode(value,{stream:true});const a=rest.split('\n');rest=done?'':a.pop();for(const s of a)if(!line(s)){rd.cancel().catch(()=>{});return}if(done)return}}
async function chesscom(u,from,sig,add){const base='https://api.chess.com/pub/player/'+encodeURIComponent(u.toLowerCase())+'/games/',A=(await(await get(base+'archives',sig)).json()).archives;if(!Array.isArray(A))throw oops('net');const a=A.map(x=>x.match(/(\d{4})\/(\d\d)$/)).filter(Boolean).reverse();
 for(const[,y,m]of a){if(Date.UTC(+y,+m,2)<from)return;const j=await(await get(base+y+'/'+m,sig)).json();
  for(const g of(j.games||[]).reverse()){const w=g.white||{},b=g.black||{},c=same(w.username,u)?'w':same(b.username,u)?'b':'';if(g.rules!=='chess'||!g.pgn||!c||/\[(FEN|SetUp) /.test(g.pgn))continue;
   if(!add({i:'c'+String(g.url||g.uuid).split('/').pop(),s:'c',t:g.end_time,c,v:g.time_class||'',m:sans(g.pgn).join(' '),o:(c==='w'?b:w).username||'',x:w.result==='win'?+(c==='w'):b.result==='win'?+(c==='b'):.5,...lv(c,w.rating,b.rating)}))return}}}
const speed=(ev,tc)=>{const m=/bullet|blitz|rapid|classical|correspondence|daily/i.exec(ev);if(m)return{correspondence:'daily'}[m[0].toLowerCase()]||m[0].toLowerCase();if(/^\d+\/\d{5,}/.test(tc))return'daily';const t=/^(\d+)(?:\+(\d+))?$/.exec(tc);if(!t)return'';const s=+t[1]+40*(+t[2]||0);return s<180?'bullet':s<480?'blitz':s<1500?'rapid':'classical'};
// a PGN file. names = your names if they are known. Else the player who is in most games is you; {ask: [name, name]} if that is not clear
async function file(txt,names,add){const G=txt.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n(?=\[Event )/).filter(s=>s.includes('[White ')),tag=(s,k)=>(s.match(new RegExp('^\\['+k+' "([^"]*)"','m'))||[])[1]||'',who={};
 for(const s of G)for(const k of['White','Black']){const n=tag(s,k);if(n&&n!=='?')who[n]=(who[n]||0)+1}const by=Object.keys(who).sort((a,b)=>who[b]-who[a]);if(!by.length)throw oops('file');
 let me=by.filter(n=>names.some(x=>same(x,n)));if(!me.length){if(by[1]&&who[by[0]]===who[by[1]])return{ask:by.slice(0,2)};me=[by[0]]}
 let t=Date.now();const L=[];for(const s of G){const c=me.includes(tag(s,'White'))?'w':me.includes(tag(s,'Black'))?'b':'';if(!c||tag(s,'FEN'))continue;const v=tag(s,'Variant');if(v&&!/standard/i.test(v))continue;
  const d=Date.parse((tag(s,'UTCDate')||tag(s,'Date')).replace(/\./g,'-').replace(/\?\?/g,'01')+'T'+(tag(s,'UTCTime')||'12:00:00')+'Z')||0,url=tag(s,'Link')+' '+tag(s,'Site'),id=url.match(/lichess\.org\/(\w{8})/),cc=url.match(/chess\.com\/.*?(\d{6,})/),m=sans(s);
  L.push({i:id?'l'+id[1]:cc?'c'+cc[1]:'f'+(d/1000|0)+m.length+m.slice(0,30).join('').replace(/\W/g,''),s:id?'l':cc||/chess\.com/i.test(url)?'c':'f',t:Math.round(d/1000),c,v:speed(tag(s,'Event'),tag(s,'TimeControl')),m:m.join(' '),o:tag(s,c==='w'?'Black':'White').replace('?',''),x:{'1-0':+(c==='w'),'0-1':+(c==='b')}[tag(s,'Result')]??.5,...lv(c,tag(s,'WhiteElo'),tag(s,'BlackElo'))});if(Date.now()-t>24){await wait(0);t=Date.now()}}
 for(const g of L.sort((a,b)=>b.t-a.t))add(g);return{me:me[0],n:L.length}}

// ---------- your mistakes in one game, found the way Lichess does it for "Learn from your mistakes" ----------
// What counts is not how many pawns a move loses but how much it changes your chance to win: +11 to +8 is nothing, +5 to +2 is a blunder.
// From 10 points of a hundred it is a mistake, from 15 a blunder. A mate in 3 or less that is let go counts too. A move that masters have played is never a mistake.
const KIND=['Blunders','Mistakes'],MISTAKE=.1,BLUNDER=.15,FINE=.04;
// a score is {cp} or {mate}, seen from the side to move. chance() goes from -1 to 1
const curve=c=>2/(1+Math.exp(-.00368208*c))-1,chance=x=>x.mate!==undefined?(x.mate>0||x.won?1:-1)*curve((21-Math.min(10,Math.abs(x.mate)))*100):curve(Math.max(-1000,Math.min(1000,x.cp)));
const flip=x=>x.mate!==undefined?{mate:-x.mate,won:x.mate===0}:{cp:-x.cp};
// how much worse b is than a, 1 = from won to lost
const drop=(a,b)=>(chance(a)-chance(b))/2;
const slip=(a,b,t=MISTAKE)=>drop(a,b)>t||a.mate>0&&a.mate<=3&&b.mate===undefined;
// 0 a blunder, 1 a mistake. Where a mate comes in, Lichess looks at how things stood without it
const grade=(a,b)=>{const cut=x=>x>700?1:0;return a.mate>0&&b.mate===undefined?cut(b.cp):a.mate===undefined&&b.mate!==undefined&&!b.won&&b.mate<=0?cut(-a.cp):drop(a,b)>=BLUNDER?0:1};
const uci=m=>m.from+m.to+(m.promotion||'');
// the score after a move, for the side that made it
async function after(E,Chess,fen,depth,ms,nodes){const g=new Chess(fen);if(g.isCheckmate())return{mate:0,won:true};if(g.isStalemate()||g.isInsufficientMaterial())return{cp:0};const r=await E.eval(fen,depth,ms,nodes);return r?{...flip(r),pv:r.pv}:null}
// where the opening ends, as Lichess counts it: few pieces left, an empty back rank, or the two sides mixed with each other. F = all positions. Infinity = never
function middle(F){const sc=(y,w,b)=>[[0,1+y,y<6?8-y:0,y<7?10-y:0,y<7?10-y:0],[9-y,5+Math.abs(4-y),11-y,12-y],[y>2?y:0,3+y,7],[y>1?2+y:0,4+y],[y>1?2+y:0]][w]?.[b]||0;let mid=-1;
 for(let i=0;i<F.length;i++){const B=F[i].split(' ')[0].split('/').reverse().map(r=>[...r.replace(/\d/g,d=>'.'.repeat(d))]),n=B.flat().filter(c=>/[nbrq]/i.test(c)).length,W=c=>/[A-Z]/.test(c),K=c=>/[a-z]/.test(c);
  if(mid<0){let mix=0;if(n>10&&B[0].filter(W).length>=4&&B[7].filter(K).length>=4)for(let y=0;y<7;y++)for(let x=0;x<7;x++){const q=[B[y][x],B[y][x+1],B[y+1][x],B[y+1][x+1]];mix+=sc(y+1,q.filter(W).length,q.filter(K).length)}else mix=999;if(mix>150)mid=i}
  if(mid>=0&&n<=6)return mid<i?mid:1/0}
 return mid<0?1/0:mid}
// where the endgame starts, as Lichess counts it: at most 6 queens, rooks, bishops and knights of both sides together
const few=f=>(f.split(' ')[0].match(/[nbrq]/gi)||[]).length<=6,ending=F=>{const i=F.findIndex(few);return i<0?1/0:i};
// the moves that at least two master games have in this position. [] = none, null = no answer
const MA=new Map();async function masters(fen){if(typeof window!=='undefined'&&window.claude)return[];if(MA.has(fen))return MA.get(fen);
 for(let i=0;i<2;i++){try{const r=await fetch('https://explorer.lichess.org/masters?variant=standard&topGames=0&recentGames=0&source=analysis&fen='+encodeURIComponent(fen),{credentials:'omit',referrerPolicy:'no-referrer'});if(r.ok){const l=((await r.json()).moves||[]).filter(m=>m.white+m.draws+m.black>1).map(m=>({e1h1:'e1g1',e1a1:'e1c1',e8h8:'e8g8',e8a8:'e8c8'})[/^O-O/.test(m.san)?m.uci:'']||m.uci);MA.set(fen,l);return l}if(r.status===429)return null;if(r.status>=400&&r.status<500)return[]}catch(e){}await wait(700)}return null}
// go() is asked between the steps; when it says no the answer is null and the game is looked at again later. 'net' = the masters did not answer, ask again when there is internet
// deep: Stockfish 19, otherwise 10. g.r keeps what was found until the masters have answered
async function scan(g,E,Chess,go=()=>true,deep=true,at=()=>{}){const c=new Chess(),F=[c.fen()],V=[];let t=Date.now();
 for(const s of g.m.split(' ')){let m=null;try{m=c.move(s)}catch(e){}if(!m)break;V.push(m);F.push(c.fen());if(Date.now()-t>8){await wait(0);t=Date.now()}}
 const me=g.c==='w'?0:1,n=V.length;
 if(!g.r){const R=[],put=(p,a,b,best,pv)=>R.push([p,grade(a,b),a.mate!==undefined?{mate:a.mate}:{cp:a.cp},best,pv]);
  if(g.e&&g.b){ // Lichess has looked at this game already: take its own answer
   const ev=g.e.split(','),k=me?-1:1,at=i=>{const x=ev[i-1];return!x?null:x[0]==='m'?{mate:x.slice(1)*k}:{cp:x*k}};
   for(let p=me||2;p<n;p+=2){const a=at(p),b=at(p+1),l=g.b[p];if(!a||!b||!l||!slip(a,b))continue;const h=new Chess(F[p]),u=[];for(const s of l.split(' ')){let m=null;try{m=h.move(s)}catch(e){}if(!m)break;u.push(uci(m))}if(u.length)put(p,a,b,u[0],u.slice(1))}}
  else{const[d1,m1,d2,m2,N]=deep?[13,350,40,4000,1e6]:[10,350,14,1500,0];
   for(let p=me||2;p<n;p+=2){if(!go())return null;at(p/n);let a=await E.eval(F[p],d1,m1),b=a&&await after(E,Chess,F[p+1],d1,m1);if(!a||!b){if(E.broken||!go())return null;continue}
    // a quick look first, a deep one where something may have happened
    if(!slip(a,b,.05))continue;if(!go())return null;a=await E.eval(F[p],d2,m2,N);b=a&&await after(E,Chess,F[p+1],d2,m2,N);if(!a||!b){if(E.broken||!go())return null;continue}
    if(slip(a,b)&&a.pv&&a.pv[0]!==uci(V[p]))put(p,a,b,a.pv[0],a.pv.slice(1,7))}}
  g.r=R}
 const out=[],mid=middle(F),end=ending(F);for(const[p,d,v,best,pv]of g.r){const y=V[p],my=uci(y);let ma=[];if(p+1<mid){ma=await masters(F[p]);if(!ma)return'net';if(ma.includes(my))continue}
  const o={id:'m'+g.i+'-'+p,j:1,f:F[p],u:best,c:d,kd:v.mate>0?0:v.cp>=250?1:2,t:'',v,y:{u:my,s:y.san,w:g.s,t:g.t,v:g.v,...(g.l?{l:g.l}:{})}};if(p>=end)o.eg=1;if(pv.length)o.n=pv.join(' ');ma=ma.filter(u=>u!==best);if(ma.length)o.a={0:ma.join(' ')};out.push(o)}
 return out.filter(p=>!again(out).has(p))}
// the same move missed again soon after in the same game is one mistake: only the first time stays. Map: puzzle -> the one it repeats
function again(l){const m=new Map(),at=p=>+p.id.slice(p.id.lastIndexOf('-')+1),key=p=>p.f.split(' ').slice(0,4).join(' '),man=(p,s)=>{let f=0;for(const c of p.f.split(' ')[0].split('/')[8-s[1]]){if(+c)f+=+c;else if(f++===s.charCodeAt(0)-97)return c;if(f>s.charCodeAt(0)-97)return''}return''};
 l=[...l].sort((a,b)=>at(a)-at(b));l.forEach((p,i)=>{const u=p.u.split(' ')[0];for(let k=i-1;k>=0;k--){const q=l[k],w=q.u.split(' ')[0];if(key(p)===key(q)||u===w&&at(p)-at(q)<=8&&man(p,u)===man(q,u)&&man(p,u.slice(2))===man(q,u.slice(2))){m.set(p,m.get(q)||q);break}}});return m}
return{again,analysed,level,rated,ratedC,middle,few,ending,after,slip,read:{l:lichess,c:chesscom},file,scan,KIND,sans,drop,flip,FINE}})();
