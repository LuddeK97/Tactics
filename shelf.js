// The bookshelf in the Tactics tab: every book stands with its cover out, drawn in the land of its map, and a paper tag
// on the edge of the shelf shows how far it is read. SHELF.draw(list) gives the picture and the places of the books.
// list: {land, title, done, of, tag: text instead of numbers, now: bookmark, off: rests} or 'add'. Needs art.js and maps.js.
const SHELF=(()=>{
const {f,p,st,el,g,rp,cr,clip,poly}=A,LD=MAPS.LANDS;
const fl=(L,w,h)=>{let d='';for(let y=-60;y<h+60;y+=46)for(let x=-54;x<w+60;x+=108)for(const[a,b]of[[0,0],[54,23]])d+=`M${x+a} ${y+b}l27 11.500l-27 11.500l-27 -11.500z`;return`<path d="M0 0H${w}V${h}H0z" fill="${L.a}"/>`+p(d,L.b)};
const seaC={s1:'#1a5f86',s2:'#2a86a3',foam:'#d9ece4',wv:'#2b6f97'};
const isl=d=>st(d,seaC.s1,30)+st(d,seaC.s2,15)+st(d,seaC.foam,5)+p(d,'#c08c47');
// the piece on its stone in the front of the cover
const hero=(L,me,x,y,k,pc)=>g(x,y,g(0,0,A.stone({...L.lit,ink:L.ink,sh:L.stone},null,{k:1.13}))+g(0,1,pc==='pawn'?A.pawn(me):SC.piece(pc,me,0),1.06),k);
const ART={
coast:()=>isl(cr([[210,86],[158,92],[136,112],[140,138],[172,150],[240,152],[240,86]]))+SC.wave(24,120,seaC.wv,.9)+SC.wave(104,172,seaC.wv,.9)+g(160,120,A.palmShadow(80,-12,1,'#96682f'),.7)+g(162,122,A.palm(84,-14,1),.68)+g(56,152,A.boat().s,.66),
town:()=>g(72,176,TW.churchShadow(LD.town.sh),.74)+g(72,176,TW.church(),.74)+el(146,128,15,7,LD.town.sh)+g(152,125,TW.orangeTree(0),.56),
forest:()=>[[18,128,.48],[132,118,.46],[156,134,.56]].map(([x,y,k])=>g(x,y,p('M4 3L-30 26L-46 40L-58 26L-40 18Z',LD.forest.sh)+FO.pine(112,38),k)).join('')+g(70,172,p('M0 0L-50 -42L-80 -26L-30 20Z',LD.forest.sh),.8)+g(70,170,FO.cabin(),.8),
jungle:()=>g(74,174,p('M0 0L-89 -75L-122 -58L-34 18Z',LD.jungle.sh),.7)+g(74,174,WL.pyramid(),.7)+el(146,124,22,8,LD.jungle.sh)+g(150,120,WL.plant(1,1),.5),
desert:()=>g(78,170,p('M-4 2L-88 -46L-118 -28L-34 22Z',LD.desert.sh),.72)+g(72,174,WL.hacienda(),.72)+el(146,126,20,6,LD.desert.sh)+g(152,124,WL.saguaro(),.56)};

let uid=0;const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// the title in at most three lines; a long one gets smaller letters, a very long one is cut
const cx=document.createElement('canvas').getContext('2d'),wide=(t,z)=>{cx.font=z+'px News,Georgia,serif';return cx.measureText(t).width-t.length*.5};
function fit(title){const w=String(title).trim().split(/\s+/);for(const z of[27,24,21,18.5]){const o=[''];for(const x of w){const l=o[o.length-1],y=l?l+' '+x:x;if(l&&wide(y,z)>136)o.push(x);else o[o.length-1]=y}
  if(o.length<=(z>24?2:3)&&o.every(l=>wide(l,z)<=138)||z<19){const r=o.slice(0,3).map(l=>{if(wide(l,z)<=138)return l;while(l&&wide(l+'…',z)>138)l=l.slice(0,-1);return l+'…'});if(o.length>3&&!r[2].endsWith('…'))r[2]=r[2].slice(0,-1)+'…';return[r,z]}}}
const WD={edge:'#b98154',top:'#a06d48',face:'#83553a',low:'#5d3b28',back:'#2b1b13',back2:'#33211a',side:'#6b452f'};
function cover(o,x,yb,W,H){const L=LD[o.land],k=W/168,h=H/k,id='cv'+(++uid),[t,ts]=fit(o.title);
 return `<g transform="translate(${x} ${f(yb-H)}) scale(${f(k)})"><defs><clipPath id="${id}"><path d="M4 0H163a5 5 0 0 1 5 5V${f(h)}H0V4a4 4 0 0 1 4 -4z"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.ink}" stop-opacity=".92"/><stop offset=".6" stop-color="${L.ink}" stop-opacity=".74"/><stop offset="1" stop-color="${L.ink}" stop-opacity="0"/></linearGradient></defs>`
 // shadow on the back wall and on the shelf, then the pages seen from above
 +`<path d="M-15 16L4 -6H150V${f(h)}H-15z" fill="#000" opacity=".3"/><path d="M8 -11H161L168 3H1z" fill="#e9dfca"/><path d="M7 -8H163M5.500 -5H164.500M4 -2H166" stroke="#c3b596" stroke-width="1"/>`
 +`<g clip-path="url(#${id})">${fl(L,168,h)}<g transform="translate(0 ${f(h-196)})">${ART[o.land]()}</g><path d="M0 0H168V${46+t.length*ts}H0z" fill="url(#${id}g)"/><path d="M0 0H10V${f(h)}H0z" fill="${L.ink}" opacity=".55"/><path d="M10.700 0V${f(h)}" stroke="#fff" stroke-width="1.200" opacity=".17"/><path d="M0 .8H168" stroke="#fff" stroke-width="1.600" opacity=".3"/></g>`
 +t.map((q,i)=>`<text x="20" y="${f(37+i*ts*1.03)}" font-family="News" font-size="${ts}" letter-spacing="-.5" fill="#fff">${esc(q)}</text>`).join('')
 +(o.off?`<path d="M0 -11H168V${f(h)}H0z" fill="#1b110c" opacity=".5"/>`:'')+(o.now?`<path d="M145 -9h15v40l-7.500 -7l-7.500 7z" fill="${L.lit.base}"/><path d="M156 -9h4v40l-4 -3.700z" fill="#000" opacity=".16"/>`:'')+'</g>'}
const add=(x,yb,W,H)=>`<rect x="${x+.75}" y="${yb-H+.75}" width="${W-1.5}" height="${H-1.5}" rx="3" fill="rgba(0,0,0,.16)" stroke="#d9b48f" stroke-opacity=".5" stroke-width="1.300" stroke-dasharray="5 5"/><path d="M${x+W/2} ${yb-H/2-23}v20M${x+W/2-10} ${yb-H/2-13}h20" stroke="#efe3cd" stroke-width="1.600" stroke-linecap="round"/><text x="${x+W/2}" y="${yb-H/2+20}" text-anchor="middle" font-family="Geist" font-weight="500" font-size="14.500" fill="#efe3cd">Add PGN</text>`;
function tag(x,y,W,o){const w=W-6,X=x+3,d=o.of?o.done/o.of:0,s=o.of?o.done+' / '+o.of:o.tag;return `<rect x="${X}" y="${y+1.500}" width="${w}" height="23" rx="2" fill="#2f1c12" opacity=".55"/><rect x="${X}" y="${y}" width="${w}" height="23" rx="2" fill="#efe3cd"/><text x="${X+w/2}" y="${y+(o.of?13.6:15.8)}" text-anchor="middle" font-family="Geist" font-weight="600" font-size="12" fill="#3d2417">${s}</text>`+(o.of?`<rect x="${X+8}" y="${y+17}" width="${w-16}" height="2.600" rx="1.300" fill="#cdbb9b"/><rect x="${X+8}" y="${y+17}" width="${f(d?Math.max(3,(w-16)*d):0)}" height="2.600" rx="1.300" fill="${o.bar||LD[o.land].btn}"/>`:'')}

const W=362,S=12,BW=102,G=(W-2*S-3*BW)/4,RH=160,PL=33,TP=10,HI=[134,126,134,128,134,130];
function draw(list){const R=Math.ceil(list.length/3),H=TP+R*(RH+PL),at=[];let s=`<rect width="${W}" height="${H}" rx="4" fill="${WD.side}"/>`;
 for(let r=0;r<R;r++){const y=TP+r*(RH+PL),yb=y+RH,row=list.slice(r*3,r*3+3),X=i=>S+G+i*(BW+G),cw=(W-2*S)/6;s+=`<path d="M${S} ${y}H${W-S}V${yb}H${S}z" fill="${WD.back}"/>`;for(let i=0;i<6;i++)s+=`<path d="M${f(S+i*cw)} ${y}h${f(cw-1.2)}V${yb}h-${f(cw-1.2)}z" fill="${WD.back2}"/>`;
  s+=`<path d="M${S} ${y}H${W-S}V${y+13}H${S}z" fill="#000" opacity=".34"/><path d="M${S} ${y}h9V${yb}h-9z" fill="#000" opacity=".22"/><path d="M${S} ${yb-9}H${W-S}V${yb}H${S}z" fill="${WD.low}"/>`;
  row.forEach((b,i)=>{const h=b==='add'?126:HI[(r*3+i)%6];s+=b==='add'?add(X(i),yb-4,BW,126):cover(b,X(i),yb-2,BW,h);at.push([X(i)/W,(yb-h-10)/H,BW/W,(h+12+PL)/H])});
  s+=`<path d="M0 ${yb}H${W}V${yb+PL}H0z" fill="${WD.face}"/><path d="M0 ${yb}H${W}V${yb+2.5}H0z" fill="${WD.edge}"/><path d="M0 ${yb+PL-3}H${W}V${yb+PL}H0z" fill="${WD.low}"/>`;
  row.forEach((b,i)=>{if(b!=='add')s+=tag(X(i),yb+6,BW,b)})}
 return{at,svg:`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}<path d="M0 0H${W}V${TP}H0z" fill="${WD.face}"/><path d="M0 0H${W}V2.5H0z" fill="${WD.edge}"/></svg>`}}
return{draw}})();
