const SHELL_CACHE = 'lcc-shell-v6';
const API_CACHE = 'lcc-api-v1';
const BASE_ASSETS = ['/', '/index.html', '/logo.jpg', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await cache.addAll(BASE_ASSETS).catch(() => {});
      try {
        const res = await fetch('/index.html', { cache: 'no-cache' });
        if (res && res.ok) {
          const html = await res.clone().text();
          await cache.put('/index.html', res);
          const assetPaths = Array.from(new Set((html.match(/(?:\.?\/)?assets\/[^"'\s<>)]+/g) || []).map((p) => '/' + p.replace(/^\.?\//, ''))));
          for (const assetUrl of assetPaths) {
            try {
              const aRes = await fetch(assetUrl, { cache: 'no-cache' });
              if (aRes && aRes.ok) await cache.put(assetUrl, aRes);
            } catch {}
          }
        }
      } catch {}
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== API_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.apk')) return;
  if (url.pathname.startsWith('/api/live-classes')) return;
  if (url.pathname.startsWith('/api/settings')) return;

  // Network-first with offline cache fallback for read APIs
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(API_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreVary: true });
          if (cached) return cached;
          return new Response(
            JSON.stringify({ success: false, offline: true, message: 'Offline cached mode active.' }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          );
        })
    );
    return;
  }

  // Navigation requests: network first so updates deploy cleanly, cached /index.html when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html', { ignoreSearch: true, ignoreVary: true }).then((r) => r || caches.match('/', { ignoreVary: true })))
    );
    return;
  }

  // Static assets (/assets/*, images, fonts): cache-first with pathname + ignoreVary lookup for module scripts
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached =
        (await cache.match(url.pathname, { ignoreVary: true })) ||
        (await cache.match(request, { ignoreSearch: true, ignoreVary: true }));

      const refresh = fetch(request)
        .then((res) => {
          if (res && res.ok) {
            cache.put(url.pathname, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => cached || Response.error());

      return cached || refresh;
    })
  );
});
