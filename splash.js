// The start of the app: a stone lands on the floor of the map, the logo is built on it, then the camera pulls back to Home
// and the logo becomes the Home tab. Once per start, about 2 seconds. A tap skips it. An error, or 6 seconds, removes it,
// so the app always opens. app.js calls Splash.ready() when Home is drawn. To take it out: remove the script tag in index.html.
(()=>{let skipIt=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{if(sessionStorage.getItem('pt-nosp')){sessionStorage.removeItem('pt-nosp');skipIt=true}}catch(e){} // the app loaded itself again for an update
if(skipIt)return;
const root=document.createElement('div');root.setAttribute('aria-hidden','true');root.style.cssText='position:fixed;left:0;top:0;width:100%;height:100vh;z-index:999;touch-action:none;background:#050505';document.body.prepend(root);
let after=null,F,Gc;const kill=()=>{clearTimeout(safe);cancelAnimationFrame(raf);root.remove();for(const c of[F,Gc])if(c)c.width=c.height=0;const h=document.getElementById('hMap');if(h){h.style.transform=h.style.transformOrigin=''}const i=tabIcon();if(i){i.style.opacity='';i.style.transform=''}window.Splash=null;const f=after;after=null;if(f)f()};
const tabIcon=()=>document.querySelector('#tabs [data-v=home] svg');
let raf=0,safe=!window.SP_MANUAL&&setTimeout(()=>{try{kill()}catch(e){root.remove()}},6000);
try{
 const ST=[["sh","M-8.83 -15.14Q-2 -21 4.83 -15.14L30.93 7.29Q37 12.5 30.93 17.71L4.83 40.14Q-2 46 -8.83 40.14L-34.93 17.71Q-41 12.5 -34.93 7.29Z"],["base","M-6.85 -16.66Q0 -22.5 6.85 -16.66L31.41 4.31Q37.5 9.5 31.41 14.69L6.85 35.66Q0 41.5 -6.85 35.66L-31.41 14.69Q-37.5 9.5 -31.41 4.31Z"],["base","M-34.46 0H34.46V9.5H-34.46Z"],["line","M-34.46 1.71H34.46V4.94H-34.46Z"],["line","M-6.85 -21.22Q0 -27.06 6.85 -21.22L31.41 -0.25Q37.5 4.94 31.41 10.13L6.85 31.1Q0 36.94 -6.85 31.1L-31.41 10.13Q-37.5 4.94 -31.41 -0.25Z"],["base","M-6.85 -24.45Q0 -30.29 6.85 -24.45L31.41 -3.48Q37.5 1.71 31.41 6.9L6.85 27.87Q0 33.71 -6.85 27.87L-31.41 6.9Q-37.5 1.71 -31.41 -3.48Z"],["base","M-34.46 0H34.46V1.71H-34.46Z"],["rim","M-6.85 -26.16Q0 -32 6.85 -26.16L31.41 -5.19Q37.5 0 31.41 5.19L6.85 26.16Q0 32 -6.85 26.16L-31.41 5.19Q-37.5 0 -31.41 -5.19Z"],["ridge","M-5.32 -24.56Q0 -29.1 5.32 -24.56L29.54 -3.89Q34.1 0 29.54 3.89L5.32 24.56Q0 29.1 -5.32 24.56L-29.54 3.89Q-34.1 0 -29.54 -3.89Z"],["tl","M-1.9 -22.94Q-1.9 -25.34 -3.74 -23.79L-27.9 -3.45Q-29.74 -1.9 -27.34 -1.9L-17.49 -1.9Q-16.29 -1.9 -15.36 -2.66L-2.83 -13.03Q-1.9 -13.79 -1.9 -14.99Z"],["tr","M1.9 -22.94Q1.9 -25.34 3.74 -23.79L27.9 -3.45Q29.74 -1.9 27.34 -1.9L17.49 -1.9Q16.29 -1.9 15.36 -2.66L2.83 -13.03Q1.9 -13.79 1.9 -14.99Z"],["br","M1.9 22.94Q1.9 25.34 3.74 23.79L27.9 3.45Q29.74 1.9 27.34 1.9L17.49 1.9Q16.29 1.9 15.36 2.66L2.83 13.03Q1.9 13.79 1.9 14.99Z"],["bl","M-1.9 22.94Q-1.9 25.34 -3.74 23.79L-27.9 3.45Q-29.74 1.9 -27.34 1.9L-17.49 1.9Q-16.29 1.9 -15.36 2.66L-2.83 13.03Q-1.9 13.79 -1.9 14.99Z"],["mid","M-2.28 -12.6Q0 -14.55 2.28 -12.6L14.77 -1.95Q17.05 0 14.77 1.95L2.28 12.6Q0 14.55 -2.28 12.6L-14.77 1.95Q-17.05 0 -14.77 -1.95Z"]].map(([c,d])=>[c,new Path2D(d)]);
 const GREY={a:'#131518',b:'#1b1e22',page:'5,5,5',ink:'#08090a',bar:'#585e67',st:{base:'#585e67',line:'#3b4047',rim:'#555b64',ridge:'#41464d',tl:'#4c525a',bl:'#4f555d',tr:'#31353b',br:'#31353b',mid:'#3d4249',sh:'#0c0d0f'}};
 let L=null;try{L=JSON.parse(localStorage.getItem('pt-sp-land'))}catch(e){}
 if(!L)L={a:'#0f3b60',b:'#13466f',page:'7,20,34',ink:'#0a2540',bar:'#419be0',st:{base:'#419be0',rim:'#3b92d6',ridge:'#2b70b2',tl:'#3586cb',bl:'#398bd1',tr:'#205d98',br:'#205d98',mid:'#296cac',sh:'#0b2e4c'}};
 let W=root.clientWidth,H=root.clientHeight,OX=W/2;const D=Math.min(3,devicePixelRatio||1),SX=52.7,SY=45,S0=2.35,U=132/48,LW=132,LH=58*U,OY=Math.round(H*.59);
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w*D);c.height=Math.round(h*D);return c};
 F=mk(W,H);Gc=mk(W,H);const M=mk(LW,LH+8),T=mk(LW,LH+8),f=F.getContext('2d'),g=Gc.getContext('2d'),m=M.getContext('2d'),tt=T.getContext('2d');
 for(const c of[F,Gc]){c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';root.append(c)}
 // the page may get its full height, or the strip at the bottom, after the start: the pictures grow with it and are never stretched
 const fit=()=>{const w=root.clientWidth,h=root.clientHeight;if(w===W&&h===H)return;W=w;H=h;OX=W/2;for(const c of[F,Gc]){c.width=Math.round(W*D);c.height=Math.round(H*D)}};
 const KING=new Path2D('M20.5 10H27.5V15.5H33V21.5H27.5V26H36.5L31 37A28 28 0 0 0 38 53V130H10V53A28 28 0 0 0 17 37L11.5 26H20.5V21.5H15V15.5H20.5Z'),BODY=new Path2D('M0 5H48V18L44 22V130H4V22L0 18Z');
 const seg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),out=p=>1-Math.pow(1-p,3),out5=p=>1-Math.pow(1-p,5),io=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,back=(p,s)=>1+(s+1)*Math.pow(p-1,3)+s*Math.pow(p-1,2),mix=(a,b,k)=>a+(b-a)*k;
 const WAVE=210,HIT=930,EXIT=1330,FLY=640,END=EXIT+FLY+220;
 // ---- the logo as a shape, in grid units of the icon (48 x 58)
 function shape(t){m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-over';m.clearRect(0,0,M.width,M.height);m.setTransform(D*U,0,0,D*U,0,4*D);m.save();m.beginPath();m.rect(0,-2,48,60);m.clip();m.fillStyle='#fff';
  const b=out5(seg(t,230,560));if(b>0)m.fillRect(24*(1-b),48,48*b,10);
  const p=seg(t,360,800);if(p>0){const r=p===1?0:43*(1-back(p,.7));m.save();m.translate(0,r);m.fill(BODY);m.restore();
   for(let i=0;i<3;i++){const d=i===1?0:i?100:65,k=seg(t,610+d,860+d),y=k===1?0:5*(1-back(k,1.9));m.fillRect(i*18,r+y,12,8)}}
  m.restore();const k=seg(t,740,1180);m.globalCompositeOperation='destination-out';m.translate(0,k===1?0:50*(1-back(k,.75)));m.fill(KING)}
 const tint=c=>{tt.setTransform(1,0,0,1,0,0);tt.globalCompositeOperation='copy';tt.drawImage(M,0,0);tt.globalCompositeOperation='source-in';tt.fillStyle=c;tt.fillRect(0,0,T.width,T.height)};
 const grad=w=>{const q=tt.createLinearGradient(0,4*D,0,(LH+4)*D);q.addColorStop(0,'#fff');q.addColorStop(1,w?'#f3f3f2':'#b9c4cc');return q};
 // ---- floor: the same diamonds as the map on Home. s = camera, (x,y) = the middle of our stone on the screen
 function floor(t,x,y,s,dark){const w=SX*s,h=SY*s;f.setTransform(D,0,0,D,0,0);f.fillStyle=GREY.a;f.fillRect(0,0,W,H);
  const dm=(X,Y,k)=>{f.beginPath();f.moveTo(X,Y-h*k);f.lineTo(X+w*k,Y);f.lineTo(X,Y+h*k);f.lineTo(X-w*k,Y);f.fill()};
  const all=t>WAVE+620,glow=(X,Y,d,k)=>{const q=seg(t,HIT+d*55,HIT+d*55+380);if(q>0&&q<1){f.globalAlpha=.17*Math.sin(Math.PI*q)/(1+d*.2);f.fillStyle='#fff';dm(X,Y,k);f.globalAlpha=1}};if(all){f.fillStyle=L.a;f.fillRect(0,0,W,H)}
  for(let j=Math.floor(-y/h)-1;y+(j-1)*h<H;j++)for(let i=Math.floor(-x/w)-1;x+(i-1)*w<W;i++){if((i+j)&1)continue;const B=!(i&1)===home,X=x+i*w,Y=y+j*h;
   if(all){if(B){f.fillStyle=L.b;dm(X,Y,1)}glow(X,Y,Math.hypot(i,j),.94);continue}
   if(B){f.fillStyle=GREY.b;dm(X,Y,1)}
   const d=Math.hypot(i,j),w0=WAVE+Math.min(d*58,330),p=seg(t,w0,w0+260);if(p<=0)continue;f.fillStyle=B?L.b:L.a;dm(X,Y,p===1?1.006:out(p)*1.006);
   if(p<1){f.globalAlpha=.2*Math.sin(Math.PI*p)/(1+d*.2);f.fillStyle='#fff';dm(X,Y,out(p));f.globalAlpha=1}}
  const c=seg(t,WAVE,WAVE+600),pg=GREY.page.split(',').map((v,n)=>Math.round(mix(+v,+L.page.split(',')[n],c))).join(),q=f.createRadialGradient(OX,OY-50,90,OX,OY-50,Math.max(W,H)*.62);q.addColorStop(0,`rgba(${pg},0)`);q.addColorStop(1,`rgba(${pg},${.93*dark})`);f.fillStyle=q;f.fillRect(0,0,W,H);const u=1-seg(t,0,150);if(u>0){f.globalAlpha=u;f.fillStyle='#050505';f.fillRect(0,0,W,H);f.globalAlpha=1}}
 let home=true,A=null,skip=0; // home: our stone lies on a light square of the floor
 function stone(t,x,y,s){const p=seg(t,40,400);if(p<=0)return;const k=s*(p===1?1:back(p,1.5)),c=seg(t,WAVE-60,WAVE+110),push=3*Math.sin(Math.PI*seg(t,HIT-30,HIT+230));
  const dr=(P,o)=>{f.globalAlpha=o;for(const[n,d]of ST){if(n==='line'&&!P.line)continue;f.fillStyle=P[n];f.fill(d)}f.globalAlpha=1};
  f.save();f.translate(x,y+push);f.scale(k,k);dr(GREY.st,1);if(c>0)dr(L.st,c);f.restore();
  for(const h of[WAVE,HIT]){const r=seg(t,h,h+480);if(r<=0||r>=1)continue;const z=s*(1+out(r)*1.15);f.save();f.translate(x,y+5*s);f.scale(z,z);f.globalAlpha=(1-r)*.9;f.strokeStyle=L.bar;f.lineWidth=3.4*(1-r)+.3;f.beginPath();f.moveTo(0,-32);f.lineTo(37.5,0);f.lineTo(0,32);f.lineTo(-37.5,0);f.closePath();f.stroke();f.restore()}}
 // where the map and the tab are now. When they have moved, the picture follows within 200 ms, and is right when the logo lands
 const aim=t=>{const b=A.icon.getBoundingClientRect(),k=[W,H,b.left,b.top].join();if(k!==A.k){const m=A.map,old=A.k&&at(t);if(old)m.style.transform='';const r=m.getBoundingClientRect(),s=m.firstChild.getBoundingClientRect();A.k=k;A.x=s.left+A.pawn[0];A.y=s.top+A.pawn[1]-4;A.o=`${A.x-r.left}px ${A.y-r.top}px`;A.ix=b.left+b.width/2;A.iy=b.top+b.height/2;A.ih=b.height*20/26;A.t=t;A.d=old?[old.x-A.x,old.y-A.y,old.ix-A.ix,old.iy-A.iy]:[0,0,0,0]}return at(t)};
 const at=t=>{const q=1-io(seg(t,A.t,Math.max(A.t+1,Math.min(A.t+200,EXIT+FLY)))),d=A.d;return{x:A.x+d[0]*q,y:A.y+d[1]*q,ix:A.ix+d[2]*q,iy:A.iy+d[3]*q}};
 function draw(t){fit();const a=A&&t<EXIT+FLY?aim(t):A,e=A?seg(t,EXIT,EXIT+FLY):0,z=io(seg(e,0,.94)),s=mix(S0,1,z),x=A?mix(OX,a.x,z):OX,y=A?mix(OY,a.y,z):OY;
  shape(Math.min(t,1400));
  floor(t,x,y,s,1-.75*z);stone(t,x,y,s);
  const r=seg(t,HIT-20,HIT+420),lift=r<1?-7*Math.sin(r*Math.PI*2)*Math.pow(1-r,1.4):0,sh=1-seg(e,0,.28);
  // shadow on the floor, away from the light like all shadows in the app
  if(sh>0){tint(L.ink);f.save();f.globalAlpha=.5*sh;f.translate(x,y+4);f.transform(1,0,.72,.6,0,0);f.drawImage(T,-LW/2,-LH-4,LW,LH+8);f.restore()}
  // logo
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,Gc.width,Gc.height);let cx=OX,cy=OY+4+lift-LH/2,k=1,dp=9;
  if(e>0&&A){const q=io(seg(e,.02,1)),n=1-q,bx=mix(OX,a.ix,.25)+26,by=cy-150;cx=n*n*OX+2*n*q*bx+q*q*a.ix;cy=n*n*cy+2*n*q*by+q*q*a.iy;k=mix(1,A.ih/LH,Math.pow(q,.85));dp=mix(9,13,seg(q,0,.5))*(1-seg(q,.82,1))}
  const gone=e>=1;if(!gone&&t>200){g.setTransform(D*k,0,0,D*k,cx*D,cy*D);const X=-LW/2,Y=-LH/2-4;
   if(dp>.2){tint('#8693a0');const N=Math.ceil(dp*D*1.1);for(let i=N;i>0;i--){if(i===N-1)tint('#75828f');g.drawImage(T,X+dp*i/N*.95,Y-dp*i/N*.62,LW,LH+8)}}
   tint(grad(e>.5));g.drawImage(T,X,Y,LW,LH+8);
   const w=seg(t,HIT+120,HIT+560);if(w>0&&w<1){tint('#fff');tt.globalCompositeOperation='destination-in';const q=tt.createLinearGradient(0,0,T.width,T.height*.4),c=mix(-.2,1.2,io(w)),a=v=>Math.min(1,Math.max(0,v));q.addColorStop(a(c-.16),'rgba(0,0,0,0)');q.addColorStop(a(c),'#000');q.addColorStop(a(c+.16),'rgba(0,0,0,0)');tt.fillStyle=q;tt.fillRect(0,0,T.width,T.height);g.drawImage(T,X,Y,LW,LH+8)}}
  if(A){F.style.opacity=1-io(seg(e,.3,.95));A.map.style.transformOrigin=A.o;A.map.style.transform=e<1?`translate(${x-A.x}px,${y-A.y}px) scale(${s})`:'';
   const q=seg(t,EXIT+FLY,END);A.icon.style.opacity=e<1?0:'';A.icon.style.transform=q>0&&q<1?`scale(${1+.3*Math.sin(Math.PI*q)*(1-q)})`:''}
  return t>=END}
 // the app calls this when Home is drawn. o: land colours, where the pawn's stone is, colour of that stone
 let t0=0,wait=0,now=0,snd=null,hush=null;
 const ready=o=>{after=o.after;snd=o.sound;const i=tabIcon();
  L=o.land;home=o.light;A={map:document.getElementById('hMap'),icon:i,pawn:o.pawn};aim(now);i.style.transformOrigin='50% 50%';if(snd&&!('standalone'in navigator))hush=snd(now,true)};
 const tick=n=>{try{t0=t0||n;let t=(n-t0)*1.08-wait;if(!A&&t>EXIT-10){wait+=t-(EXIT-10);t=EXIT-10}if(skip&&A&&t<EXIT){wait-=EXIT-t;t=EXIT}now=t;if(t>EXIT+FLY)root.style.pointerEvents='none';if(draw(t))kill();else raf=requestAnimationFrame(tick)}catch(e){kill()}};
 // a tap skips to the end. It also lets an iPhone play sound (the app's own wake() runs first), so what is still to come is heard: the king and the flight
 root.addEventListener('pointerup',()=>{if(skip||!A||now>EXIT+FLY)return;skip=1;try{if(now<HIT){if(hush)hush();if(snd)snd(HIT,false,EXIT-HIT)}else if(!hush&&snd&&now<EXIT)snd(EXIT,false)}catch(e){}});
 window.Splash={ready:o=>{try{ready(o)}catch(e){kill()}},draw,END};
 draw(0);root.style.background='none'; // from here the floor covers the app, and fades out to it
if(!window.SP_MANUAL)raf=requestAnimationFrame(tick);
}catch(e){kill()}})();
