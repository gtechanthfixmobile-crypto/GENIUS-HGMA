const HGMA_CACHE_VERSION = 'genius-hgma-v1.0.2';

const HGMA_CORE_ASSETS = [
  './',
  './index.html',
  './HGME.html',
  './developer.html',
  './style.css',
  './manifest.json',
  './auth.js',
  './bus.js',
  './router.js',
  './assets/1797005668426.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(HGMA_CACHE_VERSION).then(async (cache) => {
      await Promise.allSettled(
        HGMA_CORE_ASSETS.map(async (asset) => {
          try {
            const response = await fetch(asset, { cache: 'no-cache' });
            if (response && response.ok) {
              await cache.put(asset, response);
            }
          } catch (_) {
            // Skip individual asset failure during install so install still succeeds
          }
        })
      );
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== HGMA_CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Page navigations (index.html, HGME.html, developer.html, etc.)
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            const cache = await caches.open(HGMA_CACHE_VERSION);
            cache.put(request, networkResponse.clone()).catch(() => {});
            return networkResponse;
          }
        } catch (_) {
          // Network unavailable; fall through to cache fallback
        }

        const cachedPage = await caches.match(request, { ignoreSearch: true });
        if (cachedPage) return cachedPage;

        if (url.pathname.endsWith('/developer.html')) {
          return (
            (await caches.match('./developer.html')) ||
            (await caches.match('./index.html')) ||
            new Response('Offline — GENIUS HGMA Developer Console unavailable.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            })
          );
        }

        if (url.pathname.endsWith('/HGME.html')) {
          return (
            (await caches.match('./HGME.html')) ||
            (await caches.match('./index.html')) ||
            new Response('Offline — GENIUS HGMA Engine unavailable.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            })
          );
        }

        return (
          (await caches.match('./index.html')) ||
          new Response('Offline — GENIUS HGMA archive unavailable.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          })
        );
      })()
    );
    return;
  }

  const isDataBranch = url.pathname.includes('/data/branch_');

  if (isDataBranch) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(HGMA_CACHE_VERSION);
        const cached = await cache.match(request);

        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => null);

        const fresh = await networkFetch;
        if (fresh) return fresh;
        if (cached) return cached;

        return new Response(JSON.stringify({ ok: false, error: 'Branch unavailable offline' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      })()
    );
    return;
  }

  // Static assets (CSS, JS, images, manifest)
  event.respondWith(
    (async () => {
      const cache = await caches.open(HGMA_CACHE_VERSION);
      const cached = await cache.match(request);

      if (cached) {
        fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response).catch(() => {});
            }
          })
          .catch(() => {});
        return cached;
      }

      try {
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (_) {
        return new Response('Offline — GENIUS HGMA asset unavailable.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })()
  );
});

// Test hook for verifying Service Worker cache & routes
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'HGMA_SW_TEST' && event.source) {
    caches.keys().then((keys) => {
      event.source.postMessage({
        type: 'HGMA_SW_TEST_RESULT',
        ok: true,
        cacheVersion: HGMA_CACHE_VERSION,
        caches: keys,
        timestamp: new Date().toISOString()
      });
    });
  }
});
