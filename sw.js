importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE_NAME = 'fimsel-cache-v6'; // v6 olarak güncelledik
const urlsToCache = [
  './',
  './index.html',
  './css/variables.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/animations.css',
  './css/wheel.css',
  './css/themes.css',
  './js/app.js',
  './js/auth.js',
  './js/tmdb.js',
  './js/movies.js',
  './js/cards.js',
  './js/wheel.js',
  './js/stats.js',
  './js/calendar.js',
  './assets/icon.jpg'
];

self.addEventListener('install', event => {
  // Yeni service worker kurulurken hemen aktif olmasını sağla
  self.skipWaiting();
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

// Eski önbellekleri (cache) silmek için activate eventi
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Eski önbellek siliniyor:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim()) // Tüm açık sekmelerin kontrolünü hemen al
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache'te varsa döndür, yoksa ağdan al
        return response || fetch(event.request);
      })
  );
});
