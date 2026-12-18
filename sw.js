/* 咪咪助手 · 涉外法治学分登记册 · Service Worker
 * 作用：装到桌面后离线也能用；联网时优先取新版本页面，同时把新版本缓存下来。
 * 更新：一般直接替换 index.html 即可（页面走“缓存优先 + 后台更新”）。
 */
const VER = 'swfz-v2.16';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.jpg',
  './icon-512.jpg',
  './icon-180.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VER)
      .then(c => c.addAll(CORE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 页面导航：缓存优先（打开是瞬间的），后台再悄悄换成新版
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(cached => {
        const fresh = fetch(req)
          .then(res => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(VER).then(c => c.put('./index.html', copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached || caches.match('./'));
        return cached || fresh;
      })
    );
    return;
  }

  // 静态资源：缓存优先
  event.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VER).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
