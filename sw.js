// Service worker de WARSET PR — cache offline primero
/* global self, caches, fetch, importScripts, Request, Response */
importScripts('./sw-manifest.js');

const CACHE = 'warset-' + self.WAR_VERSION;
const REMOTE_CACHE = 'warset-remote-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const list = self.WAR_PRECACHE || [];
      const chunk = 20;
      for (let i = 0; i < list.length; i += chunk) {
        const slice = list.slice(i, i + chunk);
        await Promise.all(
          slice.map(async (url) => {
            try {
              const res = await fetch(new Request(url, { cache: 'reload' }));
              if (res && res.ok) await cache.put(url, res);
            } catch (err) {
              // Un recurso que falla no debe romper toda la instalación
            }
          })
        );
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('warset-') && k !== CACHE && k !== REMOTE_CACHE)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      event.respondWith(
        (async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match('./index.html')) ||
            (await cache.match('./')) ||
            fetch(req).catch(() => new Response('Sin conexión', { status: 503 }))
          );
        })()
      );
      return;
    }
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) await cache.put(req, res.clone());
          return res;
        } catch (err) {
          return cached || Response.error();
        }
      })()
    );
    return;
  }

  // Imágenes remotas de la biblioteca (ejercicios fuera del set curado)
  if (url.hostname === 'cdn.jsdelivr.net') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(REMOTE_CACHE);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && (res.ok || res.type === 'opaque')) await cache.put(req, res.clone());
          return res;
        } catch (err) {
          return cached || Response.error();
        }
      })()
    );
  }
});
