// PGN file -> puzzles. Works in the page (window.PGN) and in node.
(function(root){
const HEAD=/\[\s*(\w+)\s+"((?:[^"\\]|\\.)*)"\s*\]/y;
const decode=buf=>{ // UTF-8, or Windows-1252 for older ChessBase files
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1252').decode(buf)}};
const clean=s=>s.replace(/\[%[^\]]*\]/g,' ').replace(/@@StartBracket@@/g,'(').replace(/@@EndBracket@@/g,')').replace(/@@\w+@@/g,' ').replace(/\s+/g,' ').trim();
function parse(txt){
 txt=txt.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const games=[];let g=null,i=0;const n=txt.length;
 const fresh=()=>{g={h:{},mv:[],com:{},body:false,stop:false};games.push(g)};
 const comEnd=p=>{let e=txt.indexOf('}',p);const nx=txt.indexOf('\n[Event ',p);if(e<0||(nx>=0&&nx<e&&!/\}/.test(txt.slice(p,nx))&&txt[nx-1]==='\n'))e=nx>=0?nx:n;return e};
 while(i<n){const c=txt[i];
  if(/\s/.test(c)){i++;continue}
  if(c==='%'&&(i===0||txt[i-1]==='\n')){while(i<n&&txt[i]!=='\n')i++;continue}
  if(c==='['){HEAD.lastIndex=i;const m=HEAD.exec(txt);if(m){if(!g||g.body)fresh();g.h[m[1]]=m[2].replace(/\\(.)/g,'$1');i=HEAD.lastIndex;continue}i++;continue}
  if(!g)fresh();
  if(c==='{'){const e=comEnd(i+1);g.body=true;if(!g.stop){const t=clean(txt.slice(i+1,e));if(t){const k=g.mv.length;g.com[k]=g.com[k]?g.com[k]+' '+t:t}}i=e+1;continue}
  if(c===';'){while(i<n&&txt[i]!=='\n')i++;continue}
  if(c==='('){let d=1;i++;while(i<n&&d){const x=txt[i];if(x==='{'){i=comEnd(i+1)+1;continue}if(x==='(')d++;else if(x===')')d--;i++}continue}
  if(c===')'||c==='}'||c===']'){i++;continue}
  if(c==='$'){i++;while(i<n&&/\d/.test(txt[i]))i++;continue}
  let j=i;while(j<n&&!/[\s(){}\[\];$]/.test(txt[j]))j++;
  let t=txt.slice(i,j);i=j>i?j:i+1;g.body=true;
  if(/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t))continue;
  t=t.replace(/^\d+\.*/,m=>/^0-0/.test(t)?m:'').replace(/^\.+/,'');
  if(!t||/^[!?=+\-\/∓±□]+$/.test(t)&&!/^--$/.test(t))continue;
  if(g.stop)continue;
  if(t==='--'||t==='Z0'||t==='null'){g.stop=true;continue}
  g.mv.push(t.replace(/^0-0-0/,'O-O-O').replace(/^0-0/,'O-O').replace(/[!?]+$/,''))}
 return games}
const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)+c|0}return (a>>>0).toString(36)+(b>>>0).toString(36)};
const known=s=>s&&!/^[?\s.*-]*$/.test(s)?s.trim():'';
function one(g,Chess){ // -> {p} or {skip:reason}
 if(!g.h.FEN)return{skip:g.mv.length>1?'game':'text'};
 if(!g.mv.length)return{skip:'nomoves'};
 let ch;try{ch=new Chess(g.h.FEN.trim())}catch(e){return{skip:'bad'}}
 const side=ch.turn(),u=[];
 for(const s of g.mv){let m=null;try{m=ch.move(s)}catch(e){}if(!m)break;u.push(m.from+m.to+(m.promotion||''))}
 if(!u.length)return{skip:'bad'};
 const w=known(g.h.White),b=known(g.h.Black),ev=known(g.h.ChapterName)||known(g.h.Event);
 let c,t;
 if(w&&b){c=w;t=b}else if(w||b){t=w||b;c=t.replace(/[\s#.:,(-]*\d+[\s).]*$/,'').trim()||'Puzzles'}else{t=ev;c=ev.replace(/[\s#.:,(-]*\d+[\s).]*$/,'').trim()||'Puzzles'}
 const f=g.h.FEN.trim(),m={};const cn=c.replace(/^\d+[).:]?\s*/,'');
 for(const k in g.com)if(+k<=u.length){let x=g.com[k];if(k==='0'&&/^Chapter:/i.test(x)){x=x.slice(8).trim();if(x.toLowerCase().startsWith(cn.toLowerCase()))x=x.slice(cn.length).trim()}if(x)m[k]=x.slice(0,1500)}
 const p={id:hash(f+'|'+u.join(' ')),f,u:u.join(' '),c,t:t.slice(0,120)};if(Object.keys(m).length)p.m=m;
 const o=(g.h.Orientation||'').toLowerCase()[0];if((o==='w'||o==='b')&&o!==side&&u.length>1)p.k=1;
 if(/^info(rmational)?\b/i.test(w)||/^info(rmational)?\b/i.test(b))p.info=1;
 return{p}}
async function build(txt,Chess,tick){
 const games=parse(txt),out=[],seen=new Set(),skip={game:0,text:0,nomoves:0,bad:0,dup:0};let t=Date.now();
 for(let i=0;i<games.length;i++){const r=one(games[i],Chess);
  if(r.skip)skip[r.skip]++;else if(seen.has(r.p.id))skip.dup++;else{seen.add(r.p.id);out.push(r.p)}
  if(Date.now()-t>40){tick&&tick(i/games.length);await new Promise(r=>setTimeout(r));t=Date.now()}}
 // chapters: keep them only if they really group the puzzles
 let names=[...new Set(out.map(p=>p.c))];
 if(names.length>60||names.length>1&&names.length>out.length*.5){out.forEach(p=>{if(p.t&&p.t!==p.c&&!p.t.startsWith(p.c))p.t=p.c+' – '+p.t;p.c='All puzzles'});names=['All puzzles']}
 out.forEach(p=>p.c=names.indexOf(p.c));
 return{pz:out,ch:names,skip,total:games.length}}
root.PGN={decode,parse,build};if(typeof module!=='undefined')module.exports=root.PGN;
})(typeof window!=='undefined'?window:globalThis);
