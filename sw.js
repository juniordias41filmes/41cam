// Rede primeiro (pega versão nova), cópia guardada quando estiver sem internet.
const C = '41cam-v8', A = ['./','app.css','looks.js','motor.js','app.js','manifest.webmanifest','img/logo-41filmes.png','img/abertura.jpg','img/app-180.png','img/nome-41cam.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(A))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('41cam-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch:true })));
});
