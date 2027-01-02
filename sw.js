// Keeps the whole app on the phone so it starts without internet. The version changes with every build.
const V='tactics-u-9b7e3ecd43',FILES=['./','books.bin','index.html','style.css','pieces.css','neo.js','splash.js','geist.woff2','news.woff2','mont800.woff2','mont900.woff2','storm.txt','chesslib.js','pgn.js','engine.js','board.js','art.js','maps.js','games.js','lessons-1.bin','lessons-2.bin','shelf.js','endings.txt','app.js','stockfish.js','sf19.js','sf19.wasm','maia.js','maia3.wasm','maia3.bin','manifest.webmanifest','icon-180.png','icon-192.png'];
// ?v= makes sure that no server cache hands out an old copy
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(u=>fetch(new Request(u+'?v='+V,{cache:'reload'})).then(r=>{if(!r.ok)throw Error(u);return c.put(u,r)})))).then(()=>self.skipWaiting())));
// Versions before 25 December 22:00 cannot swap themselves, so their open window is loaded again from here
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>{const old=ks.filter(k=>k.startsWith('tactics-')&&k!==V);return Promise.all(old.map(k=>caches.delete(k))).then(()=>self.clients.claim()).then(()=>{if(old.some(k=>!k.startsWith('tactics-u-')))self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>c.navigate(c.url).catch(()=>{})))})})));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
