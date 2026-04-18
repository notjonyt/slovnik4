const CACHE_NAME = 'slovnik-aj-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/app.js',
  '/manifest.json'
];

// Instalace Service Workeru
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache otevřena');
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

// Aktivace Service Workeru
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Mazání staré cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Zachycení fetch requestů
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  
  // Pro externí API (překlad) vždy zkusit síť
  if (url.hostname !== location.hostname) {
    event.respondWith(
      fetch(event.request)
        .catch(() => {
          // Pokud síť nefunguje, vrátit prázdnou odpověď
          return new Response(JSON.stringify({ error: 'offline' }), {
            headers: { 'Content-Type': 'application/json' }
          });
        })
    );
    return;
  }
  
  // Pro lokální soubory: cache first, pak network
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(event.request).then(response => {
          // Cachovat nové požadavky
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          
          const responseToCache = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });
          
          return response;
        });
      })
  );
});
