// The maps of the tactics books. Every book gets a land: MAPS.build() measures its road and draws it in parts,
// still pictures plus a few things that move by themselves (live). MAPS.home() draws the small map on the start page.
// Needs art.js (A stones and pieces, SC road and pier, TW town, FO forest, WL jungle).
const MAPS=(()=>{
const {f,p,st,el,g,rp,cr,clip,poly,SX,SY}=A,S=SC,W=402,MID=201,WIDE=900;
const KTOP=103; // height of "Next" over a king: its cross stays free
const TOP=250,FOOT=330; // room above the last stone and below the first one
const tri=r=>S.tri[((r%8)+8)%8];
let lands=0; // for the names of the clip paths
const wood={pl:['#86583a','#7f5236','#8b5d3e'],gap:'#66402b',side:'#6b432d',sideD:'#54331f',edge:'#a9744c',leg:'#4b2d1e',legL:'#6b432d',ring:'#1c6488'};

const LANDS={
coast:{ink:'#0a2540',a:'#0f3b60',b:'#13466f',sh:'#0b2e4c',tint:'9,32,54',btn:'#2378bd',bar:'#419be0',stone:'#54331f',page:'7,20,34',
 lit:{base:'#419be0',rim:'#3b92d6',ridge:'#2b70b2',tl:'#3586cb',bl:'#398bd1',tr:'#205d98',br:'#205d98',mid:'#296cac'},
 dim:{base:'#2d70ad',line:'#1c548a',rim:'#2d70ad',ridge:'#20598c',tl:'#24629c',bl:'#2666a1',tr:'#184872',br:'#184872',mid:'#1c5182'},
 sign:{sh:'#96682f',legD:'#5d3b28',edge:'#5d3b28',rim:'#a9744c',face:'#efe3cd',t:'#3d2417',t2:'#8a5a3c'}},
town:{ink:'#2e0c20',a:'#4f1b37',b:'#5b2240',sh:'#3a1227',tint:'46,14,33',btn:'#c4356f',bar:'#dd4f88',stone:'#3a1227',page:'30,10,21',
 lit:{base:'#dd4f88',rim:'#d24881',ridge:'#a8356a',tl:'#c5417b',bl:'#cb457f',tr:'#8f2b59',br:'#8f2b59',mid:'#a43367'},
 dim:{base:'#a43769',line:'#7a2450',rim:'#a43769',ridge:'#842a57',tl:'#92305f',bl:'#973263',tr:'#6b2047',br:'#6b2047',mid:'#77264f'},
 sign:{sh:'#3a1227',legD:'#5d3b28',edge:'#5d3b28',rim:'#a9744c',face:'#f1e2c6',t:'#3d1728',t2:'#9c4159'}},
forest:{ink:'#17153a',a:'#1a4634',b:'#20513d',sh:'#123528',tint:'13,38,29',btn:'#6257c4',bar:'#8a80e6',stone:'#123528',page:'9,25,19',
 lit:{base:'#8a80e6',rim:'#7d73db',ridge:'#5e55b8',tl:'#7268cf',bl:'#776dd6',tr:'#4c4499',br:'#4c4499',mid:'#5a51b2'},
 dim:{base:'#6058b4',line:'#453e8b',rim:'#6058b4',ridge:'#4a4395',tl:'#534ba2',bl:'#574fa8',tr:'#3a3479',br:'#3a3479',mid:'#423b87'},
 sign:{sh:'#123528',legD:'#5d3b28',edge:'#5d3b28',rim:'#a9744c',face:'#f1e2c6',t:'#2b2140',t2:'#5e55b8'}},
jungle:{ink:'#0b2a28',a:'#2a3a17',b:'#33451c',sh:'#1c280e',tint:'22,32,11',btn:'#1c8376',bar:'#35bba9',stone:'#1c280e',page:'15,22,8',
 lit:{base:'#35bba9',rim:'#30ae9e',ridge:'#1f857a',tl:'#2aa192',bl:'#2da797',tr:'#176a62',br:'#176a62',mid:'#1e7d73'},
 dim:{base:'#258a7e',line:'#17655c',rim:'#258a7e',ridge:'#1a6b62',tl:'#20796f',bl:'#227f74',tr:'#13534c',br:'#13534c',mid:'#175f57'},
 sign:{sh:'#1c280e',legD:'#5d3b28',edge:'#5d3b28',rim:'#a9744c',face:'#f1e2c6',t:'#123c38',t2:'#1e7d73'}},
desert:{ink:'#35130b',a:'#6b301b',b:'#783820',sh:'#4d1f11',tint:'53,23,14',btn:'#c4492c',bar:'#ee7a58',stone:'#4d1f11',page:'36,15,9',
 lit:{base:'#e8694a',rim:'#dd6041',ridge:'#b3472d',tl:'#cf5637',bl:'#d45b3c',tr:'#963822',br:'#963822',mid:'#ac4129'},
 dim:{base:'#b04a30',line:'#87331e',rim:'#b04a30',ridge:'#8d3a25',tl:'#9c4029',bl:'#a1442c',tr:'#742c1a',br:'#742c1a',mid:'#81331f'},
 sign:{sh:'#4d1f11',legD:'#5d3b28',edge:'#5d3b28',rim:'#a9744c',face:'#f1e2c6',t:'#43190e',t2:'#a5452b'}}};
// a land with the colours of the two sides: me = whose pawn walks the road, opp = whose pieces stand on the big stones
const landOf=(land,me='w')=>({...LANDS[land],me,opp:me==='w'?'b':'w'});

// checkered floor as plain squares: a pattern can show thin seams when it is scaled
function floor(a,b,ox,oy,x0,y0,x1,y1){let d='';for(let j=Math.floor((y0-oy)/SY)-1;oy+(j-1)*SY<y1;j++)for(let i=Math.floor((x0-ox)/SX)-1;ox+(i-1)*SX<x1;i++)if(!(i&1)&&!(j&1))d+=`M${f(ox+i*SX)} ${f(oy+(j-1)*SY)}l${SX} ${SY}l${-SX} ${SY}l${-SX} ${-SY}z`;
 return`<path d="M${x0} ${y0}H${x1}V${y1}H${x0}z" fill="${a}"/>`+p(d,b)}

// ---------- stones. q = {n, piece, done: ''|'gold'|'green', now}; r decides light or dark; fx = parts in motion
function stone(L,q,r,fx={}){const mk=B=>{const C={...B,ink:L.ink,sh:L.stone};if((r&1)!==(B===S.GOLD||B===S.GREEN?0:1))C.line=null;return C};
 const K=q.piece?1.13:1,todo=r&1?L.dim:L.lit,win=q.done==='green'?S.GREEN:S.GOLD,gp=fx.gold??(q.done?1:0),lab=q.now||q.piece?null:q.n;let s='';
 if(fx.part==='chk')return A.check(win.chk);if(fx.part==='lit')return p(rp(A.dia(37*K,31.6*K),9),'#fff');if(fx.part==='ring')return st(rp(A.dia(37.5*K*1.3,32*K*1.3,5),11.7),q.done==='green'?'#b9ec86':'#ffd77a',3);
 if(fx.part==='fig')return A.noShadow(()=>A[q.piece](L.opp||'b'));if(fx.part==='figs')return el(0,0,20,15,'#000','opacity=".2"');
 if(fx.ring>0&&fx.ring<1){const k=fx.ring,z=1+k*.62;s+=st(rp(A.dia(37.5*K*z,32*K*z,5),9*z),q.done==='green'?'#b9ec86':'#ffd77a',f(5*(1-k)+.4),`opacity="${f((1-k)*.95)}"`)}
 if(gp<1)s+=A.stone(mk(todo),lab,{k:K,la:f(fx.num??1)});
 if(gp>0){const G=A.stone(mk(win),null,{k:K});
  if(gp>=1)s+=G;else{const X=-78+gp*160;s+=clip(poly([[-120,-60],[X+26,-60],[X-26,70],[-120,70]]),G)+clip(rp(A.dia(37*K,31.6*K),9),p(poly([[X+26,-60],[X+37,-60],[X-15,70],[X-26,70]]),'#fff6da','opacity=".85"'))}
  if(!q.piece&&!q.now){const c=fx.chk??1;if(c>0)s+=A.check(win.chk,c)}}
 if(q.piece&&fx.part!=='body'){const fall=fx.fall??(q.done?1:0);s+='<g class="fig">'+g(0,3,S.piece(q.piece,L.opp||'b',fall),1.02)+'</g>'}
 // how often the line was met: a tag on the side where the road does not go on
 if(q.met)s+=g(tri(r+1)>tri(r)?-28:28,-25,A.badge(q.met+'×',{ink:L.ink}));
 return s}
// the white frame goes round the whole stone, its side too
const sel=(L,big)=>{const K=big?1.13:1,w=43.4*K,h=37*K,t=9.5*K,x=38.6*K,y=h*(1-x/w);return st(rp([[0,-h],[x,-y],[x,t+y],[0,h+t],[-x,t+y],[-x,-y]],[11*K,6,6,11*K,6,6]),'#fff',3)};
// the same pawn in two pictures, for the jump: the body stands on 0,0 and the shadow lies there
const pawnBody=(me='w')=>g(0,-1,A.noShadow(()=>A.pawn(me)),1.02),pawnShade=()=>el(-1.5,4,21,16,'#000','opacity=".22"');
const pawnAt=(sx=1,sy=1,rot=0,z=0,me='w')=>(z>.5?el(-1.5-z*.1,4,20*(1-z*.006),15*(1-z*.006),'#000',`opacity="${f(.24*(1-z*.009))}"`):'')+`<g transform="translate(0 ${f(-1-z)}) rotate(${f(rot)}) scale(${f(1.02*sx)} ${f(1.02*sy)})">${z>.5?A.noShadow(()=>A.pawn(me)):A.pawn(me)}</g>`;

// ---------- the objects beside the road. y = middle of the bay (the road is on the other side there).
// Each gives {under, o: [[y, picture], ...], live: [...]}; land: outlines of land in the sea; low = room for a sign below
const live=(x,y,s,mv,box)=>({x,y,s,mv,box});
const sea={s1:'#1a5f86',s2:'#2a86a3',foam:'#d9ece4',wv:'#2b6f97'},sand='#96682f';
const boat=(x,y,k,d)=>{const b=A.boat();return{sea:1,under:g(x,y,g(-13,12,p(b.wl,LANDS.coast.sh,`stroke="${LANDS.coast.sh}" stroke-width="7" stroke-linejoin="round"`))+p(b.wl,sea.s2,`stroke="${sea.s2}" stroke-width="9" stroke-linejoin="round"`),k),live:[live(x,y,g(0,0,b.s,k),'bob'+(d||''),[-110*k,-190*k,220*k,250*k])]}};
const palm=(x,y,h,l,k,d)=>({sh:g(x-2,y-4,A.palmShadow(h*.9,l>0?-12:-12,1,sand),k),live:live(x,y,g(0,0,A.palm(h,l,1),k),'sway'+(d||''),[-110*k,-(h+80)*k,220*k,(h+130)*k])});
const MOD={
coast:{
 right:[
  (y,low)=>{const b=boat(low?330:322,y+(low?-8:28),low?.94:1);return low?{...b,sign:[320,y+106],land:[cr([[268,y+88],[298,y+74],[350,y+74],[WIDE,y+82],[WIDE,y+134],[340,y+130],[284,y+122],[262,y+106]])]}:b},
  (y,low)=>{const m=palm(372,y-64,96,10,.92,2);return{sign:[326,y+92],land:[cr([[300,y-126],[268,y-84],[270,y-36],[250,y+6],[232,y+52],[238,y+100],[278,y+128],[344,y+134],[WIDE,y+140],[WIDE,y-140],[360,y-146]])],
   under:m.sh+g(326,y+4,el(-26,40,40,26,sand)),o:[[y+20,g(326,y-14,A.parasol(1))]].concat(low?[]:[[y+90,g(300,y+78,A.towel(),.86)]]),live:[m.live]}},
  (y,low)=>{const m=palm(376,y+(low?64:40),84,-10,.8,3);return{sign:[326,y+104],land:[low?cr([[300,y+36],[272,y+66],[256,y+100],[276,y+128],[336,y+136],[WIDE,y+138],[WIDE,y+26],[350,y+24]]):cr([[352,y+6],[324,y+34],[326,y+66],[362,y+84],[WIDE,y+86],[WIDE,y-2],[390,y-4]])],under:m.sh,o:low?[]:[[y+62,g(350,y+58,A.star())]],live:[m.live]}}],
 left:[
  (y,low)=>{const m=palm(12,y+26,112,-10,1);return{sign:[64,y+104],land:[cr([[-WIDE,y-116],[-10,y-114],[44,y-102],[92,y-78],[118,y-38],[124,y+10],[136,y+60],[126,y+108],[82,y+132],[10,y+140],[-WIDE,y+142]])],
   under:g(66,y-18,p(A.eld(-22,6,62,34),sand))+m.sh,o:[[y-14,g(64,y-14,A.palapa(),.98)]].concat(low?[]:[[y+100,g(84,y+92,A.star())]]),live:[m.live]}},
  (y,low)=>{const m=palm(34,y+(low?14:62),104,12,.98,2),b='M0 -62C13 -46 15 -16 13 8C11.500 30 7 46 0 52C-7 46 -11.500 30 -13 8C-15 -16 -13 -46 0 -62Z';return{sign:[64,y+100],land:[cr([[-WIDE,y-74],[-4,y-78],[50,y-66],[104,y-30],[126,y+18],[134,y+70],[112,y+118],[60,y+136],[-WIDE,y+140]])],
   under:m.sh+(low?'':g(98,y+44,p(b,sand),.8,52)),o:low?[[y+30,g(104,y+26,A.star())]]:[[y+48,g(101,y+40,A.board(),.8,52)]],live:[m.live]}},
  (y,low)=>{const b=boat(76,y+(low?6:34),.84,3);return low?{...b,sign:[66,y+110],land:[cr([[-WIDE,y+88],[24,y+80],[92,y+78],[126,y+98],[118,y+126],[60,y+136],[-WIDE,y+138]])]}:b}]},
town:{
 left:[
  (y,low)=>({sign:[64,y+128],under:g(74,y+(low?56:84),TW.churchShadow(LANDS.town.sh),low?.94:1.02),o:[[y+60,g(74,y+(low?56:84),TW.church(),low?.94:1.02)]]}),
  (y,low)=>{const CO=[['#d9574f','#a93c3a'],['#e0a53c','#b47c28'],['#2f8f95','#1f6a74'],['#dd4f88','#a03567'],['#6fae5c','#4c8c50']],b=y-100;return{sign:[62,y+84],
   under:el(119,b+110,13,5,LANDS.town.sh)+el(34,y+(low?-2:62),27,13,LANDS.town.sh),
   o:[[b+106,p(rp([[124.6,b],[129.4,b],[129.4,b+106],[124.6,b+106]],1.4),'#80523a')+p(rp([[127.2,b],[129.4,b],[129.4,b+106],[127.2,b+106]],1),'#a9744c')+el(127,b-1,4,4,'#e0a53c')+el(128,b-2,2,2,'#f2c566')],[y+58,g(42,y+(low?-6:58),TW.orangeTree(0),.96)]],
   live:[live(0,b,g(0,0,TW.picado([-14,2],[126,4],17,6,CO)),'flag',[-30,-10,180,70])]}}],
 right:[
  (y,low)=>({sign:[322,y+104],under:el(316,y+(low?-6:22),80,64,LANDS.town.sh),o:[[y+50,g(326,y+(low?-18:10),TW.fountain(),1)]]}),
  (y,low)=>({sign:[318,y+98],under:g(330,y+(low?16:46),p('M0 0L-34 -29L-62 -14L-30 14L30 -12Z',LANDS.town.sh))+(low?'':el(364,y+110,24,12,LANDS.town.sh)),o:[[y+40,g(334,y+(low?16:46),TW.stall(),1.06)]].concat(low?[]:[[y+106,g(372,y+106,TW.orangeTree(1),.72)]])}),
  (y,low)=>({sign:[318,y+92],under:el(306,y+(low?16:40),27,13,LANDS.town.sh)+el(362,y-34,24,12,LANDS.town.sh),o:[[y-38,g(370,y-38,TW.orangeTree(2),.84)],[y+36,g(314,y+(low?12:36),TW.orangeTree(3),1)]]})]},
forest:{
 left:[
  (y,low)=>({river:1}),
  (y,low)=>({sign:[62,y+92],pines:low?[[40,y+22,1.04],[92,y-6,.72],[16,y-54,.8]]:[[46,y+60,1.08],[98,y+34,.72],[14,y-20,.82]],under:el(53,y+107,15,6,LANDS.forest.sh),o:[[y+107,g(58,y+106,FO.shroom(1))]]})],
 right:[
  (y,low)=>({pool:1,sign:[318,y+134]}),
  (y,low)=>({sign:[318,y+96],under:g(318,y+(low?12:36),p('M0 0L-50 -42L-80 -26L-30 20Z',LANDS.forest.sh)),o:[[y+30,g(320,y+(low?10:34),FO.cabin(),1.04)]],pines:[[386,y+(low?34:72),.8],[378,y-74,.86]]}),
  (y,low)=>({sign:[318,y+94],pines:low?[[356,y+18,1.02],[310,y-8,.74],[388,y-60,.8]]:[[352,y+62,1.06],[304,y+30,.76],[386,y-22,.84]],under:'',o:low?[]:[[y+52,g(262,y+52,FO.rock(.8))]]})]},
jungle:{
 left:[
  (y,low)=>({sign:[66,y+126],under:g(74,y+(low?62:86),p('M0 0L-89 -75L-122 -58L-34 18Z',LANDS.jungle.sh),.96),o:[[y+50,g(74,y+(low?62:86),WL.pyramid(),.96)]]}),
  (y,low)=>({sign:[62,y+92],under:el(44,y+(low?4:44),42,14,LANDS.jungle.sh)+el(54,y+110,13,5,LANDS.jungle.sh)+el(20,y-66,13,5,LANDS.jungle.sh),o:[[y-68,g(24,y-68,WL.bloom(),.9)],[y+108,g(58,y+108,WL.bloom(),.86)]],
   live:[live(50,y+(low?-6:34),g(0,0,WL.plant(1,1,0),1.02),'sway3',[-90,-90,180,130])]})],
 right:[
  (y,low)=>({sign:[320,y+104],under:el(308,y+(low?-14:14),84,64,LANDS.jungle.sh),o:[[y+44,g(320,y+(low?-24:4),WL.cenote(),.94)]]}),
  (y,low)=>({sign:[318,y+94],under:el(352,y+(low?-12:12),42,15,LANDS.jungle.sh)+el(300,y+(low?26:64),40,14,LANDS.jungle.sh),o:[[y+8,g(366,y+(low?-18:6),WL.jungleTree(),1)],[y+110,g(384,y+(low?40:108),WL.bloom(),.86)]],
   live:[live(306,y+(low?14:52),g(0,0,WL.plant(1,0,.6),.8),'sway2',[-80,-80,160,110])]})]},
desert:{
 left:[
  (y,low)=>({sign:[66,y+126],under:g(82,y+(low?40:64),p('M-4 2L-88 -46L-118 -28L-34 22Z',LANDS.desert.sh)),o:[[y+30,g(70,y+(low?46:70),WL.hacienda(),1.02)]]}),
  (y,low)=>({sign:[62,y+92],under:el(40,y+(low?16:58),34,11,LANDS.desert.sh)+el(54,y+110,11,5,LANDS.desert.sh)+(low?'':el(26,y-56,20,8,LANDS.desert.sh)),
   o:[[y+56,g(48,y+(low?12:54),WL.nopal(),1)],[y+108,g(58,y+108,WL.pot(),.72)]],live:low?[]:[live(30,y-60,g(0,0,WL.agave(1),.86),'sway2',[-50,-60,100,80])]})],
 right:[
  (y,low)=>{let u='';const o=[];for(const[a,b]of low?[[0,0],[1,0],[2,0],[1,-1],[2,-1],[3,0],[2,1],[3,1]]:[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[1,2],[2,2],[0,2],[1,-1],[2,-1],[3,0],[3,1]]){const x=262+(a+b)*27,v=y+(low?-2:0)+(b-a)*23;if(x>430)continue;u+=el(x-4,v+4,20,8,LANDS.desert.sh);o.push([v,g(x,v,WL.agave(1,Math.sin(x*.7+v)*1.4),.86)])}return{sign:[318,y+98],under:u,o}},
  (y,low)=>({sign:[318,y+96],under:g(334,y+(low?24:46),p('M10 0L-60 34L-104 20L-60 -30Z',LANDS.desert.sh)),o:[[y+36,g(340,y+(low?28:50),WL.mesa(),.92)]]}),
  (y,low)=>({sign:[318,y+94],under:el(338,y+(low?22:58),34,10,LANDS.desert.sh)+el(386,y+(low?-34:6),26,9,LANDS.desert.sh)+(low?'':el(260,y+54,20,8,LANDS.desert.sh)),o:[[y+56,g(350,y+(low?20:56),WL.saguaro(),1.04)],[y+2,g(390,y+(low?-38:2),WL.nopal(),.7)]],
   live:low?[]:[live(264,y+50,g(0,0,WL.agave(1),.86),'sway3',[-50,-60,100,80])]})]}};

// ---------- one book. rows from the bottom up: a stone, {gap} = a step with nothing on it, {gap, gate: {n, s}} = a gate with the name of the chapter
// a wooden gate over the road with the name of a chapter. A long name gets smaller letters, a very long one is cut
const GN=27,gateW=n=>Math.max(58,Math.min(n.length,GN)*5.1*Math.min(1,20/Math.max(20,Math.min(n.length,GN)))+18);
const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const gate=(L,t,land)=>{const n=t.n.length>GN?t.n.slice(0,GN-1).trim()+'…':t.n,W2=gateW(n),fs=f(15.5*20/Math.max(20,n.length)),post=(x)=>el(x-7,9,15,6,L.sh,'opacity=".75"')+(land==='coast'?st('M'+(x-9)+' 8a9 4 0 1 0 18 0a9 4 0 1 0 -18 0','#1c6488',2.4):'')+p(rp([[x-5,-80],[x+5,-80],[x+5,8],[x,11],[x-5,8]],1.5),'#7f5236')+p(rp([[x+1,-80],[x+5,-80],[x+5,8],[x+1,10]],1),'#5d3b28')+p(rp([[x-7,-86],[x+7,-86],[x+7,-78],[x-7,-78]],2),'#a9744c');
 return post(-W2+9)+post(W2-9)+g(0,-55,p(rp([[-W2,-22],[W2,-22],[W2,22],[-W2,22]],5),'#4b2d1e')+p(rp([[-W2,-24],[W2,-24],[W2,18],[-W2,18]],5),'#a9744c')+p(rp([[-W2+4,-20],[W2-4,-20],[W2-4,14],[-W2+4,14]],3),L.btn)+p(rp([[-W2+4,-20],[W2-4,-20],[W2-4,-16.500],[-W2+4,-16.500]],1),'#fff','opacity=".16"')
  +`<text x="0" y="-2" font-family="Mont" font-weight="900" font-size="${fs}" text-anchor="middle" fill="#fff">${esc(n)}</text><text x="0" y="10.500" font-family="Mont" font-weight="800" font-size="9.8" text-anchor="middle" fill="#fff" opacity=".86">${esc(t.s)}</text>`)};
// the gate stands over the road, but never outside the screen
const gateX=(x,n)=>{const w=gateW(n)+9;return Math.max(w,Math.min(W-w,x))};
// The road is long, so it is drawn in parts: build() only measures, part(y0,y1,x0,x1) draws what is seen between two heights.
// still: ground and objects, cut at the edges. road: the stones and gates that stand in this part, they may stick out. live: what moves by itself
function build(land,rows,me){const L=landOf(land,me),R=rows.length,H=TOP+(R-1)*SY+FOOT,Y=r=>H-FOOT-r*SY,X=r=>MID+tri(r)*SX,yb=Y(0)-4,ys=Y(0),ye=Y(R-1),FAR=360,ld='ld'+(++lands);
 // bays: right at rows 0, 8, 16…, left at rows 4, 12, 20…
 const bays=[],cnt={left:0,right:0};for(let r=0;r<R-1;r+=4){const side=r%8?'left':'right';bays.push({r,side,i:cnt[side]++,y:Y(r)})}
 // the river: falls in the first bay on the left, out through the bay below it
 const fill=b=>{if(b.m)return b.m;const M=MOD[land][b.side];let k=b.i%M.length,m=M[k](b.y);if(m.river&&b.r!==4)m=M[k=1](b.y);if(m.pool&&b.r)m=M[k=1+(b.r/8)%2](b.y);b.k=k;return b.m=m};
 // what stands at the two ends of the road
 let ends=null;const END=()=>{if(ends)return ends;const e={under:'',O:[],LV:[],pines:[]},{O,LV,pines}=e;
  if(land==='coast'){const m=palm(360,ys+286,104,-14,1),n=palm(52,ys+262,92,8,.9,2);e.under+=m.sh+n.sh+g(196,ys+238,A.star());LV.push(m.live,n.live)}
  if(land==='town'){e.under+=el(330,ys+256,27,13,L.sh)+el(40,ys+206,27,13,L.sh)+el(60,ye-112,27,13,L.sh)+el(330,ye-120,27,13,L.sh);O.push([ys+250,g(338,ys+250,TW.orangeTree(1),.96)],[ys+200,g(48,ys+200,TW.orangeTree(2),.9)],[ye-118,g(68,ye-118,TW.orangeTree(0),.9)],[ye-126,g(338,ye-126,TW.orangeTree(3),.9)])}
  if(land==='forest')pines.push([44,ys+210,1.05],[96,ys+190,.7],[356,ys+262,1],[306,ys+236,.74],[60,ye-108,.9],[108,ye-140,.7],[330,ye-116,1],[288,ye-150,.7]);
  if(land==='desert'){e.under+=el(330,ys+252,34,11,L.sh)+el(36,ys+214,34,10,L.sh)+el(48,ye-112,34,10,L.sh)+el(344,ye-116,26,9,L.sh)+el(110,ys+250,20,8,L.sh);O.push([ys+248,g(340,ys+248,WL.nopal(),1)],[ys+212,g(48,ys+212,WL.saguaro(),.98)],[ys+247,g(114,ys+246,WL.agave(1),.86)],[ye-114,g(60,ye-114,WL.saguaro(),.9)],[ye-120,g(350,ye-120,WL.nopal(),.8)])}
  if(land==='jungle'){e.under+=el(330,ys+246,48,16,L.sh)+el(40,ys+216,40,14,L.sh)+el(50,ye-114,42,14,L.sh)+el(336,ye-112,42,14,L.sh);LV.push(live(340,ys+232,g(0,0,WL.plant(1,1,1.7),1.02),'sway',[-90,-90,180,130]),live(46,ys+204,g(0,0,WL.plant(1,0,2.6),.9),'sway2',[-90,-90,180,130]));O.push([ye-124,g(56,ye-124,WL.plant(1,0,.3),.9)],[ye-120,g(344,ye-120,WL.jungleTree(),.9)])}
  return ends=e};
 const part=(y0,y1,x0,x1)=>{const near=(y,d=FAR)=>y>y0-d&&y<y1+d,mine=y=>y>=y0&&y<y1,BY=bays.filter(b=>near(b.y)),e=near(ys,700)||near(ye,500)?END():null,O=[],LV=[],shore=[],pines=[];let s=floor(L.a,L.b,MID,yb,x0,y0,x1,y1),under='',over='',dry='';
  for(const b of BY){const m=fill(b);if(m.land)shore.push(...m.land);if(m.under){if(land==='coast'&&!m.sea)dry+=m.under;else under+=m.under}if(m.o)O.push(...m.o);if(m.live)LV.push(...m.live);if(m.pines)pines.push(...m.pines)}
  // the rows of the road that can be seen here, with some to spare. The colours of the planks go by the place in the whole road
  const ra=Math.floor((yb-y1)/SY)-3,rb=Math.ceil((yb-y0)/SY)+3;
  if(land==='coast'){if(e)dry+=e.under;
   // the road starts on one beach and ends on another
   if(y0<ye+60)shore.unshift(cr([[-WIDE,ye-100],[40,ye-96],[110,ye-116],[180,ye-104],[250,ye-122],[330,ye-106],[W+WIDE,ye-112],[W+WIDE,-260],[-WIDE,-260]]));
   if(y1>ys-60)shore.unshift(cr([[-WIDE,ys+92],[0,ys+90],[52,ys+104],[98,ys+142],[146,ys+172],[204,ys+168],[262,ys+142],[318,ys+142],[368,ys+162],[W+WIDE,ys+168],[W+WIDE,H+260],[-WIDE,H+260]]));
   const cells=[];for(let r=Math.max(-2,ra);r<=Math.min(R,rb);r++)cells.push([tri(r),r]);const P=S.pier(cells,yb,wood,null,Math.max(-2,ra)+2);
   for(let k=0;k*92<H-420;k++){const r=k*2.05+1;if(!near(Y(r)+24,20))continue;const x=tri(Math.round(r))>0?[40,132][k%2]:[372,268][k%2];s+=S.wave(x,Y(r)+24,sea.wv,.9)}
   for(const d of shore)s+=st(d,sea.s1,44);for(const d of shore)s+=st(d,sea.s2,22);for(const d of shore)s+=st(d,sea.foam,6.4);
   if(shore.length){const id=ld+'_'+Math.round(y0+999);s+=`<clipPath id="${id}"><path d="${shore.join('')}"/></clipPath><g clip-path="url(#${id})">`+floor('#b98643','#c4914c',MID,yb,x0,y0,x1,y1)+shore.map(d=>st(d,sand,9,'opacity=".45"')).join('')+dry+'</g>'}
   s+=g(-9,16,`<g opacity=".55">${cells.map(([a,r])=>{const[x,y]=S.xy(a,r,yb);return p(poly(A.dia(54,46.2,y,x)),L.sh)}).join('')}</g>`);
   over=P.post+P.s}
  if(land==='forest'){const w={a:'#1f7f9c',b:'#2a90ab',c:'#49adc0',l:'#8fd6de',bk:'#143c36',bk2:'#2d6a4a'};
   for(const b of BY)if(fill(b).river){const y=b.y,d=y-340,q=(x,v)=>[x,v+d],river=cr([[-WIDE,350+d],q(-20,346),q(40,338),q(104,340),q(142,356),q(176,378),q(220,404),q(262,436),q(300,462),q(344,479),q(400,494),q(470,508),q(620,530),[W+WIDE,540+d],[W+WIDE,640+d],q(620,628),q(480,604),q(410,586),q(350,568),q(300,544),q(256,508),q(214,474),q(172,446),q(136,428),q(96,424),q(40,430),q(-20,424),[-WIDE,430+d]]);
    under+=g(0,7,p(river,w.bk,`stroke="${w.bk}" stroke-width="7" stroke-linejoin="round"`))+st(river,w.bk2,13)+p(river,w.bk)+clip(river,g(0,8,floor(w.a,w.b,MID,yb,-WIDE,y-120,W+WIDE,y+330))+g(0,8,st(river,w.c,8,'opacity=".7"')));
    for(const[x,v,k]of[[262,478,1],[352,520,1],[330,548,.8],[118,398,.9],[30,404,.8]])under+=S.wave(x,v+d,w.l,k);
    const r0=Math.round((yb-y)/SY),cells=[1,2,3].map(k=>r0-4+k).map(r=>[tri(r),r]),wd={...wood,pl:['#8f6240','#875b3a','#94673f'],gap:'#6b4529',edge:'#b57f50',ring:'#49adc0'},P=S.pier(cells,yb,wd,river);
    under+=clip(river,g(-9,20,cells.map(([a,r])=>{const[x,v]=S.xy(a,r,yb);return p(poly(A.dia(54,46.2,v,x)),'#17607a','opacity=".7"')}).join('')));over+=P.post+P.s;
    O.push([y-280,g(56,y+16,FO.falls(),.98)+g(56,y+16,FO.foam(),.98)],[y+158,g(292,y+158,FO.rock(.8))],[y+96,g(24,y+96,FO.rock(.9))])}}
  if(e){if(land!=='coast')under+=e.under;O.push(...e.O);LV.push(...e.LV);pines.push(...e.pines)}
  for(const[x,y,k]of pines){under+=g(x,y,p('M4 3L-30 26L-46 40L-58 26L-40 18Z',L.sh),k);O.push([y,g(x,y,FO.pine(112,38),k)])}
  O.sort((a,b)=>a[0]-b[0]);
  let road='';for(let r=Math.min(R-1,rb);r>=Math.max(0,ra);r--){const q=rows[r];if(!mine(Y(r)))continue;if(!q.gap)road+=`<g data-r="${r}" transform="translate(${f(X(r))} ${f(Y(r)-4)})">${stone(L,q,r)}</g>`;else if(q.gate)road+=g(gateX(X(r),q.gate.n),Y(r)-4,gate(L,q.gate,land))}
  return{still:s+under+over+O.map(q=>q[1]).join(''),road,live:LV.filter(l=>mine(l.y))}};
 return{L,H,X,Y,part,bay:r=>{const b=bays[r/4];return b?fill(b)&&b.k:-1}}}

// ---------- the small map on the start page: the next stone and what comes after it, drawn for the space it has.
// at(i) gives the stone i steps from the pawn (null = no stone there)
function home(land,at,up=4,par=0,nb=0,me='w'){const L=landOf(land,me),DX=34,y0=300,y1=y0-4,ph=5,c=r=>S.tri[((r+ph)%8+8)%8],X=MID+DX;let s=floor(L.a,L.b,X+SX,y1,-WIDE,-420,W+WIDE,700);
 if(land==='coast'){const cells=[];for(let r=-3;r<=16;r++)cells.push([c(r),r]);const P=S.pier(cells,y1,wood),d=cr([[352,120],[332,150],[324,184],[336,218],[368,240],[430,244],[470,200],[430,110]]);
  s+=st(d,sea.s1,40)+st(d,sea.s2,20)+st(d,sea.foam,6)+p(d,'#c08c47')+clip(d,g(370,222,A.palmShadow(66,-8,.8,sand)));for(const[x,y]of[[40,190],[60,346],[258,206],[214,338]])s+=S.wave(x,y,sea.wv);
  s+=g(DX,0,g(-9,16,`<g opacity=".55">${cells.map(([a,r])=>{const[x,y]=S.xy(a,r,y1);return p(poly(A.dia(54,46.2,y,x)),L.sh)}).join('')}</g>`)+P.post+P.s);const b=boat(74,278,.7);s+=g(372,222,A.palm(66,-8,.8))+b.under+g(74,278,b.live[0].s)}
 if(land==='town')s+=g(74,328,TW.churchShadow(L.sh),.72)+g(74,328,TW.church(),.72)+el(350,252,26,12,L.sh)+g(364,244,TW.orangeTree(0),.84);
 if(land==='forest')s+=g(80,330,p('M0 0L-50 -42L-80 -26L-30 20Z',L.sh),.9)+[[24,232,.7],[376,232,.86],[340,196,.62]].map(([x,y,k])=>g(x,y,p('M4 3L-30 26L-46 40L-58 26L-40 18Z',L.sh)+FO.pine(112,38),k)).join('')+g(82,328,FO.cabin(),.9)+g(24,346,FO.pine(112,38),.6);
 if(land==='desert')s+=g(84,322,p('M-4 2L-88 -46L-118 -28L-34 22Z',L.sh),.8)+g(74,326,WL.hacienda(),.8)+el(352,240,30,9,L.sh)+g(364,238,WL.saguaro(),.86)+el(318,262,18,7,L.sh)+g(322,259,WL.agave(1),.78);
 if(land==='jungle')s+=g(78,330,p('M0 0L-89 -75L-122 -58L-34 18Z',L.sh),.7)+g(78,330,WL.pyramid(),.7)+el(362,238,40,14,L.sh)+g(368,230,WL.plant(1,1),.86)+g(330,250,WL.bloom(),.7);
 let road='';for(let r=up;r>=-1;r--){const q=at(r);if(!q)continue;road+=g(X+c(r)*SX,y0-r*SY-4,stone(L,r===up?{...q,n:null}:q,(r+par)&1))}
 const px=X+c(0)*SX;return{L,svg:s+road+g(px,y0-1,pawnAt(1,1,0,0,me)),pawn:[px,y0],bubble:nb?S.bubble(X+c(1)*SX,y0-SY-KTOP,L.ink):S.bubble(px,y0-70,L.ink)}}

// ---------- pictures for the pages: chapter cards and the puzzle corner
const GR={a:'#16181b',b:'#1e2125',ink:'#0d0e10',sh:'#0c0d0f'},GS={base:'#585e67',line:'#3b4047',rim:'#555b64',ridge:'#41464d',tl:'#4c525a',bl:'#4f555d',tr:'#31353b',br:'#31353b',mid:'#3d4249',ink:GR.ink,sh:GR.sh},GG={...S.GOLD,ink:GR.ink,sh:GR.sh,line:null};
// queen on a gold stone, the king lies on the next one; and three gold stones for a finished day
const mate=()=>g(310,60,g(0,0,A.stone(GS,null,{k:1.13}))+g(0,3,S.piece('king','b',1),1.02)+g(-SX,SY,A.stone({...S.GOLD,ink:GR.ink,sh:GR.sh},null,{k:1})+g(0,3,A.queen('w'),1.02)),.84);
const three=()=>g(308,65,[1,0,-1].map(i=>g(i*SX,-i*SY,A.stone({...S.GOLD,ink:GR.ink,sh:GR.sh},'check'))).join(''),.7);
const tiles=(w,h,oy)=>`<svg preserveAspectRatio="xMidYMin slice" viewBox="0 0 ${w} ${h}">${floor(GR.a,GR.b,w/2+89,oy,0,0,w,h)}</svg>`;
// a stack of n stones, on the floor at 0 0. top: what is written on the upper one. The stones below show only their side
const GOLD={...S.GOLD,ln:'#b27a26',ink:GR.ink,sh:GR.sh};
function stack(B,n,k,top,kk){const w=37.5*k,h=32*k,t=9.5*k,r=[9*k,8*k,9*k,8*k],xe=w-4*k*w/Math.hypot(w,h),D=(y,c)=>p(rp([[0,y-h],[w,y],[0,y+h],[-w,y]],r),c),R=(a,b,c)=>p(`M${f(-xe)} ${f(a)}H${f(xe)}V${f(b)}H${f(-xe)}Z`,c);let s=el(-5*k,(t+5)*1,w*1.12,h*1.06,'#000','opacity=".26"');
 for(let i=0;i<n-1;i++){const y=-i*t;s+=D(y+t,B.base)+R(y,y+t,B.base)+D(y+t*.55,B.ln||B.ridge)+R(y+t*.2,y+t*.55,B.ln||B.ridge)+D(y+t*.2,B.base)+R(y,y+t*.2,B.base)}
 const y=-(n-1)*t;s+=g(0,y,A.stone({...B,line:B.ln||B.ridge,sh:'none'},top??null,{k}));
 const yx=h*(1-xe/w);return s+p(`M0 ${f(y+h)}L${f(xe)} ${f(y+yx)}V${f(t+yx)}L0 ${f(t+h)}Z`,'#000','opacity=".2"')}
const pawnOn=(n,k,q=k)=>g(0,-(n-1)*9.5*k+1,A.pawn('w'),q);
// the picture by the title: three stacks that climb, the pawn on the highest
const climb=()=>{const k=.58;return[[250,112,1],[298,107,3],[346,102,5]].map(([x,y,n],i)=>g(x,y,stack(i>1?GOLD:GS,n,k)+(i>1?pawnOn(n,k,.84):''))).join('')};
const isle=d=>st(d,sea.s1,30)+st(d,sea.s2,15)+st(d,sea.foam,5)+p(d,'#c08c47');
const CARD={
coast:()=>{const b=boat(252,122,.82);return isle(cr([[318,-30],[306,14],[322,46],[356,62],[420,60],[420,-40]]))+S.wave(196,60,sea.wv)+S.wave(330,140,sea.wv)+S.wave(176,132,sea.wv)+g(346,50,A.palm(74,-10,.8))+b.under+g(252,122,b.live[0].s)},
town:()=>g(262,158,TW.churchShadow(LANDS.town.sh),.76)+g(262,158,TW.church(),.76),
forest:()=>{const d=cr([[180,176],[212,150],[262,138],[330,140],[400,132],[400,220],[180,220]]);return p(d,'#143c36','stroke="#2d6a4a" stroke-width="8"')+p(d,'#2a90ab')+S.wave(330,160,'#8fd6de')+g(262,140,FO.falls()+FO.foam(),.84)+g(344,64,FO.pine(),.62)+g(180,96,FO.pine(),.6)},
desert:()=>g(262,150,p('M-4 2L-88 -46L-118 -28L-34 22Z',LANDS.desert.sh),.86)+g(252,152,WL.hacienda(),.86)+el(346,146,22,7,LANDS.desert.sh)+g(348,144,WL.saguaro(),.6),
jungle:()=>g(262,158,p('M0 0L-89 -75L-122 -58L-34 18Z',LANDS.jungle.sh),.72)+g(262,158,WL.pyramid(),.72)+g(350,100,WL.plant(1,1),.6)};
const cardPic=land=>`<svg viewBox="0 0 362 172" preserveAspectRatio="xMaxYMid slice">${floor(LANDS[land].a,LANDS[land].b,181,96,-400,0,362,172)}${CARD[land]()}</svg>`;
return{climb,bookStone:L=>'<svg viewBox="-42 -36 84 84">'+A.stone({...LANDS[L].lit,ink:LANDS[L].ink,sh:'rgba(0,0,0,.3)'},null,{k:1})+'</svg>',KTOP,LANDS,landOf,build,home,stone,sel,pawnAt,pawnBody,pawnShade,tri,W,MID,SX,SY,FOOT,mate,three,tiles,cardPic,bubble:(L,dx)=>S.bubble(0,0,L.ink,1,dx)}})();
