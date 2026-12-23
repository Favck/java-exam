const prefix = 'javaprep:' + self.registration.scope + ':';
const version = prefix + '3';
const files = [
  './collections.png', './stream.png', './io.png',
  './', './index.html', './style.css', './app.js', './data.js', './manifest.webmanifest',
  './fonts/onest-cyrillic-wght-normal.woff2', './fonts/onest-latin-wght-normal.woff2',
  ...[180,192,512].map(size=>'./icon-'+size+'.png'),
  ...['arrays','basics','bolt','db','desk','fx','mug','pencil','threads','web'].map(name=>'./'+name+'.svg')
];
const urls = new Set(files.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for(const key of await caches.keys()){
      if(key.startsWith(prefix) && key!==version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.hash='';
  url.search='';
  if (event.request.method!=='GET'||!urls.has(url.href)) return;
  event.respondWith(caches.open(version).then(async cache => (await cache.match(url.href)) || fetch(event.request)));
});
