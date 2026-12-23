/**
 * service-worker.js
 * Garde le site dans le navigateur pour qu'il s'ouvre sans internet. Publié par build-offline.mjs, qui écrit au-dessus
 * de ce code SITE_VERSION (l'empreinte du site publié) et SITE_FILES (ses fichiers, avec l'empreinte de chacun).
 *
 *  - La page est toujours demandée au site d'abord : recharger montre donc la dernière version publiée. La page gardée
 *    ne sert que si le site ne répond pas.
 *  - Le code et les styles ont leur version dans leur adresse (main.js?v=…) : une nouvelle page ne peut pas recevoir
 *    l'ancien code gardé, ni l'inverse.
 *
 * Les cartes ne passent pas par ici : elles sont dans la base du navigateur (services/map-storage/).
 */
/* global SITE_VERSION, SITE_FILES */

const CACHE_PREFIX = 'cartographe-site-';
const CACHE_NAME = CACHE_PREFIX + SITE_VERSION;
const PAGE_FILE = './index.html';

/** Attente du site avant d'ouvrir la page gardée : plus court, une connexion lente montrerait l'ancienne version. */
const PAGE_TIMEOUT_MS = 4000;

const SCOPE = self.registration.scope;
const PAGE_ADDRESSES = [SCOPE, new URL(PAGE_FILE, SCOPE).href];

/** Garde tous les fichiers de cette version, ou aucun : un fichier d'une autre version n'a pas la bonne empreinte. */
async function storeSite() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(SITE_FILES.map(({ url, integrity }) => new Request(url, { integrity, cache: 'no-cache' })));
}

/** Oublie les versions précédentes. Les autres sites de la même adresse (github.io) ne sont pas touchés. */
async function forgetOldVersions() {
  const names = await caches.keys();
  const oldNames = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME);
  await Promise.all(oldNames.map((name) => caches.delete(name)));
}

/** Demande la page au site ; échoue s'il est injoignable, en panne ou trop lent. */
async function fetchFreshPage(request) {
  const response = await fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Réponse ${response.status} du site`);
  return response;
}

/** La dernière page publiée, ou à défaut la page gardée. */
async function answerPage(request) {
  try {
    return await fetchFreshPage(request);
  } catch {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(PAGE_FILE)) ?? fetch(request);
  }
}

/** Le fichier gardé, ou à défaut celui du site. */
async function answerFile(request) {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(request)) ?? fetch(request);
}

self.addEventListener('install', (event) => {
  // sans attendre la fermeture des onglets : la page ouverte a déjà tout son code
  self.skipWaiting();
  event.waitUntil(storeSite());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(forgetOldVersions().then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  const address = request.url.split(/[?#]/)[0];
  if (request.mode !== 'navigate') event.respondWith(answerFile(request));
  else if (PAGE_ADDRESSES.includes(address)) event.respondWith(answerPage(request));
});
