const CACHE_NAME = 'hydra-prototype-v20';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/app.js',
  './src/combat.js',
  './public/vendor/three.min.js',
  './public/flight-textures.js',
  './public/city-sky.js',
  './src/city.js',
  './src/flight.js',
  './src/instruments.js',
  './public/mineral.js',
  './src/basalt.js',
  './src/optics.js',
  './src/tactics.js',
  './public/vendor/gltf.min.js',
  './public/models/vesper-local.js',
  './public/models/vesper.glb',
  './public/models/district-seven.glb',
  './src/styles.css',
  ...['head','chest','rightArm','leftArm','rightLeg','leftLeg','engine'].flatMap(slot =>
    ['', '-heavy'].map(suffix => './public/assembly/' + slot + suffix + '.webp')),
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      const oldKeys = keys.filter((key) => key !== CACHE_NAME);
      return Promise.all(oldKeys.map((key) => caches.delete(key)));
    }),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
