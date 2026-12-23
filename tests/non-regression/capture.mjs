/**
 * Génère et rend toutes les cartes de cas.js dans Chromium, pour un dossier compilé donné.
 * Usage : node capture.mjs <dossier contenant index.html et dist/> [dossier où écrire les images]
 * Écrit le résultat (empreintes) en JSON sur la sortie standard.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { CAS } from './cas.js';

const ICI = path.dirname(new URL(import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

/** Petit serveur de fichiers : /tests/... vient de ce dossier, le reste du dossier compilé. */
export function servir(racine) {
  const serveur = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const fichier = url.startsWith('/tests/non-regression/')
      ? path.join(ICI, url.slice('/tests/non-regression/'.length))
      : path.join(racine, url === '/' ? 'index.html' : url);
    fs.readFile(fichier, (err, data) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': TYPES[path.extname(fichier)] || 'application/octet-stream' }).end(data);
    });
  });
  return new Promise((ok) => serveur.listen(0, '127.0.0.1', () => ok(serveur)));
}

export async function capturer(racine, dossierImages) {
  const serveur = await servir(racine);
  const adresse = `http://127.0.0.1:${serveur.address().port}`;
  const navigateur = await chromium.launch();
  try {
    const page = await navigateur.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    // Polices web bloquées : le rendu ne dépend pas du réseau.
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.addInitScript(() => {
      try {
        localStorage.clear();
      } catch (_) {}
      // Heure figée : les dates enregistrées dans les cartes ne changent pas d'une exécution à l'autre.
      Date.now = () => 1_700_000_000_000;
    });
    await page.goto(adresse + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('canvas'));
    // Polices livrées avec le site : toutes chargées avant de dessiner, sinon les premières cartes auraient celle de secours.
    await page.evaluate(() => Promise.allSettled([...document.fonts].map((font) => font.load())));
    await page.evaluate(() => document.fonts.ready);

    const resultats = {};
    for (const cas of CAS) {
      const r = await page.evaluate(
        async ([cas, avecImage]) => (await import('/tests/non-regression/page.js')).genererEtRendre(cas, avecImage),
        [cas, !!dossierImages],
      );
      if (!r) continue;
      if (r.image) fs.writeFileSync(path.join(dossierImages, cas.nom + '.png'), Buffer.from(r.image.split(',')[1], 'base64'));
      delete r.image;
      resultats[cas.nom] = r;
    }
    if (erreurs.length) resultats.__erreurs = erreurs;
    return resultats;
  } finally {
    await navigateur.close();
    serveur.close();
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [racine, images] = process.argv.slice(2);
  if (images) fs.mkdirSync(images, { recursive: true });
  console.log(JSON.stringify(await capturer(path.resolve(racine), images && path.resolve(images)), null, 2));
}
