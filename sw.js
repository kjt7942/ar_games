// 네트워크 우선(항상 최신), 오프라인이면 저장본. 인식 엔진은 인터넷에서 받으므로 게임 자체는 온라인에서만 된다.
const CACHE = "argames-v1";
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "manifest.json"])).then(() => self.skipWaiting())));
// 같은 주소(kjt7942.github.io)를 쓰는 다른 앱의 저장본은 건드리지 않는다
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith("argames-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: "no-cache" }).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true })).then(m => m || Response.error())));
});
