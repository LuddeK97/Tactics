// A book as a road through lands. One land per chapter, one stone per stop (up to five puzzles), a king at the end of every chapter.
// Lands you have not reached lie under clouds. Everything on the ground is one drawing, props.webp, drawn once and kept.
const BookMap=(()=>{
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,DX=58,DY=35.7,W0=402,TOP=330,BOT=330,GZ=11,UC=.94,PAD=230,INK='#271a2e';
// g: the ground's two tones, side: the step up to it, deep: behind the text, s: its stones
const LANDS=[
 {id:'O',g:['#c47a3f','#b96f37'],side:'#8a4a28',deep:'#3f2013',air:'leaf',trees:['autumn0','autumn1','autumn2'],big:['books','tent','fans'],bits:['shroomO','tuftO','pumpkin','rockO','flowO','stump','tuftO']},
 {id:'V',g:['#6d5ac6','#6250b8'],side:'#3f3288',deep:'#221a4f',air:'fire',trees:['pine0','pine1'],big:['clock','pieces','crystalV'],bits:['shroomV','tuftV','rockV','tuftV','stump','rockV']},
 {id:'T',g:['#2d99a5','#258c99'],side:'#175f70',deep:'#0c3540',air:'bubble',trees:['palm0','palm1'],big:['chest','sandcastle','crystalT'],bits:['shell','lily','tuftT','rockT','tuftT','lily']},
 {id:'R',g:['#c05a85','#b3507a'],side:'#7d3158',deep:'#43162f',air:'petal',trees:['bloom0','bloom1'],big:['fountain','table','trophy'],bits:['flowR','tuftR','rockR','flowR','bush','tuftR']},
 {id:'B',g:['#7fabea','#73a0e2'],side:'#4570b6',deep:'#1b3765',air:'flake',trees:['snow0','snow1'],big:['snowman','igloo','crystalB'],bits:['gift','drift','rockB','tuftB','drift','rockB']},
 {id:'G',g:['#68ab57','#5d9f4e'],side:'#3d7238',deep:'#173d20',air:'fly',trees:['green0','green1','fir'],big:['castle','windmill','haybale'],bits:['flowG','tuftG','rockG','flowG2','bush','tuftG']}];
const PIC={"castle":[2,2,204,337,93,269.2],"kingUp":[209,2,131,293,65.8,289.9],"table":[343,2,338,283,170,192.2],"books":[684,2,281,260,141,174.2],"kingslab":[968,2,371,260,186,145.3],"kingwon":[2,342,371,260,186,145.3],"palm0":[376,342,175,254,52.6,237.2],"fan0":[554,342,138,249,68.8,241.9],"autumn1":[695,342,172,246,90.7,223.2],"bloom1":[870,342,172,246,90.7,223.2],"green1":[1045,342,172,246,90.7,223.2],"windmill":[1220,342,192,245,83.3,201.1],"autumn0":[1415,342,178,243,93.7,220.2],"autumn2":[2,605,178,243,93.7,220.2],"bloom0":[183,605,178,243,93.7,220.2],"green0":[364,605,181,243,93.7,220.2],"sandcastle":[548,605,238,243,119,166.2],"trophy":[789,605,196,243,98.3,203.1],"fan2":[988,605,144,242,71.8,237.9],"fan1":[1135,605,140,241,68.8,237.9],"fir":[1278,605,178,241,87.9,207],"pine0":[2,851,178,241,87.9,207],"snow0":[183,851,178,241,87.9,207],"kingDown":[364,851,118,240,58.8,236.9],"lantern":[485,851,84,235,42.4,217.1],"snowman":[572,851,165,232,76.3,211.1],"chest":[740,851,222,228,130.3,174.1],"tent":[965,851,249,227,116.3,155.1],"pieces":[1217,851,178,223,104.4,173.1],"board":[2,1095,378,220,189.4,200.4],"fountain":[383,1095,186,216,93.3,158.1],"clock":[572,1095,225,214,111.3,145.1],"palm1":[800,1095,172,209,122.6,192.2],"pine1":[975,1095,178,201,87.9,167],"snow1":[1156,1095,178,201,87.9,167],"slabB":[2,1318,265,189,132.6,106.7],"slabDone":[270,1318,265,189,132.6,106.7],"slabDue":[538,1318,265,189,132.6,106.7],"slabG":[806,1318,265,189,132.6,106.7],"slabO":[1074,1318,265,189,132.6,106.7],"slabR":[2,1510,265,189,132.6,106.7],"slabT":[270,1510,265,189,132.6,106.7],"slabV":[538,1510,265,189,132.6,106.7],"crystalB":[806,1510,95,185,43.4,161.1],"crystalT":[904,1510,95,185,43.4,161.1],"crystalV":[1002,1510,95,185,43.4,161.1],"cloud0":[1100,1510,330,172,160.6,132.5],"igloo":[2,1702,215,169,105.3,100.1],"cloud1":[220,1702,267,145,131.6,115.5],"sign":[490,1702,123,142,62.4,124.1],"fire":[616,1702,113,113,56.9,79],"pawnD":[732,1702,77,111,39.1,83.9],"haybale":[812,1702,168,101,95.4,66.1],"bush":[983,1702,106,89,53.1,64.9],"gift":[1092,1702,120,86,60.1,58.9],"flowG":[1215,1702,75,82,30.1,65.9],"flowG2":[1293,1702,75,82,30.1,65.9],"flowO":[1371,1702,75,82,30.1,65.9],"flowR":[1449,1702,75,82,30.1,65.9],"stump":[2,1874,85,80,40.1,48.9],"lily":[90,1874,96,72,45.1,37.9],"rockB":[189,1874,98,67,51.1,34.9],"rockG":[290,1874,98,67,51.1,34.9],"rockO":[391,1874,98,67,51.1,34.9],"rockR":[492,1874,98,67,51.1,34.9],"rockT":[593,1874,98,67,51.1,34.9],"rockV":[694,1874,98,67,51.1,34.9],"shroomO":[795,1874,88,65,43.1,45.9],"shroomV":[886,1874,88,65,43.1,45.9],"tuftB":[977,1874,45,65,21.1,48.9],"tuftG":[1025,1874,45,65,21.1,48.9],"tuftO":[1073,1874,45,65,21.1,48.9],"tuftR":[1121,1874,45,65,21.1,48.9],"tuftT":[1169,1874,45,65,21.1,48.9],"tuftV":[1217,1874,45,65,21.1,48.9],"drift":[1265,1874,98,61,51.1,27.9],"pumpkin":[1366,1874,107,60,52.1,46.9],"shell":[1476,1874,93,46,44.1,23.9]},IMG=new Image();let ready=false;IMG.onload=()=>{ready=true;redraw()};IMG.src='props.webp';const Z=1/3;
const mixc=(a,b,t)=>Toon.mix(a,b,t);
let c,box,cv,ctx,buf,bx,CAM=0,TOPB=0,W=0,H=0,K=1,D=1,M=null,road=null,me=0,walk=null,look=null,tall=80,t=0,last=0,raf=0,blink=2,happy=0,sp=[],onPick=()=>{},onLand=()=>{},land=-1;
const rnd=(a,b,n)=>{const v=Math.sin(a*127.1+b*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
// ---------- the road: it turns at both sides, a new land begins on a stretch to the upper right ----------
function build(ns){let a=0,b=0,d='a';const tiles=[],edges=[],path=[],X=()=>a-b-2,step=()=>{if(d==='a'&&X()>=2)d='b';else if(d==='b'&&X()<=-2)d='a';d==='a'?a++:b++;path.push({a,b})},put=(k,i,test)=>{const q=path[path.length-1];Object.assign(q,{k,i,test,x:X(),p:path.length-1});tiles.push(q)};path.push({a,b});
 ns.forEach((n,k)=>{if(k){do step();while(!(d==='a'&&X()<=0&&X()>=-1));edges.push(a);step()}for(let i=0;i<=n;i++){put(k,i,i===n);if(i<n)step()}});
 const max=Math.max(...tiles.map(q=>q.a+q.b));return{tiles,edges,path,max,h:TOP+max*DY+BOT}}
const at=(k,i)=>road.tiles.find(q=>q.k===k&&q.i===i),spotOf=q=>q&&q.test?[-24,9]:[0,3],pos=(a,b)=>[W/K/2+(a-b-2)*DX,TOP+(road.max-a-b)*DY-CAM/K];
const landAt=a=>road.edges.filter(e=>a>=e-.5).length;
// ---------- what stands beside the road. Every thing: name, place from the middle of the road map, half its width, its height ----------
const SIZE={books:[47,62],tent:[45,70],fans:[42,78],clock:[36,68],pieces:[29,70],crystalV:[17,58],crystalT:[17,58],crystalB:[17,58],chest:[37,72],sandcastle:[40,76],fountain:[31,68],table:[56,84],trophy:[32,78],snowman:[27,74],igloo:[36,54],castle:[33,106],windmill:[31,78],haybale:[27,34],lantern:[13,74],board:[62,72]},TREE=[27,80];
function furnish(){const T=road.tiles.map(q=>({x:(q.a-q.b-2)*DX,y:-(q.a+q.b)*DY,w:q.test?64:45,h:q.test?41:29})),out=[],near=y=>T.filter(q=>Math.abs(q.y-y)<170);
 // a thing may hide no stone, and no stone may hide it
 const free=(x,y,w,h,L)=>{for(const q of L){for(let i=0;i<14;i++){const a=i*Math.PI/7,X=x+Math.sin(a)*w*.92-q.x,Y=y-h*.44+Math.cos(a)*h*.55-q.y-3;if(Math.abs(X)/q.w+Math.abs(Y)/q.h<1.080)return false}const Y=y-h*.44-q.y;if(Math.abs(x-q.x)<w*.5&&Math.abs(Y)<h*.4)return false}return true};
 const apart=(x,y,w,f)=>out.every(o=>Math.hypot(x-o.x,(y-o.y)/.66)>(w+o.w)*f),A=(x,y)=>(x/DX-(y-GZ)/DY+2)/2,off=(x,y)=>Math.min(9,...road.edges.map(e=>Math.abs(A(x,y)-e+.5)));
 const clear=(x,y,w,h)=>!out.some(o=>o.big&&Math.abs(x-o.x)<w+o.w*.92&&y>o.y-o.h*.9&&y-h<o.y+8);
 const add=(n,x,y,w,o={})=>out.push({n,x,y,w,k:landAt(A(x,y)),s:1,...o});let n=0;const count={};
 // lamps where the road goes into the next land
 road.edges.forEach((e,i)=>{const b=at(i+1,0).b,a=e-.16,B=b-1.050;add('lantern',(a-B-2)*DX,-(a+B)*DY+GZ,13,{s:.86,big:1,h:66})});
 // a board with the chapter's name at the first stone of every land
 M.lands.forEach((l,k)=>{const q=at(k,0),X=(q.a-q.b-2)*DX,Y=-(q.a+q.b)*DY;add('board',k?X-118:X+122,k?Y-6:Y+62,64,{h:72,big:1,name:l.name})});
 // one big thing in the open side of every bend
 for(const q of road.tiles){if(Math.abs(q.x)!==2)continue;const L=LANDS[q.k%LANDS.length],r=q.x>0,j=count[q.k]=(count[q.k]===undefined?Math.floor(q.k/LANDS.length):count[q.k]+1),Y0=-(q.a+q.b)*DY;
  let done=false;for(let m=0;m<3&&!done;m++){const N=L.big[(j+m)%L.big.length],[w,h]=SIZE[N];for(const dy of[h*.42,h*.42-22,h*.42+22,h*.42-44,h*.42+44,h*.42+66,h*.42-66]){for(const dx of[112,126,98,140]){const x=r?-dx:dx,y=Y0+dy;if(landAt(A(x,y))===q.k&&off(x,y)>.75&&off(x,y-h)>.1&&free(x,y,w,h,near(y))&&apart(x,y,w,.95)&&clear(x,y,w,h)){add(N,x,y,w,{big:1,h});done=true;break}}if(done)break}}}
 // trees, mostly along the sides, then small things
 const y1=-road.max*DY-330,y0=360;for(let y=y0,i=0;y>y1;y-=23,i++)for(let j=0;j<3;j++){const side=rnd(i,j,1)<.72,x=side?(rnd(i,j,2)<.5?-1:1)*(140+rnd(i,j,3)*70):(rnd(i,j,3)-.5)*280,Y=y+rnd(i,j,4)*16,k=landAt(A(x,Y));if(k>=M.lands.length)continue;const L=LANDS[k%LANDS.length],s=.74+rnd(i,j,5)*.3;if(off(x,Y)>.42&&free(x,Y,TREE[0]*s,TREE[1]*s,near(Y))&&apart(x,Y,TREE[0]*s,.92)&&clear(x,Y,TREE[0]*s*.8,TREE[1]*s*.9))add(L.trees[Math.floor(rnd(i,j,6)*L.trees.length)],x,Y,TREE[0]*s*.8,{s})}
 for(let y=y0,i=0;y>y1;y-=17,i++)for(let j=0;j<4;j++){if(rnd(i,j,11)<.34)continue;const x=(rnd(i,j,12)-.5)*400,Y=y+rnd(i,j,13)*14,k=landAt(A(x,Y)),L=LANDS[Math.min(k,M.lands.length-1)%LANDS.length];if(off(x,Y)>.34&&free(x,Y,13,17,near(Y))&&apart(x,Y,15,1.450)&&clear(x,Y,11,14))add(L.bits[Math.floor(rnd(i,j,14)*L.bits.length)],x,Y,13,{s:.8+rnd(i,j,15)*.25,bit:1})}
 road.things=out.sort((p,q)=>p.y-q.y);
 // clouds over the lands ahead
 road.clouds=[];for(let y=y0-300,i=0;y>y1-200;y-=39,i++)for(let j=0;j<3;j++){const x=(j-1)*150+(rnd(i,j,21)-.5)*110+(i&1?46:-30),Y=y+(rnd(i,j,22)-.5)*26;if(rnd(i,j,23)<.2)continue;road.clouds.push({x,y:Y,k:landAt(A(x,Y+26)),d:off(x,Y+14),s:.86+rnd(i,j,24)*.42,n:rnd(i,j,25)<.5?'cloud0':'cloud1'})}}
// ---------- drawing ----------
const poly=(p,f,s,w)=>{c.beginPath();for(const q of p)c.lineTo(q[0],q[1]);c.closePath();if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.lineJoin='round';c.stroke()}},dia=(x,y,w,h)=>[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],oval=(x,y,rx,ry,f)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fillStyle=f;c.fill()};
const pic=(n,x,y,s=1)=>{const p=PIC[n];if(!ready||!p)return;s*=Z;c.drawImage(IMG,p[0],p[1],p[2],p[3],x-p[4]*s,y-p[5]*s,p[2]*s,p[3]*s)};
const glow=(x,y,r,col,q=1)=>{c.save();c.translate(x,y);c.scale(1,q);const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba('+col+')');g.addColorStop(1,'rgba('+col.replace(/[^,]+$/,'0')+')');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()};
const SHADE='rgba(40,20,74,.24)',lit=k=>M.lands[k].lit;
// the shadow falls to the lower left, flat like the rest
const thing=(o,x,y)=>{const w=(SIZE[o.n]||(o.bit?[11]:[TREE[0]*.8]))[0]*o.s;if(o.n==='board')oval(x-8,y+2,58,8,SHADE);else if(o.n!=='lily')oval(x-w*.2,y+1,w*(o.bit?1:1.050),w*(o.bit?.5:.56),SHADE);if(o.n==='lantern'){glow(x,y-58*o.s,46,'255,224,140,.4')}if(o.n==='fans'){pic('fan2',x+22,y-14);pic('fan0',x-20,y-7);pic('fan1',x+3,y+7);return}pic(o.n,x,y,o.s);if(o.n==='board')write(o.name,x,y-34)};
// text on a board, in one or two lines
function write(s,x,y){const f=z=>c.font='600 '+z+'px News,Georgia,serif',R=106;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#4a2c1c';let z=18,L=[s];f(z);if(c.measureText(s).width>R){const w=s.split(' ');let best=1e9;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),m=Math.max(c.measureText(a).width,c.measureText(b).width);if(m<best){best=m;L=[a,b]}}if(L.length>1)z=15}f(z);const m=Math.max(...L.map(l=>c.measureText(l).width));if(m>R)f(z*R/m);L.forEach((l,i)=>c.fillText(l,x,y+(i-(L.length-1)/2)*15.500))}
const label=(s,x,y,z)=>{c.font='800 '+z+'px Geist,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='rgba(39,26,46,.78)';c.lineWidth=z*.24;c.strokeText(s,x,y);c.fillStyle='#fff';c.fillText(s,x,y)};
const tick=(x,y)=>{c.lineCap=c.lineJoin='round';for(const [w,f] of[[9.500,'rgba(39,26,46,.78)'],[5.400,'#fff']]){c.beginPath();c.moveTo(x-11,y);c.lineTo(x-3,y+7);c.lineTo(x+12,y-7.500);c.lineWidth=w;c.strokeStyle=f;c.stroke()}};
function stone(q,x,y,num=1){const S=M.lands[q.k],L=LANDS[q.k%LANDS.length];if(q.test){poly(dia(x-6,y+20,64,40),SHADE);pic(S.won?'kingwon':'kingslab',x,y+13.500);if(S.won){c.save();c.translate(x-6,y+4);c.rotate(1.250);pic('kingDown',0,0,.94);c.restore()}else{oval(x+14,y-7,20,11,SHADE);pic('kingUp',x+18,y-7,1.050)}return}
 const o=S.stops[q.i],done=o.on>=o.n,due=o.due;poly(dia(x-5,y+16,45,28),SHADE);pic(due?'slabDue':done?'slabDone':'slab'+L.id,x,y+GZ);
 // one lamp for every puzzle of the stop
 for(let j=0;j<o.n;j++){const u=(j+.5)/o.n*2-1,X=x+u*40,Y=y+26*(1-Math.abs(u))+6.500;oval(X,Y,2.900,3.1,'rgba(39,26,46,.6)');oval(X,Y,2,2.200,j<o.on?'#ffe27a':'rgba(255,255,255,.2)')}
 if(num<=0)return;c.globalAlpha=num;if(due){oval(x-2,y+5,10,5,SHADE);pic('pawnD',x,y+7)}else if(done)tick(x,y);else label(q.i+1,x,y+1,24);c.globalAlpha=1}
let live=new Set();
// which stones move by themselves: the one below the figure and the ones it will jump to. They are drawn in every frame, not on the sheet
function still(){const cam=camNow(),was=CAM;live=new Set([road.sel,tileAt(me)]);let top=cam-PAD;if(walk)for(const q of[walk.from,walk.to,...walk.route])live.add(q);if(walk&&!walk.free||pan){const g=(pan?pan.to:walk.goal)-cam;top=Math.abs(g)<2*PAD-20?cam+g/2-PAD:g>0?cam-12:cam-2*PAD+12}live.delete(undefined);live.delete(null);CAM=TOPB=Math.round(top*D)/D;c=bx;c.setTransform(D*K,0,0,D*K,0,0);c.imageSmoothingQuality='high';const vw=W/K,vh=(H+2*PAD)/K,E=road.edges,st=CAM/K,n=M.lands.length;
 const hi=road.max+Math.ceil((TOP-st+80)/DY)+1,lo=road.max+Math.floor((TOP-st-vh-60)/DY),m=Math.ceil(vw/2/DX)+2;
 for(let s=hi;s>=lo;s--)for(let d=2-m;d<=2+m;d++){if((s+d)&1)continue;const a=(s+d)/2,b=(s-d)/2,[x,y0]=pos(a,b),y=y0+GZ,k=Math.min(landAt(a),n-1),L=LANDS[k%LANDS.length],f=L.g[((a%2)+2)%2===((b%2)+2)%2?0:1];poly(dia(x,y,DX+.7,DY+.7),f);
  // a few pen marks in the grass
  const r=rnd(a,b,5);if(r<.42){c.strokeStyle=mixc(f,INK,.26);c.lineWidth=1.3;c.lineCap='round';const X=x+(rnd(a,b,6)-.5)*44,Y=y+(rnd(a,b,7)-.5)*24;c.beginPath();if(r<.2){c.moveTo(X-3,Y);c.lineTo(X-4,Y-4);c.moveTo(X,Y);c.lineTo(X,Y-6);c.moveTo(X+3,Y);c.lineTo(X+4.500,Y-4)}else{c.moveTo(X-6,Y);c.quadraticCurveTo(X,Y+2.500,X+6,Y+.5)}c.stroke()}}
 // the step up to the next land
 E.forEach((e,i)=>{const L=LANDS[(i+1)%LANDS.length],h=13,q=u=>{const [x,y]=pos(e-.5,e-2+m-u);return[x,y+GZ]},[x0,y0]=q(0),[x1,y1]=q(2*m);if(y1<-40||y0>vh+40)return;poly([[x0,y0+h],[x1,y1+h],[x1-9,y1+h+11],[x0-9,y0+h+11]],SHADE);poly([[x0,y0],[x1,y1],[x1,y1+h],[x0,y0+h]],L.side);
  // grass hangs over the edge
  c.beginPath();c.moveTo(x0,y0-1);const N=m*10;for(let j=1;j<=N;j++){const u=j/N,X=x0+(x1-x0)*u,Y=y0+(y1-y0)*u,g=3+rnd(i,j,31)*5,xm=X-(x1-x0)/N/2,ym=Y-(y1-y0)/N/2;c.quadraticCurveTo(xm,ym+g*1.700,X,Y+1.500)}c.lineTo(x1,y1-1);c.closePath();c.fillStyle=L.g[0];c.fill();c.strokeStyle=mixc(L.g[1],INK,.62);c.lineWidth=1.400;c.lineJoin='round';c.beginPath();c.moveTo(x0,y0+1.500);for(let j=1;j<=N;j++){const u=j/N,X=x0+(x1-x0)*u,Y=y0+(y1-y0)*u,g=3+rnd(i,j,31)*5;c.quadraticCurveTo(X-(x1-x0)/N/2,Y-(y1-y0)/N/2+g*1.700,X,Y+1.500)}c.stroke();
  c.beginPath();c.moveTo(x0,y0+h);c.lineTo(x1,y1+h);c.strokeStyle=INK;c.lineWidth=1.700;c.stroke();for(let u=.35;u<2*m;u+=.5+rnd(i,Math.round(u*9),33)*.9){const [X,Y]=q(u);c.beginPath();c.moveTo(X,Y+7.500);c.lineTo(X-1,Y+h-1);c.strokeStyle=mixc(L.side,INK,.5);c.lineWidth=1.300;c.stroke()}});
 for(let k=n-1;k>=0;k--){const L=[];for(const q of road.tiles)if(q.k===k&&!live.has(q)){const [x,y]=pos(q.a,q.b);if(y>-110&&y<vh+60)L.push([y+(q.test?6:0),()=>stone(q,x,y)])}for(const o of road.things)if(o.k===k){const x=vw/2+o.x,y=TOP+road.max*DY-st+o.y;if(y>-20&&y<vh+130)L.push([y,()=>thing(o,x,y)])}
  L.sort((p,q)=>p[0]-q[0]);for(const o of L)o[1]();if(!lit(k))fog(k,m,vw,vh,st,0)}CAM=was}
// a land you have not reached: haze, and clouds. The first stones can be seen
function fog(k,m,vw,vh,st,go){const E=road.edges,a0=k?E[k-1]-.5:-40,a1=k<E.length?E[k]-.5:a0+60,p=(a,b)=>{const [x,y]=pos(a,b);return[x,y+GZ]},mid=a0-2,A=[p(a0,mid+m*2),p(a1,mid+m*2)],B=[p(a0,mid-m*2),p(a1,mid-m*2)];if(Math.min(A[1][1],B[1][1])>vh||Math.max(A[0][1],B[0][1])<0)return;poly([A[0],B[0],B[1],A[1]],'rgba(214,222,252,'+(.42*(1-go)).toFixed(3)+')');
 let peek=k&&lit(k-1)?road.tiles.filter(q=>q.k===k&&q.i<2).map(q=>pos(q.a,q.b)):[],B1=peek.length&&road.things.find(o=>o.n==='board'&&o.k===k),L=[];if(B1)peek.push([vw/2+B1.x,TOP+road.max*DY-st+B1.y-26]);const out=go*go*vw*.9;for(const o of road.clouds){if(o.k!==k||o.d<.3)continue;const x=vw/2+o.x,y=TOP+road.max*DY-st+o.y;if(y<-60||y>vh+90||peek.some(q=>Math.abs(x-q[0])<88&&Math.abs(y-22-q[1])<54))continue;L.push([o,x+(o.x<0?-out:out),y])}c.globalAlpha=Math.min(1,2.2*(1-go));for(const [o,x,y] of L)oval(x-14,y+26,58*o.s,20*o.s,'rgba(40,20,74,.13)');for(const [o,x,y] of L)pic(o.n,x,y,o.s);c.globalAlpha=1}
const AIR={leaf:['#f2a23a','#d9622b','#ffcf6b'],petal:['#ffd3e2','#ffb0cb','#ffffff'],flake:['#ffffff','#dcebff','#ffffff'],fire:['#ffe99a','#fff6cf','#ffd873'],bubble:['#c9fbff','#9beef5','#ffffff'],fly:['#fff3a6','#ffffff','#ffd0e0']};let air=[];
function wind(d){if(calm||land<0||!M.lands[land].lit){air=[];return}const kind=LANDS[land%LANDS.length].air,w=W/K,h=H/K;if(air.length<14)air.push({x:Math.random()*w,y:90+Math.random()*(h-260),p:Math.random()*7,s:.7+Math.random()*.7,c:Math.floor(Math.random()*3),l:0});for(const o of air){o.k=kind;o.p+=d*(kind==='fly'?2.4:1.4);o.l=Math.min(1,o.l+d);const v={leaf:[14,30],petal:[16,26],flake:[8,24],fire:[0,-5],bubble:[2,-20],fly:[10,-3]}[kind];o.x+=(v[0]*o.s+Math.sin(o.p)*13)*d;o.y+=(v[1]*o.s+(kind==='fly'||kind==='fire'?Math.cos(o.p*1.3)*12:0))*d;if(o.y>h-190||o.y<84||o.x>w+12||o.x<-12){o.x=v[1]>12?Math.random()*w*1.1-w*.1:Math.random()*w;o.y=v[1]>12?88:v[1]<-12?h-200:120+Math.random()*(h-330);o.l=0}}}
const litAt=(x,y)=>{const wx=x-W/K/2,wy=y-GZ-TOP-road.max*DY+CAM/K,a=(wx/DX-wy/DY+2)/2;return lit(Math.min(landAt(a),M.lands.length-1))};
function floats(){for(const o of air){const f=AIR[o.k][o.c],e=Math.min(1,o.l,(o.y-84)/30,(H/K-190-o.y)/30);if(e<=0||!litAt(o.x,o.y))continue;c.save();c.translate(o.x,o.y);c.globalAlpha=e*.9;if(o.k==='leaf'||o.k==='petal'){c.rotate(o.p);c.scale(1,.35+.65*Math.abs(Math.cos(o.p*1.2)));c.beginPath();c.moveTo(-5*o.s,0);c.quadraticCurveTo(0,-4.500*o.s,5*o.s,0);c.quadraticCurveTo(0,4.500*o.s,-5*o.s,0);c.fillStyle=f;c.fill()}else if(o.k==='flake'){c.beginPath();c.arc(0,0,2.1*o.s,0,7);c.fillStyle=f;c.fill()}else if(o.k==='fire'){const k=.35+.65*Math.abs(Math.sin(o.p*.8));glow(0,0,9*o.s,'255,226,130,'+(.6*k).toFixed(2),1);c.globalAlpha=e*k;c.beginPath();c.arc(0,0,1.7*o.s,0,7);c.fillStyle=f;c.fill()}else if(o.k==='bubble'){c.beginPath();c.arc(0,0,3.6*o.s,0,7);c.fillStyle='rgba(200,250,255,.16)';c.fill();c.strokeStyle=f;c.lineWidth=.9;c.stroke();c.beginPath();c.arc(-1.2*o.s,-1.3*o.s,.8*o.s,0,7);c.fillStyle='#fff';c.fill()}else{const w=Math.abs(Math.sin(o.p*5));c.fillStyle=f;for(const m of[-1,1]){c.beginPath();c.ellipse(m*2.6*w*o.s,-.6,2.8*w*o.s+.3,3.4*o.s,m*.5,0,7);c.fill()}c.fillStyle='#2a2018';c.fillRect(-.5,-3*o.s,1,6*o.s)}c.restore()}}
const hop=k=>Math.sin(Math.min(1,Math.max(0,k))*Math.PI),tileAt=p=>road.tiles.find(q=>q.p===p),spotAt=q=>{const [x,y]=pos(q.a,q.b),[u,v]=spotOf(q);return[x+u,y+v]};
const camNow=()=>walk&&!walk.free?walk.cam:pan?pan.cam:box.scrollTop;
// the chosen stone is not always the one with the figure. pan: the picture on its way to it, chosen: the time since it was picked
let pan=null,chosen=9;const target=()=>walk?walk.next||walk.route[walk.route.length-1]||walk.to:tileAt(me),own=()=>road.sel===target();
// the sign over the figure: a black plate with sharp edges, like the rest of the app, the count and one bar for every puzzle of the stop
function bubble(o,x,y,k=1){if(k<=0)return;const g=D*K,px=v=>Math.round(v*g)/g,F=(w,z)=>c.font=w+' '+z+'px Geist,system-ui,sans-serif';c.save();c.textAlign='left';c.textBaseline='alphabetic';F(650,16);const a=o.n?String(o.on):o.t,b=o.n?' / '+o.n:'',wa=c.measureText(a).width;F(500,16);const wb=b?c.measureText(b).width:0,w=px(Math.max(o.n?62:0,wa+wb+26)),h=px(o.n?35:29);
 const x0=px(x-w/2),y1=px(y),y0=px(y1-h),r=3;if(k!==1){c.translate(x,y1+6);c.scale(k,k);c.translate(-x,-y1-6)}
 const plate=()=>{c.beginPath();c.moveTo(x0+r,y0);c.lineTo(x0+w-r,y0);c.quadraticCurveTo(x0+w,y0,x0+w,y0+r);c.lineTo(x0+w,y1-r);c.quadraticCurveTo(x0+w,y1,x0+w-r,y1);c.lineTo(x+6,y1);c.lineTo(x,y1+6);c.lineTo(x-6,y1);c.lineTo(x0+r,y1);c.quadraticCurveTo(x0,y1,x0,y1-r);c.lineTo(x0,y0+r);c.quadraticCurveTo(x0,y0,x0+r,y0);c.closePath()};
 c.save();c.translate(0,2);plate();c.fillStyle='rgba(12,8,24,.28)';c.fill();c.restore();plate();c.fillStyle='#0f1013';c.fill();
 const tx=px(x-(wa+wb)/2),ty=px(y0+20);c.fillStyle='#fff';F(650,16);c.fillText(a,tx,ty);if(b){c.fillStyle='#a3a6ae';F(500,16);c.fillText(b,tx+wa,ty)}
 if(o.n){const m=px(10),q=(w-2*m+2)/o.n;for(let i=0;i<o.n;i++){const u=px(x0+m+i*q),v=px(x0+m+(i+1)*q-2);c.fillStyle=i<o.on?'#8fd45f':'#44464e';c.fillRect(u,px(y1-9),v-u,px(3))}}
 c.restore()}
const says=()=>{const q=road.sel;if(!q)return null;if(q.test)return M.lands[q.k].won?null:{t:'Test'};const o=M.lands[q.k].stops[q.i];return o.due?{t:'Review'}:o.on>=o.n?null:{n:o.n,on:o.on}};
// ---------- jumping from stone to stone ----------
// a stone gives way under a landing and swings back; dust flies up around it
let dips=new Map(),dust=[],rest=9,way=1,face=1;const sink=q=>{const v=dips.get(q);return v?v.a*Math.exp(-6.500*v.t)*Math.sin(17*v.t):0},ease=t=>t<.5?4*t*t*t:1-Math.pow(2-2*t,3)/2,soft=t=>t*t*(3-2*t);
function puff(q,n,v){if(calm)return;const g=mixc(LANDS[q.k%LANDS.length].g[0],'#fff6e4',.62),[u,w]=spotOf(q);for(let i=0;i<n;i++){const a=(i+.2+Math.random()*.6)/n*Math.PI*2,m=.3+Math.random()*.2;dust.push({q,x:u+Math.cos(a)*13,y:w+Math.sin(a)*6,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.42-7,r:3.500+Math.random()*3,l:m,m,f:g,b:Math.sin(a)<0})}}
const puffs=back=>{for(const p of dust){if(p.b!==back)continue;const [x,y]=pos(p.q.a,p.q.b),k=p.l/p.m;c.globalAlpha=Math.min(1,k*1.700)*.9;oval(x+p.x,y+p.y,p.r*(1.750-.7*k),p.r*(1.350-.55*k),p.f)}c.globalAlpha=1};
// the way: every stone between, or one long jump when there are many
function plan(q){const w=walk,a=w.to||w.from,A=road.tiles.indexOf(a),B=road.tiles.indexOf(q),g=B>A?1:-1,n=Math.abs(B-A);w.route=[];w.big=n>4;if(w.big)w.route=[q];else for(let i=A+g;i!==B+g;i+=g)w.route.push(road.tiles[i]);w.goal=goal(q)}
function leave(){const w=walk;w.from=w.to||w.from;w.to=w.route.shift();const [x0,y0]=spotAt(w.from),[x1,y1]=spotAt(w.to),l=Math.hypot(x1-x0,y1-y0);w.ph='air';w.u=0;w.side=x1>x0?1:-1;w.d=w.big?Math.min(1.150,.62+l*.0004):.36+Math.min(.16,l*.0009);w.h=w.big?Math.min(190,90+l*.08):30+l*.3;w.c0=w.cam;dips.set(w.from,{t:0,a:4.500});puff(w.from,5,26)}
function step(d){const w=walk;w.u+=d;
 // the picture follows calmly and never stops between two jumps
 if(w.big&&w.ph==='air')w.cam=w.c0+(w.goal-w.c0)*ease(Math.min(1,w.u/w.d));else{const o=5.200,x=w.cam-w.goal,e=Math.exp(-o*d),k=(w.v+o*x)*d;w.v=(w.v-o*k)*e;w.cam=w.goal+(x+k)*e}
 if(w.ph==='ready'&&w.u>=.15)leave();else if(w.ph==='air'&&w.u>=w.d){me=w.to.p;dips.set(w.to,{t:0,a:w.big?12:8.500});puff(w.to,w.big?14:9,w.big?62:44);w.u=0;if(w.big)w.v=0;if(w.next){const q=w.next;w.next=null;if(q!==w.to){plan(q);still()}else{w.route=[];w.goal=goal(q)}}w.ph=w.route.length?'touch':'land';if(w.ph==='land')rest=0}
 else if(w.ph==='touch'&&w.u>=.1)leave();else if(w.ph==='land'){if(w.next){const q=w.next;w.next=null;if(q!==w.to){plan(q);w.from=w.to;w.to=null;w.ph='ready';w.u=0;still();return}}if(w.u>=.5&&Math.abs(w.cam-w.goal)<.6){const f=w.free;w.free=false;walk=null;if(!f)box.scrollTop=w.goal;land>=0&&onLand(land);}}}
// where the figure is, how it is stretched and which drawing it needs
function now(){const w=walk,q=tileAt(me);if(!w){const [x,y]=spotAt(q);return{x,y:y+sink(q),z:0,s:rest<.6?.4+.6*Hero.spring(rest):1,r:0,a:Hero.land(rest)}}
 const f=w.from;if(w.ph==='ready'){const [x,y]=spotAt(f);way=spotAt(w.route[0])[0]>x?1:-1;return{x,y:y+sink(f),z:0,s:1-.04*Hero.soft(w.u/.15),r:0,a:Hero.bend(w.u/.15)}}way=w.side;
 if(w.ph==='air'){const [x0,y0]=spotAt(f),[x1,y1]=spotAt(w.to),k=Math.min(1,w.u/w.d),e=w.big?ease(k)*.6+k*.4:k,v=1-2*k;return{x:x0+(x1-x0)*e,y:y0+(y1-y0)*e,z:4*w.h*k*(1-k),s:1+.06*Math.abs(v)*Math.min(1,k*9),r:w.side*.13*v,a:{...Hero.air(k),mood:w.big?'joy':0}}}
 const [x,y]=spotAt(w.to);if(w.ph==='touch')return{x,y:y+sink(w.to),z:0,s:1-.06*Math.sin(w.u/.1*Math.PI),r:0,a:{down:1-Hero.soft(w.u/.05),duck:Hero.soft(w.u/.05)}};
 return{x,y:y+sink(w.to),z:0,s:.4+.6*Hero.spring(w.u),r:0,a:Hero.land(w.u)}}
// how much of a stone's number shows: the figure hides it while it stands there
const num=q=>{const w=walk;if(!w)return q.p===me?0:1;const k=w.ph==='air'?w.u/w.d:0;return q===w.from?w.ph==='air'?Math.min(1,k*2.500):w.ph==='ready'?0:1:q===w.to?w.ph==='air'?Math.min(1,Math.max(0,(1-k)*3-.3)):0:1};
function paint(all){if(!W||!M)return;c=ctx;const cam=camNow();if(cam<TOPB-.5||cam>TOPB+2*PAD+.5){still();c=ctx;all=true}CAM=Math.round(cam*D)/D;const P=now(),{x:X,y:Y,z:up}=P,q=road.sel,mine=own(),busy=walk||dips.size||dust.length||gone||pan;c.setTransform(1,0,0,1,0,0);c.save();
 if(!all&&!busy){c.beginPath();c.rect((X-80)*D*K,(Y-172)*D*K,160*D*K,225*D*K);if(q&&!mine){const [x0,y0]=pos(q.a,q.b);c.rect((x0-85)*D*K,(y0-165)*D*K,170*D*K,225*D*K)}for(const o of air)c.rect((o.x-16)*D*K,(o.y-16)*D*K,32*D*K,32*D*K);c.clip()}c.drawImage(buf,0,-Math.round((CAM-TOPB)*D));c.setTransform(D*K,0,0,D*K,0,0);c.imageSmoothingQuality='high';
 for(const s of[...live].sort((p,q)=>p.a+p.b<q.a+q.b?1:-1)){const [x,y]=pos(s.a,s.b);if(y>-110&&y<H/K+60)stone(s,x,y+sink(s),num(s))}
 if(gone)fog(gone.k,Math.ceil(W/K/2/DX)+2,W/K,H/K,CAM/K,gone.t);
 const a={t,breathe:calm||walk?0:Math.sin(t*2.100)*Math.min(1,rest),...P.a};let s=P.s;const idle=!walk||walk.ph==='land'&&rest>.3;
 if(idle){if(happy>0){a.wave=Hero.soft(happy/.2)*Hero.soft((1.600-happy)/.2);a.mood='joy'}else if(blink<.13)a.blink=1}
 const [qx,qy]=q?pos(q.a,q.b):[0,-1e9],since=mine?idle?rest-.25:-1:chosen;if(!calm&&since>=0&&qy>70&&qy<H/K-190){const p=(since*.75)%1,w=(q.test?62:44)*(1.040+.26*p);poly(dia(qx,qy+1,w,w*.615),null,'rgba(255,255,255,'+(.9*(1-p)).toFixed(3)+')',2.400)}
 puffs(true);const hi=up+(!walk&&happy>1.1?hop((1.600-happy)/.5)*16:0);if(Y>40&&Y<H/K+40){const k=1/(1+hi*.011);c.globalAlpha=.35+.65*k;oval(X-3*k,Y,17*k,8.500*k,SHADE);c.globalAlpha=1;const wait=!walk&&!happy&&rest>.8&&Math.abs(face)===1;if(wait)Hero.stand(c,look,X,Y,UC,D*K,a,face<0);else Hero.put(c,look,X,Y-hi,UC,a,{sx:(2-s)*Math.max(.08,Math.abs(face)),sy:s,rot:P.r,flip:face<0})}
 puffs(false);floats();const T=(!mine||idle&&!happy)&&says();if(T&&mine)bubble(T,X,Y-tall*UC-9,calm||rest>.75?1:Math.max(0,Math.min(1,(rest-.45)*5)));else if(T)bubble(T,qx,qy-(q.test?112:27),calm?1:Math.min(1,.4+chosen*6));
 for(const p of sp)Hero.star(c,p.x,p.y-CAM/K,p.r*hop(p.l/p.m),p.c);c.restore()}
function frame(n){raf=0;if(document.hidden||!cv.offsetParent)return;const d=Math.min(.05,(n-last)/1000);last=n;t+=d;rest+=d;chosen+=d;blink-=d;if(blink<0)blink=2.2+Math.random()*3;happy=Math.max(0,happy-d);wind(d);face=way>0?Math.min(1,face+d*16):Math.max(-1,face-d*16);let all=sp.length>0||face!==way;for(const p of sp){p.l-=d;p.y-=d*16}sp=sp.filter(p=>p.l>0);
 for(const [q,v] of dips){v.t+=d;if(v.t>.8)dips.delete(q)}for(const p of dust){p.l-=d;p.x+=p.vx*d;p.y+=p.vy*d;p.vx*=1-3.500*d;p.vy*=1-2*d}dust=dust.filter(p=>p.l>0);
 if(gone&&(!walk||walk.ph!=='ready')){gone.t+=d/1.200;if(gone.t>=1)gone=null;all=true}
 const was=walk?walk.cam:0,busy=walk||dips.size||dust.length||gone;if(walk){step(d);const m=(walk?walk.cam:box.scrollTop)-was;for(const o of air)o.y-=m/K;all=true;tellLand()}else if(busy)all=true;
 if(pan){pan.u+=d/.32;pan.cam=pan.from+(pan.to-pan.from)*soft(Math.min(1,pan.u));if(pan.u>=1){pan.cam=pan.to;box.scrollTop=pan.to;pan=null}all=true;tellLand()}
 paint(all||wasBusy);wasBusy=!!busy;if(!calm||walk||happy||sp.length||pan)raf=requestAnimationFrame(frame)}
let wasBusy=false;
function run(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
function size(){const b=box.getBoundingClientRect();if(!b.width||!M)return false;W=b.width;H=b.height;K=Math.min(1.3,W/W0);D=Math.min(3,devicePixelRatio||1);for(const x of[cv,buf]){x.width=Math.round(W*D);x.height=Math.round((x===buf?H+2*PAD:H)*D)}TOPB=-1e9;cv.style.height=H+'px';$('mapH').style.height=Math.max(0,Math.round(road.h*K)-H)+'px';return true}
// the spot of the screen where the chosen stop should be
const goal=q=>Math.round(Math.max(0,Math.min(road.h*K-H,(TOP+(road.max-q.a-q.b)*DY)*K-(H-150)*.62)));
function tellLand(){const y=(H/K)*.52,q=road.tiles.reduce((m,q)=>{const d=Math.abs(pos(q.a,q.b)[1]-y);return d<m[0]?[d,q]:m},[1e9,null])[1];if(q&&q.k!==land){land=q.k;onLand(land)}}
function redraw(){if(!W||!M)return;CAM=camNow();still();paint(true);tellLand()}
// while the map is scrolled the sheet is moved; it is drawn again near its end
function slide(){if(!M||!W||pan||walk&&!walk.free)return;paint(true);tellLand()}
const burst=q=>{for(let i=0;i<14;i++){const a=Math.random()*6.28,m=.6+Math.random()*.7,[x,y]=pos(q.a,q.b);sp.push({x:x+Math.cos(a)*(22+Math.random()*28),y:y+CAM/K-34+Math.sin(a)*36,r:4+Math.random()*5,c:Math.random()<.6?'#ffd873':'#ffffff',l:m,m})}};
// the clouds over a land drift apart the first time you go there
let gone=null,open=new Set();const opened=show=>{M.lands.forEach((l,k)=>{if(l.lit&&!open.has(k)){open.add(k);if((walk||show)&&!calm)gone={k,t:0}}})};
// from here on the picture stands still or is moved by hand, also while the figure jumps
function loose(){if(pan){box.scrollTop=pan.cam;pan=null}if(walk&&!walk.free){box.scrollTop=walk.cam;walk.free=true}}
function init(o){onPick=o.pick;onLand=o.land;box=$('mapS');cv=$('mapC');ctx=cv.getContext('2d');buf=document.createElement('canvas');bx=buf.getContext('2d');
 box.addEventListener('scroll',slide,{passive:true});box.addEventListener('pointerdown',loose);
 box.addEventListener('click',e=>{if(!M)return;const r=box.getBoundingClientRect(),x=(e.clientX-r.left)/K,y=(e.clientY-r.top)/K;let b=null,bd=1.300;for(const q of road.tiles){const [X,Y]=pos(q.a,q.b),dy=y-Y-3,d=Math.abs(x-X)/(q.test?58:44)+Math.abs(q.test&&dy<0?Math.max(0,-dy-55):dy)/(q.test?40:32);if(d<bd){bd=d;b=q}}if(b)onPick(b.k,b.i)});
 new ResizeObserver(()=>{if(M&&cv.offsetParent){size();if(road.sel)box.scrollTop=goal(road.sel);redraw();run()}}).observe(box);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&M)run()});document.fonts&&document.fonts.ready.then(()=>redraw())}
return{init,run,
 // m: {id, lands:[{name, lit, won, stops:[{n, on, due}]}]}
 set(m,lk){const same=M&&M.id===m.id&&road.n===m.lands.map(l=>l.stops.length).join();M=m;if(JSON.stringify(lk)!==JSON.stringify(look)){look=lk;tall=Hero.tall(lk)}if(!same){road=build(m.lands.map(l=>l.stops.length));road.n=m.lands.map(l=>l.stops.length).join();furnish();me=0;W=0;open=new Set()}land=-1;walk=pan=gone=null;dips=new Map();dust=[];opened()},
 // f: the stop where the figure stands, q: the chosen one, in the middle of the screen
 place(f,q){me=at(f.k,f.i).p;road.sel=at(q.k,q.i);walk=pan=gone=null;dips=new Map();rest=calm?9:.6;chosen=0;if(!size())return;box.scrollTop=goal(road.sel);redraw();run()},
 // another stop is chosen: the picture glides there, the figure stays where it is
 look(k,i){const q=at(k,i);if(!q||!W)return;loose();road.sel=q;chosen=0;opened(true);const g=goal(q),y=box.scrollTop;if(calm||Math.abs(g-y)<1)box.scrollTop=g;else{const far=H*1.2,from=Math.abs(g-y)>far?g-Math.sign(g-y)*far:y;pan={from,to:g,cam:from,u:0}}redraw();run()},
 // the figure jumps on, stone by stone. follow: the picture comes along and the stop is chosen
 go(k,i,follow){const q=at(k,i);if(!q)return;if(follow){road.sel=q;chosen=0}if(calm||!W){me=q.p;if(follow&&W)box.scrollTop=goal(q);opened();redraw();run();return}happy=0;pan=null;walk={from:tileAt(me),to:null,route:[],ph:'ready',u:0,cam:box.scrollTop,v:0,goal:0,free:!follow};plan(q);opened();still();run()},
 // for the tests: where a stop is on the screen, and where the figure stands
 me:()=>{const q=tileAt(me);return q.k+','+q.i},
 where(k,i){const q=at(k,i),[x,y]=pos(q.a,q.b);return[x*K,y*K]},
 busy:()=>!!walk,
 cheer(){if(own())happy=1.6;if(!calm&&road.sel)burst(road.sel);run()},
 seen(){if(!road||!road.sel||!W||walk&&!walk.free)return true;const y=spotAt(tileAt(me))[1];return y>130&&y<H/K-190},LANDS}})();
