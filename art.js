const AN={T:0,P:6};const wv=(n,ph=0)=>Math.sin(2*Math.PI*n*AN.T/AN.P+ph),fr=(n,ph=0)=>{const q=n*AN.T/AN.P+ph;return q-Math.floor(q)};
const sway=(x,y,s,deg,k=1)=>`<g transform="translate(${x} ${y})${k!==1?` scale(${k})`:''} skewX(${(+deg).toFixed(3)})">${s}</g>`;
// Pocket tactics, opening map: hand-drawn flat vector parts. Units = pt, y down, (0,0) = foot of the object.
const A=(()=>{
let uid=0;const f=n=>Math.round(n*100)/100;
const p=(d,c,x='')=>`<path d="${d}" fill="${c}" ${x}/>`;
const st=(d,c,w,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const el=(x,y,rx,ry,c,x2='')=>`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" ${x2}/>`;
const g=(x,y,s,k=1,r=0)=>`<g transform="translate(${f(x)} ${f(y)})${k!==1?` scale(${Array.isArray(k)?k.join(' '):k})`:''}${r?` rotate(${r})`:''}">${s}</g>`;
const clip=(d,s)=>{const i='k'+uid++;return `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${s}</g>`};
const eld=(x,y,rx,ry)=>`M${f(x-rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2*rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2*rx)} 0Z`;
function cr(P,closed=true,k=1){const n=P.length,q=i=>closed?P[(i+n)%n]:P[Math.max(0,Math.min(n-1,i))];let d=`M${f(P[0][0])} ${f(P[0][1])}`;
 for(let i=0;i<(closed?n:n-1);i++){const a=q(i-1),b=q(i),c=q(i+1),e=q(i+2);d+=`C${f(b[0]+(c[0]-a[0])/6*k)} ${f(b[1]+(c[1]-a[1])/6*k)} ${f(c[0]-(e[0]-b[0])/6*k)} ${f(c[1]-(e[1]-b[1])/6*k)} ${f(c[0])} ${f(c[1])}`}return d+(closed?'Z':'')}
function rp(P,r=4){const n=P.length;let d='';for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],R=Array.isArray(r)?r[i]:r;
 const u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),k=Math.min(R,lu/2,lv/2);
 const s=[b[0]+u[0]/lu*k,b[1]+u[1]/lu*k],e=[b[0]+v[0]/lv*k,b[1]+v[1]/lv*k];d+=`${i?'L':'M'}${f(s[0])} ${f(s[1])}Q${f(b[0])} ${f(b[1])} ${f(e[0])} ${f(e[1])}`}return d+'Z'}
const poly=P=>'M'+P.map(q=>f(q[0])+' '+f(q[1])).join('L')+'Z';

// ---------- stones
const SX=52.7,SY=45;
const dia=(w,h,y=0,x=0)=>[[x,y-h],[x+w,y],[x,y+h],[x-w,y]];
function stone(c,label,o={}){const k=o.k||1,w=37.5*k,h=32*k,r=[9*k,8*k,9*k,8*k],t=9.5*k;let s='';
 s+=p(rp(dia(w+1.5,h+1.5,t+3,-2),r),c.sh);
 // the side: the outline moved down. side(a,b) closes the gap at the left and right corner between two heights
 const xe=w-4*k*w/Math.hypot(w,h),side=(a,b,col)=>p(`M${f(-xe)} ${f(a)}H${f(xe)}V${f(b)}H${f(-xe)}Z`,col);
 s+=p(rp(dia(w,h,t),r),c.base)+side(0,t,c.base);
 if(c.line)s+=side(t*.18,t*.52,c.line)+p(rp(dia(w,h,t*.52),r),c.line)+p(rp(dia(w,h,t*.18),r),c.base)+side(0,t*.18,c.base);
 s+=p(rp(dia(w,h),r),c.rim);
 const iw=w-3.4*k,ih=h-2.9*k,I=dia(iw,ih),cw=iw*.5,ch=ih*.5,C=dia(cw,ch),q=1.9*k;
 s+=p(rp(I,[7*k,6*k,7*k,6*k]),c.ridge);
 const F=(a,b,ca,cb,col,ex,ey)=>p(rp([[a[0]+ex[0]*q,a[1]+ex[1]*q],[b[0]+ey[0]*q,b[1]+ey[1]*q],[cb[0]+ey[0]*q,cb[1]+ey[1]*q],[ca[0]+ex[0]*q,ca[1]+ex[1]*q]],[2.4*k,2.4*k,1.2*k,1.2*k]),col);
 // facets: top-left, top-right, bottom-right, bottom-left
 const V=[1.0,.86];
 const T=I[0],R=I[1],B=I[2],L=I[3];
 s+=F([T[0],T[1]+3*k],[L[0]+3.6*k,L[1]],C[0],C[3],c.tl,[-1,.4],[.4,-1]);
 s+=F([T[0],T[1]+3*k],[R[0]-3.6*k,R[1]],C[0],C[1],c.tr,[1,.4],[-.4,-1]);
 s+=F([B[0],B[1]-3*k],[R[0]-3.6*k,R[1]],C[2],C[1],c.br,[1,-.4],[-.4,1]);
 s+=F([B[0],B[1]-3*k],[L[0]+3.6*k,L[1]],C[2],C[3],c.bl,[-1,-.4],[.4,1]);
 s+=p(rp(C,3*k),c.mid);
 if(label==='check'){s+=check(c.chk)}
 else if(label==='check0'){const d=(y)=>rp([[-15,-2+y],[-9.5,-7.5+y],[-3.6,-1.2+y],[9.5,-14.4+y],[15,-9+y],[-3.6,9.6+y]].map(q=>[q[0],q[1]+1]),1.4);s+=p(d(4),c.chk)+p(d(2),c.chk)+p(d(0),'#fff')}
 else if(label!=null){const a=`font-family="Mont" font-weight="900" font-size="${(''+label).length>2?19:21.5}" text-anchor="middle" letter-spacing="-.6"`;
  s+=`<g opacity="${o.la??1}"><text x="0" y="8.6" ${a} fill="${c.ink}" stroke="${c.ink}" stroke-width="4.6" stroke-linejoin="round">${label}</text><text x="0" y="6.6" ${a} fill="${c.ink}" stroke="${c.ink}" stroke-width="4.4" stroke-linejoin="round">${label}</text><text x="0" y="5.4" ${a} fill="#fff">${label}</text></g>`}
 return s}

function check(col,k=1){const d=(y)=>rp([[-15,-2+y],[-9.5,-7.5+y],[-3.6,-1.2+y],[9.5,-14.4+y],[15,-9+y],[-3.6,9.6+y]].map(q=>[q[0],q[1]+1]),1.4);const q=p(d(4),col)+p(d(2),col)+p(d(0),'#fff');return k===1?q:g(0,0,q,Math.max(.001,k))}

// ---------- palm
function frond(a,len,droop,W,c,n=8){a*=Math.PI/180;const P0=[0,0],P1=[Math.cos(a)*len*.55,Math.sin(a)*len*.55-Math.abs(droop)*.12],P2=[Math.cos(a)*len,Math.sin(a)*len+droop];
 const B=t=>[2*(1-t)*t*P1[0]+t*t*P2[0],2*(1-t)*t*P1[1]+t*t*P2[1]],D=t=>{const x=2*(1-t)*P1[0]+2*t*(P2[0]-P1[0]),y=2*(1-t)*P1[1]+2*t*(P2[1]-P1[1]),l=Math.hypot(x,y);return[-y/l,x/l]};
 const w=t=>W*Math.pow(Math.sin(Math.PI*Math.min(1,.1+t*.86)),.75),at=(t,o)=>{t=Math.min(1,t);const b=B(t),m=D(t);return[b[0]+m[0]*o,b[1]+m[1]*o]};
 const half=s=>{let d='M0 0';for(let i=0;i<n;i++){const t0=.05+i/n*.9,t1=.05+(i+1)/n*.9,dt=t1-t0,tip=at(t1+dt*.55,s*w(t1)),c1=at(t0+dt*.35,s*w(t0+dt*.3)*1.12),v=at(t1,s*w(t1)*.42),c2=at(t1+dt*.12,s*w(t1)*.62);
   d+=`Q${c1.map(f).join(' ')} ${tip.map(f).join(' ')}Q${c2.map(f).join(' ')} ${v.map(f).join(' ')}`}
   const e=at(1,0);d+=`L${e.map(f).join(' ')}`;for(let t=.9;t>0;t-=.15)d+=`L${at(t,0).map(f).join(' ')}`;return d+'Z'};
 const up=Math.cos(a)>0?-1:1;let sp='M'+[0,.2,.4,.6,.8,.93].map(t=>at(t,0).map(f).join(' ')).join('L');
 return p(half(-up),c[1])+p(half(up),c[0])+st(sp,c[2],1.3)}
function trunk(h,lean,w0,w1,n,c){const C=t=>[lean*Math.pow(t,1.7),-h*t],W=t=>w0+(w1-w0)*Math.pow(t,.7);let s='';
 for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n,a=C(t0),b=C(t1),wa=W(t0)*.84,wb=W(t1)*1.06;
  const d=`M${f(a[0]-wa)} ${f(a[1]+1)}Q${f(a[0])} ${f(a[1]+4.5)} ${f(a[0]+wa)} ${f(a[1]+1)}L${f(b[0]+wb)} ${f(b[1]+.5)}Q${f(b[0])} ${f(b[1]+4)} ${f(b[0]-wb)} ${f(b[1]+.5)}Z`;
  s+=p(d,c[1])+clip(d,p(`M${f(a[0]-wa-4)} ${f(a[1]+8)}L${f(a[0]-wa*.25)} ${f(a[1]+8)}L${f(b[0]-wb*.35)} ${f(b[1])}L${f(b[0]-wb-4)} ${f(b[1])}Z`,c[2])+p(`M${f(a[0]+wa*.45)} ${f(a[1]+8)}L${f(a[0]+wa+4)} ${f(a[1]+8)}L${f(b[0]+wb+4)} ${f(b[1])}L${f(b[0]+wb*.4)} ${f(b[1])}Z`,c[0])+p(`M${f(b[0]-wb-2)} ${f(b[1]-2)}L${f(b[0]-wb-2)} ${f(b[1]+1.6)}Q${f(b[0])} ${f(b[1]+6)} ${f(b[0]+wb+2)} ${f(b[1]+1.6)}L${f(b[0]+wb+2)} ${f(b[1]-2)}Z`,c[3]))}
 return s}
const G0=['#6fae5c','#4c8c50','#94c873'],G1=['#4c8c50','#35704a','#6aa55c'],G2=['#35704a','#275a43','#4a8650'],G3=['#275a43','#1d4a3c','#35704a'];
const TR=['#c08a58','#a47048','#80523a','#6a4131'];
function crown(k=1,w=0){let q=0;const F=(a,l,d,...r)=>{q++;return frond(a+w*1.5+Math.sin(q*1.7)*w*.8,l,d+w*2.2*Math.cos(q*1.3),...r)};let s='';
 s+=F(-118,56*k,14,12*k,G3)+F(-62,58*k,14,12*k,G3)+F(-90,46*k,0,11*k,G3);
 s+=F(-160,74*k,34,13*k,G2)+F(-22,76*k,34,13*k,G2);
 s+=F(-138,70*k,20,13*k,G1)+F(-42,72*k,20,13*k,G1);
 s+=F(176,66*k,42,13*k,G1)+F(6,66*k,44,13*k,G1);
 s+=F(146,52*k,34,12.5*k,G0)+F(38,54*k,34,12.5*k,G0)+F(98,40*k,22,12*k,G0);
 return s}
const nut=(x,y,r=6)=>el(x,y,r,r*1.05,'#5b3527')+el(x+r*.18,y-r*.12,r*.74,r*.76,'#7a4a33')+el(x+r*.34,y-r*.34,r*.3,r*.26,'#a06a48');
function palm(h=120,lean=22,k=1,w=0){lean+=w*1.6;const tx=lean,ty=-h;return trunk(h,lean,8.6*k,5.4*k,Math.round(h/11),TR)+g(tx,ty,nut(-7,6)+nut(6,8)+nut(-1,11,6.4)+crown(k,w))}
function palmShadow(h,lean,k,c){ // flat, falls to the lower left
 let s=st(`M0 0Q${f(-h*.3)} ${f(h*.06)} ${f(-h*.62)} ${f(h*.2)}`,c,9*k);const F=a=>frond(a,54*k,6,12*k,[c,c,c]);
 return s+g(-h*.62,h*.2,[-170,-130,-80,-35,0,40,90,140].map(F).join(''),[1,.8])}

// ---------- palapa (thatch roof)
function thatch(){const c={l:'#e0b468',m:'#c89850',d:'#a87a3e',x:'#7f5a30',e:'#f0cd86'};let s='';
 const tier=(y0,r0,y1,r1,n,ph,i)=>{ // from small ring (y0,r0) to fringe ring (y1,r1)
  const q=.62,E=(a,r,y)=>[Math.cos(a)*r,y+Math.sin(a)*r*q],a0=-.32,a1=Math.PI+.32;let top=[],d='';
  const T=E(a0,r0,y0);d=`M${f(T[0])} ${f(T[1])}`;const N=n;
  let fr=`L`+E(a0,r1,y1).map(f).join(' ');
  for(let j=0;j<N;j++){const b0=a0+(a1-a0)*j/N,b1=a0+(a1-a0)*(j+1)/N,m=(b0+b1)/2+Math.sin(j*2.3+ph)*.02,L=1.075+.035*Math.sin(j*1.9+ph*2),t=E(m,r1*L,y1+2.2+1.2*Math.sin(j*2.7+ph)),v=E(b1,r1*.985,y1),c1=E(b0+(b1-b0)*.12,r1*1.05,y1+1),c2=E(b0+(b1-b0)*.88,r1*1.05,y1+1);
   fr+=`Q${c1.map(f).join(' ')} ${t.map(f).join(' ')}Q${c2.map(f).join(' ')} ${v.map(f).join(' ')}`}
  d+=fr;d+=`L`+E(a1,r0,y0).map(f).join(' ')+`Q0 ${f(y0-r0*.5)} ${T.map(f).join(' ')}Z`;
  const ray=(a,w,col,k0=.0,k1=1)=>{const P=(aa,k)=>{const r=r0+(r1-r0)*k,y=y0+(y1-y0)*k;return E(aa,r,y)};const A0=P(a,k0),B=P(a-w,k1),C=P(a+w,k1);return p(`M${A0.map(f).join(' ')}L${B.map(f).join(' ')}L${C.map(f).join(' ')}Z`,col)};
  let in_='';const sec=(a,b,col)=>{let P=[];for(let k=0;k<=10;k++)P.push(E(a+(b-a)*k/10,r0*.98,y0-1));for(let k=10;k>=0;k--)P.push(E(a+(b-a)*k/10,r1*1.2,y1+5));return p(poly(P),col)};
  in_+=sec(a0-.3,.62,c.l)+sec(1.98,a1+.4,c.d);
  for(let j=0;j<N;j++){const a=a0+(a1-a0)*(j+1)/N;const col=a<.62?c.m:a>1.98?c.x:c.d;in_+=ray(a,.022,col,.42+.2*Math.abs(Math.sin(j*3+ph)),1.02)}
  for(let j=0;j<N;j+=2){const a=a0+(a1-a0)*(j+.5)/N;const col=a<.62?c.e:a>1.98?c.m:c.l;in_+=ray(a,.012,col,1,.35)}
  return{d,s:p(d,c.m)+clip(d,in_)}};
 const T1=tier(-36,30,0,62,17,0),T2=tier(-55,16,-24,44,13,1),T3=tier(-72,3,-44,27,9,2);
 s+=T1.s+clip(T1.d,g(-2.5,5.5,p(T2.d,c.x,'opacity=".75"')))+T2.s+clip(T2.d,g(-2,5,p(T3.d,c.x,'opacity=".75"')))+T3.s;
 s+=p(rp([[-5.5,-70],[-4,-79],[4,-79],[5.5,-70],[0,-67.5]],2),c.x)+p(rp([[-1,-69],[0,-78],[4,-78],[5,-70]],1.5),c.d)+el(0,-79,4.4,2.4,c.m);
 return s}
const post=(x,y,h)=>p(rp([[x-3.4,y-h],[x+3.4,y-h],[x+3.8,y],[x,y+2.2],[x-3.8,y]],1.4),'#a06a42')+p(rp([[x-3.4,y-h],[x-.4,y-h],[x-.4,y+2],[x-3.8,y]],1),'#7c4e34');
function palapa(){let s='';
 s+=post(-30,-34,30)+post(30,-34,30);
 s+=p(rp([[-34,-12],[-30,-30],[30,-30],[34,-12]],6),'#5d3b2b','opacity="0"');
 // round bar counter
 const top=`M-36 -20A36 21 0 0 0 36 -20L36 -8A36 21 0 0 1 -36 -8Z`;
 s+=p(top,'#2f8f95');let v='';for(let i=-5;i<=5;i++){const a=i/6*1.45,x=Math.sin(a)*36,x2=Math.sin(a+.1)*36;v+=p(`M${f(x)} -24L${f(x2)} -24L${f(x2)} 20L${f(x)} 20Z`,'#247681')}
 s+=clip(top,p('M-40 -30H-14V20H-40Z','#1f6572')+v+p('M18 -30H40V20H18Z','#48aaa8','opacity=".55"'));
 s+=p('M-40 -22.5A40 23.5 0 0 0 40 -22.5L40 -19A40 23.5 0 0 1 -40 -19Z','#80523a')+el(0,-22.5,40,23.5,'#c4874f')+el(0,-22.5,31,16.5,'#4b2f26');
 // things on the counter
 s+=g(17,-6,coco());s+=g(-20,-7,glass());
 s+=post(-46,3,62)+post(46,3,62);
 s+=g(0,-64,thatch(),.93);return s}
const coco=()=>el(0,-4,5.6,5.8,'#6b3f2c')+el(.8,-4.6,4.3,4.4,'#8a5638')+el(0,-8.4,4.4,2.3,'#f2e8d6')+st('M1 -8.5L5 -17','#d9534a',1.6);
const glass=()=>p(rp([[-3.6,-11],[3.6,-11],[2.6,0],[-2.6,0]],1),'#f3c25b')+p('M.6 -11H3.6L2.6 0H.6Z','#ffdf8c')+st('M-1 -11L-4 -17','#efe3cd',1.4);

// ---------- parasol, towel, board, star
function parasol(k=1){const R=48*k,q=.74,top=[3*k,-17*k],c=[['#dc5a4c','#efe3cd'],['#c4493f','#ddcdb0'],['#a53b38','#bfae93']],N=10,a0=.16;let s='',rim='';
 const E=(a,r=R)=>[Math.cos(a)*r,Math.sin(a)*r*q];
 s+=p(rp([[-2.4,20],[2.4,20],[2.4,R*q+24],[0,R*q+26],[-2.4,R*q+24]],1),'#8a5a3c')+p(rp([[.2,20],[2.4,20],[2.4,R*q+24],[.2,R*q+25]],1),'#b57c50');
 for(let i=0;i<N;i++){const a=a0+i/N*6.2832,b=a0+(i+1)/N*6.2832,A1=E(a),B1=E(b),m=(a+b)/2,M=E(m,R*.93);
  if(Math.sin(m)>-.25){const h=7*k;rim+=p(`M${A1.map(f).join(' ')}Q${M.map(f).join(' ')} ${B1.map(f).join(' ')}L${f(B1[0]*.985)} ${f(B1[1]+h*.7)}Q${f(M[0])} ${f(M[1]+h*1.7)} ${f(A1[0]*.985)} ${f(A1[1]+h*.7)}Z`,c[2][i%2])}}
 s+=rim;
 for(let i=0;i<N;i++){const a=a0+i/N*6.2832,b=a0+(i+1)/N*6.2832,A1=E(a),B1=E(b),m=(a+b)/2,M=E(m,R*.93),cv=(Z)=>[(Z[0]+top[0])/2+(Z[0]-top[0])*.04,(Z[1]+top[1])/2-4*k],ca=cv(A1),cb=cv(B1);
  const l=Math.cos(m-(-.5));const t=l>.35?0:l>-.55?1:1;
  s+=p(`M${top.map(f).join(' ')}Q${ca.map(f).join(' ')} ${A1.map(f).join(' ')}Q${M.map(f).join(' ')} ${B1.map(f).join(' ')}Q${cb.map(f).join(' ')} ${top.map(f).join(' ')}Z`,c[l>.1?0:1][i%2],`stroke="${c[l>.1?0:1][i%2]}" stroke-width=".4"`)}
 s+=el(top[0],top[1]-.5,5*k,3.6*k,'#b57c50')+el(top[0]+.6,top[1]-3*k,3*k,3*k,'#d9a06c');return s}
function towel(){const u=[.76,-.65],v=[.76,.65],Q=(a,b)=>[u[0]*a+v[0]*b,u[1]*a+v[1]*b],L=46,W=21,out=rp([Q(-L,-W),Q(L,-W),Q(L,W),Q(-L,W)],4);let b=p(poly([Q(-L-9,-W-9),Q(L+9,-W-9),Q(L+9,W+9),Q(-L-9,W+9)]),'#efe3cd');
 for(const [a,w,c] of [[-36,5,'#2f8f95'],[-26,2,'#dc5a4c'],[36,5,'#2f8f95'],[26,2,'#dc5a4c'],[0,8,'#dc5a4c'],[-13,1.6,'#2f8f95'],[13,1.6,'#2f8f95']])b+=p(poly([Q(a-w,-W-2),Q(a+w,-W-2),Q(a+w,W+2),Q(a-w,W+2)]),c);
 b+=p(poly([Q(-L,W*.45),Q(L,W*.45),Q(L,W+3),Q(-L,W+3)]),'#5a3a2a','opacity=".16"');let fr='';for(let i=-4;i<=4;i++){const y=i*W/4.7;for(const s of[-1,1]){const a=Q(s*L,y),e=Q(s*(L+5),y);fr+=st(`M${a.map(f).join(' ')}L${e.map(f).join(' ')}`,'#ddcdb0',1.8)}}
 return g(-2,3,p(out,'#8a5f30','opacity=".55"'))+fr+clip(out,b)}
function board(){const o='M0 -62C13 -46 15 -16 13 8C11.5 30 7 46 0 52C-7 46 -11.5 30 -13 8C-15 -16 -13 -46 0 -62Z';return p(o,'#efe3cd')+clip(o,p('M-20 -70H-5C-8 -30 -8 20 -4 60H-20Z','#d3c2a5')+p('M-20 -34L20 -44V-33L-20 -23Z','#dc5a4c')+p('M-20 -20L20 -30V-26L-20 -16Z','#2f8f95')+p('M-20 24L20 14V25L-20 35Z','#dc5a4c')+st('M1.5 -70V60','#b89d78',1.2))}
function star(c=['#dc5a4c','#b9443f','#f08a72'],R=12){const P=[],Q=[];for(let i=0;i<10;i++){const a=-1.35+i*Math.PI/5,r=i%2?R*.44:R;P.push([Math.cos(a)*r,Math.sin(a)*r*.86])}const d=rp(P,[4,2,4,2,4,2,4,2,4,2]);let s=g(-1.2,1.8,p(d,c[1]))+p(d,c[0]);for(let i=0;i<5;i++){const a=-1.35+i*2*Math.PI/5;for(const r of[.3,.55,.76])s+=el(Math.cos(a)*R*r,Math.sin(a)*R*r*.86,1.1-r*.5,1-r*.5,c[2])}return s}

// ---------- sailing boat, bow to the upper right
function boat(o={}){const L=88,W=33,U=[.76,-.6],V=[.72,.62],C={hull:'#efe3cd',hullD:'#c9b898',stripe:'#dc5a4c',stripeD:'#a93c3a',bot:'#25717f',botD:'#1b5866',rim:'#c98d55',rimL:'#e4b27a',rimD:'#94603b',in1:'#8b5a3b',in2:'#6b412d',in3:'#54321f'};
 const w=u=>u<-.25?.74+.26*(1-Math.pow((u+.25)/.75,2)):Math.pow(Math.max(0,1-Math.pow((u+.25)/1.25,2)),.72),z=u=>19+(u>0?13*u*u:4*u*u);
 const G=(u,s,k=1,dz=0,l=1)=>[U[0]*L*u*l+V[0]*W*w(u)*s*k,U[1]*L*u*l+V[1]*W*w(u)*s*k-z(u)-dz],Wl=(u,s,h=0)=>{const l=.86+.14*h,k=.7+.3*h;return[U[0]*L*u*l+V[0]*W*w(u)*s*k,U[1]*L*u*l+V[1]*W*w(u)*s*k-z(u)*h]};
 const R=(F,a,b,n=26)=>Array.from({length:n+1},(_,i)=>F(a+(b-a)*i/n)),D=P=>poly(P);let s='';
 const side=(h0,h1)=>[...R(u=>Wl(u,1,h0),-1,1),...R(u=>Wl(u,1,h1),1,-1)],tr=(h0,h1)=>[Wl(-1,1,h0),Wl(-1,-1,h0),Wl(-1,-1,h1),Wl(-1,1,h1)];
 s+=p(D(side(1,0)),C.hull)+p(D(side(.74,.5)),C.stripe)+p(D(side(.2,0)),C.bot)+p(D(tr(1,0)),C.hullD)+p(D(tr(.74,.5)),C.stripeD)+p(D(tr(.2,0)),C.botD);
 // shade towards the bow, one clean shape
 s+=clip(D(side(1,0)),p(D([...R(u=>Wl(u,1,.4+.6*Math.max(0,(u-.1)/.9)),.1,1),...R(u=>Wl(u,1,-.1),1,.1)]),'#7a5a48','opacity=".18"'));
 const out=[...R(u=>G(u,1),-1,1),...R(u=>G(u,-1),1,-1)],inn=[...R(u=>G(u,1,.82,0,.94),-1,.98),...R(u=>G(u,-1,.82,0,.94),.98,-1)];
 s+=p(D(out),C.rim,`stroke="${C.rim}" stroke-width="2.4" stroke-linejoin="round"`)+st('M'+R(u=>G(u,1,1.0,.8),-1,1).map(q=>q.map(f).join(' ')).join('L'),C.rimL,1.6);
 let I=p(D(inn),C.in1);const fl=(u,s)=>{const q=G(u,s,.6,0,.86);return[q[0],q[1]+13]};
 I+=p(D([...R(u=>G(u,1,.82,0,.94),-1,.98),...R(u=>{const q=G(u,1,.82,0,.94);return[q[0]-6,q[1]+ -4]},.98,-1)]),C.in1);
 I+=p(D([...R(u=>fl(u,1),-1,.9),...R(u=>fl(u,-1),.9,-1)]),C.in2);
 for(const k of[-.55,0,.55])I+=st('M'+R(u=>fl(u,k),-.95,.8,10).map(q=>q.map(f).join(' ')).join('L'),C.in3,1.3);
 const bench=(u,d=.09)=>{const a=G(u-d,1,.84,-3),b=G(u+d,1,.84,-3),c=G(u+d,-1,.84,-3),e=G(u-d,-1,.84,-3);return p(D([a,e,[e[0],e[1]+5],[a[0],a[1]+5]]),C.rimD)+p(D([a,b,c,e]),C.rim)+p(D([[(a[0]*3+b[0])/4,(a[1]*3+b[1])/4],b,c,[(e[0]*3+c[0])/4,(e[1]*3+c[1])/4]]),C.rimL)};
 I+=bench(-.72,.12)+bench(-.12)+bench(.42);s+=clip(D(inn),I);
 // foredeck
 const fd=[...R(u=>G(u,1,.9),.66,1),...R(u=>G(u,-1,.9),1,.66)];s+=p(D(fd),C.rimL)+p(D([...R(u=>G(u,-1,.9),.66,1),...R(u=>G(u,0,1),1,.66)]),C.rim);
 // mast and sails
 const mu=.2,mb=[U[0]*L*mu,U[1]*L*mu-12],H=132,mt=[mb[0]+3,mb[1]-H],cl=[U[0]*L*-.98-2,U[1]*L*-.98-34],jt=G(.97,0,1,3);
 const sw=o.sway||0;
 s+=st(`M${f(mt[0])} ${f(mt[1]+16)}L${f(jt[0])} ${f(jt[1])}`,'#d3c2a5',1);
 const jib=`M${f(mt[0]+2)} ${f(mt[1]+22)}Q${f((mt[0]+jt[0])/2+7+sw)} ${f((mt[1]+jt[1])/2+4)} ${f(jt[0]-3)} ${f(jt[1]-4)}Q${f(mb[0]+22)} ${f(mb[1]-22)} ${f(mb[0]+7)} ${f(mb[1]-24)}Q${f(mb[0]+13)} ${f(mb[1]-70)} ${f(mt[0]+2)} ${f(mt[1]+22)}Z`;
 s+=p(jib,'#d3c2a5')+clip(jib,p(`M${f(mt[0]-10)} ${f(mt[1])}L${f(mb[0]+13)} ${f(mb[1]-40)}L${f(mb[0]+4)} ${f(mb[1])}L${f(mb[0]-20)} ${f(mb[1])}Z`,'#b5a486'));
 s+=p(rp([[mb[0]-2.4,mb[1]+4],[mt[0]-1.4,mt[1]],[mt[0]+1.4,mt[1]],[mb[0]+2.6,mb[1]+4]],1),C.rimD)+p(rp([[mb[0]+.3,mb[1]+4],[mt[0],mt[1]],[mt[0]+1.4,mt[1]],[mb[0]+2.6,mb[1]+4]],1),C.rim);
 const h=[mt[0]-2,mt[1]+6],tk=[mb[0]-3,mb[1]-20];
 const sail=`M${f(h[0])} ${f(h[1])}C${f(h[0]-26-sw)} ${f(h[1]+38)} ${f(cl[0]+4-sw)} ${f(cl[1]-52)} ${f(cl[0])} ${f(cl[1])}Q${f((cl[0]+tk[0])/2+4)} ${f((cl[1]+tk[1])/2+13)} ${f(tk[0])} ${f(tk[1])}Q${f(tk[0]-7-sw*.6)} ${f((tk[1]+h[1])/2)} ${f(h[0])} ${f(h[1])}Z`;
 const ln=(t,dy=0)=>{const a=[h[0]+(cl[0]-h[0])*t-34,h[1]+(cl[1]-h[1])*t+dy+4],b=[h[0]+10,h[1]+(tk[1]-h[1])*t*.98+dy];return[a,b]};
 const band=(t0,t1,c)=>{const[a,b]=ln(t0),[d,e]=ln(t1);return p(`M${a.map(f).join(' ')}Q${f((a[0]+b[0])/2)} ${f((a[1]+b[1])/2+9)} ${b.map(f).join(' ')}L${e.map(f).join(' ')}Q${f((d[0]+e[0])/2)} ${f((d[1]+e[1])/2+9)} ${d.map(f).join(' ')}Z`,c)};
 s+=p(sail,'#f3e9d6')+clip(sail,band(.5,.66,'#dc5a4c')+band(.72,.77,'#dc5a4c')+p(`M${f(h[0]-4)} ${f(h[1]-4)}C${f(h[0]-30)} ${f(h[1]+44)} ${f(cl[0]+4)} ${f(cl[1]-46)} ${f(cl[0]+2)} ${f(cl[1]+8)}L${f(cl[0]-50)} ${f(cl[1])}L${f(h[0]-40)} ${f(h[1])}Z`,'#7a5a48','opacity="0"')+p(`M${f(h[0]+6)} ${f(h[1]-6)}Q${f(h[0]-22)} ${f((tk[1]+h[1])/2+8)} ${f(tk[0]-24)} ${f(tk[1]+16)}L${f(tk[0]+12)} ${f(tk[1]+16)}Z`,'#7a5a48','opacity=".2"'));
 s+=st(`M${f(cl[0]-1)} ${f(cl[1]+2)}Q${f((cl[0]+tk[0])/2+4)} ${f((cl[1]+tk[1])/2+14)} ${f(tk[0]+3)} ${f(tk[1]+2)}`,C.rimD,2.6);
 const pw=(o.wind||0)*3;s+=p(`M${f(mt[0])} ${f(mt[1]-1)}Q${f(mt[0]-10)} ${f(mt[1]-7+pw)} ${f(mt[0]-20)} ${f(mt[1]+1-pw)}Q${f(mt[0]-10)} ${f(mt[1]+1+pw)} ${f(mt[0])} ${f(mt[1]+8)}Z`,'#dc5a4c')+el(mt[0],mt[1]-1,2.4,2.4,C.rimL);
 return{s,wl:D([...R(u=>Wl(u,1,0),-1,1),...R(u=>Wl(u,-1,0),1,-1)])}}

// ---------- pieces
const PC={w:{b:'#e9dcc4',l:'#faf3e4',d:'#c3b192',x:'#9a876b',r:'#fffaf0'},b:{b:'#3b3836',l:'#57524e',d:'#282524',x:'#1b1918',r:'#6d6761'}};
let SH=true;const noShadow=fn=>{SH=false;const q=fn();SH=true;return q};
function foot(c,w=19){return(SH?el(-1.5,5,w+2,w*.72+2,'#000','opacity=".22"'):'')+el(0,1.5,w,w*.72,c.x)+el(0,-2.5,w,w*.72,c.d)+clip(eld(0,-2.5,w,w*.72),el(4,-4,w-3,w*.72-1.5,c.b))+el(0,-6.5,w*.8,w*.56,c.x)+el(0,-8,w*.8,w*.56,c.b)+clip(eld(0,-8,w*.8,w*.56),el(5,-8.5,w*.7,w*.5,c.l))}
function pawn(col='w'){const c=PC[col];let s=foot(c);const body='M-13 -9C-12 -20 -6.5 -24 -5.5 -36L5.5 -36C6.5 -24 12 -20 13 -9A13 8.4 0 0 1 -13 -9Z';
 s+=p(body,c.b)+clip(body,p('M-16 0L-16 -40L-2.5 -40C-3 -24 -8 -18 -6 2Z',c.d)+p('M14 -2C9 -3 4 -4 4.5 -12C5 -20 3 -26 2.6 -37L8 -37L16 -14Z',c.l));
 s+=el(0,-34,11,6.4,c.x)+el(0,-36.5,11,6.4,c.b)+clip(eld(0,-36.5,11,6.4),p('M-14 -46H-4C-7 -40 -6 -32 -2 -28H-14Z',c.d)+el(6,-37,6,5,c.l));
 s+=el(0,-47.5,11.6,11.8,c.d)+clip(eld(0,-47.5,11.6,11.8),el(1.8,-48.8,11,11,c.b)+el(3.2,-50,7,7,c.l));return s}
function knight(col='b'){const c=PC[col];let s=foot(c,20);
 const o='M-13.5 -10C-14 -23 -3 -28 -1.5 -39C-6 -37 -9 -36.5 -12 -33.5C-15 -30.5 -20 -31 -22.5 -34.5C-24.5 -37.5 -24 -41 -21.5 -44C-18 -48.5 -17 -53 -13 -58C-10.5 -61 -8 -63 -5 -64.5L-5.5 -74C-1.5 -72 1.5 -69.5 3 -66.5C15 -63 21.5 -49 20.5 -33C20 -22 15 -18 14.5 -9.5A14 9 0 0 1 -13.5 -10Z';
 s+=p(o,c.b);let i='';
 i+=p('M3 -72C18 -64 26 -48 24 -30C23 -18 18 -14 17 0L9 0C9 -14 14.5 -22 14 -34C13.5 -46 9 -55 0 -60Z',c.d);
 i+=p('M-20 0C-18 -22 -5 -27 -3.5 -42L1.5 -44C3 -30 -7 -22 -6 0Z',c.d);
 i+=p('M1 -57C6.5 -51 8.5 -43 8 -35C7.5 -26 3 -20 2.5 -8L-3.5 -8C-3.5 -17 -1 -22 1.5 -28C4 -34 4 -38 2.5 -42C1 -46 0 -51 1 -57Z',c.l);
 i+=p('M-24 -36C-20 -34 -15 -36 -12 -39C-7 -43 -4 -42 0 -44C1 -40 -2 -36 -6 -36L-13 -30L-24 -30Z',c.d);
 i+=p('M-19 -44C-15 -50 -12 -57 -5 -61C-7 -55 -9 -51 -13 -46C-15 -43.5 -18 -42 -19 -44Z',c.l);
 s+=clip(o,i);
 s+=p('M-9.5 -52.5C-7.5 -55 -4.5 -55.3 -2.8 -53.6C-4.6 -51.4 -7.4 -50.8 -9.5 -52.5Z',c.x)+el(-20,-38.6,1.3,1.7,c.x,'transform="rotate(30 -20 -38.6)"')+st('M-22 -34.6C-19.5 -34.4 -17.6 -35.4 -16.4 -36.8',c.x,1.1);
 i='';for(const[x,y,q,w,h]of[[6,-66,-4,11,9],[13.5,-59,-3,10,11],[18.5,-48.5,-1,9,12],[20.5,-36.5,1,8,12],[19.5,-25,3,7,10]])i+=p(`M${x+4} ${y-2}Q${x-w*.5} ${y} ${x-w+q*.4} ${y+h}Q${x-1} ${y+h*.75} ${x+5} ${y+h*.55}Z`,c.x);s+=clip(o,i);
 s+=p('M-5.5 -74C-3 -71 -2.5 -67 -3.4 -63L-5 -64.5Z',c.d);return s}

function bishop(col='b'){const c=PC[col];let s=foot(c,19.5);const body='M-13 -9C-12 -20 -6 -26 -5 -42L5 -42C6 -26 12 -20 13 -9A13 8.4 0 0 1 -13 -9Z';
 s+=p(body,c.b)+clip(body,p('M-16 0L-16 -46L-2.3 -46C-2.8 -26 -8 -18 -6 2Z',c.d)+p('M14 -2C9 -3 4 -4 4.5 -12C5 -22 2.8 -28 2.4 -43L8 -43L16 -14Z',c.l));
 s+=el(0,-40,11,6.2,c.x)+el(0,-42.4,11,6.2,c.b)+clip(eld(0,-42.4,11,6.2),p('M-14 -52H-4C-7 -46 -6 -38 -2 -34H-14Z',c.d)+el(6,-43,6,5,c.l));
 const h='M0 -76C7 -70 11.5 -62 11 -55C10.5 -48.5 6 -45.5 0 -45.5C-6 -45.5 -10.5 -48.5 -11 -55C-11.5 -62 -7 -70 0 -76Z';
 s+=p(h,c.b)+clip(h,p('M-14 -40V-80H2C-6 -70 -8 -58 -3 -44Z',c.d)+p('M3 -70C8 -64 9 -56 6 -50C11 -50 13 -56 12 -62C10 -68 7 -72 3 -76Z',c.l)+st('M9.5 -69.5L1.8 -57.5',c.x,2.4));
 s+=el(0,-77.5,3.6,3.6,c.d)+el(.8,-78.2,2.5,2.5,c.l);return s}
function rook(col='b'){const c=PC[col];let s=foot(c,20);const body='M-14 -9C-13 -20 -9.5 -26 -9 -44L9 -44C9.5 -26 13 -20 14 -9A14 9 0 0 1 -14 -9Z';
 s+=p(body,c.b)+clip(body,p('M-18 0V-48H-4.5C-5 -28 -8.5 -20 -7 2Z',c.d)+p('M15 -2C9 -3 5 -5 5.5 -13C6 -24 4.6 -30 4.4 -46H10L18 -14Z',c.l));
 const cr0='M-14 -58L-12 -46A12 7 0 0 0 12 -46L14 -58Z';s+=p(cr0,c.b)+clip(cr0,p('M-16 -66H-5L-4 -34H-16Z',c.d)+p('M5 -66H16V-34H4.4Z',c.l));
 const top='M-14.5 -61V-57.5A14.5 8.4 0 0 0 14.5 -57.5V-61Z';s+=p(top,c.b)+clip(top,p('M-16 -66H-5V-40H-16Z',c.d)+p('M5 -66H16V-40H5Z',c.l))+el(0,-61,14.5,8.4,c.b);
 const mer=(a,w=5.4)=>{const x=Math.cos(a)*11.4,y=-61+Math.sin(a)*6.4,l=x>4?c.l:x<-4?c.d:c.b;return p(rp([[x-w/2,y-7],[x+w/2,y-7],[x+w/2,y+1.6],[x-w/2,y+1.6]],1),l)+el(x,y-7,w/2,1.9,x<-4?c.b:c.r)};
 s+=mer(-1.57)+mer(-2.62)+mer(-.52)+el(0,-60.4,8.6,4.6,c.x)+mer(2.62)+mer(.52)+mer(1.57);return s}
function queen(col='b'){const c=PC[col];let s=foot(c,20.5);const body='M-14 -9C-13 -22 -6.5 -30 -6 -50L6 -50C6.5 -30 13 -22 14 -9A14 9 0 0 1 -14 -9Z';
 s+=p(body,c.b)+clip(body,p('M-18 0V-54H-2.8C-3.2 -32 -9 -20 -7 2Z',c.d)+p('M15 -2C9 -3 5 -5 5.5 -13C6 -26 3.4 -34 3 -52H8L18 -14Z',c.l));
 s+=el(0,-48,11.5,6.4,c.x)+el(0,-50.4,11.5,6.4,c.b);
 const h='M-8 -51L-13.5 -71L-7 -66.5L-4.4 -74L0 -67.5L4.4 -74L7 -66.5L13.5 -71L8 -51A8 4.4 0 0 1 -8 -51Z';
 s+=p(h,c.b)+clip(h,p('M-16 -44V-80H-5L-3 -46Z',c.d)+p('M3 -46L5 -80H16V-44Z',c.l))+el(0,-72,4,4,c.d)+el(.9,-72.8,2.8,2.8,c.l);
 for(const[x,y]of[[-13.5,-72],[-4.4,-75],[4.4,-75],[13.5,-72]])s+=el(x,y,2.1,2.1,c.l);return s}

function king(col='b'){const c=PC[col];let s=foot(c,21);const body='M-14.5 -9C-13.5 -22 -7.5 -30 -7 -52L7 -52C7.5 -30 13.5 -22 14.5 -9A14.5 9.4 0 0 1 -14.5 -9Z';
 s+=p(body,c.b)+clip(body,p('M-18 0V-56H-3.2C-3.6 -32 -9.6 -20 -7.4 2Z',c.d)+p('M15.5 -2C9 -3 5 -5 5.5 -13C6 -26 3.8 -34 3.4 -54H9L18 -14Z',c.l));
 s+=el(0,-50,12.4,6.8,c.x)+el(0,-52.6,12.4,6.8,c.b);
 const h='M-8 -53L-12.5 -72Q-6 -79 0 -79Q6 -79 12.5 -72L8 -53A8 4.4 0 0 1 -8 -53Z';
 s+=p(h,c.b)+clip(h,p('M-16 -44V-84H-4L-3 -46Z',c.d)+p('M3 -46L5.4 -84H16V-44Z',c.l))+el(0,-73.6,10,3.6,c.d);
 s+=p(rp([[-2.4,-75],[-2.4,-83],[-7,-83],[-7,-87.6],[-2.4,-87.6],[-2.4,-92.4],[2.4,-92.4],[2.4,-87.6],[7,-87.6],[7,-83],[2.4,-83],[2.4,-75]],1),c.b)+p(rp([[.2,-75],[.2,-92.4],[2.4,-92.4],[2.4,-87.6],[7,-87.6],[7,-83],[2.4,-83],[2.4,-75]],1),c.l);return s}

const badge=(t,c)=>`<g><rect x="-15" y="-9.5" width="30" height="19" rx="6" fill="${c.ink}"/><rect x="-13.2" y="-7.9" width="26.4" height="14.6" rx="4.6" fill="#fff"/><text x="0" y="3.7" font-family="Mont" font-weight="800" font-size="11.4" text-anchor="middle" fill="${c.ink}">${t}</text></g>`;
return{f,p,st,el,g,clip,eld,cr,rp,poly,SX,SY,dia,stone,frond,check,noShadow,palm,palmShadow,crown,thatch,palapa,parasol,towel,board,star,boat,pawn,knight,bishop,rook,queen,king,foot,badge,nut,PC,post}})();
if(typeof module!=='undefined')module.exports=A;
// Scenes: checkered floor, water, road of stones, a few large objects.
const SC=(()=>{const{f,p,st,el,g,clip,cr,rp,poly,SX,SY,dia}=A;
const floor=(id,a,b,ox,oy)=>`<pattern id="${id}" width="${2*SX}" height="${2*SY}" patternUnits="userSpaceOnUse" x="${ox-SX}" y="${oy-SY}"><rect width="${2*SX}" height="${2*SY}" fill="${a}"/><path d="M${SX} 0L${2*SX} ${SY}L${SX} ${2*SY}L0 ${SY}Z" fill="${b}"/></pattern>`;
const GOLD={base:'#e0a53c',line:'#b87f26',rim:'#edbb58',ridge:'#e3aa45',tl:'#d79a33',bl:'#dba03a',tr:'#b97f28',br:'#b97f28',mid:'#f3c868',chk:'#a56d1e'},GREEN={base:'#7fb457',line:'#5d9246',rim:'#a5d46f',ridge:'#97c964',tl:'#86ba59',bl:'#8bbf5d',tr:'#639a49',br:'#639a49',mid:'#b6de7c',chk:'#5d9246'};
const X0=201,xy=(c,r,y0)=>[X0+c*SX,y0-r*SY];
const tri=[-2,-1,0,1,2,1,0,-1];
function wave(x,y,c,k=1){return st(`M${x-13*k} ${y}q${3.3*k} ${-4.2*k} ${6.6*k} 0t${6.6*k} 0t${6.6*k} 0t${6.6*k} 0`,c,2)}
function shore(d,c){return st(d,c.s1,46)+st(d,c.s2,25)+st(d,c.foam,7)}
function pier(cells,y0,c,water,i0=0){ // cells: [col,row] in road order, one full square each. i0: the place of the first one in the whole road
 const key=q=>q.join(),set=new Set(cells.map(key));let post='',side='',top='';const H=11;
 cells.forEach(([a,r],i)=>{const[x,y]=xy(a,r,y0),L=[x-SX,y],B=[x,y+SY],R=[x+SX,y],T=[x,y-SY];
  const bl=!set.has(key([a-1,r-1])),br=!set.has(key([a+1,r-1]));
  const leg=(q,h=17)=>p(rp([[q[0]-4,q[1]],[q[0]+4,q[1]],[q[0]+4,q[1]+H+h],[q[0],q[1]+H+h+2.4],[q[0]-4,q[1]+H+h]],2),c.leg)+p(rp([[q[0]+.4,q[1]],[q[0]+4,q[1]],[q[0]+4,q[1]+H+h],[q[0]+.4,q[1]+H+h+2]],1),c.legL);
  const ring=(q,h=17)=>water?clip(water,el(q[0],q[1]+H+h,9,4.6,c.ring)):el(q[0],q[1]+H+h,9,4.6,c.ring);
  if(bl){post+=ring([L[0]+7,L[1]+6])+leg([L[0]+7,L[1]+6]);side+=p(poly([L,B,[B[0],B[1]+H],[L[0],L[1]+H]]),c.sideD)}
  if(br){post+=ring([R[0]-7,R[1]+6])+leg([R[0]-7,R[1]+6]);side+=p(poly([B,R,[R[0],R[1]+H],[B[0],B[1]+H]]),c.side)}
  if(bl&&br)post+=ring([B[0],B[1]])+leg([B[0],B[1]]);
  // planks lie across the walking direction
  const nx=cells[i+1]||cells[i-1],up=(nx[0]-a)*(nx[1]-r)>0,n=5,U=up?[[L,B],[T,R]]:[[R,B],[T,L]],lerp=(p0,p1,t)=>[p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t];
  for(let k=0;k<n;k++){const a0=k/n,a1=(k+1)/n;const E1=up?[L,T]:[R,T],E2=up?[B,R]:[B,L];const q=[lerp(...E1,a0),lerp(...E1,a1),lerp(...E2,a1),lerp(...E2,a0)];top+=p(poly(q),c.pl[(k+(i+i0)*2)%c.pl.length],`stroke="${c.pl[(k+(i+i0)*2)%c.pl.length]}" stroke-width=".5"`)+st('M'+q[0].map(f).join(' ')+'L'+q[3].map(f).join(' '),c.gap,1.5,'stroke-linecap="butt"')}
  if(bl)side+=st(`M${f(L[0])} ${f(L[1]+.8)}L${f(B[0])} ${f(B[1]+.8)}`,c.edge,1.6);if(br)side+=st(`M${f(B[0])} ${f(B[1]+.8)}L${f(R[0])} ${f(R[1]+.8)}`,c.edge,1.6)});
 return{post,s:side+top}}
function road(o){let S=[];const{y0,from,to,lit,dim,ink,sh}=o,FX=o.fx||{},P=o.pawn;
 // o.end = {row: {piece}}; every other row is a numbered line, row 0 = line o.n0. o.fx[row] = moving parts, o.pawn = pawn in motion
 const E=o.end||{},num={};let k=o.n0;for(let r=0;r<=to;r++)if(!E[r])num[r]=k++;else if(E[r].piece==='king')k=1; /* next chapter */k=o.n0-1;for(let r=-1;r>=from;r--)if(!E[r])num[r]=k--;
 for(let r=to;r>=from;r--){const e=E[r]||{},fx=FX[r]||{},n=num[r]||0,c=tri[((r+o.ph)%8+8)%8],[x,y]=xy(c,r,y0),done=r<0;
  const mk=B=>{const C={...B,ink,sh:o.shade?o.shade(x,y,r):sh};if(r%2?(B===GOLD||B===GREEN):!(B===GOLD||B===GREEN))C.line=null;return C};
  const K=e.piece?1.13:1,todo=r%2?dim:lit,win=(o.green||[]).includes(n)&&n?GREEN:GOLD,standing=P?false:r===(o.at??0);let s='';
  if(fx.ring>0&&fx.ring<1){const q=fx.ring,z=1+q*.62;s+=st(rp(dia(37.5*K*z,32*K*z,5),9*z),'#ffd77a',f(5*(1-q)+.4),`opacity="${f((1-q)*.95)}"`)}
  const gp=done?1:fx.gold||0,lab=standing||e.piece?null:n;
  if(gp<1)s+=A.stone(mk(todo),fx.num===0?null:lab,{k:K,la:f(fx.num??1)});
  if(gp>0){const G=A.stone(mk(win),null,{k:K});if(gp>=1)s+=G;else{const X=-78+gp*160,w=[[-120,-60],[X+26,-60],[X-26,70],[-120,70]];s+=clip(poly(w),G)+clip(rp(dia(37*K,31.6*K),9),p(poly([[X+26,-60],[X+37,-60],[X-15,70],[X-26,70]]),'#fff6da','opacity=".85"'))}
   if(!e.piece){const ck=done&&!standing?1:fx.chk||0;if(ck>0)s+=A.check(win.chk,ck)}}
  if(e.piece){const fall=done?1:fx.fall||0;s+=g(0,3,piece(e.piece,o.opp||'b',fall),1.02)}
  if(standing)s+=g(0,3,A.pawn(o.me||'w'),1.02);
  if((o.met||{})[n]&&n)s+=g(26,-25,A.badge(o.met[n]+'×',{ink}),fx.tag??1);
  S.push([y,g(x,y-4+(fx.dip||0),s)])}
 if(P)S.push([(P.sort??P.gy)+1,(P.z>.5?el(P.x-1.5-P.z*.1,P.gy+4,20*(1-P.z*.006),15*(1-P.z*.006),'#000',`opacity="${f(.24*(1-P.z*.009))}"`):'')+`<g transform="translate(${f(P.x)} ${f(P.gy-1-P.z)}) rotate(${f(P.rot||0)}) scale(${f(1.02*P.sx)} ${f(1.02*P.sy)})">${P.z>.5?A.noShadow(()=>A.pawn(o.me||'w')):A.pawn(o.me||'w')}</g>`]);
 return S}
// piece that can fall over: fall 0 = standing, 1 = lying
function piece(name,col,fall){if(!fall)return A[name](col);const a=fall*82,e=Math.sin(Math.min(1,fall)*Math.PI/2);
 return el(-3+e*4,4,20+e*13,15-e*3,'#000','opacity=".2"')+`<g transform="translate(${f(-24*e)} ${f(3*e)}) rotate(${f(a)} 12 4)">${A.noShadow(()=>A[name](col))}</g>`}
const bubble=(x,y,ink,k=1,dx=0)=>k<=0?'':g(x,y,p('M-6 -2L0 6L6 -2Z','#fff')+`<rect x="${dx-25}" y="-26" width="50" height="25" rx="7" fill="#fff"/><text x="${dx}" y="-8.8" font-family="Mont" font-weight="800" font-size="13.5" text-anchor="middle" fill="${ink}">Next</text>`,k);
function sign(t,s,c){return el(-10,3,52,9,c.sh)+p(rp([[-31,-20],[-25,-20],[-25,2],[-28,4],[-31,2]],1.5),c.legD)+p(rp([[25,-20],[31,-20],[31,2],[28,4],[25,2]],1.5),c.legD)
 +`<rect x="-48" y="-56" width="96" height="42" rx="7" fill="${c.edge}"/><rect x="-48" y="-59" width="96" height="42" rx="7" fill="${c.rim}"/><rect x="-45" y="-56" width="90" height="36" rx="5" fill="${c.face}"/><text y="-39.5" font-family="Mont" font-weight="900" font-size="${t.length>7?15.4:17}" text-anchor="middle" fill="${c.t}">${t}</text><text y="-26" font-family="Mont" font-weight="800" font-size="10.5" text-anchor="middle" fill="${c.t2}">${s}</text>`}
return{piece,floor,shore,wave,pier,road,bubble,sign,xy,tri,GOLD,GREEN}})();
// Mexican town: church, fountain, fruit stall, orange tree. Drawn face by face as flat vector shapes.
const TW=(()=>{const{f,p,st,el,g,clip,cr,rp,poly,eld}=A;const AX=.763,AY=.646;
const FR=(X,Y,s)=>`<g transform="matrix(${AX} ${-AY} 0 1 ${f(X)} ${f(Y)})">${s}</g>`,FL=(X,Y,s)=>`<g transform="matrix(${AX} ${AY} 0 1 ${f(X)} ${f(Y)})">${s}</g>`;
const R=(x,y=0,z=0)=>[AX*(x-y),-AY*(x+y)-z]; // x to the upper right, y to the upper left, z up
const rect=(x,y,w,h,c,r=0)=>`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"${r?` rx="${r}"`:''}/>`;
const arch=(x,y,w,h)=>`M${f(x)} ${f(y)}V${f(y-h+w/2)}A${f(w/2)} ${f(w/2)} 0 0 1 ${f(x+w)} ${f(y-h+w/2)}V${f(y)}Z`;
const W={l:'#f1e2c6',m:'#cfb591',d:'#a98d6d',t:'#fff4dd',ro:'#cf5f77',roD:'#9c4159',dk:'#5a2f36',g:'#e0a53c',gL:'#f2c566',gD:'#b47c28',b:'#2f8f95',bL:'#55b3ae',bD:'#1f6a74'};
function dome(x,y,r,h,c,n=6){const o=`M${f(x-r)} ${f(y)}C${f(x-r*1.02)} ${f(y-h*.62)} ${f(x-r*.5)} ${f(y-h)} ${f(x)} ${f(y-h*1.04)}C${f(x+r*.5)} ${f(y-h)} ${f(x+r*1.02)} ${f(y-h*.62)} ${f(x+r)} ${f(y)}A${f(r)} ${f(r*.5)} 0 0 1 ${f(x-r)} ${f(y)}Z`;let i='';
 i+=p(`M${x-r*1.2} ${y+r}V${y-h*1.2}H${x-r*.1}C${x-r*.55} ${y-h*.8} ${x-r*.62} ${y-h*.2} ${x-r*.5} ${y+r}Z`,c[2]);
 i+=p(`M${x+r*1.2} ${y+r}V${y-h*1.2}H${x+r*.05}C${x+r*.42} ${y-h*.8} ${x+r*.48} ${y-h*.2} ${x+r*.42} ${y+r}Z`,c[0]);
 if(r>14)for(const k of[-.72,-.26,.2,.66])i+=st(`M${f(x)} ${f(y-h*1.02)}C${f(x+k*r*.72)} ${f(y-h*.86)} ${f(x+k*r)} ${f(y-h*.4)} ${f(x+k*r)} ${f(y+r*.5*Math.sqrt(1-k*k))}`,k<-.4?c[3]:k<.3?c[2]:c[1],1.3);
 return p(o,c[1])+clip(o,i)}
const fin=(x,y)=>p(rp([[x-1.6,y],[x-1,y-7],[x+1,y-7],[x+1.6,y]],.6),W.d)+el(x,y-8.5,2.8,2.8,W.g)+el(x+.7,y-9.2,1.5,1.5,W.gL);
function tower(ox,oy,w,h){let s='';const[X,Y]=[ox,oy],q=R(0,w);const wn=(k,sh)=>p(arch(w*.27,-h+9+18,w*.46,18),sh)+rect(w*.2,-h+27,w*.6,2.4,k)+rect(0,-h+34,w,3.2,k);
 s+=FL(X+q[0],Y+q[1],rect(0,-h,w,h,W.m)+wn(W.d,W.dk)+rect(0,-9,w,9,W.d))+FR(X,Y,rect(0,-h,w,h,W.l)+wn(W.t,W.dk)+rect(0,-9,w,9,W.m));
 // bells
 s+=FR(X,Y,p(`M${w*.38} ${-h+23}Q${w*.4} ${-h+16} ${w*.5} ${-h+15}Q${w*.6} ${-h+16} ${w*.62} ${-h+23}Z`,W.g));
 // cornice
 const e=2.6,P=(a,b,z)=>{const r=R(a,b,z);return[X+r[0],Y+r[1]]};
 s+=p(poly([P(-e,-e,h),P(-e,w+e,h),P(-e,w+e,h+5),P(-e,-e,h+5)]),W.d)+p(poly([P(-e,-e,h),P(w+e,-e,h),P(w+e,-e,h+5),P(-e,-e,h+5)]),W.t)+p(poly([P(-e,-e,h+5),P(w+e,-e,h+5),P(w+e,w+e,h+5),P(-e,w+e,h+5)]),W.m);
 const c=P(w/2,w/2,h+4.5);s+=el(c[0],c[1],w*.52,w*.3,W.d)+dome(c[0],c[1]-1,w*.5,w*.66,[W.bL,W.b,W.bD,W.bD])+fin(c[0],c[1]-w*.66);return s}
function church(){const w=98,L=96,h=50,tw=25;let s='';const P=(a,b,z)=>R(a,b,z);
 // long side wall
 const a=P(0,L,0);let side=rect(0,-h,L,h,W.m)+rect(0,-9,L,9,W.d)+rect(0,-h,L,4.5,W.d);
 for(const x of[14,38])side+=p(arch(x-2.4,-16,15.8,25),W.d)+p(arch(x,-18,11,20),W.dk)+p(`M${x+5.5} -18V-38A5.5 5.5 0 0 1 ${x+11} -32.5V-18Z`,'#7a4650');
 for(const x of[3,29.5,54])side+=p(rp([[x,0],[x,-36],[x+3.5,-41],[x+7,-36],[x+7,0]],1),W.d);
 s+=FL(a[0],a[1],side);
 s+=p(poly([P(0,0,h),P(w,0,h),P(w,L,h),P(0,L,h)]),'#b99a78')+p(poly([P(5,0,h-3),P(w,0,h-3),P(w,L-5,h-3),P(5,L-5,h-3)]),'#a3825f');
 s+=p(poly([P(0,0,h),P(4.5,0,h),P(4.5,L,h),P(0,L,h)]),W.l)+p(poly([P(0,L,h),P(0,L-4.5,h),P(w,L-4.5,h),P(w,L,h)]),W.l);
 // main dome on its drum
 const c=P(w*.5,L*.56,h);const r=27;s+=p(`M${f(c[0]-r-16)} ${f(c[1]+8)}Q${f(c[0]-r-8)} ${f(c[1]+20)} ${f(c[0]-4)} ${f(c[1]+18)}L${f(c[0])} ${f(c[1]-10)}Z`,'#7d5f45','opacity=".5"');
 const dr=`M${f(c[0]-r)} ${f(c[1]-20)}V${f(c[1])}A${r} ${r*.55} 0 0 0 ${f(c[0]+r)} ${f(c[1])}V${f(c[1]-20)}Z`;s+=p(dr,W.l)+clip(dr,p(`M${c[0]-r-2} ${c[1]-30}H${c[0]-r*.35}V${c[1]+30}H${c[0]-r-2}Z`,W.m)+[-.72,-.12,.5].map((k,i)=>p(arch(c[0]+k*r-4,c[1]+r*.55*Math.sqrt(1-k*k)-3,8+(i===1?1:0),14),W.dk)).join(''));
 s+=p(`M${f(c[0]-r-2.5)} ${f(c[1]-23)}V${f(c[1]-19)}A${r+2.5} ${(r+2.5)*.55} 0 0 0 ${f(c[0]+r+2.5)} ${f(c[1]-19)}V${f(c[1]-23)}Z`,W.t)+clip(`M${f(c[0]-r-2.5)} ${f(c[1]-23)}V${f(c[1]-19)}A${r+2.5} ${(r+2.5)*.55} 0 0 0 ${f(c[0]+r+2.5)} ${f(c[1]-19)}V${f(c[1]-23)}Z`,p(`M${c[0]-r-4} ${c[1]-30}H${c[0]-r*.3}V${c[1]+30}H${c[0]-r-4}Z`,W.d));
 s+=dome(c[0],c[1]-23,r,36,[W.gL,W.g,W.gD,'#8f5f1e']);
 const ly=c[1]-59;s+=p(rp([[c[0]-5.5,ly+1],[c[0]-5.5,ly-9],[c[0]+5.5,ly-9],[c[0]+5.5,ly+1],[c[0],ly+3.5]],1),W.l)+p(rp([[c[0]-5.5,ly+1],[c[0]-5.5,ly-9],[c[0]-1.5,ly-9],[c[0]-1.5,ly+2.6]],1),W.m)+p(arch(c[0]+.3,ly+.5,3.4,7),W.dk)+dome(c[0],ly-9,6.6,7,[W.bL,W.b,W.bD,W.bD])+fin(c[0],ly-15.5);
 // right tower, front, corner tower
 const t2=P(w-tw,0,0);s+=tower(t2[0],t2[1],tw,80);
 const x0=tw-.5,x1=w-tw+.5,m=(x0+x1)/2;
 const fr=`M${x0} 0V-56C${x0+5} -56 ${x0+8} -59 ${x0+8} -65C${x0+8} -70 ${x0+14} -70 ${m-9} -73C${m-7} -81 ${m+7} -81 ${m+9} -73C${x1-14} -70 ${x1-8} -70 ${x1-8} -65C${x1-8} -59 ${x1-5} -56 ${x1} -56V0Z`;
 let F=p(fr,W.t)+g(0,3.4,clip(fr,p(fr,W.l)))+clip(fr,rect(x0,-9,x1-x0,9,W.m)+rect(x0,-53,x1-x0,2.6,W.t));
 F+=el(m,-63.5,6,6,W.t)+el(m,-63.5,4.2,4.2,W.dk)+p(arch(m-14,0,28,41),W.t)+p(arch(m-10.5,0,21,35),W.roD)+p(`M${m} 0V-35A10.5 10.5 0 0 1 ${m+10.5} -24.5V0Z`,W.ro)+st(`M${m} -34V0`,W.dk,1);
 for(const[a,b]of[[-7.5,-20],[-7.5,-10],[3,-20],[3,-10]])F+=rect(m+a,b-3,4.5,7,a<0?'#7f3249':'#b54c66',.8);
 for(const x of[x0+3.4,x1-6.8])F+=rect(x,-50,3.4,50,W.t)+rect(x-.9,-50,5.2,3,W.t)+rect(x-.9,-4,5.2,4,W.t);
 s+=FR(0,0,F);
 // steps
 const sp=(o,z,c1,c2,c3)=>p(poly([R(m-16-o,-o*1.2-5,z),R(m+16+o,-o*1.2-5,z),R(m+16+o,0,z),R(m-16-o,0,z)]),c1)+p(poly([R(m-16-o,-o*1.2-5,z),R(m+16+o,-o*1.2-5,z),R(m+16+o,-o*1.2-5,z-3.4),R(m-16-o,-o*1.2-5,z-3.4)]),c2)+p(poly([R(m-16-o,-o*1.2-5,z),R(m-16-o,0,z),R(m-16-o,0,z-3.4),R(m-16-o,-o*1.2-5,z-3.4)]),c3);
 s+=sp(5,3.4,W.l,W.m,W.d)+sp(0,6.8,W.t,W.l,W.d);
 s+=tower(0,0,tw,80);return s}
const churchShadow=c=>{const P=[R(0,0),R(0,96),R(98,96)];return p(poly([R(0,0),R(98,0),R(98,96),R(0,96)].map(q=>[q[0]-34,q[1]+18]).concat([R(0,96),R(0,0)])),c)+p(poly([R(0,0),[R(0,0)[0]-34,R(0,0)[1]+18],[R(0,96)[0]-34,R(0,96)[1]+18],R(0,96)]),c)};

function fountain(){const c={s:'#f1e2c6',m:'#cfb591',d:'#a98d6d',b:'#2c6fa8',bD:'#1f4f80',w:'#48b3bd',w1:'#349aa9',w2:'#2a8396',w3:'#a7e0de'},q=.8;let s='';
 const ring=(y,R0,h,f1,f2)=>{const d=`M${-R0} ${y-h}V${y}A${R0} ${R0*q} 0 0 0 ${R0} ${y}V${y-h}Z`;return[d,p(d,f1)+clip(d,p(`M${-R0-2} ${y-h-9}H${-R0*.42}V${y+R0}H${-R0-2}Z`,f2))]};
 const[d1,r1]=ring(0,72,16,c.s,c.m);let t='';for(let i=0;i<=16;i++){const a=Math.PI*(i+.5)/17,x=-Math.cos(a)*72,y=Math.sin(a)*72*q,k=Math.sin(a);const w=3.1*k+1.1;t+=p(poly([[x-w,y-8],[x,y-13],[x+w,y-8],[x,y-3]]),x<-28?c.bD:c.b)}
 s+=ring(3,75,4,c.m,c.d)[1]+r1+clip(d1,t);
 s+=el(0,-16,76,76*q,c.m)+el(1,-17.6,75,75*q,c.s)+el(0,-16,64,64*q,c.d)+clip(eld(0,-16,64,64*q),el(0,-10,64,64*q,c.w2)+el(3,-6,55,55*q*.93,c.w1)+el(5,-3,42,40*q,c.w)+el(0,2,26,17,c.w2));
 // pedestal and upper bowl
 const col='M-9 -4C-7 -14 -6 -22 -8 -34H8C6 -22 7 -14 9 -4A9 6 0 0 1 -9 -4Z';s+=el(0,-4,15,10,c.m)+el(0,-6,15,10,c.s)+p(col,c.s)+clip(col,p('M-12 4V-40H-3C-2 -26 -4 -14 -4 4Z',c.m));
 const bowl='M-36 -46C-34 -32 -18 -25 0 -25C18 -25 34 -32 36 -46Z';s+=p(bowl,c.s)+clip(bowl,p('M-40 -50H-12C-14 -40 -10 -30 -4 -20H-40Z',c.m)+[-26,-13,0,13,26].map(x=>p(poly([[x-4,-37+Math.abs(x)*.02],[x,-43],[x+4,-37],[x,-31]].map(z=>[z[0],z[1]+2-Math.abs(x)*.12])),x<-12?c.bD:c.b)).join(''));
 s+=el(0,-46,38,25,c.m)+el(.5,-47.2,37.4,24.4,c.s)+el(0,-46,31,19.4,c.d)+clip(eld(0,-46,31,19.4),el(0,-43,31,19,c.w1)+el(3,-41,22,13,c.w));
 const c2='M-5 -45C-4 -54 -4 -60 -5 -68H5C4 -60 4 -54 5 -45A5 3 0 0 1 -5 -45Z';s+=p(c2,c.s)+clip(c2,p('M-8 -40V-70H-1.5V-40Z',c.m));
 s+=p('M-15 -74C-14 -67 -7 -63.5 0 -63.5C7 -63.5 14 -67 15 -74Z',c.s)+p('M-15 -74C-14 -67 -9 -64.4 -4 -63.8C-6 -67 -6.5 -71 -6 -74Z',c.m)+el(0,-74,16,9.6,c.s)+el(0,-73.6,12,6.8,c.w1)+el(1.5,-72.8,8,4,c.w);
 // water, flat arcs
 const jet=(x0,y0,x1,y1,h,w)=>{const d=`M${x0} ${y0}C${x0+(x1-x0)*.25} ${y0-h} ${x1} ${y0-h*.6} ${x1} ${y1}`;return st(d,c.w3,w,'opacity=".85"')+st(d,'#f2fbf9',f(w*.42),`stroke-dasharray="4 11" stroke-dashoffset="${f(-15*fr(12,x0*.07))}"`)};const jet0=(x0,y0,x1,y1,h,w)=>st(`M${x0} ${y0}C${x0+(x1-x0)*.25} ${y0-h} ${x1} ${y0-h*.6} ${x1} ${y1}`,c.w3,w,'opacity=".85"');
 for(const x of[-1,1])s+=jet(x*11,-73,x*21,-45,10,2.6)+jet(x*33,-46,x*49,-6,12,3.2)+jet(x*20,-34,x*27,8,8,3);
 s+=jet(0,-70,0,-36,2,3)+jet(0,-27,0,14,0,3.4);
 for(const[x,y]of[[-49,-5],[49,-5],[-27,9],[27,9],[0,15]]){const q=fr(6,x*.03+y*.05);s+=el(x,y,5+7*q,2.6+3.6*q,c.w3,`opacity="${f(.8*(1-q))}"`)+el(x,y,4.6,2.4,c.w3,'opacity=".8"')}
 s+=p('M0 -98C4 -90 6 -86 6 -81.5A6 6 0 0 1 -6 -81.5C-6 -86 -4 -90 0 -98Z',c.w3)+p('M0 -98C-4 -90 -6 -86 -6 -81.5A6 6 0 0 0 -1 -75.7C-3 -82 -2.4 -90 0 -98Z','#7cc8cb');return s}

const leafy=(x,y,r,n,ph=0,q=.92)=>{let d='';for(let i=0;i<n;i++){const a=ph+i/n*6.2832,b=ph+(i+1)/n*6.2832,m=(a+b)/2,P=(t,k)=>[x+Math.cos(t)*r*k,y+Math.sin(t)*r*k*q];const v=P(a,.87),t=P(m,1.09),e=P(b,.87),c1=P(a+(b-a)*.12,1.07),c2=P(a+(b-a)*.88,1.07);d+=(i?'':`M${f(v[0])} ${f(v[1])}`)+`Q${c1.map(f).join(' ')} ${t.map(f).join(' ')}Q${c2.map(f).join(' ')} ${e.map(f).join(' ')}`}return d+'Z'};
function foliage(L,c,gaps=[]){let s='';for(const[x,y,r]of L)s+=p(leafy(x-1.5,y+3,r,Math.round(r*.62),x),c[2]);for(const[x,y,r]of L)s+=p(leafy(x+1.5,y-1.5,r*.92,Math.round(r*.6),x+1),c[1]);for(const[x,y,r]of L)s+=p(leafy(x+r*.24,y-r*.24,r*.62,Math.max(7,Math.round(r*.44)),x+2),c[0]);
 for(const[x,y,a,k]of gaps)s+=g(x,y,p('M-7 0Q-3 -4 0 -1Q3 -4 7 0Q3 2.5 0 1.5Q-3 3 -7 0Z',c[2]),k||1,a);return s}
const GR=['#6fae5c','#4c8c50','#2f6847','#234f3c'];
function orangeTree(w=0){let s='';const pot='M-19 -24L-14.5 2A15 8.5 0 0 0 14.5 2L19 -24Z';
 s+=p(pot,'#c0623f')+clip(pot,p('M-22 -30H-6L-5 14H-22Z','#96472f')+p('M9 -30H24V14H7Z','#d67d55')+p('M-22 -12Q0 -2 22 -12V-7Q0 3 -22 -7Z','#f1e2c6','opacity=".8"'))+el(0,-24,21,11,'#96472f')+el(.6,-25.2,20.4,10.4,'#d67d55')+el(0,-24.4,16.5,7.8,'#4a2a22');
 s+=p(rp([[-4,-24],[-3,-58],[4,-58],[4.6,-24],[0,-21]],1.5),'#80523a')+p(rp([[.6,-24],[1,-58],[4,-58],[4.6,-24]],1.2),'#a47048');
 let s0=s;s='';
 s+=foliage([[-20,-72,21],[21,-74,21],[0,-62,20],[0,-92,25]],GR,[[-14,-84,20],[14,-62,-10],[-4,-70,10,.8]]);
 for(const[x,y]of[[-24,-66],[10,-82],[25,-64],[-8,-98],[0,-56],[-14,-80]])s+=el(x-.6,y+.8,5.2,5.2,'#b45a22')+el(x,y,5,5,'#e8862f')+el(x+1.3,y-1.4,2.2,2,'#f7b45c');
 return s0+g(0,-40,sway(0,0,g(0,40,s),-1.1*w))}
function stall(){let s='';const P=R;const w=76,d=44,h=24;const O=P(0,0);
 // crates of fruit under a striped awning
 const pole=(a,b,H)=>{const q=P(a,b);return p(rp([[q[0]-2.4,q[1]-H],[q[0]+2.4,q[1]-H],[q[0]+2.4,q[1]],[q[0]-2.4,q[1]]],1),'#80523a')+p(rp([[q[0]+.2,q[1]-H],[q[0]+2.4,q[1]-H],[q[0]+2.4,q[1]],[q[0]+.2,q[1]]],.6),'#a9744c')};
 s+=pole(2,d-2,86)+pole(w-2,d-2,86);
 const lf=P(0,d);s+=FL(lf[0],lf[1],rect(0,-h,d,h,'#6b432d')+rect(0,-h,d,3,'#54331f')+rect(0,-13,d,1.6,'#54331f'))+FR(0,0,rect(0,-h,w,h,'#a9744c')+rect(0,-h,w,3,'#c98d55')+rect(0,-13,w,1.6,'#80523a')+[19,38,57].map(x=>rect(x,-h,1.6,h,'#80523a')).join(''));
 s+=p(poly([P(0,0,h),P(w,0,h),P(w,d,h),P(0,d,h)]),'#54331f');
 const bins=[['#e8862f','#f7b45c','#b45a22'],['#7fb457','#b6de7c','#4f8a3e'],['#d9475a','#f08a8a','#9c2f45']];
 bins.forEach((c,i)=>{const x0=4+i*23.6,x1=x0+21;let b='';for(let r=3;r>=0;r--)for(let k=0;k<3;k++){const q=P(x0+3.6+k*6.8+(r%2?1.4:0),5+r*10,h+3);b+=el(q[0]-.6,q[1]+.8,5.7,5.5,c[2])+el(q[0],q[1],5.4,5.2,c[0])+el(q[0]+1.4,q[1]-1.5,2.2,1.9,c[1])}s+=b});
 s+=FR(...[P(0,0,0)][0],rect(0,-h-5,w,6,'#c98d55')+[24,48].map(x=>rect(x,-h-5,1.6,6,'#80523a')).join(''));
 // awning
 const H=88,e=6,A0=[-e,-e-6],n=8;const pt=(x,y)=>P(x,y,y<0?H-13:H+4-(y/(d+e))*0);
 s+=pole(0,0,74)+pole(w,0,74);
 const top=(x,k)=>{const y=-13+(d+e+13)*k,z=H-15+22*Math.sin(Math.min(1,k*1.05)*1.57);return P(x,y,z)};
 for(let i=0;i<n;i++){const x0=-e+(w+2*e)*i/n,x1=-e+(w+2*e)*(i+1)/n,Q=[];for(let k=0;k<=8;k++)Q.push(top(x0,k/8));for(let k=8;k>=0;k--)Q.push(top(x1,k/8));s+=p(poly(Q),i%2?'#f1e2c6':'#cf5f77',`stroke="${i%2?'#f1e2c6':'#cf5f77'}" stroke-width=".4"`)}
 // shaded front lip with scallops
 for(let i=0;i<n;i++){const x0=-e+(w+2*e)*i/n,x1=-e+(w+2*e)*(i+1)/n,a=top(x0,0),b=top(x1,0);s+=p(`M${a.map(f).join(' ')}L${b.map(f).join(' ')}L${f(b[0])} ${f(b[1]+7)}Q${f((a[0]+b[0])/2)} ${f((a[1]+b[1])/2+15)} ${f(a[0])} ${f(a[1]+7)}Z`,i%2?'#cfb591':'#9c4159')}
 return s}
function picado(P0,P1,sag,n,cols){let s='';const Q=t=>[P0[0]+(P1[0]-P0[0])*t,P0[1]+(P1[1]-P0[1])*t+sag*4*t*(1-t)];s+=st('M'+Array.from({length:21},(_,i)=>Q(i/20).map(f).join(' ')).join('L'),'#f1e2c6',1.2);
 for(let i=0;i<n;i++){const a=Q((i+.12)/n),b=Q((i+.88)/n),w=b[0]-a[0],sk=(b[1]-a[1])/w,c=cols[i%cols.length],hh=w*1.15;
  let d=`M0 0H${f(w)}V${f(hh)}`;const m=4;for(let k=0;k<m;k++){const x1=w*(1-(k+1)/m),xm=w*(1-(k+.5)/m);d+=`L${f(xm)} ${f(hh+w*.16)}L${f(x1)} ${f(hh)}`}d+='Z';
  const cut=(x,y,r)=>`M${f(x)} ${f(y-r)}L${f(x+r)} ${f(y)}L${f(x)} ${f(y+r)}L${f(x-r)} ${f(y)}Z`;d+=cut(w*.5,hh*.5,w*.17)+[[.22,.24],[.78,.24],[.22,.78],[.78,.78]].map(q=>cut(w*q[0],hh*q[1],w*.08)).join('');
  s+=`<g transform="matrix(1 ${f(sk)} ${f(.13*wv(3,i*.9)+.05*wv(5,i*1.7))} ${f(1-.03*Math.abs(wv(3,i*.9)))} ${f(a[0])} ${f(a[1])})"><path d="${d}" fill="${c[0]}" fill-rule="evenodd"/><path d="M0 0H${f(w)}V2.2H0Z" fill="${c[1]}"/></g>`}
 return s}
return{church,churchShadow,fountain,foliage,leafy,orangeTree,stall,picado,FR,FL,R,GR,rect,arch,dome}})();
// Forest: waterfall, river, cabin, pines, toadstools.
const FO=(()=>{const{f,p,st,el,g,clip,cr,rp,poly,eld}=A,{FR,FL,R,rect,arch}=TW;
function pine(h=112,w=38,n=4,c=['#4f9a6c','#2f7355','#1f5644','#163f35']){let s=p(rp([[-4,-16],[4,-16],[4.6,0],[0,2.4],[-4.6,0]],1),'#6b432d')+p(rp([[.6,-16],[4,-16],[4.6,0],[.6,2]],1),'#94603b');
 for(let i=0;i<n;i++){const y1=-10-(h-24)*i/n*.93,W=w*(1-i/n*.68),y0=Math.max(-h,y1-(h/n)*1.75),m=7,q=.34;let d=`M0 ${f(y0)}Q${f(-W*.28)} ${f(y0+(y1-y0)*.62)} ${f(-W)} ${f(y1-2)}`;
  for(let k=0;k<m;k++){const a0=Math.PI-Math.PI*k/m,a1=Math.PI-Math.PI*(k+1)/m,am=(a0+a1)/2,E=(a,r,dy)=>[Math.cos(a)*W*r,y1+Math.sin(a)*W*q*r+dy],t=E(am,1.05,4.2),v=E(a1,.95,-2);const c1=E(a0-(a0-a1)*.2,1.02,3);d+=`Q${c1.map(f).join(' ')} ${t.map(f).join(' ')}L${v.map(f).join(' ')}`}
  d+=`Q${f(W*.28)} ${f(y0+(y1-y0)*.62)} 0 ${f(y0)}Z`;
  const lit=p(`M2 ${y0-4}Q${W*.1} ${(y0+y1)/2} ${W*.22} ${y1+W}H${W*1.3}V${y0}Z`,c[0]),dk=p(`M-1 ${y0-4}Q${-W*.12} ${(y0+y1)/2} ${-W*.3} ${y1+W}H${-W*1.3}V${y0}Z`,c[2]);
  const sh=i>0?'':'';if(i>0)s+=clip(prev,g(-1.5,6.5,p(d,c[3])));var prev=d;s+=p(d,c[1])+clip(d,dk+lit+[-.45,.05,.55].map(k=>p(`M${W*k*.4} ${y0+(y1-y0)*.45}L${W*k-1.6} ${y1+W*.3}L${W*k+1.6} ${y1+W*.3}Z`,k<-.2?c[3]:k<.3?c[2]:c[1])).join(''))}
 return s}
function cabin(){const w=70,L=66,h=43,H=76,o=7;let s='';const C={l:'#c98d55',m:'#a9744c',d:'#80523a',x:'#5d3b28',e:'#e4b27a'},RF=['#8a4a44','#74393a','#5b2b30','#a85f52'];
 // right roof slope, seen from behind the gable
 s+=p(poly([R(w/2,-o,H+2),R(w+o,-o,h-5),R(w+o,L+o,h-5),R(w/2,L+o,H+2)]),RF[2]);
 const lf=R(0,L);const logs=(len,c1,c2,c3)=>{let q='';for(let i=0;i<6;i++){const y=-h+i*7.2;q+=rect(0,y,len,7.2,c1)+rect(0,y,len,2,c2)+rect(0,y+5.9,len,1.4,c3)}return q};
 s+=FL(lf[0],lf[1],logs(L,C.m,C.m,C.x)+rect(22,-28,20,16,C.x)+rect(24,-26,16,12,'#f2c566')+rect(31.2,-26,1.6,12,C.x)+rect(24,-20.8,16,1.5,C.x)+rect(20,-12.5,24,3,C.d));
 const gb=`M0 0V${-h}L${w/2} ${-H}L${w} ${-h}V0Z`;let F=p(gb,C.l);let q='';for(let i=0;i<11;i++){const y=-H+i*7.2+4.2;q+=rect(0,y,w,2,C.e)+rect(0,y+5.9,w,1.4,C.d)}F+=clip(gb,q);
 F+=rect(9,-32,22,32,C.x,1)+rect(11,-30,18,30,'#8a4a44')+rect(20,-30,9,30,'#a85f52')+el(26,-14,1.4,1.4,'#f2c566')+rect(40,-29,20,17,C.x)+rect(42,-27,16,13,'#f2c566')+p(`M50 -27H58V-14H46Z`,'#ffdf8c')+rect(49.2,-27,1.6,13,C.x)+rect(42,-21.4,16,1.5,C.x)+rect(38,-12.5,24,3,C.e)+el(w/2,-59,5.4,5.4,C.x)+el(w/2,-59,3.6,3.6,'#f2c566');
 s+=FR(0,0,F);
 // log ends at the front corner
 for(let i=0;i<6;i++){const y=-h+3.6+i*7.2;s+=el(-2.6,y+1.2,3.8,3.8,C.d)+el(-2.2,y+.8,2.9,2.9,C.e)+el(-2.2,y+.8,1.2,1.2,C.m)}
 // left roof slope with rows of shingles
 const P=(t,y)=>R(-o+(w/2+o)*t,y,(h-5)+(H+2-h+5)*t);const Q=[P(0,-o),P(1,-o),P(1,L+o),P(0,L+o)],rd=poly(Q);
 s+=p(poly([P(0,-o),P(1,-o),P(1,-o).map((v,i)=>i?v+4.5:v),P(0,-o).map((v,i)=>i?v+4.5:v)]),RF[2])+p(poly([P(0,-o),P(0,L+o),P(0,L+o).map((v,i)=>i?v+4.5:v),P(0,-o).map((v,i)=>i?v+4.5:v)]),'#46212a')+p(rd,RF[1]);
 let r='';const n=6;for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;for(let k=0;k<8;k++){const y0=-o+(L+2*o)*(k+(i%2)*.5-.5)/8,y1=y0+(L+2*o)/8;if((k*3+i*5)%4===0)r+=p(poly([P(t0,y0),P(t1,y0),P(t1,y1),P(t0,y1)]),RF[0])}const a=P(t0,-o),b=P(t0,L+o);if(i)r+=st(`M${a.map(f).join(' ')}L${b.map(f).join(' ')}`,RF[2],1.7)}
 s+=clip(rd,r);const rg=[P(1,-o),P(1,L+o)];s+=st(`M${rg[0].map(f).join(' ')}L${rg[1].map(f).join(' ')}`,RF[3],3.4);
 const eg=[P(0,-o),P(1,-o)];s+=st(`M${eg[0].map(f).join(' ')}L${eg[1].map(f).join(' ')}`,RF[3],2.6);const eg2=[R(w/2,-o,H+2),R(w+o,-o,h-5)];s+=st(`M${eg2[0].map(f).join(' ')}L${eg2[1].map(f).join(' ')}`,RF[0],2.6);
 // chimney
 const c=P(.52,L*.62);s+=g(c[0],c[1]+4,p(poly([[0,0],[-10,-9],[-10,-30],[0,-22]]),'#6b6e78')+p(poly([[0,0],[10,-9],[10,-30],[0,-22]]),'#9a9da4')+p(poly([[-12,-31],[0,-21],[12,-31],[0,-41]]),'#c3c3c2')+p(poly([[-12,-31],[0,-21],[0,-17],[-12,-27]]),'#7c7f88')+p(poly([[12,-31],[0,-21],[0,-17],[12,-27]]),'#adb0b4')+p(poly([[-6,-31],[0,-26],[6,-31],[0,-36]]),'#33323a'));
 return s}
function shroom(k=1){const cap=(x,y,r)=>p(`M${x-r*.34} ${y}C${x-r*.3} ${y-r*.8} ${x-r*.26} ${y-r} ${x-r*.24} ${y-r*1.3}H${x+r*.24}C${x+r*.26} ${y-r} ${x+r*.3} ${y-r*.8} ${x+r*.34} ${y}Q${x} ${y+r*.3} ${x-r*.34} ${y}Z`,'#f1e2c6')+p(`M${x-r*.34} ${y}C${x-r*.3} ${y-r*.8} ${x-r*.26} ${y-r} ${x-r*.24} ${y-r*1.3}H${x-r*.04}V${y+r*.1}Z`,'#cfb591')+el(x,y-r*1.25,r*.92,r*.4,'#a98d6d')+(()=>{const d=`M${x-r} ${y-r*1.3}C${x-r} ${y-r*2.2} ${x-r*.5} ${y-r*2.6} ${x} ${y-r*2.6}C${x+r*.5} ${y-r*2.6} ${x+r} ${y-r*2.2} ${x+r} ${y-r*1.3}Q${x} ${y-r*.72} ${x-r} ${y-r*1.3}Z`;return p(d,'#cf4b45')+clip(d,p(`M${x-r*1.2} ${y}V${y-r*3}H${x-r*.2}C${x-r*.8} ${y-r*2} ${x-r*.7} ${y-r*1.4} ${x-r*.3} ${y}Z`,'#a5383c')+[[-.5,-1.7,.17],[.1,-2.2,.2],[.55,-1.6,.18],[.02,-1.35,.14],[-.2,-2.45,.1]].map(q=>el(x+q[0]*r,y+q[1]*r,q[2]*r,q[2]*r*.9,'#f1e2c6')).join(''))})();
 return g(0,0,cap(-11,-4,8)+cap(11,-2,7)+cap(0,3,12.5),k)}
const rock=(k=1)=>{const o=rp([[-18,2],[-15,-9],[-5,-15],[8,-13],[17,-4],[16,5],[4,9],[-10,8]],4);return g(0,0,p(o,'#7d828c')+clip(o,p(poly([[-24,12],[-24,-20],[-5,-15],[-3,-3],[-6,14]]),'#5a5f6b')+p(poly([[-5,-15],[8,-14],[17,-4],[5,-1],[-3,-3]]),'#a9adb2')),k)};
function falls(t=0){const c={g:'#4c9560',gL:'#6fb56c',gD:'#2f7050',a:'#a9adb2',b:'#82868f',c:'#616672',d:'#474b58',w:'#7fd0de',w1:'#a9e4ea',w2:'#4fb0c8',w3:'#e6f6f4'};let s='';
 // grass top
 s+=p(rp([[-92,-84],[-70,-126],[-24,-146],[30,-146],[72,-126],[94,-82],[50,-72],[-40,-72]],12),c.gD)+p(rp([[-92,-88],[-70,-132],[-24,-150],[30,-150],[72,-131],[94,-88],[50,-76],[-40,-76]],12),c.g)+p(rp([[-30,-116],[-14,-146],[28,-147],[62,-128],[74,-104],[30,-100]],10),c.gL);
 // rock faces
 const L='M-86 -90L-84 -30Q-88 4 -70 14Q-44 24 -20 12L-17 -84Q-50 -72 -86 -90Z',Rr='M88 -87L84 -34Q90 0 70 14Q46 24 20 12L17 -84Q52 -72 88 -87Z';
 s+=p(L,c.b)+clip(L,p(poly([[-90,-100],[-62,-90],[-68,-40],[-60,24],[-96,24]]),c.d)+p(poly([[-62,-90],[-40,-86],[-46,-52],[-68,-40]]),c.c)+p(poly([[-68,-40],[-46,-52],[-38,-20],[-46,24],[-62,24]]),c.c)+p(poly([[-28,-90],[-12,-90],[-12,20],[-30,20],[-34,-30]]),c.a)+p(poly([[-46,-52],[-28,-60],[-34,-30],[-38,-20]]),'#969aa1'));
 s+=p(Rr,c.a)+clip(Rr,p(poly([[14,-90],[34,-90],[30,-44],[36,-10],[28,24],[12,24]]),c.c)+p(poly([[34,-90],[58,-88],[54,-50],[30,-44]]),c.b)+p(poly([[36,-10],[60,-18],[66,24],[28,24]]),c.b)+p(poly([[62,-90],[92,-92],[92,-40],[70,-48]]),'#c3c5c7'));
 // grass lip hanging over the edge
 const lip=(x0,x1,n)=>{let d=`M${x0+(x0<0?8:0)} -100L${x0} -86`;for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;d+=`Q${f((a+b)/2)} ${f(-68-(i%2)*-6+Math.sin(i*2)*3)} ${f(b)} -84`}return d+`L${x1-(x1>0?8:0)} -100Z`};
 s+=p(lip(-86,-18,6),c.g)+p(lip(18,88,6),c.gL);
 // water over the edge
 const W='M-17 -128Q0 -134 17 -128L20 -84Q22 -30 24 14Q0 26 -24 14Q-22 -30 -20 -84Z';
 s+=p(W,c.w)+clip(W,p('M-30 -140H40V-90Q0 -78 -30 -90Z',c.w2)+p('M-30 -92Q0 -78 30 -92V-85Q0 -71 -30 -85Z',c.w3)+[[-19,5,0,46],[-8,3.4,.4,30],[2,6.4,.75,52],[13,3,.2,36],[-14,3.6,.55,24],[-3,2.6,.15,20],[9,3.4,.6,28]].flatMap(([x,w,o,l],i)=>[0,.5].map(h=>{const y=-104+150*fr(4+(i%3===0?1:0),o+h);return p(rp([[x,y],[x+w,y],[x+w*1.1,y+l],[x-w*.1,y+l]],1.6),i>3?c.w3:c.w1)})).join(''));
 return s}
const foam=()=>g(0,0,[[-28,14,9,5.4],[28,14,9,5.4],[-14,21,12,6.4],[15,21,12,6.4],[0,24,11,5.6]].map((q,i)=>el(q[0],q[1],q[2]*(1+.1*wv(3,i*1.8)),q[3]*(1+.12*wv(3,i*1.8)),'#cdeef0')).join('')+[[-26,12.4,6,3.4],[26,12.4,6,3.4],[-12,18.6,7.6,3.8],[13,18.6,7.6,3.8]].map((q,i)=>el(q[0]+1.6*wv(4,i*1.4),q[1]+.8*wv(5,i),q[2]*(1+.12*wv(4,i*2)),q[3]*(1+.14*wv(4,i*2)),'#f2fbf9')).join(''));
return{pine,cabin,shroom,rock,falls,foam}})();
// Desert and jungle: hacienda, mesa, cactus, nopal, agave, pyramid, cenote, big leaves, jungle tree.
const WL=(()=>{const{f,p,st,el,g,clip,cr,rp,poly,eld}=A,{FR,FL,R,rect,arch,leafy,foliage,GR}=TW;
const K={l:'#f1e2c6',m:'#cfb591',d:'#a98d6d',t:'#fff4dd',dk:'#4a2a22',tl:'#d9744a',tm:'#b9573a',td:'#8f3f2c',b:'#2f8f95',bD:'#1f6a74',w:'#80523a',wl:'#a9744c',wd:'#5d3b28'};
const pt=(x,y,z,o=[0,0])=>{const r=R(x,y,z);return[r[0]+o[0],r[1]+o[1]]};
function box(x,y,z,w,L,h,c){return p(poly([pt(x,y,z),pt(x,y+L,z),pt(x,y+L,z+h),pt(x,y,z+h)]),c[1])+p(poly([pt(x,y,z),pt(x+w,y,z),pt(x+w,y,z+h),pt(x,y,z+h)]),c[0])+p(poly([pt(x,y,z+h),pt(x+w,y,z+h),pt(x+w,y+L,z+h),pt(x,y+L,z+h)]),c[2])}
function tiles(P0,P1,P2,P3,n,c){ // roof surface P0,P1 = upper edge, P3,P2 = lower edge, n rows of barrel tiles running down
 const L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let s=p(poly([P0,P1,P2,P3]),c[1]);for(let i=0;i<n;i++){const a=L(P0,P1,(i+.62)/n),b=L(P0,P1,(i+1)/n),d=L(P3,P2,(i+1)/n),e=L(P3,P2,(i+.62)/n);s+=p(poly([a,b,d,e]),c[2]);const m=L(P0,P1,(i+.2)/n),q=L(P3,P2,(i+.2)/n);s+=st(`M${m.map(f).join(' ')}L${q.map(f).join(' ')}`,c[0],1.5)}
 for(let i=0;i<n;i++){const q=L(P3,P2,(i+.42)/n);s+=el(q[0],q[1]+.6,Math.abs(P2[0]-P3[0])/n*.48,2.3,c[2])+el(q[0]+.3,q[1]+.1,Math.abs(P2[0]-P3[0])/n*.36,1.5,c[0])}return s}
function hacienda(){const w=108,L=74,h=46;let s='';const lf=R(0,L);
 // long side with beams and two windows
 let S=rect(0,-h,L,h,K.m)+rect(0,-8,L,8,K.d)+rect(0,-h,L,4,K.d);for(let i=0;i<6;i++)S+=el(8+i*11.6,-h+11,2.6,2.6,K.wd)+el(8.4+i*11.6,-h+10.6,1.7,1.7,K.wl);
 for(const x of[13,44])S+=rect(x-2,-28,18,17,K.d,1)+rect(x,-26,14,13,K.dk)+rect(x,-26,6,13,K.b)+rect(x+8,-26,6,13,K.bD)+rect(x-2,-11,18,2.6,K.l);
 s+=FL(lf[0],lf[1],S);
 // flat roof with parapet
 s+=p(poly([R(0,0,h),R(w,0,h),R(w,L,h),R(0,L,h)]),K.l)+p(poly([R(5,5,h),R(w-5,5,h),R(w-5,L-5,h),R(5,L-5,h)]),K.d)+p(poly([R(5,5,h),R(w-5,5,h),R(w-5,L-11,h),R(11,L-11,h),R(11,5,h)]),'#bfa27c');
 // chimney and water tank
 s+=box(72,40,h,14,14,15,[K.l,K.m,K.t])+box(69.5,37.5,h+15,19,19,3.4,[K.tl,K.td,K.tm])+box(76,44,h+18.4,6,6,.2,[K.dk,K.dk,K.dk]);
 // front wall with arcade
 let F=rect(0,-h,w,h,K.l)+rect(0,-h,w,3,K.t);F+=rect(5,-31,w-10,31,'#7c5a45');
 F+=rect(12,-26,14,26,K.bD)+rect(12,-26,6.5,26,K.b)+st('M19 -26V0','#164f58',1)+rect(44,-24,17,14,K.dk)+rect(46,-22,13,10,'#f2c566')+rect(51.8,-22,1.4,10,K.dk)+rect(80,-24,17,14,K.dk)+rect(82,-22,13,10,'#f2c566')+rect(87.8,-22,1.4,10,K.dk);
 s+=FR(0,0,F);
 // porch: tile roof on arches, in front of the wall
 const d=17,ar=`M0 0V-33H${w}V0H${w-6}V-15A14 14 0 0 0 ${w-34} -15V0H${w-40}V-15A14 14 0 0 0 ${w-68} -15V0H${w-74}V-15A14 14 0 0 0 6 -15V0Z`.replace(`${w-74}V-15A14 14 0 0 0 6 -15`,`34V-15A14 14 0 0 0 6 -15`);
 const o=R(0,-d);s+=p(poly([R(0,0),R(w,0),R(w,-d),R(0,-d)]),K.d)+p(poly([R(w-2,0),R(w,0),R(w,-d),R(w-2,-d)]),K.m);
 s+=FL(o[0],o[1]-0,'')+p(poly([R(0,0),R(0,-d),R(0,-d,33),R(0,0,40)]),K.m)+p(poly([pt(0,-4,0),pt(0,-d+4,0),pt(0,-d+4,19),pt(0,-d/2,25),pt(0,-4,19)]),'#7c5a45');
 s+=FR(o[0],o[1],p(ar,K.l)+[0,34,68,102].map(x=>rect(x,-7,6,7,K.m)).join('')+[[6,34],[40,68],[74,102]].map(([a,b])=>st(`M${a} -15A14 14 0 0 1 ${b} -15`,K.t,2.2)).join(''));
 s+=tiles(R(-3,0,43),R(w+3,0,43),R(w+3,-d-5,31),R(-3,-d-5,31),15,[K.tl,K.tm,K.td])+p(poly([R(-3,0,43),R(-3,-d-5,31),R(-3,-d-5,28.4),R(-3,0,39)]),K.td);
 // bell gable
 const bx=R(74,2,h);s+=FR(bx[0],bx[1],p('M0 0V-13Q0 -17 4 -17Q6 -27 14 -27Q22 -27 24 -17Q28 -17 28 -13V0Z',K.l)+p('M0 0V-13Q0 -17 4 -17Q6 -27 14 -27Q22 -27 24 -17Q28 -17 28 -13V-10Q24 -14 22 -14Q20 -24 14 -24Q8 -24 6 -14Q3 -14 0 -10Z',K.t)+p(arch(8.5,-3,11,17),K.dk)+g(14,-15,p('M-4 9Q-3 1 0 .5Q3 1 4 9Z','#e0a53c'),1,f(13*wv(3))));
 return s}
function prism(P,h,tp,c,strata=[]){ // P = foot outline on the ground (clockwise on screen), h height, tp = how much the top shrinks
 const cx=P.reduce((q,v)=>q+v[0],0)/P.length,cy=P.reduce((q,v)=>q+v[1],0)/P.length,T=P.map((v,i)=>[cx+(v[0]-cx)*tp,cy+(v[1]-cy)*tp-h*(1+.05*Math.sin(i*2.4))]);let s='';const n=P.length;
 for(let i=0;i<n;i++){const j=(i+1)%n,a=P[i],b=P[j];if(b[0]>=a[0])continue; // only faces that look towards us
  const nx=(b[1]-a[1]),dx=(a[0]-b[0]),l=Math.hypot(nx,dx),k=-nx/l*-1;const sh=(a[1]-b[1])/l; // >0 = looks right
  const col=sh<-.35?c[0]:sh<.05?c[1]:sh<.5?c[2]:c[3];const q=poly([a,b,T[j],T[i]]);s+=p(q,col,`stroke="${col}" stroke-width=".7" stroke-linejoin="round"`);
  for(const[t,w]of strata){const L=(u,v,m)=>[u[0]+(v[0]-u[0])*m,u[1]+(v[1]-u[1])*m];s+=p(poly([L(a,T[i],t),L(b,T[j],t),L(b,T[j],t+w),L(a,T[i],t+w)]),c[4],'opacity=".34"')}}
 return s+p(rp(T,4),c[5])+clip(rp(T,4),p(poly([[cx-200,cy-h-90],[cx-6,cy-h-90],[cx-12*tp,cy-h],[cx-30*tp,cy-h+90],[cx-200,cy-h+90]]),c[6]))}
function mesa(){const c=['#e0895a','#c96b40','#a94f2e','#833a21','#6e2f1b','#eba673','#db8857'];const O=(x,y,rx,ry,n,ph,j=.13)=>Array.from({length:n},(_,i)=>{const a=ph+i/n*6.2832;return[x+Math.cos(a)*rx*(1+j*Math.sin(i*2.7+ph*3)),y+Math.sin(a)*ry*(1+j*Math.cos(i*1.9+ph))]});
 let s=prism(O(0,-20,84,50,11,.3,.08),9,.9,c)+prism(O(-22,-34,40,27,8,.2),92,.8,c,[[.18,.05],[.5,.08],[.8,.04]])+prism(O(34,-24,33,23,8,.5),58,.82,c,[[.25,.09],[.68,.07]])+prism(O(-46,-10,19,13,7,.1),26,.78,c,[[.4,.12]])+prism(O(4,-3,15,10,7,.8),16,.75,c);
 return s}
const CC={l:'#6fae5c',m:'#4c8c50',d:'#2f6847',x:'#234f3c',r:'#94c873'};
function limb(d,w,rib=1){ // rounded tube along a path
 let s=st(d,CC.d,w)+st(d,CC.m,w*.72,'transform="translate(1.6 0)"')+st(d,CC.l,w*.26,'transform="translate('+f(w*.2)+' 0)"')+st(d,CC.d,1.1,'transform="translate('+f(-w*.12)+' 0)"')+st(d,CC.x,1.1,'transform="translate('+f(-w*.32)+' 0)"');return s}
const flower=(x,y,k=1)=>g(x,y,[-2.4,-1.2,0,1.2,2.4].map((a,i)=>`<path d="M0 0Q-2.4 -4 0 -7Q2.4 -4 0 0Z" fill="${i%2?'#e87fa6':'#d9518a'}" transform="rotate(${a*26})"/>`).join('')+el(0,-1.5,1.7,1.5,'#f2c566'),k);
function saguaro(h=104){let s='';s+=limb(`M-3 ${-h*.40}H-17Q-26 ${-h*.40} -26 ${-h*.5}V${-h*.68}`,13)+limb(`M3 ${-h*.30}H18Q28 ${-h*.30} 28 ${-h*.41}V${-h*.63}`,13.5);
 s+=limb(`M0 -6V${-h+10}`,21);for(const[x,y]of[[-3,-20],[4,-34],[-4,-52],[3,-70],[-2,-84],[5,-16],[6,-54],[-27,-60],[27,-54],[29,-44]])s+=st(`M${x} ${f(y*h/104)}l2 -2.2M${x} ${f(y*h/104)}l-2 -2.2`,'#f1e2c6',.8,'opacity=".8"');
 s+=flower(1,-h+1,1.15)+flower(-26,-h*.68-5,.85)+flower(28,-h*.63-5,.85);return s}
function nopal(){const pad=(x,y,rx,ry,a,k=1)=>g(x,y,el(-1.4,-ry+1,rx,ry,CC.d)+el(.8,-ry-.4,rx*.9,ry*.94,CC.m)+el(rx*.3,-ry-ry*.16,rx*.46,ry*.6,CC.l)+[[-.4,-.6],[.1,-1],[.4,-1.4],[-.3,-1.4],[0,-.5],[.55,-.9]].map(q=>el(q[0]*rx,q[1]*ry,1,1,'#f1e2c6','opacity=".85"')).join(''),1,a);const fr=(x,y,a)=>g(x,y,el(0,-4,3.1,4.6,'#a5385c')+el(.8,-4.6,1.9,3.2,'#d9518a')+el(0,-8.2,2,.9,'#f0a0bd'),1,a);
 return pad(-14,-32,12,17,-34)+pad(17,-34,13,18,30)+pad(0,2,16,22,0)+pad(-3,-38,13,18,-6)+pad(-32,-54,9.5,13,-46)+pad(31,-62,10,14,18)+pad(8,-68,10,14,16)+fr(-41,-73,-38)+fr(-47,-66,-62)+fr(36,-89,16)+fr(28,-88,-6)+fr(14,-94,12)+fr(-10,-72,-24)+fr(-3,-74,-4)+fr(42,-82,44)}
function agave(k=1,w=0){const L=['#7fc0ad','#4f998c','#2f7470','#22595a'];const wi=w,lf=(a,len,w,c)=>{a=(a+wi*2.2*Math.cos(a/57))*Math.PI/180;const x=Math.cos(a)*len,y=Math.sin(a)*len,nx=-Math.sin(a)*w,ny=Math.cos(a)*w,mx=x*.42,my=y*.42-3;return p(`M${f(-nx*.5)} ${f(-ny*.5)}Q${f(mx-nx*1.15)} ${f(my-ny*1.15)} ${f(x)} ${f(y)}L0 0Z`,c[0])+p(`M${f(nx*.5)} ${f(ny*.5)}Q${f(mx+nx*1.15)} ${f(my+ny*1.15)} ${f(x)} ${f(y)}L0 0Z`,c[1])};let s='';
 for(const[a,l]of[[178,25],[2,26],[205,27],[-25,28],[232,28],[-52,29]])s+=lf(a,l,4.6,[L[2],L[3]]);for(const[a,l]of[[155,22],[25,23],[250,29],[-70,30],[270,31]])s+=lf(a,l,4.8,[L[1],L[2]]);for(const[a,l]of[[128,18],[52,19],[90,17],[218,20],[-38,21],[-90,24],[195,17],[-12,18]])s+=lf(a,l,4.6,[L[0],L[1]]);return g(0,0,s,k)}
const pot=(k=1)=>{const o='M-9 -30C-9 -26 -17 -22 -17 -12C-17 -4 -11 2 -8 4A9 4.6 0 0 0 8 4C11 2 17 -4 17 -12C17 -22 9 -26 9 -30Z';return g(0,0,p(o,'#c0623f')+clip(o,p('M-20 10V-34H-5C-6 -26 -12 -20 -11 -10C-10 -2 -6 4 -5 8Z','#96472f')+p('M6 -34H20V8H5C9 0 12 -6 11 -13C10 -22 5 -26 6 -34Z','#d9835a')+p('M-20 -16Q0 -8 20 -16V-12Q0 -4 -20 -12Z','#f1e2c6','opacity=".85"'))+el(0,-30,11,5.4,'#96472f')+el(.4,-31,10.6,5,'#d9835a')+el(0,-30.6,7.6,3.2,'#4a2a22'),k)};

// ---------- jungle
function pyramid(){const c={l:'#e6d6ae',m:'#cdb888',d:'#a78f63',x:'#7f6a48',t:'#f3e7c8',mo:'#6f8f45',moD:'#4f6f38'};const B=116,n=7,ins=6.6,h=12.4;let s='';
 for(let k=0;k<n;k++){const o=ins*k,w=B-2*o,z=h*k;s+=p(poly([R(o,o,z),R(o,o+w,z),R(o+1.4,o+w-1.4,z+h),R(o+1.4,o+1.4,z+h)]),c.d)+p(poly([R(o,o,z),R(o+w,o,z),R(o+w-1.4,o+1.4,z+h),R(o+1.4,o+1.4,z+h)]),c.l);
  s+=p(poly([R(o,o,z),R(o,o+w,z),R(o,o+w,z+3),R(o,o,z+3)]),c.x)+p(poly([R(o,o,z),R(o+w,o,z),R(o+w,o,z+3),R(o,o,z+3)]),c.m);
  s+=p(poly([R(o+1.4,o+1.4,z+h),R(o+w-1.4,o+1.4,z+h),R(o+w-1.4,o+w-1.4,z+h),R(o+1.4,o+w-1.4,z+h)]),c.m)+st(`M${R(o+1.4,o+1.4,z+h).map(f).join(' ')}L${R(o+w-1.4,o+1.4,z+h).map(f).join(' ')}`,c.t,1.3);
  // sunk panels
  for(let j=1;j<8;j++){const u=o+w*j/8;if(Math.abs(u-B/2)>17){const q=R(u,o,z+4.4),q2=R(o,u,z+4.4);s+=FR(q[0],q[1],rect(-3,-5,6,5,c.m))+FL(q2[0],q2[1],rect(-3,-5,6,5,c.x))}}}
 // stairs, both sides
 const top=h*n,m=B/2,sw=15,I=ins*n;const stair=(side)=>{const P=(u,t,dz=0)=>{const out=-5+(I+5)*t,z=top*t+dz;return side?R(out,m+u,z):R(m+u,out,z)};let q=p(poly([P(-sw-4,0),P(sw+4,0),P(sw+4,1),P(-sw-4,1)]),side?c.x:c.m);const N=18;for(let i=0;i<N;i++){const t=i/N,t1=(i+.55)/N;q+=p(poly([P(-sw,t),P(sw,t),P(sw,t1),P(-sw,t1)]),side?c.d:c.l)}
  for(const e of[-1,1])q+=p(poly([P(e*sw,0,2),P(e*(sw+4.6),0,2),P(e*(sw+4.6),1,2),P(e*sw,1,2)]),side?c.m:c.t);return q};
 s+=stair(1)+stair(0);
 // temple
 const a=I+1.5,tw=B-2*a;s+=box(a,a,top,tw,tw,19,[c.l,c.d,c.m]);const q=R(a,a,top),q2=R(a,a+tw,top);s+=FR(q[0],q[1],rect(tw/2-5,-14,10,14,'#4a3526')+rect(0,-19,tw,2.6,c.t)+rect(tw/2-8,-16,16,2.4,c.m))+FL(q2[0],q2[1],rect(tw/2-5,-14,10,14,'#3a291e')+rect(0,-19,tw,2.6,c.m));
 s+=box(a-2.4,a-2.4,top+19,tw+4.8,tw+4.8,4,[c.t,c.x,c.m])+box(a+3,a+3,top+23,tw-6,tw-6,5,[c.l,c.d,c.t]);
 return s}
function cenote(){const c={g:'#5b7a3a',r1:'#d8cba6',r2:'#b5a47c',r3:'#8c7c5a',r4:'#66593f',w1:'#1d7f86',w2:'#2ba3a3',w3:'#4cc5bb',w4:'#a6ece0'},q=.8;let s='';
 const rk=(x,y,r,i)=>{const P=[];for(let k=0;k<7;k++){const a=k/7*6.283+i;P.push([x+Math.cos(a)*r*(1+.16*Math.sin(i*3+k*2)),y+Math.sin(a)*r*.72*(1+.12*Math.cos(i*2+k*3))])}const d=rp(P,r*.38),l=rp(P.map(v=>[(v[0]-x)*.78+x+r*.12,(v[1]-y)*.72+y-r*.2]),r*.3);return g(-.6,3.4,p(d,c.r4))+p(d,c.r2)+p(l,c.r1)};
 const IN=eld(0,0,68,68*q);s+=el(0,3,84,84*q,c.r3);
 let i=p(IN,c.r4);for(let k=0;k<13;k++){const a=Math.PI+k/12*Math.PI,x=Math.cos(a)*68,x2=Math.cos(a+.17)*68,y=Math.sin(a)*68*q;i+=p(poly([[x,y-2],[x2,Math.sin(a+.17)*68*q-2],[x2*.97,y+44],[x*.97,y+44]]),k%3===0?c.r3:k%3===1?'#7a6b4c':'#584c35')}
 i+=p(`M-80 -60H80V-34Q0 -62 -80 -34Z`,'#3d3425','opacity=".35"');
 const wy=24;i+=el(0,wy,70,56,c.w1)+el(3,wy+5,58,45,c.w2)+el(7,wy+9,40,30,c.w3);
 // thin fall
 i+=p('M20 -54Q28 -58 36 -52L38 -12Q29 -6 20 -12Z',c.w3)+clip('M20 -54Q28 -58 36 -52L38 -12Q29 -6 20 -12Z',[[23,3,0,16],[27.5,2,.4,12],[31,3,.7,18],[34.4,1.8,.2,10]].flatMap(([x,w,o,l])=>[0,.5].map(h=>{const y=-76+78*fr(5,o+h);return p(rp([[x,y],[x+w,y],[x+w,y+l],[x,y+l]],1),c.w4)})).join(''))+[0,.5].map(h=>{const q=fr(4,h);return el(29,-9,10+12*q,4+5*q,c.w4,`opacity="${f(.8*(1-q))}"`)}).join('')+el(29,-10,9+.8*wv(4),3.2+.4*wv(5),'#f2fbf9');
 i+=[[-30,30,1],[14,42,1.1],[38,22,.8]].map(([x,y,k])=>st(`M${f(x-13*k+4*wv(1,x))} ${y}q${3.3*k} ${-4.2*k} ${6.6*k} 0t${6.6*k} 0t${6.6*k} 0t${6.6*k} 0`,c.w4,1.8)).join('');
 // vines
 for(const[x,l]of[[-52,34],[-44,48],[-34,30],[-10,38],[-2,26],[52,36],[58,24]]){const y=-Math.sqrt(Math.max(0,1-(x/68)**2))*68*q;let v=st(`M${x} ${f(y)}q3 ${l*.5} 0 ${l}`,'#3f6b34',1.8);for(let k=1;k<=l/8;k++)v+=el(x+(k%2?3.4:-2.4),y+k*8-2,3.4,2.2,k%2?'#6fae5c':'#4c8c50',`transform="rotate(${k%2?28:-28} ${x} ${f(y+k*8)})"`);i+=g(x,f(y),sway(0,0,g(-x,-y,v),4*wv(2,x*.05)))}
 s+=clip(IN,i);
 const Q=[];for(let k=0;k<17;k++){const a=k/17*6.283+.1;Q.push([Math.cos(a)*76,Math.sin(a)*76*q,10.5+2.6*Math.sin(k*2.7),k])}Q.sort((a,b)=>a[1]-b[1]);s+=Q.map(v=>rk(...v)).join('');return s}
function leaf0(a,len,droop,W,c,cuts=0){a*=Math.PI/180;const P1=[Math.cos(a)*len*.55,Math.sin(a)*len*.55-Math.abs(droop)*.2],P2=[Math.cos(a)*len,Math.sin(a)*len+droop],B=t=>[2*(1-t)*t*P1[0]+t*t*P2[0],2*(1-t)*t*P1[1]+t*t*P2[1]],N=t=>{const x=2*(1-t)*P1[0]+2*t*(P2[0]-P1[0]),y=2*(1-t)*P1[1]+2*t*(P2[1]-P1[1]),l=Math.hypot(x,y);return[-y/l,x/l]},w=t=>t<.14?1.2:W*Math.pow(Math.sin(Math.PI*Math.pow((t-.14)/.86,.72)),.9)+.6*(1-t),at=(t,o)=>{const b=B(t),m=N(t);return[b[0]+m[0]*o,b[1]+m[1]*o]};
 const half=s=>{const P=[];for(let k=0;k<=24;k++){const t=k/24;let o=w(t);if(cuts&&t>.3&&t<.92&&k%5===2)o*=.45;P.push(at(t,s*o))}for(let k=24;k>=0;k--)P.push(at(k/24,0));return poly(P)};
 const up=Math.cos(a)>0?-1:1;let s=p(half(-up),c[1],`stroke="${c[1]}" stroke-width=".5" stroke-linejoin="round"`)+p(half(up),c[0],`stroke="${c[0]}" stroke-width=".5" stroke-linejoin="round"`);for(const t of[.3,.42,.54,.66,.78]){for(const q of[-1,1]){const a0=at(t,0),b0=at(Math.min(1,t+.12),q*w(t+.08)*.78);s+=st(`M${a0.map(f).join(' ')}L${b0.map(f).join(' ')}`,q===-up?c[3]:c[1],1)}}
 return s+st('M'+[0,.2,.4,.6,.8,.97].map(t=>at(t,0).map(f).join(' ')).join('L'),c[2],1.6)}
const leaf=leaf0;const J0=['#7cb757','#569344','#b3dc84','#3f7a3c'],J1=['#569344','#3f7a3c','#7cb757','#2d6034'],J2=['#3f7a3c','#2b5c33','#569344','#20482b'];
function plant(k=1,cuts=0,w=0){let s='',q=0;const leaf=(a,l,d,...r)=>{q++;return leaf0(a+w*1.6*Math.sin(q*1.9+1),l,d+w*2.4*Math.cos(q*1.2),...r)};for(const[a,l,d,w]of[[-90,62,0,13],[-124,60,10,13],[-56,60,10,13]])s+=leaf(a,l,d,w,J2,cuts);for(const[a,l,d,w]of[[-158,62,26,13],[-22,64,26,13],[-106,50,4,12],[-72,52,4,12]])s+=leaf(a,l,d,w,J1,cuts);for(const[a,l,d,w]of[[172,44,26,11.5],[8,46,26,11.5],[-140,42,14,11],[-38,42,14,11],[-90,38,0,10.5]])s+=leaf(a,l,d,w,J0,cuts);return g(0,0,s,k)}
function jungleTree(){let s='';const T='M-26 6Q-13 -2 -10 -20L-9 -66H9L10 -22Q13 -4 28 4Q16 4 9 0Q6 10 0 11Q-4 4 -10 1Q-16 7 -26 6Z';s+=p(T,'#8a6a4a')+clip(T,p('M-30 14V-70H-3C-4 -40 -4 -20 -12 14Z','#634a35')+p('M5 -70H14V-20L30 8L16 4Q6 -10 5 -70Z','#a98660'));
 s+=foliage([[-34,-74,25],[34,-76,25],[0,-66,25],[-18,-102,27],[20,-104,27]],['#7cb757','#4f8f46','#2f6338','#20482b'],[[-24,-88,20,1.3],[18,-86,-14,1.3],[-6,-76,8],[34,-96,24],[-4,-112,-10]]);
 for(const[x,y,l]of[[-40,-56,30],[-24,-50,20],[30,-54,34],[42,-58,20]]){s+=st(`M${x} ${y}q2.6 ${l*.5} 0 ${l}`,'#2f6338',1.8);for(let k=1;k<=l/8;k++)s+=el(x+(k%2?3:-3),y+k*8-1,3.2,2.1,k%2?'#7cb757':'#4f8f46')}return s}
const bloom=(k=1)=>{let s='';for(const[x,h,a]of[[-7,20,-14],[7,24,12],[0,30,0]])s+=st(`M0 0Q${x*.4} ${-h*.6} ${x} ${-h}`,'#3f7a3c',1.8);for(const[a,l]of[[-150,20],[-30,20],[170,17],[10,17]])s+=leaf(a,l,5,4.4,J1);for(const[x,h,a]of[[-7,20,-14],[7,24,12],[0,30,0]])s+=g(x,-h,[-60,60,-30,30,0].map((b,i)=>`<path d="M0 2Q-4 -5 0 -12Q4 -5 0 2Z" fill="${i<2?'#a93452':i<4?'#d9475a':'#f08a72'}" transform="rotate(${b})"/>`).join('')+el(0,-1,2,1.8,'#f2c566'),1,a);return g(0,0,s,k)};
return{hacienda,mesa,saguaro,nopal,agave,pot,pyramid,cenote,plant,jungleTree,bloom,leaf,box}})();
