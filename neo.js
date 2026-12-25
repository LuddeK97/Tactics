// The phone gets the chess.com pieces from chess.com itself, once, and keeps them. They are not part of this repository.
// Until they are here (or without internet the first time) the pieces in pieces.css are used.
(()=>{const K='pt-neo',ALL=[...'wb'].flatMap(c=>[...'KQRBNP'].map(k=>c+k));let on=false,busy=false;
 const use=o=>{const s=document.createElement('style');s.id='neo';s.textContent=ALL.map(p=>'.pc.'+p+'{background-image:url('+o[p]+')}').join('');document.head.append(s);on=true};
 const data=b=>new Promise((y,n)=>{const r=new FileReader();r.onload=()=>y(r.result);r.onerror=n;r.readAsDataURL(b)});
 try{const o=JSON.parse(localStorage.getItem(K));if(o&&ALL.every(p=>/^data:image\/png;base64,[\w+/=]+$/.test(o[p])))use(o)}catch(e){}
 const get=async()=>{if(on||busy)return;busy=true;try{const o={};await Promise.all(ALL.map(async p=>{const r=await fetch('https://images.chesscomfiles.com/chess-themes/pieces/neo/300/'+p.toLowerCase()+'.png',{referrerPolicy:'no-referrer',credentials:'omit'});if(!r.ok)throw Error(p);const b=await r.blob();if(b.type!=='image/png')throw Error(p);o[p]=await data(b)}));use(o);try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}}catch(e){}busy=false};
 get();addEventListener('online',get);document.addEventListener('visibilitychange',()=>{if(!document.hidden)get()})})();
