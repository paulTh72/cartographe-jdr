/**
 * Test de la sauvegarde : lance l'application dans Chromium et vérifie qu'aucune carte ne se perd.
 *
 * Usage : npm run test:sauvegarde            (tous les scénarios)
 *         npm run test:sauvegarde -- <texte>  (seulement ceux dont le nom contient ce texte)
 *
 * Chaque scénario part d'un navigateur neuf : reprise de l'ancienne sauvegarde, fermeture rapide, deux onglets,
 * navigateur plein, base illisible, export et import de toutes les cartes, ville d'exemple, fichier des joueurs.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { servir } from '../non-regression/capture.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const LEGACY_KEY = 'cartographe.maps.v1';

/** Un peu plus que l'attente de l'application avant d'enregistrer (ms). */
const AFTER_SAVE_MS = 1300;

execFileSync('node', [path.join(ROOT, 'node_modules/typescript/bin/tsc'), '-p', ROOT], { stdio: 'inherit' });
const server = await servir(ROOT);
const address = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

/** Une carte minimale, au format enregistré. */
const plainMap = (id, name, updated, extra = {}) => ({
  id,
  name,
  updated,
  created: 1,
  kind: 'world',
  w: 24,
  h: 16,
  cs: 8,
  cells: 'p'.repeat(24 * 16),
  objs: [],
  paths: [],
  ...extra,
});

/** Navigateur neuf, avec au besoin une ancienne sauvegarde. */
async function newContext(legacyMaps) {
  const context = await browser.newContext({ acceptDownloads: true });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  if (legacyMaps) {
    const page = await context.newPage();
    await page.goto(address + '/src/styles.css');
    await page.evaluate(([key, text]) => localStorage.setItem(key, text), [LEGACY_KEY, JSON.stringify(legacyMaps)]);
    await page.close();
  }
  return context;
}

async function openApp(context) {
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto(address + '/index.html');
  await appReady(page);
  return page;
}

const appReady = (page) => page.waitForFunction(() => (document.querySelector('#mapName')?.textContent ?? '…') !== '…');

/** Renomme une carte (ou la carte ouverte), comme le ferait un outil. */
const edit = (page, name, id) =>
  page.evaluate(
    async ([name, id]) => {
      const { appState } = await import('/dist/app/core/state.js');
      const { openMap } = await import('/dist/app/services/maps.service.js');
      const { markMapModified } = await import('/dist/app/services/storage.service.js');
      if (id) openMap(appState.savedMaps.find((map) => map.id === id));
      appState.currentMap.name = name;
      markMapModified();
    },
    [name, id],
  );

const shownNames = (page) =>
  page.evaluate(async () => {
    const { appState } = await import('/dist/app/core/state.js');
    return appState.savedMaps.map((map) => map.name).sort();
  });

const storedMaps = (page) =>
  page.evaluate(async () => {
    const { readDatabase } = await import('/dist/app/services/map-storage/map-database.js');
    return (await readDatabase()).storedMaps.map((storedMap) => JSON.parse(storedMap.json));
  });

const storedNames = async (page) => (await storedMaps(page)).map((map) => map.name).sort();
const savePause = (page) => page.waitForTimeout(AFTER_SAVE_MS);

/** Fait échouer (ou remarcher) toutes les écritures dans la base. */
const breakWrites = (page, broken) =>
  page.evaluate((broken) => {
    window.workingPut ??= IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = broken
      ? () => {
          throw new DOMException('plein', 'QuotaExceededError');
        }
      : window.workingPut;
  }, broken);

const twoMaps = () => [plainMap('a', 'Alba', 100), plainMap('b', 'Brume', 200)];

/** Colonne où commence le brouillard de `foggyMap`, en cases : tout est dégagé avant. */
const FOG_COLUMN = 12;
/** Colonne où plus rien ne se devine à travers le bord du brouillard. */
const HIDDEN_COLUMN = 15;

/** Une carte dégagée à gauche, et à droite, sous le brouillard, ce qu'on lui donne. */
function foggyMap({ letter, roadEnd, secretName }) {
  // la grille du brouillard a deux points par case ; ses suites commencent par les points cachés, d'où le « 0 »
  const halfRow = (FOG_COLUMN * 2).toString(36);
  const lifted = ['0', ...Array(16 * 2 * 2).fill(halfRow)].join(' ');
  return plainMap('m', 'Royaume', 100, {
    cells: ('p'.repeat(HIDDEN_COLUMN) + letter.repeat(24 - HIDDEN_COLUMN)).repeat(16),
    realm: ('A'.repeat(HIDDEN_COLUMN) + 'B'.repeat(24 - HIDDEN_COLUMN)).repeat(16),
    realms: [
      { c: 'A', name: "Royaume d'Albe", col: '#aa3333', cul: 'generique' },
      { c: 'B', name: secretName, col: '#3333aa', cul: 'generique' },
    ],
    objs: [
      { id: 'v', t: 'village', x: 30, y: 60, label: 'Clairval', note: secretName, playerNote: 'Un village calme', link: 'plan' },
      { id: 'c', t: 'chateau', x: 160, y: 60, label: secretName, playerNote: secretName },
      { id: 'n', t: 'text', x: 96, y: 100, text: secretName, size: 12 },
    ],
    paths: [{ id: 'r', t: 'route', pts: [[10, 60], [60, 60], [90, 62], [140, 60], roadEnd], auto: true }],
    party: { token: 'cavalier', trail: 'pas', transport: 'pied', liftsFog: true, course: [[20, 90, 1], [...roadEnd, 1], [30, 60, 1], [60, 60, 1]] },
    notes: [{ t: 'note', x: 20, y: 20, text: secretName, col: '#aa3333' }],
    lay: { cart: false, title: secretName, legendHidden: ['place:chateau'] },
    versions: [{ id: 'w', name: secretName, at: 1, data: secretName }],
    fog: { look: 'brume', lifted },
  });
}

/** Télécharge le fichier des joueurs de la carte ouverte ; renvoie son chemin et son texte. */
async function downloadPlayersFile(page) {
  await page.click('#moreBtn');
  const download = page.waitForEvent('download');
  await page.click('#exPlayers');
  const filePath = await (await download).path();
  return { filePath, text: fs.readFileSync(filePath, 'utf8') };
}

const SCENARIOS = {
  'fichier des joueurs : rien de caché, et la carte s’ouvre en présentation': async () => {
    const contexts = await Promise.all([
      newContext([foggyMap({ letter: 'm', roadEnd: [180, 10], secretName: 'Repaire Secret' })]),
      newContext([foggyMap({ letter: 'o', roadEnd: [180, 120], secretName: 'Tombeau Maudit' })]),
    ]);
    const pages = await Promise.all(contexts.map(openApp));
    const files = await Promise.all(pages.map(downloadPlayersFile));
    // deux cartes qui ne diffèrent que sous le brouillard et dans les notes donnent le même fichier
    const withoutIdentity = ({ text }) =>
      JSON.parse(text, (key, value) => (['id', 'created', 'updated'].includes(key) ? undefined : value));
    assert.deepEqual(withoutIdentity(files[0]), withoutIdentity(files[1]));
    assert.doesNotMatch(files[0].text, /secret|chateau/i);
    const playersMap = JSON.parse(files[0].text);
    assert.deepEqual(playersMap.objs.map(({ label }) => label), ['Clairval']);
    assert.equal(playersMap.objs[0].playerNote, 'Un village calme');
    assert.ok(Math.max(...playersMap.paths[0].pts.map(([x]) => x)) < HIDDEN_COLUMN * 8);

    // le groupe est passé sous le brouillard : seul le chemin d'après part avec lui
    assert.deepEqual(playersMap.party.course, [[30, 60, 1], [60, 60, 1]]);

    const [, page] = pages;
    await page.setInputFiles('#impFile', files[0].filePath);
    await page.waitForFunction(() => document.body.classList.contains('present'));
    assert.equal(await page.isVisible('#presentationFog'), false);
    await contexts[0].close();
    return contexts[1];
  },

  "ville d'exemple : créée seulement à l'ouverture, puis gardée": async () => {
    const context = await newContext();
    const page = await openApp(context);
    assert.equal((await shownNames(page)).length, 1, 'seul le monde est créé au démarrage');
    await edit(page, 'Mon monde');
    await savePause(page);
    await page.reload();
    await appReady(page);
    await page.click('#mapBtn');
    await page.click('[data-sample-city] [data-act="open"]');
    await page.waitForFunction(() => !document.getElementById('loadingScreen'));
    assert.equal(await page.textContent('#mapKind'), 'Ville');
    await savePause(page);
    const names = await storedNames(page);
    assert.equal(names.length, 2);
    assert.ok(names.some((name) => name.startsWith('Exemple : ')) && names.includes('Mon monde'));
    await page.reload();
    await appReady(page);
    assert.deepEqual(await shownNames(page), names);
    await page.click('#mapBtn');
    assert.equal(await page.locator('[data-sample-city]').count(), 0, 'la ville ne se propose plus');
    return context;
  },

  "ville d'exemple enlevée de la liste : elle ne revient pas": async () => {
    const context = await newContext();
    const page = await openApp(context);
    await page.click('#mapBtn');
    await page.click('[data-sample-city] [data-act="del"]');
    assert.equal(await page.locator('[data-sample-city]').count(), 0);
    await edit(page, 'Mon monde');
    await savePause(page);
    await page.reload();
    await appReady(page);
    await page.click('#mapBtn');
    assert.equal(await page.locator('[data-sample-city]').count(), 0);
    assert.deepEqual(await shownNames(page), ['Mon monde']);
    return context;
  },

  'reprise des anciennes cartes, sans rien perdre ni doubler': async () => {
    const legacyMaps = [...twoMaps(), { id: 'x', kind: 'inconnu', name: 'Illisible' }];
    const context = await newContext(legacyMaps);
    const page = await openApp(context);
    await savePause(page);
    for (const map of await storedMaps(page)) {
      const legacyMap = legacyMaps.find(({ id }) => id === map.id);
      for (const field of Object.keys(legacyMap)) assert.deepEqual(map[field], legacyMap[field], field);
    }
    const legacyText = await page.evaluate((key) => localStorage.getItem(key), LEGACY_KEY);
    assert.equal(legacyText, JSON.stringify(legacyMaps));
    await page.reload();
    await appReady(page);
    assert.deepEqual(await shownNames(page), ['Alba', 'Brume']);
    await page.click('#mapBtn');
    await page.click('.mi[data-id="b"] [data-act="del"]');
    await page.click('.mi[data-id="b"] [data-act="del"]');
    await page.waitForTimeout(300);
    await page.reload();
    await appReady(page);
    assert.deepEqual(await shownNames(page), ['Alba'], 'une carte supprimée ne revient pas');
    return context;
  },

  "un onglet resté sur l'ancienne version de l'application n'est pas oublié": async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await edit(page, 'Brume 2', 'b');
    await savePause(page);
    const laterMaps = [plainMap('a', 'Alba vieille', 150), plainMap('b', 'Brume vieille', 250)];
    await page.evaluate(([key, text]) => localStorage.setItem(key, text), [LEGACY_KEY, JSON.stringify(laterMaps)]);
    for (let start = 0; start < 2; start++) {
      await page.reload();
      await appReady(page);
      await page.waitForTimeout(300);
      assert.deepEqual(await storedNames(page), ['Alba vieille', 'Brume 2', 'Brume vieille (ancien onglet)']);
    }
    return context;
  },

  'enregistrement après une modification, et une seule carte écrite': async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await savePause(page);
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      window.writtenIds = [];
      IDBObjectStore.prototype.put = function (record, key) {
        window.writtenIds.push(record.id);
        return key === undefined ? put.call(this, record) : put.call(this, record, key);
      };
    });
    await edit(page, 'Alba 2', 'a');
    await savePause(page);
    assert.deepEqual(await page.evaluate(() => window.writtenIds), ['a']);
    assert.deepEqual(await storedNames(page), ['Alba 2', 'Brume']);
    return context;
  },

  'fermeture juste après une modification': async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await savePause(page);
    // la base ne répond plus : seul le journal peut sauver la modification
    await breakWrites(page, true);
    await edit(page, 'Alba 2', 'a');
    await page.close({ runBeforeUnload: true });
    const nextPage = await openApp(context);
    assert.deepEqual(await shownNames(nextPage), ['Alba 2', 'Brume']);
    await nextPage.waitForTimeout(300);
    assert.deepEqual(await storedNames(nextPage), ['Alba 2', 'Brume']);
    const journals = await nextPage.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.includes('.unsaved.')),
    );
    assert.deepEqual(journals, []);
    return context;
  },

  'deux onglets sur deux cartes, puis sur la même': async () => {
    const context = await newContext(twoMaps());
    const first = await openApp(context);
    await savePause(first);
    const second = await openApp(context);
    await edit(first, 'Alba 2', 'a');
    await edit(second, 'Brume 2', 'b');
    await savePause(first);
    assert.deepEqual(await storedNames(first), ['Alba 2', 'Brume 2']);
    assert.deepEqual(await shownNames(first), ['Alba 2', 'Brume 2']);
    assert.deepEqual(await shownNames(second), ['Alba 2', 'Brume 2']);
    await edit(first, 'Alba gauche', 'a');
    await edit(second, 'Alba droite', 'a');
    await savePause(first);
    const names = await storedNames(first);
    assert.equal(names.length, 3);
    assert.ok(
      names.some((name) => name.startsWith('Alba gauche')) && names.some((name) => name.startsWith('Alba droite')),
    );
    assert.ok(names.some((name) => name.endsWith('(autre onglet)')));
    assert.deepEqual(await shownNames(first), names);
    assert.deepEqual(await shownNames(second), names);
    return context;
  },

  'navigateur plein : alerte, puis nouvel essai': async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await savePause(page);
    assert.equal(await page.isVisible('#saveAlert'), false);
    await breakWrites(page, true);
    await edit(page, 'Alba 2', 'a');
    await savePause(page);
    assert.match(await page.textContent('#saveAlertText'), /Plus de place/);
    assert.equal(await page.isVisible('#saveAlert'), true);
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE });
    await breakWrites(page, false);
    await page.click('#saveAlertRetry');
    await page.waitForSelector('#saveAlert', { state: 'hidden' });
    assert.deepEqual(await storedNames(page), ['Alba 2', 'Brume']);
    return context;
  },

  'plus de place du tout : le navigateur demande avant de quitter': async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await savePause(page);
    await page.mouse.click(400, 300);
    await breakWrites(page, true);
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('plein', 'QuotaExceededError');
      };
    });
    await edit(page, 'Alba 2');
    const dialogShown = page.waitForEvent('dialog', { timeout: 3000 });
    page.close({ runBeforeUnload: true });
    const dialog = await dialogShown;
    assert.equal(dialog.type(), 'beforeunload');
    await dialog.dismiss();
    return context;
  },

  "base illisible : alerte, et rien n'est écrasé": async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await edit(page, 'Brume 2', 'b');
    await savePause(page);
    const brokenPage = await context.newPage();
    await brokenPage.addInitScript(() => {
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (...parameters) {
        if (!window.databaseWorks) throw new DOMException('refusé', 'InvalidStateError');
        return open.apply(this, parameters);
      };
    });
    await brokenPage.goto(address + '/index.html');
    await appReady(brokenPage);
    assert.equal(await brokenPage.isVisible('#saveAlert'), true);
    assert.deepEqual(await shownNames(brokenPage), ['Alba', 'Brume']);
    await brokenPage.evaluate(() => (window.databaseWorks = true));
    await edit(brokenPage, 'Brume autre', 'b');
    await savePause(brokenPage);
    assert.deepEqual(await storedNames(page), ['Alba', 'Brume 2', 'Brume autre (autre onglet)']);
    return context;
  },

  'plus de 5 Mo de cartes': async () => {
    const context = await newContext(twoMaps());
    const page = await openApp(context);
    await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js');
      const { fromPlain } = await import('/dist/app/models/map-reading.js');
      const { toPlain } = await import('/dist/app/models/map-writing.js');
      const { saveLocal } = await import('/dist/app/services/storage.service.js');
      const versions = [{ id: 'v', name: 'v', at: 1, data: 'x'.repeat(2_000_000) }];
      for (let i = 0; i < 6; i++)
        appState.savedMaps.push(
          fromPlain({ ...toPlain(appState.savedMaps[0]), id: 'big' + i, name: 'Grande ' + i, versions }),
        );
      if (!(await saveLocal())) throw new Error('refusé');
    });
    await page.reload();
    await appReady(page);
    assert.equal((await shownNames(page)).length, 8);
    return context;
  },

  'export de toutes les cartes, puis import avec leurs liens': async () => {
    const town = { id: 'o', t: 'village', x: 50, y: 50, s: 1, r: 0, link: 'v' };
    const world = plainMap('m', 'Monde', 300, {
      objs: [town],
      zones: [{ id: 'z', link: 'r', rect: [0, 0, 40, 40], name: 'Coin' }],
    });
    const city = plainMap('v', 'Ville', 200, { kind: 'city', cells: 'g'.repeat(24 * 16), parent: 'm' });
    const context = await newContext([world, city, plainMap('r', 'Région', 100, { parent: 'm' })]);
    const page = await openApp(context);
    await page.click('#moreBtn');
    const downloading = page.waitForEvent('download');
    await page.click('#exAllMaps');
    const download = await downloading;
    assert.match(download.suggestedFilename(), /^cartographe-toutes-les-cartes-\d{4}-\d\d-\d\d\.json$/);
    const file = await download.path();
    const emptyContext = await newContext([plainMap('m', 'Déjà là', 50)]);
    const otherPage = await openApp(emptyContext);
    await otherPage.setInputFiles('#impFile', {
      name: 'tout.json',
      mimeType: 'application/json',
      buffer: fs.readFileSync(file),
    });
    await savePause(otherPage);
    const maps = await storedMaps(otherPage);
    const byName = (name) => maps.find((map) => map.name === name);
    assert.equal(maps.length, 4);
    assert.equal(byName('Déjà là').id, 'm');
    assert.equal(byName('Monde').objs[0].link, byName('Ville').id);
    assert.equal(byName('Monde').zones[0].link, byName('Région').id);
    assert.equal(byName('Ville').parent, byName('Monde').id);
    assert.equal(byName('Monde').updated, 300);
    await emptyContext.close();
    return context;
  },
};

/** Scénarios lancés en même temps : chacun a son navigateur neuf, ils ne se gênent pas. */
const PARALLEL_SCENARIOS = 3;

const wantedText = process.argv[2] ?? '';
const waitingScenarios = Object.entries(SCENARIOS).filter(([name]) => name.includes(wantedText));

/** Lance les scénarios qui attendent, l'un après l'autre. */
async function runWaitingScenarios() {
  while (waitingScenarios.length) {
    const [name, runScenario] = waitingScenarios.shift();
    try {
      const context = await runScenario();
      await context.close();
      console.log('  réussi  ' + name);
    } catch (error) {
      process.exitCode = 1;
      console.log('  ÉCHEC   ' + name + '\n' + error.stack.split('\n').slice(0, 14).join('\n'));
    }
  }
}

try {
  await Promise.all(Array.from({ length: PARALLEL_SCENARIOS }, runWaitingScenarios));
} finally {
  await browser.close();
  server.close();
}
