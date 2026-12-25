// The small floating character on the start page: six chess pieces with a face, in the colours and clothes the user picks.
// Drawn with smooth shapes in an isometric view. Drag turns it. A tap makes it hop, spin once and smile.
const Hero=(()=>{
const SP=.5,CP=Math.sqrt(.75),TAU=Math.PI*2,BH=1.42,TH=.3,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
// ---------- choices ----------
const OPT={
 k:[['rook','Rook'],['pawn','Pawn'],['knight','Knight'],['bishop','Bishop'],['queen','Queen'],['king','King']],
 c:[['white','White','#f4f5f8'],['black','Black','#4b505e'],['rose','Rose','#f0899c'],['amber','Amber','#f3b14b'],['green','Green','#86bd4e'],['teal','Teal','#45b8c4'],['blue','Blue','#6b9df2'],['violet','Violet','#9d82f2']],
 t:[['gold','Gold','#e2b849'],['silver','Silver','#c3c8d4'],['red','Red','#d9493f'],['green','Green','#5f9f34'],['blue','Blue','#3f7fd6'],['night','Night','#3a3f4d'],['pink','Pink','#ee86b0'],['violet','Violet','#7f5fe0']],
 f:[['smile','Happy'],['wink','Wink'],['sleepy','Sleepy'],['focus','Focused'],['wow','Surprised'],['glasses','Glasses'],['shades','Shades'],['tache','Moustache']],
 h:[['none','None'],['santa','Santa'],['top','Top hat'],['party','Party'],['wizard','Wizard'],['cap','Cap'],['halo','Halo'],['sprout','Sprout']],
 n:[['none','None'],['scarf','Scarf'],['bow','Bow tie'],['medal','Medal']],
 b:[['stone','Stone','#e9eaee','#8a90a0'],['green','Green','#ebecd0','#739552'],['wood','Wood','#f0d9b5','#b58863'],['ice','Ice','#e6f1f8','#7fa9c9']]};
const BASE={k:'rook',c:'white',t:'gold',f:'smile',h:'none',n:'none',b:'stone'};
const clean=o=>{const r={...BASE};for(const g in OPT)if(o&&OPT[g].some(x=>x[0]===o[g]))r[g]=o[g];return r};
// ---------- colours ----------
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{const p=rgb(a),q=rgb(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const W_='#ffffff',K_='#141622',pals={},hex=(g,id)=>OPT[g].find(x=>x[0]===id)[2];
const tone=b=>({L:[[0,mix(b,W_,.1)],[.22,mix(b,W_,.42)],[.5,mix(b,W_,.08)],[.78,mix(b,K_,.2)],[1,mix(b,K_,.4)]],D:[[0,mix(b,K_,.7)],[.5,mix(b,K_,.56)],[1,mix(b,K_,.4)]],top:mix(b,W_,.36),flat:mix(b,W_,.24),cap:mix(b,W_,.46),wa:mix(b,W_,.18),wb:mix(b,K_,.42),hole:mix(b,K_,.78),ball:[mix(b,W_,.7),mix(b,W_,.06),mix(b,K_,.42)],ink:'#23252e',shine:'#ffffff',blush:'rgba(243,120,120,.6)'});
const body=id=>pals[id]||(pals[id]=id==='white'?{L:[[0,'#e6e8ee'],[.22,'#ffffff'],[.5,'#f4f5f8'],[.78,'#c9cdd8'],[1,'#a2a8b8']],D:[[0,'#5a6072'],[.5,'#7d8496'],[1,'#a4aabb']],top:'#fbfbfd',flat:'#eef0f4',cap:'#ffffff',wa:'#dfe2e9',wb:'#8d94a6',hole:'#3c4150',ball:['#ffffff','#f1f2f6','#a4aabb'],ink:'#23252e',shine:'#ffffff',blush:'rgba(243,148,140,.75)'}
 :id==='black'?{...tone('#4b505e'),ink:'#f6f7fa',shine:'#23252e',blush:'rgba(243,148,140,.55)'}:tone(hex('c',id)));
const trim=id=>pals['t'+id]||(pals['t'+id]=id==='gold'?{...tone('#e2b849'),L:[[0,'#e9c869'],[.25,'#fbe7a6'],[.6,'#e2b849'],[1,'#a9771f']],top:'#f6e3a5'}:tone(hex('t',id)));
const velvet=id=>pals['v'+id]||(pals['v'+id]=tone(id==='white'?'#aab1c4':id==='black'?'#7a8194':mix(hex('c',id),K_,.34))); // the queen's cap
const RED=tone('#d8433f'),SNOW=tone('#f3f4f8'),INK=tone('#3a3e4b'),GOLD=trim('gold'),PURP=tone('#5b46b8'),BLUE=tone('#3f7fd6'),LEAF=tone('#6dab3c');
// ---------- drawing ----------
let c,S=40,cx=0,cy=0,ox=0,oy=0,sx=1,sy=1,ry=0,Cr=1,Sr=0,B,G; // ox, oy: where the character stands, sx, sy: squash, B and G: its two palettes
const X=x=>ox+x*S*sx,Y=(y,z)=>oy-(y*CP*sy-z*SP)*S; // x right, y up, z towards the viewer
const P=(x,y,z)=>{const a=x*Cr-z*Sr,b=x*Sr+z*Cr;return{x:X(a),y:Y(y,b),z:b,n:b*CP+y*SP}}; // a point that turns with the character
const grad=(r,st)=>{const g=c.createLinearGradient(X(-r),0,X(r),0);st.forEach(([p,k])=>g.addColorStop(p,k));return g};
const ell=(y,r)=>{c.beginPath();c.ellipse(X(0),Y(y,0),r*S*sx,r*S*SP,0,0,TAU)};
const fill=(f,w)=>{c.fillStyle=f;c.fill();if(w){c.strokeStyle=f;c.lineWidth=w;c.lineJoin='round';c.stroke()}};
const poly=(p,f,w)=>{c.beginPath();p.forEach(q=>c.lineTo(q.x,q.y));c.closePath();fill(f,w)};
function side(y0,y1,r0,r1,f,pinch=0){c.beginPath();c.ellipse(X(0),Y(y0,0),r0*S*sx,r0*S*SP,0,Math.PI,0,true);const m=(y0+y1)/2,rm=(r0+r1)/2-pinch;c.quadraticCurveTo(X(rm),Y(m,0),X(r1),Y(y1,0));c.ellipse(X(0),Y(y1,0),r1*S*sx,r1*S*SP,0,0,Math.PI,true);c.quadraticCurveTo(X(-rm),Y(m,0),X(-r0),Y(y0,0));c.closePath();fill(f)}
const disc=(y0,y1,r0,r1,p,top)=>{side(y0,y1,r0,r1,grad(Math.max(r0,r1),p.L));ell(y1,r1);fill(top||p.top)};
// a round shape with any outline r = f(y)
function lathe(y0,y1,f,st,top){const n=48,L=[];let m=0;for(let i=0;i<=n;i++){const y=y0+(y1-y0)*i/n,r=f(y),a=Math.max(y0,y-.002),b=Math.min(y1,y+.002),s=(f(b)-f(a))/(b-a)*SP/CP;m=Math.max(m,r);if(Math.abs(s)<1&&r>=0)L.push([r*Math.sqrt(1-s*s),y,r*s])}
 const g=grad(m,st);c.beginPath();for(const p of L)c.lineTo(X(-p[0]),Y(p[1],p[2]));for(const p of L.reverse())c.lineTo(X(p[0]),Y(p[1],p[2]));c.closePath();fill(g,.6);if(f(y0)>.02){ell(y0,f(y0));fill(g)}if(f(y1)>.02){ell(y1,f(y1));fill(top||g)}}
function ball(q,r,p){const R=r*S,g=c.createRadialGradient(q.x-R*.34,q.y-R*.42,R*.08,q.x-R*.1,q.y-R*.12,R*1.12);g.addColorStop(0,p.ball[0]);g.addColorStop(.5,p.ball[1]);g.addColorStop(1,p.ball[2]);c.beginPath();c.ellipse(q.x,q.y,R*sx,R*sy,0,0,TAU);c.fillStyle=g;c.fill()}
const arc=(r,y,a,b)=>{for(let i=0;i<=14;i++){const q=a+(b-a)*i/14;c.lineTo(X(Math.sin(q)*r),Y(y,Math.cos(q)*r))}}; // angle 0 faces the viewer
const turned=(i,n)=>(((i*TAU/n-ry)%TAU)+TAU)%TAU,around=n=>[...Array(n).keys()].map(i=>turned(i,n)).sort((a,b)=>Math.cos(a)-Math.cos(b));
const star=(x,y,r,f,n=5,k=.45)=>{c.beginPath();for(let i=0;i<n*2;i++){const q=i*Math.PI/n-Math.PI/2,d=i%2?r*k:r;c.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}c.closePath();c.fillStyle=f;c.fill()};
function floor(id){const [,,l,d]=OPT.b.find(x=>x[0]===id),Q=(a,b,y=0)=>({x:cx+(a-b)*.7071*S,y:cy-(y*CP-(a+b)*.7071*SP)*S}),h=BH,w=S*.12,sq=[Q(-h,-h),Q(h,-h),Q(h,h),Q(-h,h)];
 poly([Q(-h,h),Q(h,h),Q(h,h,-TH),Q(-h,h,-TH)],mix(d,K_,.55),w);poly([Q(h,-h),Q(h,h),Q(h,h,-TH),Q(h,-h,-TH)],mix(d,K_,.74),w);poly(sq,trim(look.t).L[2][1],w+1.5);poly(sq,l,w-1.5);
 c.save();c.beginPath();sq.forEach(q=>c.lineTo(q.x,q.y));c.closePath();c.clip();const k=2*h/3;for(let i=0;i<3;i++)for(let j=0;j<3;j++)if((i+j)%2){const a=-h+i*k,b=-h+j*k;poly([Q(a,b),Q(a+k,b),Q(a+k,b+k),Q(a,b+k)],d)}c.restore()}
// ---------- face ---------- F: eye height y, radius r(y), z of the middle; the mouth can sit on another part (the horse's nose)
let look=BASE,happy=0,blink=2;
const spot=(F,a,y)=>{const v=Math.cos(a-ry);if(v<.12)return null;const r=F.r(y),q=P(Math.sin(a)*r,y,Math.cos(a)*r+(F.z||0));q.k=Math.max(.25,v);return q};
function eyes(F){const f=look.f,e=F.e||.4,u=S*.085*(f==='wow'?1.12:1);c.lineCap='round';c.strokeStyle=B.ink;const ps=[-1,1].map(s=>spot(F,s*e,F.y));
 for(const s of[-1,1]){const b=spot(F,s*(e+.32),F.y-.2);if(b){c.beginPath();c.ellipse(b.x,b.y,.12*S*b.k,.065*S,0,0,TAU);c.fillStyle=B.blush;c.fill()}}
 ps.forEach((p,i)=>{if(!p||f==='shades')return;const w=u*p.k,line=(d,m)=>{c.beginPath();c.moveTo(p.x-w*1.25,p.y+d);c.quadraticCurveTo(p.x,p.y+m,p.x+w*1.25,p.y+d);c.lineWidth=S*.055;c.stroke()};
  if(happy>0||f==='wink'&&i)line(u*.5,-u*1.5);else if(f==='sleepy')line(0,u*1.3);
  else{const o=blink<.16?Math.max(.12,Math.abs(blink-.08)/.08):1,h=u*(f==='wow'?1.25:1.45)*o;c.beginPath();c.ellipse(p.x,p.y,w,h,0,0,TAU);c.fillStyle=B.ink;c.fill();if(o>.6){c.beginPath();c.arc(p.x-w*.3,p.y-u*.6,u*.36,0,TAU);c.fillStyle=B.shine;c.fill()}}
  if(f==='focus'){const s=i?1:-1;c.beginPath();c.moveTo(p.x-s*w*1.5,p.y-u*1.75);c.lineTo(p.x+s*w*1.5,p.y-u*2.7);c.lineWidth=S*.055;c.stroke()}});
 if(f==='glasses'||f==='shades'){const R=S*.17,dark=f==='shades';c.lineWidth=S*.04;c.strokeStyle=dark?'#15171e':B.ink;ps.forEach((p,i)=>{const s=i?1:-1,out=spot(F,s*(e+.62),F.y+.03);if(p&&out){c.beginPath();c.moveTo(p.x,p.y-R*.2);c.lineTo(out.x,out.y);c.stroke()}});
  if(ps[0]&&ps[1]){c.beginPath();c.moveTo(ps[0].x+R*.6*ps[0].k,ps[0].y-R*.15);c.quadraticCurveTo((ps[0].x+ps[1].x)/2,ps[0].y-R*.55,ps[1].x-R*.6*ps[1].k,ps[1].y-R*.15);c.stroke()}
  for(const p of ps)if(p){c.beginPath();if(dark){const w=R*1.12*p.k,h=R*.86;c.roundRect(p.x-w,p.y-h,w*2,h*1.8,[h*.4,h*.4,h*1.1,h*1.1]);c.fillStyle='#15171e';c.fill();c.stroke();c.beginPath();c.moveTo(p.x-w*.5,p.y-h*.1);c.lineTo(p.x-w*.05,p.y-h*.6);c.strokeStyle='rgba(255,255,255,.6)';c.stroke();c.strokeStyle='#15171e'}else{c.ellipse(p.x,p.y,R*p.k,R,0,0,TAU);c.fillStyle='rgba(255,255,255,.2)';c.fill();c.stroke()}}}}
function mouth(F,y){const m=spot(F,0,y);if(!m)return;const f=look.f,w=S*.085*m.k;c.lineCap='round';c.strokeStyle=c.fillStyle=B.ink;
 if(f==='tache'){const W=S*.27*m.k,h=S*.1;c.beginPath();c.moveTo(m.x,m.y-h*.55);for(const s of[1,-1]){c.bezierCurveTo(m.x+s*W*.3,m.y-h*1.3,m.x+s*W*.62,m.y+h*.35,m.x+s*W,m.y-h*.75);c.bezierCurveTo(m.x+s*W*.95,m.y+h*1,m.x+s*W*.3,m.y+h*1.3,m.x,m.y+h*.15);c.lineTo(m.x,m.y-h*.55)}c.fill();if(!(happy>0))return;m.y+=S*.1}
 c.beginPath();if(happy>0){c.moveTo(m.x-w,m.y);c.quadraticCurveTo(m.x,m.y+S*.2,m.x+w,m.y);c.closePath();c.fill();c.lineWidth=S*.03;c.lineJoin='round'}else if(f==='wow'){c.ellipse(m.x,m.y+S*.02,w*.62,S*.07,0,0,TAU);c.fill();return}
 else{const d=f==='shades'?.4:0;c.moveTo(m.x-w,m.y+(d?S*.02:0));c.quadraticCurveTo(m.x+w*d,m.y+S*(f==='focus'?.05:.09),m.x+w,m.y-d*S*.04);c.lineWidth=S*.042}c.stroke()}
const face=(F,my)=>{eyes(F);mouth(F,my===undefined?F.y-.17:my)};
// ---------- clothes ----------
// something worn around a round part: only its front half can be seen
const band=(y,r,w,p)=>{c.beginPath();c.ellipse(X(0),Y(y,0),r*S*sx,r*S*SP,0,-.1,Math.PI+.1);c.lineWidth=w*S;c.lineCap='round';c.strokeStyle=grad(r*1.1,p.L);c.stroke()};
function neck(y,r){const n=look.n;if(n==='none')return;const F={r:()=>r+.07};
 if(n==='scarf'){band(y,r+.03,.25,RED);for(const [a,l] of[[.62,.42],[.36,.5]]){const p=spot(F,a,y),q=spot({r:()=>r+.16},a+.03,y-l);if(!p||!q)continue;const w=S*.1*p.k;poly([{x:p.x-w,y:p.y},{x:p.x+w,y:p.y},{x:q.x+w*1.15,y:q.y},{x:q.x-w*1.15,y:q.y}],a>.5?RED.wb:RED.ball[1],2);poly([{x:q.x+w*1.15,y:q.y-S*.05},{x:q.x-w*1.15,y:q.y-S*.05},{x:q.x-w*1.15,y:q.y-S*.12},{x:q.x+w*1.15,y:q.y-S*.12}],'#ffffff')}}
 else if(n==='bow'){const p=spot(F,0,y);band(y,r+.01,.09,BLUE);if(!p)return;const w=S*.27*p.k,h=S*.15;for(const s of[-1,1])poly([{x:p.x,y:p.y},{x:p.x+s*w,y:p.y-h},{x:p.x+s*w*.92,y:p.y},{x:p.x+s*w,y:p.y+h}],s<0?BLUE.flat:BLUE.ball[1],S*.05);c.beginPath();c.roundRect(p.x-S*.07*p.k,p.y-S*.075,S*.14*p.k,S*.15,S*.04);c.fillStyle=BLUE.wb;c.fill()}
 else{const p=spot({r:()=>r+.14},0,y-.3),a=spot(F,-.5,y+.04),b=spot(F,.5,y+.04);if(!p)return;c.lineWidth=S*.075;c.lineCap='butt';for(const q of[a,b])if(q){c.beginPath();c.moveTo(q.x,q.y);c.lineTo(p.x,p.y);c.strokeStyle=q===a?RED.ball[1]:RED.wb;c.stroke()}ball(p,.17,GOLD);star(p.x,p.y,S*.1,'#fff6d8')}}
function hat(y,r){const h=look.h;if(h==='none')return;
 if(h==='santa'){const t=P(r*1.45,y+.42,.1),up=P(r*.35,y+1.02,0),l={x:X(-r),y:Y(y+.12,0)},q={x:X(r),y:Y(y+.12,0)},d=Math.sign(t.x-X(0))||1,g=grad(r*1.2,RED.L),A=d>0?l:q,Z=d>0?q:l;if(t.z<0)ball(t,.17,SNOW);
  c.beginPath();c.moveTo(A.x,A.y);c.quadraticCurveTo(A.x+(up.x-A.x)*.25,up.y+S*.12,up.x,up.y);c.quadraticCurveTo(t.x+(up.x-t.x)*.15,up.y+S*.02,t.x+S*.07*d,t.y-S*.05);c.lineTo(t.x-S*.1*d,t.y+S*.02);c.quadraticCurveTo(t.x-S*.12*d,up.y+S*.42,Z.x-S*.12*d,up.y+S*.55);c.lineTo(Z.x,Z.y);c.closePath();fill(g,1.5);ell(y+.12,r);fill(g);
  band(y+.06,r*1.02,.24,SNOW);if(t.z>=0)ball(t,.17,SNOW)}
 else if(h==='top'){disc(y-.02,y+.05,r*1.4,r*1.4,INK,INK.flat);side(y+.05,y+.25,r*.86,r*.885,grad(r,RED.L));side(y+.25,y+.82,r*.87,r*.96,grad(r,INK.L));ell(y+.82,r*.96);fill(INK.flat)}
 else if(h==='party'){const H=1.05,f=v=>r*.86*(1-(v-y)/H)+.02;const C=[BLUE,SNOW,trim('pink'),SNOW,GOLD,SNOW];for(let i=0;i<6;i++)side(y+H*i/6,y+H*(i+1)/6,f(y+H*i/6),f(y+H*(i+1)/6),grad(f(y+H*i/6),C[i].L));ball(P(0,y+H+.05,0),.14,trim('pink'))}
 else if(h==='wizard'){disc(y-.03,y+.04,r*1.55,r*1.55,PURP,PURP.flat);const H=1.3,f=v=>r*.9*Math.pow(Math.max(0,1-(v-y)/H),1.1)+.015;side(y+.04,y+.2,f(y+.04)+.02,f(y+.2)+.02,grad(r,GOLD.L));lathe(y+.2,y+H,f,PURP.L);for(const [a,v,k] of[[-.35,.42,.11],[.5,.62,.09],[2.4,.45,.1],[3.6,.7,.08],[-1.6,.62,.08]]){const p=spot({r:f},a,y+v);if(p){c.save();c.translate(p.x,p.y);c.scale(p.k,1);star(0,0,S*k,'#ffe08a');c.restore()}}}
 else if(h==='cap'){const v=()=>{const L=[];for(let i=0;i<=12;i++){const a=-.95+1.9*i/12;L.push(P(Math.sin(a)*r*1.02,y+.05,Math.cos(a)*r*1.02))}for(let i=12;i>=0;i--){const a=-.8+1.6*i/12;L.push(P(Math.sin(a)*r*1.15,y-.02,Math.cos(a)*r*1.05+r*.72))}poly(L,BLUE.wb,S*.06);poly(L.map(q=>({x:q.x,y:q.y-S*.035})),BLUE.flat,S*.04)};const back=Math.cos(ry)<0;if(back)v();lathe(y-.02,y+.02+r*.86,u=>r*1.04*Math.sqrt(Math.max(0,1-Math.pow((u-y+.02)/(r*.86+.04),2))),BLUE.L);if(!back)v();ball(P(0,y+r*.86+.02,0),.07,SNOW)}
 else if(h==='halo'){c.beginPath();c.ellipse(X(0),Y(y+.52,0),Math.max(.5,r*.95)*S,Math.max(.5,r*.95)*S*SP*.8,0,0,TAU);c.lineWidth=S*.2;c.strokeStyle='rgba(255,221,120,.22)';c.stroke();c.lineWidth=S*.1;c.strokeStyle=grad(r,GOLD.L);c.stroke()}
 else{const a=P(0,y-.04,0),b=P(0,y+.36,0);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=S*.075;c.lineCap='round';c.strokeStyle=LEAF.wb;c.stroke();for(const s of[-1,1]){const t=P(s*.5,y+.62,0),d=t.x-b.x;c.beginPath();c.moveTo(b.x,b.y);c.quadraticCurveTo(b.x+d*.2,t.y-S*.16,t.x,t.y);c.quadraticCurveTo(b.x+d*.85,b.y+S*.08,b.x,b.y);c.closePath();fill(s<0?LEAF.flat:LEAF.ball[1],2)}}}
// ---------- the six pieces ----------
const foot=()=>{disc(0,.24,.98,.98,B);disc(.25,.34,.84,.82,G)};
const shade=(y,r)=>{c.save();c.beginPath();c.rect(X(-r),Y(y+.2,0),2*r*S*sx,S*2);c.clip();c.beginPath();c.ellipse(X(0),Y(y,0),r*1.16*S*sx,r*1.16*S*SP,0,0,TAU);c.fillStyle='rgba(50,54,74,.24)';c.fill();c.restore()}; // shadow under a crown
const slim=v=>.4+.33*Math.pow(1-Math.min(1,(v-.34)/.7),1.7); // body of the pieces that have a head
const PIECE={
 rook(){const HEAD=1.42,NOTCH=1.8,TOP=2.12,R1=.95,R0=.63,h=TAU/5*.32;side(.34,HEAD+.05,.77,.77,grad(.8,B.L),.05);neck(.47,.77);shade(HEAD-.1,.775);face({y:.98,r:()=>.755});side(HEAD,NOTCH,.87,R1,grad(R1,B.L));ell(NOTCH,R1);fill(B.flat);ell(NOTCH,R0);c.save();fill(grad(R0,B.D));c.clip();ell(NOTCH-.26,R0);fill(B.hole);c.restore();
  for(const m of around(5)){const a=m-h,b=m+h,E=1.6,wall=(q,k)=>{c.beginPath();for(const [r,y] of[[R0,NOTCH],[R1,NOTCH],[R1,TOP],[R0,TOP]])c.lineTo(X(Math.sin(q)*r),Y(y,Math.cos(q)*r));c.closePath();fill(k,E)},front=Math.cos(m)>0;
   if(!front){c.beginPath();arc(R0,NOTCH-.02,a,b);arc(R0,TOP,b,a);c.closePath();fill(grad(R0,B.D),E)}if(Math.sin(a)>.02)wall(a,B.wa);if(-Math.sin(b)>.02)wall(b,B.wb);
   if(front||Math.abs(Math.sin(m))>.8){c.beginPath();arc(R1,NOTCH-.02,a,b);arc(R1,TOP,b,a);c.closePath();fill(grad(R1,B.L),E)}c.beginPath();arc(R1,TOP,a,b);arc(R0,TOP,b,a);c.closePath();fill(B.cap,E)}
  hat(TOP+.03,.8)},
 pawn(){lathe(.34,1.04,slim,B.L);disc(.98,1.1,.56,.54,G);neck(1.03,.54);const R=.68,y=1.68;ball(P(0,y,0),R,B);face({y:y+.02,r:v=>Math.sqrt(Math.max(.01,R*R-(v-y)*(v-y)))});hat(y+R*.66,R*.75)},
 bishop(){lathe(.34,1.04,slim,B.L);disc(.98,1.1,.56,.54,G);neck(1.03,.54);const y0=1.06,H=1.34,f=v=>{const u=Math.min(1,Math.max(0,(v-y0)/H));return .67*Math.pow(Math.sin(Math.PI*Math.pow(u,.68)),.7)};lathe(y0,y0+H,f,B.L);
  c.lineCap='round';c.lineWidth=S*.085;c.strokeStyle=B.wb;c.beginPath();let on=false;for(let i=0;i<=10;i++){const q=spot({r:f},.95-.85*i/10,2.19-.3*i/10);if(q){on?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);on=true}}c.stroke();
  face({y:1.52,r:f});if(look.h==='none'||look.h==='halo')ball(P(0,2.44,0),.13,G);hat(look.h==='halo'?2.3:2.02,.44)},
 knight(){lathe(.34,1.4,v=>.44+.3*Math.pow(1-(v-.34)/1.06,1.6),B.L);neck(.92,.53);const R=.59,y=1.78,Rm=.355,ym=1.45,zm=.45,F={y:y+.13,e:.62,z:0,r:v=>Math.sqrt(Math.max(.01,R*R-(v-y)*(v-y)))},M={z:zm,r:v=>Math.sqrt(Math.max(.01,Rm*Rm-(v-ym)*(v-ym)))},L=[];const add=(q,f)=>L.push([q.n,f]);
  const s=P(0,y,0);add(s,()=>{ball(s,R,B);eyes(F)});const m=P(0,ym,zm);add({n:m.n+.12*Math.sign(m.z)},()=>{ball(m,Rm,B);for(const e of[-1,1]){const q=spot(M,e*.42,ym+.1);if(q){c.beginPath();c.ellipse(q.x,q.y,S*.035*q.k,S*.045,0,0,TAU);c.fillStyle=B.ink;c.globalAlpha*=.7;c.fill();c.globalAlpha/=.7}}mouth(M,ym-.1)});
  for(const e of[-1,1]){const a=P(e*.3,y+.42,-.04),t=P(e*.4,y+.92,0),i=P(e*.31,y+.46,.1);add({n:a.n+.05},()=>{const w=S*.15;c.beginPath();c.moveTo(a.x-w,a.y+S*.04);c.quadraticCurveTo(a.x-w*1.1,t.y+S*.12,t.x,t.y);c.quadraticCurveTo(a.x+w*1.1,t.y+S*.12,a.x+w,a.y+S*.04);c.closePath();fill(e*Cr<0?B.top:B.ball[1],1.5);if(i.z>a.z){c.beginPath();c.moveTo(a.x-w*.45,a.y);c.quadraticCurveTo(a.x-w*.5,t.y+S*.2,t.x+(a.x-t.x)*.25,t.y+S*.13);c.quadraticCurveTo(a.x+w*.5,t.y+S*.2,a.x+w*.45,a.y);c.closePath();fill(B.blush)}})}
  const bare=look.h==='none'||look.h==='halo';for(const [my,mz,r] of[...(bare?[[2.36,.2,.15],[2.4,-.02,.18]]:[]),[2.28,-.28,.2],[2.04,-.48,.21],[1.76,-.56,.21],[1.48,-.55,.2],[1.22,-.5,.18]]){const q=P(0,my,mz);add(q,()=>ball(q,r,G))}
  if(!bare)add({n:s.n+.3},()=>hat(y+R*.72,R*.72));L.sort((a,b)=>a[0]-b[0]).forEach(q=>q[1]());if(look.h==='halo')hat(y+R*.95,.55)},
 queen(){const R=.98,y=1.9,cup=v=>.66+.32*Math.pow((v-1.42)/.48,1.8);side(.34,1.42,.77,.66,grad(.8,B.L),.05);neck(.47,.76);shade(1.3,.7);face({y:.96,r:v=>.765-.1*(v-.34)});disc(1.36,1.46,.74,.74,G);lathe(1.46,y,cup,B.L,B.flat);ell(y,R*.86);c.save();fill(grad(R,B.D));c.clip();ell(y-.2,R*.86);fill(B.hole);c.restore();
  const pt=m=>{const h=TAU/14,a=m-h,b=m+h,z=Math.cos(m),t={x:X(Math.sin(m)*R*1.04),y:Y(y+.42,z*R*1.04)};c.beginPath();arc(R,y-.02,a,b);c.lineTo(t.x,t.y);c.closePath();fill(z>0?grad(R,B.L):grad(R,B.D),1.6);const g={x:t.x,y:t.y-S*.05};ball(g,.115,G)},ms=around(7);ms.filter(m=>Math.cos(m)<=0).forEach(pt);
  lathe(y-.1,y+.3,v=>.6*Math.sqrt(Math.max(0,1-Math.pow((v-y+.1)/.42,2))),velvet(look.c).L);if(look.h==='none'||look.h==='halo')ball(P(0,y+.4,0),.16,G);if(look.h!=='halo')hat(y+.16,.52);ms.filter(m=>Math.cos(m)>0).forEach(pt);if(look.h==='halo')hat(y+.45,.7)},
 king(){const y=1.84,cup=v=>.66+.25*Math.pow((v-1.42)/.42,1.6);side(.34,1.42,.77,.66,grad(.8,B.L),.05);neck(.47,.76);shade(1.3,.7);face({y:.96,r:v=>.765-.1*(v-.34)});disc(1.36,1.46,.74,.74,G);lathe(1.46,y,cup,B.L);disc(y-.02,y+.1,.95,.95,G);lathe(y+.1,y+.44,v=>.86*Math.sqrt(Math.max(0,1-Math.pow((v-y-.1)/.37,2))),B.L);
  if(look.h==='none'||look.h==='halo'){const o=P(0,y+.42,0),w=S*.085,a=S*(.07+.2*Math.abs(Cr)),box=(x,q,W,H)=>{c.beginPath();c.roundRect(x,q,W,H,S*.03);c.fill()};for(const [d,f] of[[S*.03,G.wb],[0,G.L[1][1]]]){c.fillStyle=f;box(o.x-w+d,o.y-S*.56+d*.4,w*2,S*.6);box(o.x-a+d,o.y-S*.42+d*.4,a*2,w*2)}}hat(look.h==='halo'?y+.98:y+.3,.62)}};
// one picture. o: x and y of the floor's middle, s: size, up: height above the floor, ry: turn, hop, happy, blink, floor
function paint(ctx,lk,o){c=ctx;look=lk;S=o.s;cx=o.x;cy=o.y;ry=o.ry||0;Cr=Math.cos(ry);Sr=Math.sin(ry);happy=o.happy||0;blink=o.blink===undefined?2:o.blink;B=body(lk.c);G=trim(lk.t);let up=o.up===undefined?.3:o.up;const hop=o.hop||0;sx=sy=1;
 if(hop>0){const k=1-hop;if(k<.14){sy=1-.16*Math.sin(k/.14*Math.PI/2);sx=2-sy}else if(k<.8){const q=(k-.14)/.66;up+=Math.sin(q*Math.PI)*.95;sy=1+.08*Math.sin(q*Math.PI);sx=2-sy}else{sy=1-.13*Math.sin((k-.8)/.2*Math.PI);sx=2-sy}}
 if(o.floor!==false){ox=cx;oy=cy;floor(lk.b)}
 const s=Math.max(.5,1.02-up*.22),g=c.createRadialGradient(0,0,0,0,0,s*S);g.addColorStop(0,'rgba(18,20,28,.62)');g.addColorStop(.62,'rgba(18,20,28,.4)');g.addColorStop(1,'rgba(18,20,28,0)');c.save();c.translate(cx,cy);c.scale(1,SP);c.beginPath();c.arc(0,0,s*S,0,TAU);c.fillStyle=g;c.fill();c.restore();
 ox=cx;oy=cy-up*S;foot();PIECE[lk.k]()}
// ---------- a live one on a canvas ----------
let mine={...BASE};const all=[],tall=()=>['wizard','party','top','halo'].includes(mine.h)||mine.k==='king'&&mine.h==='none';
function live(cv,room){const c=cv.getContext('2d');let W=0,H=0,S=40,cx=0,cy=0,t=0,ry=0,vy=0,hop=0,happy=0,blink=2.4,raf=0,last=0,drag=null,sp=[];
 function size(){const b=cv.parentElement.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);if(!b.width)return;W=b.width;H=b.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+'px';cv.style.height=H+'px';c.setTransform(d,0,0,d,0,0);S=room?Math.max(30,Math.min(50,(H-room)/4.5))*(tall()?.92:1):Math.min(58,(H-14)/(tall()?5.300:4.700));cx=W/2;cy=H-12-S*(BH*1.4142*SP+TH*CP)}
 function draw(){if(!W)return;c.clearRect(0,0,W,H);paint(c,mine,{x:cx,y:cy,s:S,up:calm?.3:.32+Math.sin(t*1.8)*.085,ry,hop,happy,blink});
  for(const p of sp){const k=Math.sin(Math.min(1,p.l/p.m)*Math.PI);star(p.x,p.y,p.r*k,p.c,4,.32)}}
 const spark=(n,w)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,m=.9+Math.random()*.8;sp.push({x:cx+Math.cos(a)*S*w*(1+Math.random()*.4),y:cy-S*1.3+Math.sin(a)*S*1.2,r:3+Math.random()*3.500,c:Math.random()<.6?'#f3d27a':'#ffffff',l:m,m})}};
 function tick(d){t+=d;blink-=d;if(blink<0)blink=2.2+Math.random()*3;happy=Math.max(0,happy-d);
  if(hop>0){const b=hop;hop=Math.max(0,hop-d/.95);const e=k=>k<.14?0:k>.8?1:(1-Math.cos((k-.14)/.66*Math.PI))/2;ry+=(e(1-hop)-e(1-b))*TAU}
  else if(!drag){ry=(ry+vy*d)%TAU;if(Math.abs(TAU-Math.abs(ry))<.02)ry=0;vy*=Math.pow(.05,d);if(Math.abs(vy)<.6){const g=calm?0:Math.sin(t*.7)*.16;let q=((ry-g+Math.PI)%TAU+TAU)%TAU-Math.PI;ry-=q*Math.min(1,d*2.2)}} // turns back to face you
  for(const p of sp){p.l-=d;p.y-=d*9}sp=sp.filter(p=>p.l>0);if(!calm&&sp.length<2&&Math.random()<d*.5)spark(1,1.7)}
 function loop(n){raf=0;if(document.hidden||!cv.offsetParent)return;tick(Math.min(.05,(n-last)/1000));last=n;draw();if(!calm||hop>0||happy>0||drag||Math.abs(ry)>.01)raf=requestAnimationFrame(loop)}
 function run(){if(!W)size();if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
 const jump=()=>{if(hop>0)return;vy=0;hop=1;happy=2;spark(9,1.25);run()};
 cv.onpointerdown=e=>{drag={l:e.clientX,m:0,t:performance.now()};vy=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}run()};
 cv.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.l,n=performance.now(),d=Math.max(8,n-drag.t)/1000;drag.l=e.clientX;drag.t=n;drag.m+=Math.abs(dx);ry-=dx*.013;vy=vy*.5-dx*.013/d*.5};
 cv.onpointerup=()=>{if(!drag)return;const m=drag.m;drag=null;vy=Math.max(-11,Math.min(11,vy));if(m<6)jump();run()};cv.onpointercancel=()=>{drag=null;run()};
 new ResizeObserver(()=>{W=0;size();draw();run()}).observe(cv.parentElement);document.addEventListener('visibilitychange',run);size();draw();run();all.push(()=>{W=0;size();draw();run()});
 return{run,jump,draw,state:()=>({ry,hop,happy}),pose:(a,h,k)=>{cancelAnimationFrame(raf);raf=1;ry=a;hop=h||0;happy=k||0;blink=2;draw()}}}
return{OPT,BASE,clean,paint,live,set:o=>{const n=clean(o);if(JSON.stringify(n)===JSON.stringify(mine))return;mine=n;all.forEach(f=>f())},get:()=>({...mine})}})();
