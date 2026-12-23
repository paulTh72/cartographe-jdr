/**
 * Test hors connexion : prépare le site publié, l'ouvre dans Chromium et vérifie qu'il marche sans internet,
 * sans jamais cacher une nouvelle version, et qu'il peut s'installer comme une application.
 *
 * Usage : npm run test:hors-connexion
 *
 * Le petit serveur imite GitHub Pages : le navigateur a le droit de garder chaque fichier 10 minutes. On peut le
 * couper ou le rendre muet, comme une mauvaise connexion.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SITE_FOLDER = path.join(ROOT, '_site');
/** Sous-dossier du site en ligne, comme sur GitHub Pages. */
const SITE_PATH = '/cartographe-jdr/';
const CONTENT_TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const runNode = (...parameters) =>
  execFileSync('node', parameters, { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
const buildSite = () => runNode('scripts/build-site.mjs');

/** Compile le projet et prépare le site. */
function publishFirstVersion() {
  runNode('node_modules/typescript/bin/tsc', '-p', '.');
  buildSite();
}

/** Publie une version dont le code se reconnaît à `releaseName`. */
function publishNewVersion(releaseName) {
  appendFileSync(path.join(ROOT, 'dist/main.js'), `\ndocument.documentElement.dataset.release = '${releaseName}';\n`);
  buildSite();
}

/** `network` : 'normal', 'muet' (le site ne répond jamais) ou 'panne' (il répond une erreur). */
const connection = { network: 'normal' };

function answer(request, response) {
  if (connection.network === 'muet') return;
  if (connection.network === 'panne') return response.writeHead(503).end();
  const file = request.url.split('?')[0].slice(SITE_PATH.length) || 'index.html';
  try {
    const content = readFileSync(path.join(SITE_FOLDER, file));
    const contentType = CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream';
    response.writeHead(200, { 'content-type': contentType, 'cache-control': 'max-age=600' }).end(content);
  } catch {
    response.writeHead(404).end();
  }
}

/** Attend la carte. L'écran de chargement doit avoir disparu : il reste affiché si le site n'a pas pu se charger. */
const appReady = (page) =>
  page.waitForFunction(() => {
    const mapName = document.querySelector('#mapName')?.textContent ?? '…';
    return mapName !== '…' && !document.getElementById('loadingScreen');
  });
const shownRelease = (page) => page.evaluate(() => document.documentElement.dataset.release ?? 'première');
const reload = async (page) => {
  await page.reload();
  await appReady(page);
};

/** Attend que la version en ligne soit entièrement gardée, et elle seule. */
const siteStored = (page) =>
  page.waitForFunction(async () => {
    const { active, installing, waiting } = (await navigator.serviceWorker.getRegistration()) ?? {};
    const names = await caches.keys();
    const published = (await (await fetch('service-worker.js', { cache: 'no-store' })).text()).match(/"(\w+)"/)[1];
    return active?.state === 'activated' && !installing && !waiting && names.join() === `cartographe-site-${published}`;
  });

/** Vrai si les polices de l'interface et d'un nom de carte se chargent. */
const fontsAvailable = (page) =>
  page.evaluate(async () => {
    const fonts = ['16px "Alegreya Sans"', '600 16px Cinzel', 'italic 16px "IM Fell English"'];
    const loaded = await Promise.all(fonts.map((font) => document.fonts.load(font)));
    const mapFont = await fetch('src/assets/fonts/PirataOne-400.woff2');
    return mapFont.ok && loaded.every((faces) => faces.length > 0);
  });

/** Demande à Chromium ce qui empêcherait d'installer le site. */
async function checkInstallable(context, page) {
  await siteStored(page);
  const browserSession = await context.newCDPSession(page);
  const { installabilityErrors } = await browserSession.send('Page.getInstallabilityErrors');
  // le navigateur du test est en navigation privée, où rien ne s'installe : seule cette raison est normale
  const problems = installabilityErrors.map(({ errorId }) => errorId).filter((errorId) => errorId !== 'in-incognito');
  assert.deepEqual(problems, []);
  console.log('✓ le site peut s’installer comme une application');
}

async function checkOffline(context, page) {
  await siteStored(page);
  await context.setOffline(true);
  await reload(page);
  assert.ok(await fontsAvailable(page), 'une police manque sans internet');
  const newPage = await context.newPage();
  await newPage.goto(page.url() + 'index.html');
  await appReady(newPage);
  await newPage.close();
  await context.setOffline(false);
  console.log('✓ le site s’ouvre sans internet, avec ses polices');
}

async function checkNewVersion(page) {
  publishNewVersion('deuxième');
  await reload(page);
  assert.equal(await shownRelease(page), 'deuxième');
  console.log('✓ recharger une seule fois montre la nouvelle version');
}

async function checkBadConnection(page) {
  await siteStored(page);
  publishNewVersion('troisième');
  for (const network of ['muet', 'panne']) {
    connection.network = network;
    await reload(page);
    assert.equal(await shownRelease(page), 'deuxième', `site ${network}`);
  }
  connection.network = 'normal';
  await reload(page);
  assert.equal(await shownRelease(page), 'troisième');
  console.log('✓ site muet ou en panne : la version gardée s’ouvre, puis la nouvelle au retour du réseau');
}

publishFirstVersion();
const server = http.createServer(answer);
await new Promise((listening) => server.listen(0, '127.0.0.1', listening));
const profileFolder = mkdtempSync(path.join(os.tmpdir(), 'cartographe-'));
const context = await chromium.launchPersistentContext(profileFolder);
try {
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}${SITE_PATH}`);
  await appReady(page);
  await checkInstallable(context, page);
  await checkOffline(context, page);
  await checkNewVersion(page);
  await checkBadConnection(page);
} finally {
  await context.close();
  server.closeAllConnections();
  server.close();
  rmSync(profileFolder, { recursive: true, force: true });
  // dist/ et _site/ contiennent les fausses versions : on remet les vraies
  publishFirstVersion();
}
