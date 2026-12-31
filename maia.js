// Maia-3 (5M), a network that plays like people of a given rating. By CSSLab, University of Toronto: github.com/CSSLab/maia3 (AGPL-3.0, see maia-license.txt).
// This file runs as a worker: {id,h:[fen, newest first],m:[uci],s:rating to move,o:the other} -> {id,p:[probabilities],v:[loss,draw,win]}
const PC={p:0,n:1,b:2,r:3,q:4,k:5},mir=u=>u[0]+(9-u[1])+u[2]+(9-u[3])+u.slice(4),sq=(u,i)=>(u.charCodeAt(i+1)-49)*8+u.charCodeAt(i)-97;
const at=u=>u[4]?4096+(u.charCodeAt(0)-97)*32+(u.charCodeAt(2)-97)*4+'qrbn'.indexOf(u[4]):sq(u,0)*64+sq(u,2);
const mkMaia=(wasm,net)=>WebAssembly.instantiate(wasm,{}).then(r=>{const x=(r.instance||r).exports,n=net.byteLength,a=x.room(n);new Uint8Array(x.memory.buffer,a,n).set(new Uint8Array(net));if(!x.init(n))throw Error('net');
 return({h,m,s,o})=>{const I=new Float32Array(x.memory.buffer,x.input(),64*352);I.fill(0);
  for(let k=0;k<8;k++){const f=h[Math.min(7-k,h.length-1)].split(' '),b=f[1]==='b';let r=b?0:7;for(const w of f[0].split('/')){let c=0;for(const z of w)if(z<'9')c+=+z;else{const l=z.toLowerCase();I[(r*8+c++)*352+k*12+PC[l]+((z===l)!==b?6:0)]=1}r+=b?1:-1}}
  const L=new Float32Array(x.memory.buffer,x.run(s,o),4355),b=h[0].split(' ')[1]==='b',y=m.map(u=>L[at(b?mir(u):u)]),M=Math.max(...y),e=y.map(v=>Math.exp(v-M)),S=e.reduce((a,b)=>a+b,0),v=[0,1,2].map(i=>Math.exp(L[4352+i])),V=v[0]+v[1]+v[2];return{p:e.map(v=>v/S),v:v.map(a=>a/V),L}}});
if(typeof module!=='undefined')module.exports={mkMaia};
else{let go=null;onmessage=async({data:d})=>{try{if(d.net){go=await mkMaia(d.wasm,d.net);postMessage({ok:1})}else{const r=go(d);postMessage({id:d.id,p:r.p,v:r.v})}}catch(e){postMessage({id:d.id,err:String(e&&e.message||e)})}}}
