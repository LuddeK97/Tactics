// A small, round rook with a face, floating over a piece of chess board. Drawn with smooth shapes in an isometric view.
// Drag turns it. A tap makes it hop, spin once and smile.
const Rook=(()=>{
const cv=document.getElementById('cv'),c=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SP=.5,CP=Math.sqrt(.75),TAU=Math.PI*2,BH=1.42,TH=.3,N=5,R1=.95,R0=.63,HEAD=1.42,NOTCH=1.8,TOP=2.12,GAP=.36;
let W=0,H=0,S=40,cx=0,cy=0,t=0,ry=0,vy=0,hop=0,happy=0,blink=2.4,raf=0,last=0,drag=null,sp=[];
function size(){const b=cv.parentElement.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);if(!b.width)return;W=b.width;H=b.height;cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+'px';cv.style.height=H+'px';c.setTransform(d,0,0,d,0,0);
 S=Math.max(30,Math.min(50,(H-128)/4.5));cx=W/2;cy=H-12-S*(BH*1.4142*SP+TH*CP)}
let ox=0,oy=0,sx=1,sy=1; // where the rook stands, and squash
const X=x=>ox+x*S*sx,Y=(y,z)=>oy-(y*CP*sy-z*SP)*S; // x right, y up, z towards the viewer
const grad=(r,st)=>{const g=c.createLinearGradient(X(-r),0,X(r),0);st.forEach(([p,k])=>g.addColorStop(p,k));return g};
const LIGHT=[[0,'#e6e8ee'],[.22,'#ffffff'],[.5,'#f4f5f8'],[.78,'#c9cdd8'],[1,'#a2a8b8']],DARK=[[0,'#5a6072'],[.5,'#7d8496'],[1,'#a4aabb']],GOLD=[[0,'#e9c869'],[.25,'#fbe7a6'],[.6,'#e2b849'],[1,'#a9771f']];
const ell=(y,r)=>{c.beginPath();c.ellipse(X(0),Y(y,0),r*S*sx,r*S*SP,0,0,TAU)};
const fill=(f,w)=>{c.fillStyle=f;c.fill();if(w){c.strokeStyle=f;c.lineWidth=w;c.lineJoin='round';c.stroke()}};
// side of a round part between two heights; pinch pulls the waist in
function side(y0,y1,r0,r1,f,pinch=0){c.beginPath();c.ellipse(X(0),Y(y0,0),r0*S*sx,r0*S*SP,0,Math.PI,0,true);const m=(y0+y1)/2,rm=(r0+r1)/2-pinch;c.quadraticCurveTo(X(rm),Y(m,0),X(r1),Y(y1,0));c.ellipse(X(0),Y(y1,0),r1*S*sx,r1*S*SP,0,0,Math.PI,true);c.quadraticCurveTo(X(-rm),Y(m,0),X(-r0),Y(y0,0));c.closePath();fill(f)}
const arc=(r,y,a,b)=>{for(let i=0;i<=14;i++){const q=a+(b-a)*i/14;c.lineTo(X(Math.sin(q)*r),Y(y,Math.cos(q)*r))}}; // angle 0 faces the viewer
function tooth(m){const h=TAU/N*(1-GAP)/2,a=m-h,b=m+h,E=1.6;
 const wall=(q,k)=>{c.beginPath();for(const [r,y] of [[R0,NOTCH],[R1,NOTCH],[R1,TOP],[R0,TOP]])c.lineTo(X(Math.sin(q)*r),Y(y,Math.cos(q)*r));c.closePath();fill(k,E)};
 const outer=()=>{c.beginPath();arc(R1,NOTCH-.02,a,b);arc(R1,TOP,b,a);c.closePath();fill(grad(R1,LIGHT),E)},inner=()=>{c.beginPath();arc(R0,NOTCH-.02,a,b);arc(R0,TOP,b,a);c.closePath();fill(grad(R0,DARK),E)};
 const front=Math.cos(m)>0;if(!front)inner();
 if(Math.sin(a)>.02)wall(a,'#dfe2e9');if(-Math.sin(b)>.02)wall(b,'#8d94a6'); // the end that is turned to the viewer
 if(front||Math.abs(Math.sin(m))>.8)outer();
 c.beginPath();arc(R1,TOP,a,b);arc(R0,TOP,b,a);c.closePath();fill('#ffffff',E)}
function board(){const P=(a,b,y=0)=>[cx+(a-b)*.7071*S,cy-(y*CP-(a+b)*.7071*SP)*S],poly=(p,f,w=0)=>{c.beginPath();p.forEach(q=>c.lineTo(q[0],q[1]));c.closePath();fill(f,w)};
 const h=BH,w=5;poly([P(-h,h),P(h,h),P(h,h,-TH),P(-h,h,-TH)],'#4a4e5b',w);poly([P(h,-h),P(h,h),P(h,h,-TH),P(h,-h,-TH)],'#2b2e37',w);poly([P(-h,-h),P(h,-h),P(h,h),P(-h,h)],'#e3b94c',w+1.5);
 poly([P(-h,-h),P(h,-h),P(h,h),P(-h,h)],'#e9eaee',w-1.5);c.save();c.beginPath();[P(-h,-h),P(h,-h),P(h,h),P(-h,h)].forEach(q=>c.lineTo(q[0],q[1]));c.closePath();c.clip();const k=2*h/3;for(let i=0;i<3;i++)for(let j=0;j<3;j++)if((i+j)%2){const a=-h+i*k,b=-h+j*k;poly([P(a,b),P(a+k,b),P(a+k,b+k),P(a,b+k)],'#8a90a0')}c.restore()}
function face(){const dir=((-ry%TAU)+TAU)%TAU,FY=.98,r=.755,at=(da,y)=>{const q=dir+da,z=Math.cos(q);return z<.12?null:{x:X(Math.sin(q)*r),y:Y(y,z*r),k:Math.max(.25,Math.cos(q))}};c.lineCap='round';
 for(const e of[-1,1]){const b=at(e*.72,FY-.2);if(b){c.beginPath();c.ellipse(b.x,b.y,.12*S*b.k,.065*S,0,0,TAU);c.fillStyle='rgba(243,148,140,.75)';c.fill()}
  const p=at(e*.4,FY);if(!p)continue;const u=S*.085,w=u*p.k;if(happy>0){c.beginPath();c.moveTo(p.x-w*1.25,p.y+u*.5);c.quadraticCurveTo(p.x,p.y-u*1.5,p.x+w*1.25,p.y+u*.5);c.strokeStyle='#23252e';c.lineWidth=S*.055;c.stroke();continue}
  const o=blink<.16?Math.max(.12,Math.abs(blink-.08)/.08):1;c.beginPath();c.ellipse(p.x,p.y,w,u*1.45*o,0,0,TAU);c.fillStyle='#23252e';c.fill();if(o>.6){c.beginPath();c.arc(p.x-w*.3,p.y-u*.6,u*.36,0,TAU);c.fillStyle='#fff';c.fill()}}
 const m=at(0,FY-.17);if(m){const w=S*.085*m.k;c.beginPath();c.moveTo(m.x-w,m.y);if(happy>0){c.quadraticCurveTo(m.x,m.y+S*.2,m.x+w,m.y);c.closePath();c.fillStyle='#23252e';c.fill();c.lineWidth=S*.03;c.lineJoin='round'}else{c.quadraticCurveTo(m.x,m.y+S*.09,m.x+w,m.y);c.lineWidth=S*.042}c.strokeStyle='#23252e';c.stroke()}}
function draw(){if(!W)return;c.clearRect(0,0,W,H);let up=calm?.3:.32+Math.sin(t*1.8)*.085;sx=sy=1;
 if(hop>0){const k=1-hop;if(k<.14){sy=1-.16*Math.sin(k/.14*Math.PI/2);sx=2-sy}else if(k<.8){const q=(k-.14)/.66;up+=Math.sin(q*Math.PI)*.95;sy=1+.08*Math.sin(q*Math.PI);sx=2-sy}else{sy=1-.13*Math.sin((k-.8)/.2*Math.PI);sx=2-sy}}
 board();const s=Math.max(.5,1.02-up*.22),g=c.createRadialGradient(0,0,0,0,0,s*S);g.addColorStop(0,'rgba(18,20,28,.62)');g.addColorStop(.62,'rgba(18,20,28,.4)');g.addColorStop(1,'rgba(18,20,28,0)');c.save();c.translate(cx,cy);c.scale(1,SP);c.beginPath();c.arc(0,0,s*S,0,TAU);c.fillStyle=g;c.fill();c.restore();
 ox=cx;oy=cy-up*S;
 side(0,.24,.98,.98,grad(.98,LIGHT));ell(.24,.98);fill('#fbfbfd');side(.25,.34,.84,.82,grad(.84,GOLD));ell(.34,.82);fill('#f6e3a5');
 side(.34,HEAD+.05,.77,.77,grad(.8,LIGHT),.05);
 c.save();c.beginPath();c.rect(X(-.775),Y(HEAD+.1,0),1.55*S*sx,S*2);c.clip();c.beginPath();c.ellipse(X(0),Y(HEAD-.1,0),.9*S*sx,.9*S*SP,0,0,TAU);c.fillStyle='rgba(70,76,96,.26)';c.fill();c.restore(); // shadow under the crown
 face();side(HEAD,NOTCH,.87,R1,grad(R1,LIGHT));ell(NOTCH,R1);fill('#eef0f4');
 ell(NOTCH,R0);c.save();fill(grad(R0,DARK));c.clip();ell(NOTCH-.26,R0);fill('#3c4150');c.restore();
 const ms=[];for(let i=0;i<N;i++)ms.push((((i*TAU/N-ry)%TAU)+TAU)%TAU);ms.sort((a,b)=>Math.cos(a)-Math.cos(b)).forEach(tooth);
 for(const p of sp){const k=Math.sin(Math.min(1,p.l/p.m)*Math.PI),r=p.r*k;c.save();c.translate(p.x,p.y);c.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4,d=i%2?r*.32:r;c.lineTo(Math.cos(q)*d,Math.sin(q)*d)}c.closePath();c.fillStyle=p.c;c.fill();c.restore()}}
const spark=(n,w)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,m=.9+Math.random()*.8;sp.push({x:cx+Math.cos(a)*S*w*(1+Math.random()*.4),y:cy-S*1.3+Math.sin(a)*S*1.2,r:3+Math.random()*3.500,c:Math.random()<.6?'#f3d27a':'#ffffff',l:m,m})}};
function tick(d){t+=d;blink-=d;if(blink<0)blink=2.2+Math.random()*3;happy=Math.max(0,happy-d);
 if(hop>0){const b=hop;hop=Math.max(0,hop-d/.95);const e=k=>k<.14?0:k>.8?1:(1-Math.cos((k-.14)/.66*Math.PI))/2;ry+=(e(1-hop)-e(1-b))*TAU}
 else if(!drag){ry=(ry+vy*d)%TAU;if(Math.abs(TAU-Math.abs(ry))<.02)ry=0;vy*=Math.pow(.05,d);if(Math.abs(vy)<.6){const g=calm?0:Math.sin(t*.7)*.16;let q=((ry-g+Math.PI)%TAU+TAU)%TAU-Math.PI;ry-=q*Math.min(1,d*2.2)}} // turns back to face you
 for(const p of sp){p.l-=d;p.y-=d*9}sp=sp.filter(p=>p.l>0);if(!calm&&sp.length<2&&Math.random()<d*.5)spark(1,1.7)}
function loop(n){raf=0;if(document.hidden||!cv.offsetParent)return;tick(Math.min(.05,(n-last)/1000));last=n;draw();if(!calm||hop>0||happy>0||drag||Math.abs(ry)>.01)raf=requestAnimationFrame(loop)}
function run(){if(!W)size();if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
cv.onpointerdown=e=>{drag={l:e.clientX,m:0,t:performance.now()};vy=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}run()};
cv.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.l,n=performance.now(),d=Math.max(8,n-drag.t)/1000;drag.l=e.clientX;drag.t=n;drag.m+=Math.abs(dx);ry-=dx*.013;vy=vy*.5-dx*.013/d*.5};
cv.onpointerup=()=>{if(!drag)return;const m=drag.m;drag=null;vy=Math.max(-11,Math.min(11,vy));if(m<6&&!(hop>0)){vy=0;hop=1;happy=2;spark(9,1.25)}run()};cv.onpointercancel=()=>{drag=null;run()};
new ResizeObserver(()=>{W=0;size();draw();run()}).observe(cv.parentElement);document.addEventListener('visibilitychange',run);
size();draw();run();
return{run,state:()=>({ry,hop,happy}),pose:(a,h,k)=>{cancelAnimationFrame(raf);raf=1;ry=a;hop=h||0;happy=k||0;blink=2;draw()}}})();
