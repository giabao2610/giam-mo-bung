/* Service worker: lưu sẵn các tệp của app trên máy để mở được khi không có mạng.

   Cập nhật mà không cần sửa số phiên bản mỗi lần push:
   - Mở app là hiện ngay bản đã lưu, rồi ở nền tải lại mọi tệp trong FILES (app cũng nhờ
     kiểm tra lại khi được mở lên sau hơn một giờ).
   - Có tệp nào đổi thì lưu cả bộ vào một cache mới. Lưu đủ rồi mới đánh dấu xong và chuyển
     sang dùng, nên không bao giờ trộn tệp cũ với tệp mới (ví dụ app.js mới với data.js cũ).
   - Trang được báo 'updated' để hiện nút "Tải lại". Không bấm thì lần mở sau dùng bản mới.

   Trang cần thêm tệp nào (CSS, JS, font) thì phải thêm vào FILES. test/pwa.test.js kiểm tra việc này. */

const PREFIX = 'giam-mo-bung-';
const DONE = '__xong__';
const FILES = [
  './',
  'style.css',
  'app.js',
  'data.js',
  'manifest.webmanifest',
  'fonts/fonts.css',
  'fonts/cormorant-garamond-600-latin.woff2',
  'fonts/cormorant-garamond-600-vietnamese.woff2',
  'fonts/be-vietnam-pro-400-latin.woff2',
  'fonts/be-vietnam-pro-400-vietnamese.woff2',
  'fonts/be-vietnam-pro-500-latin.woff2',
  'fonts/be-vietnam-pro-500-vietnamese.woff2',
  'fonts/be-vietnam-pro-600-latin.woff2',
  'fonts/be-vietnam-pro-600-vietnamese.woff2',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(update());
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') e.waitUntil(update().catch(() => { /* không có mạng thì thôi */ }));
  e.respondWith(fromCache(req));
});

self.addEventListener('message', e => {
  if (e.data === 'check') e.waitUntil(update().catch(() => {}));
});

async function fromCache(req) {
  const cache = await current();
  const hit = cache && await cache.match(req, { ignoreSearch: true });
  return hit || fetch(req);
}

/* Cache đang dùng: cache mới nhất đã lưu đủ (có dấu DONE). Tên cache = PREFIX + thời điểm lưu. */
let currentName = null;

async function current() {
  if (!currentName) {
    const names = (await caches.keys()).filter(n => n.startsWith(PREFIX)).sort().reverse();
    for (const n of names) {
      if (await (await caches.open(n)).match(DONE)) { currentName = n; break; }
    }
  }
  return currentName ? caches.open(currentName) : null;
}

/* Mỗi lúc chỉ chạy một lần tải. */
let running = null;

function update() {
  running ||= download().finally(() => { running = null; });
  return running;
}

async function download() {
  const fresh = await Promise.all(FILES.map(async f => {
    const res = await fetch(f, { cache: 'no-cache' });
    if (!res.ok || res.redirected) throw new Error(`Không tải được ${f}: ${res.status}`);
    return res;
  }));
  const old = await current();
  if (old && await unchanged(old, fresh)) return;

  const name = PREFIX + Date.now();
  const cache = await caches.open(name);
  await Promise.all(FILES.map((f, i) => cache.put(f, fresh[i])));
  await cache.put(DONE, new Response(''));
  currentName = name;
  for (const n of await caches.keys()) {
    if (n.startsWith(PREFIX) && n < name) await caches.delete(n);
  }
  if (!old) return; // lần cài đầu tiên, không có gì để báo
  const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  // Cùng tên miền còn có trang khác (giabao2610.github.io/...), chỉ báo cho trang của app này.
  for (const w of wins) if (w.url.startsWith(self.registration.scope)) w.postMessage('updated');
}

/* So từng byte, đừng so ETag: GitHub Pages đổi ETag của mọi tệp sau mỗi lần push, kể cả khi chỉ sửa tài liệu,
   nên app sẽ báo có bản mới mà chẳng có gì mới. */
async function unchanged(cache, fresh) {
  for (let i = 0; i < FILES.length; i++) {
    const prev = await cache.match(FILES[i]);
    if (!prev || !same(await prev.arrayBuffer(), await fresh[i].clone().arrayBuffer())) return false;
  }
  return true;
}

function same(a, b) {
  const x = new Uint8Array(a), y = new Uint8Array(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}
