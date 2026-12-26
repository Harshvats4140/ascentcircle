const CACHE_NAME = 'ascent-circle-cache-v1.53';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/favicon.ico',
  '/css/tokens.css',
  '/css/index.css',
  '/css/admin.css',
  '/js/index.js',
  '/js/supabase-config.js',
  '/assets/images/ascentcirclelogo.png',
  '/assets/images/favicon-32x32.png',
  '/css/mobile.css',
  '/css/ui-polish.css',
  '/js/ui-polish.js'
];

// Install Event
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching app shell');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key.startsWith('ascent-circle-cache-') && key !== CACHE_NAME) {
          console.log('[Service Worker] Removing old cache', key);
          return caches.delete(key);
        }
      }));
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Stale-While-Revalidate
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') ||
      event.request.headers.has('Authorization') || event.request.cache === 'no-store') return;
  const page = event.request.mode === 'navigate';
  if (page && url.search) return;
  if (!page && !/\.(?:css|js|json|png|svg|jpe?g|webp|avif|woff2?)$/i.test(url.pathname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      const requestUrl = new URL(event.request.url);
      const isLocalSource = requestUrl.origin === self.location.origin;
      const isSourceAsset = /\.(?:html|css|js|json)$/.test(requestUrl.pathname);

      if (isLocalSource && (event.request.mode === 'navigate' || isSourceAsset)) {
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse.ok && networkResponse.status === 200 && networkResponse.type === 'basic' &&
              !/no-store|private/i.test(networkResponse.headers.get('Cache-Control') || '')) {
            cache.put(event.request, networkResponse.clone()).catch(() => {});
          }
          return networkResponse;
        }).catch(() => cache.match(event.request).then((response) =>
          response || new Response('', { status: 503, statusText: 'Offline' })
        ).catch(() => new Response('', { status: 503, statusText: 'Offline' })));
      }

      return cache.match(event.request).then((response) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          if (networkResponse.ok && networkResponse.status === 200 && networkResponse.type === 'basic' &&
              !/no-store|private/i.test(networkResponse.headers.get('Cache-Control') || '')) {
            cache.put(event.request, networkResponse.clone()).catch(() => {});
          }
          return networkResponse;
        }).catch((err) => {
          console.log('[Service Worker] Fetch failed (possibly offline or CORS):', err.message);
          return response || new Response('', { status: 503, statusText: 'Service Unavailable' });
        });
        return response || fetchPromise;
      });
    })
  );
});

// Push Notification Event
self.addEventListener('push', (event) => {
  let data = { title: 'The Ascent Circle', body: 'New update from Ascent Circle!' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/assets/images/ascentcirclelogo.png',
    badge: '/assets/images/ascentcirclelogo.png',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification Click Event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      let url = self.location.origin + '/';
      try {
        const target = new URL(event.notification.data?.url || '/', self.location.origin);
        if (target.origin === self.location.origin) url = target.href;
      } catch { /* Fall back to home for malformed links. */ }
      for (const client of clientList) {
        if (client.url === url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});
