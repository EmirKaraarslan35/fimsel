importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE_NAME = 'fimsel-cache-v1';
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
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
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
