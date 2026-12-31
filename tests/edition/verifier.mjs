/**
 * Test de l'édition : lance l'application dans Chromium et vérifie que des actions courantes font ce qu'elles disent.
 *
 * Usage : npm run test:edition            (tous les scénarios)
 *         npm run test:edition -- <texte>  (seulement ceux dont le nom contient ce texte)
 *
 * Chaque scénario part d'une page neuve : annuler et rétablir, carte de région, attentes annoncées, notes, import
 * d'une carte avec ses versions, styles des monstres, sélection d'une ville au doigt, rappel du mode Main, brouillard masqué
 * pour modifier la carte, taille des éléments sur téléphone, étape Décoration,
 * bouton Retour, panneau du téléphone, tablette debout et couchée, mode Jouer.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { chromium } from 'playwright';
import { servir } from '../non-regression/capture.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const COLUMNS = 64;
const ROWS = 48;

execFileSync('node', [path.join(ROOT, 'node_modules/typescript/bin/tsc'), '-p', ROOT], { stdio: 'inherit' });
const server = await servir(ROOT);
const address = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();

/** Une carte du monde tout en plaine, au format enregistré. */
const plainWorld = (extra = {}) => ({
  id: 'm',
  name: 'Monde',
  kind: 'world',
  w: COLUMNS,
  h: ROWS,
  cs: 8,
  cells: 'p'.repeat(COLUMNS * ROWS),
  objs: [],
  paths: [],
  ...extra,
});

/** Attend que l'écran de chargement et la pastille soient partis : le travail demandé est alors fait. */
const waitUntilLoaded = (page) => page.waitForFunction(() => !document.querySelector('#loadingScreen, .loading-badge'));

/** Ouvre l'application dans un navigateur neuf (`screen` : son écran), et y importe `mapFile` comme « Charger un fichier ». */
async function openWith(mapFile, screen = {}) {
  const page = await browser.newPage(screen);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  await page.goto(address + '/index.html');
  // tant que l'écran de démarrage est là, on ne peut pas charger de fichier
  await waitUntilLoaded(page);
  await page.setInputFiles('#impFile', {
    name: 'carte.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(mapFile)),
  });
  await page.waitForFunction((name) => document.querySelector('#mapName').textContent === name, mapFile.name);
  await waitUntilLoaded(page);
  return page;
}

/** Ce que vaut un champ de la carte ouverte. */
const openMapField = (page, field) =>
  page.evaluate(async (field) => (await import('/dist/app/core/state.js')).appState.currentMap[field], field);

const noteTexts = async (page) => (await openMapField(page, 'notes')).map((note) => note.text);

const SCENARIOS = {
  'le bouton Retour ferme ce qui est ouvert, sans quitter la page': async () => {
    const page = await openWith(plainWorld(), { viewport: { width: 412, height: 839 }, hasTouch: true }),
      isHidden = (selector) => page.evaluate((selector) => document.querySelector(selector).hidden, selector),
      pressBack = async () => {
        await page.evaluate(() => history.back());
        await page.waitForTimeout(150);
      };
    await page.click('#mapBtn');
    await page.click('#newMapBtn');
    await page.waitForTimeout(150);
    await pressBack();
    assert.equal(await isHidden('#dNewMap'), true, 'Retour ferme « Nouvelle carte »');
    assert.equal(await isHidden('#dMaps'), false, '« Mes cartes » est encore dessous');
    await pressBack();
    assert.equal(await isHidden('#dMaps'), true, 'Retour ferme la fenêtre');
    // fermée par sa croix, une fenêtre ne laisse rien derrière elle dans l'historique
    await page.click('#actionsBtn');
    await page.waitForTimeout(150);
    await pressBack();
    assert.equal(await isHidden('#actionsMenu'), true, 'Retour ferme le menu ⋮');
    await page.click('#actionsBtn');
    await page.click('#styleBtn');
    assert.equal(await isHidden('#actionsMenu'), true, 'une entrée touchée ferme le menu ⋮');
    await page.click('#dAppearance [data-close]');
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => history.state?.openLayerCount ?? 0), 0);
    // la fiche d'un lieu est par-dessus la présentation : un Retour chacune
    await page.click('#playBtn');
    await page.click('#presBtn');
    await page.evaluate(() => (document.querySelector('#fiche').hidden = false));
    await page.waitForTimeout(150);
    await pressBack();
    assert.equal(await isHidden('#fiche'), true, 'Retour ferme la fiche');
    assert.equal(await isHidden('#exitPres'), false, 'la présentation reste ouverte');
    await pressBack();
    assert.equal(await isHidden('#exitPres'), true, 'Retour quitte la présentation');
    assert.equal(await page.textContent('#mapName'), 'Monde', 'la carte est toujours là');
    return page;
  },
  'sur téléphone, le panneau ne montre que l’essentiel, se tire vers le haut, et se réduit en touchant la carte':
    async () => {
      const village = { id: 'v', t: 'village', x: 256, y: 192, label: 'Aubeterre' },
        page = await openWith(plainWorld({ objs: [village] }), {
          viewport: { width: 412, height: 839 },
          hasTouch: true,
        }),
        isShown = (action) => page.locator(`#panel [data-act=${action}]`).first().isVisible();
      await page.click('#steps [data-step="terrain"]');
      await waitUntilLoaded(page);
      assert.deepEqual([await isShown('entry'), await isShown('tool-settings')], [true, false]);
      const handle = await page.locator('#pCol').boundingBox();
      await page.mouse.move(handle.x + 60, handle.y + 15);
      await page.mouse.down();
      await page.mouse.move(handle.x + 60, handle.y - 60, { steps: 4 });
      await page.mouse.up();
      assert.equal(await isShown('tool-settings'), true, 'tirée vers le haut, elle montre tout');
      await page.click('#steps [data-step="details"]');
      await waitUntilLoaded(page);
      assert.equal(await isShown('tool-settings'), false, 'un autre outil la réduit');

      await page.evaluate(async () => {
        const { selectPlacedItem } = await import('/dist/app/components/toolbar/toolbar.component.js'),
          { appState } = await import('/dist/app/core/state.js');
        selectPlacedItem(appState.currentMap.objs[0]);
      });
      assert.deepEqual([await isShown('sel-rename'), await isShown('o-label')], [true, false]);
      await page.click('#panel [data-act=sel-rename]');
      await page.keyboard.type('Montfort');
      assert.equal((await openMapField(page, 'objs'))[0].label, 'Montfort');
      await page.mouse.click(30, 130);
      assert.equal(await isShown('o-label'), false, 'toucher la carte la réduit');
      return page;
    },
  'sur tablette, la carte a toute la largeur debout, et couchée quand on cache les options': async () => {
    const page = await openWith(plainWorld({ objs: [{ id: 'v', t: 'village', x: 256, y: 192, label: 'Aubeterre' }] }), {
        viewport: { width: 820, height: 1180 },
        hasTouch: true,
        isMobile: true,
      }),
      isShown = (selector) => page.locator(selector).isVisible(),
      mapWidth = async () => (await page.locator('#stage').boundingBox()).width,
      selectVillage = () =>
        page.evaluate(async () => {
          const { appState } = await import('/dist/app/core/state.js'),
            { renderOptionsPanel } = await import('/dist/app/components/panel/panel.component.js');
          appState.selectedItem = { kind: 'obj', item: appState.currentMap.objs[0] };
          renderOptionsPanel();
        });
    assert.equal(await mapWidth(), 820, 'debout, les options sont en bas');
    assert.deepEqual([await isShown('#actionsBtn'), await isShown('#panelToggle')], [true, false]);

    await page.setViewportSize({ width: 1180, height: 820 });
    assert.equal(await isShown('#panel'), true, 'couchée, les options sont à droite');
    assert.equal(await isShown('#steps [data-step=decoration] span'), true, 'les étapes montrent leur nom');
    await page.locator('#panelToggle').tap();
    assert.deepEqual([await isShown('#panel'), await mapWidth()], [false, 1100]);
    await page.evaluate(async () => {
      const { selectPlacedItem } = await import('/dist/app/components/toolbar/toolbar.component.js'),
        { appState } = await import('/dist/app/core/state.js');
      selectPlacedItem(appState.currentMap.objs[0]);
    });
    await page.locator('#sbVar').tap();
    assert.equal(await isShown('#panel'), true, 'Aspect remontre les options, où s’ouvre la galerie');

    await page.locator('#panelToggle').tap();
    await page.locator('#playBtn').tap();
    assert.equal(await isShown('#panel'), false, 'Jouer laisse les options cachées');
    await selectVillage();
    assert.equal(await isShown('#panel'), true, 'en mode Jouer, le lieu touché montre ses notes');
    return page;
  },
  'en mode Jouer, toucher ou tirer un lieu ne le bouge pas, et la gomme ne prend que les notes': async () => {
    const note = { id: 'n', t: 'note', x: 256, y: 192, text: 'Embuscade', col: '#c0392b' },
      page = await openWith(
        plainWorld({ objs: [{ id: 'v', t: 'village', x: 256, y: 192, label: 'Aubeterre' }], notes: [note] }),
      ),
      toolNames = () => page.locator('#tools .tb:visible .tbl').allTextContents(),
      placeOnScreen = await page.evaluate(async () => {
        const { appState } = await import('/dist/app/core/state.js'),
          { left, top } = appState.canvas.getBoundingClientRect(),
          { x, y, s } = appState.viewport;
        return [left + x + 256 * s, top + y + 192 * s];
      });
    await page.click('#steps [data-step="details"]');
    assert.ok(!(await toolNames()).includes('Brouillard'));
    await page.click('#playBtn');
    assert.deepEqual(await toolNames(), ['Choisir', 'Brouillard', 'Groupe', 'Règle', 'Notes MJ', 'Présenter']);

    await page.mouse.click(...placeOnScreen);
    assert.ok(await page.locator('#panel [data-act=o-note]').isVisible(), 'le lieu touché montre ses notes');
    await page.keyboard.press('Delete');
    await page.mouse.move(...placeOnScreen);
    await page.mouse.down();
    await page.mouse.move(placeOnScreen[0] + 80, placeOnScreen[1], { steps: 4 });
    await page.mouse.up();
    const [place] = await openMapField(page, 'objs');
    assert.deepEqual([place.x, place.y], [256, 192]);

    await page.click('#tools [data-tool=annot]');
    await page.click('#panel [data-act=note-eraser]');
    await page.mouse.click(placeOnScreen[0] + 80, placeOnScreen[1]);
    assert.deepEqual(await noteTexts(page), []);
    assert.equal((await openMapField(page, 'objs')).length, 1, 'le village reste');

    await page.click('#drawBtn');
    assert.equal(await page.textContent('#steps .on span'), 'Lieux et routes');
    return page;
  },
  'une ville générée passe au bois en Pirate, et reprend son décor en changeant de style': async () => {
    const page = await openWith(plainWorld());
    const kinds = await page.evaluate(async () => {
      const app = '/dist/app/',
        { appState } = await import(app + 'core/state.js'),
        { fromPlain } = await import(app + 'models/map-reading.js'),
        { toPlain } = await import(app + 'models/map-writing.js'),
        { genCity } = await import(app + 'services/generators/city-generator.service.js'),
        { undo } = await import(app + 'services/history.service.js'),
        { openMap } = await import(app + 'services/maps.service.js'),
        { setStyle } = await import(app + 'services/style.service.js'),
        // relue comme une carte enregistrée : le décor généré doit survivre à l'enregistrement
        city = fromPlain(
          JSON.parse(JSON.stringify(toPlain(genCity(72, 54, 'Port', { water: 'mer', settlement: 'capitale' })))),
        );
      openMap(city);
      const kindsNow = () => [
          ...appState.currentMap.paths.map((path) => [
            path.t,
            path.wallStyle ?? path.quayKind ?? path.streetKind ?? '',
          ]),
          ['places', appState.currentMap.cells.join('')],
        ],
        generated = kindsNow();
      setStyle('pirate');
      const pirate = kindsNow();
      undo();
      const undone = kindsNow();
      setStyle('pirate');
      const changedStreet = appState.currentMap.paths.findIndex((path) => path.t === 'rue');
      appState.currentMap.paths[changedStreet].streetKind = 'brick';
      setStyle('dnd_encre');
      return { generated, pirate, undone, changedStreet, restored: kindsNow() };
    });
    const pirateKinds = { rempart: 'logs', quai: 'tarred', ponton: 'weathered', rue: 'rutted' };
    for (const [type, kind] of Object.entries(pirateKinds)) {
      const drawn = kinds.pirate.filter(([pathType]) => pathType === type);
      assert.ok(drawn.length, type);
      assert.ok(
        drawn.every(([, drawnKind]) => drawnKind === kind),
        type,
      );
    }
    assert.match(kinds.pirate.at(-1)[1], /T/);
    assert.doesNotMatch(kinds.pirate.at(-1)[1], /[qDVHLRG]/);
    assert.deepEqual(kinds.undone, kinds.generated);
    kinds.generated[kinds.changedStreet][1] = 'brick';
    assert.deepEqual(kinds.restored, kinds.generated);
    return page;
  },
  'annuler ramène les annotations effacées, et enlève celle ajoutée': async () => {
    const note = { id: 'n', t: 'note', x: 60, y: 60, text: 'Embuscade', col: '#aa3333' };
    const page = await openWith(plainWorld({ notes: [note] }));
    await page.evaluate(async () => {
      const { setTool } = await import('/dist/app/components/toolbar/toolbar.component.js');
      setTool('annot');
    });
    await page.click('[data-act=annclear]');
    assert.deepEqual(await noteTexts(page), []);
    await page.click('#undo');
    await waitUntilLoaded(page);
    assert.deepEqual(await noteTexts(page), ['Embuscade']);
    await page.click('#redo');
    await waitUntilLoaded(page);
    assert.deepEqual(await noteTexts(page), []);
    await page.evaluate(async () => {
      const { pushUndo } = await import('/dist/app/services/history.service.js');
      const { appState } = await import('/dist/app/core/state.js');
      pushUndo();
      appState.currentMap.notes.push({ id: 'o', t: 'note', x: 90, y: 90, text: 'Ajoutée', col: '#aa3333' });
    });
    await page.click('#undo');
    await waitUntilLoaded(page);
    assert.deepEqual(await noteTexts(page), []);
    return page;
  },

  "annuler remet tout ce qu'une version a changé": async () => {
    const earlier = {
      name: 'Avant',
      shade: false,
      culture: 'nordique',
      zones: [{ id: 'z', link: 'r', rect: [0, 0, 80, 80], name: 'Coin' }],
      notes: [{ id: 'n', t: 'note', x: 60, y: 60, text: 'Vieille note', col: '#aa3333' }],
    };
    const versions = [{ id: 'v', name: 'Avant', at: 1, data: JSON.stringify(earlier) }];
    const page = await openWith(plainWorld({ versions }));
    const changedFields = async () => {
      const fields = {};
      for (const field of Object.keys(earlier)) fields[field] = await openMapField(page, field);
      return fields;
    };
    const before = await changedFields();
    await page.evaluate(async () => (await import('/dist/app/services/versions.service.js')).applyVersion('v'));
    assert.deepEqual(await changedFields(), earlier);
    await page.click('#undo');
    await waitUntilLoaded(page);
    assert.deepEqual(await changedFields(), before);
    assert.equal(await page.textContent('#mapName'), 'Monde');
    return page;
  },

  "une version garde l'écriture, le bord des terres inconnues et la couleur des toits": async () => {
    /** Enregistre `kept`, passe à `changed`, revient à la version, puis à l'état gardé automatiquement. */
    const switchVersions = (page, kept, changed) =>
      page.evaluate(
        async ([kept, changed]) => {
          const { appState } = await import('/dist/app/core/state.js'),
            versions = await import('/dist/app/services/versions.service.js'),
            map = appState.currentMap,
            fieldsNow = () => Object.fromEntries(Object.keys(kept).map((field) => [field, map[field] ?? null]));
          Object.assign(map, kept);
          const { id } = versions.saveVersion('Avant');
          Object.assign(map, changed);
          const recognized = versions.currentVersionId();
          versions.applyVersion(id);
          const restored = fieldsNow();
          versions.applyVersion(map.versions[1].id);
          return { recognized, restored, automatic: fieldsNow() };
        },
        [kept, changed],
      );
    const world = { lettering: 'plume', unknownLandsEdge: 'dechire' },
      plainFields = { lettering: null, unknownLandsEdge: null },
      page = await openWith(plainWorld());
    assert.deepEqual(await switchVersions(page, world, plainFields), {
      recognized: null,
      restored: world,
      automatic: plainFields,
    });
    await page.close();
    const cityPage = await openWith(plainWorld({ kind: 'city', cells: 'g'.repeat(COLUMNS * ROWS) }));
    const roofs = await switchVersions(cityPage, { blockRoofColor: 'rouge' }, { blockRoofColor: 'bleu' });
    assert.deepEqual(roofs, {
      recognized: null,
      restored: { blockRoofColor: 'rouge' },
      automatic: { blockRoofColor: 'bleu' },
    });
    return cityPage;
  },

  "une carte d'avant garde ses routes en pointillés, une nouvelle a le ruban de terre": async () => {
    const page = await openWith(plainWorld());
    const { olderMap, newerMap, city, readBack } = await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js'),
        { newMap } = await import('/dist/app/models/map.model.js'),
        { toPlain } = await import('/dist/app/models/map-writing.js'),
        { fromPlain } = await import('/dist/app/models/map-reading.js'),
        { drawPath } = await import('/dist/app/drawing/paths.drawing.js'),
        // sur le tracé, entre deux pointillés d'un sentier : vide avant, de la terre avec le ruban
        paintedShare = (map) => {
          appState.currentMap = map;
          const context = document.createElement('canvas').getContext('2d');
          drawPath(context, { id: 'r', t: 'chemin', pts: [[0, 20], [100, 20]], w: 1 }, map.kind);
          const pixels = context.getImageData(10, 20, 80, 1).data.filter((_, i) => i % 4 === 3);
          return pixels.filter((opacity) => opacity > 200).length / pixels.length;
        },
        world = newMap('world', 24, 16, 'Neuve', 8);
      return {
        olderMap: paintedShare(appState.currentMap),
        newerMap: paintedShare(world),
        city: newMap('city', 24, 16, 'Ville').roadLook ?? null,
        readBack: fromPlain(JSON.parse(JSON.stringify(toPlain(world)))).roadLook,
      };
    });
    assert.ok(olderMap < 0.8);
    assert.equal(newerMap, 1);
    assert.equal(city, null);
    assert.equal(readBack, 'ribbon');
    return page;
  },

  "une version d'avant l'écriture est reconnue, et laisse celle de la carte": async () => {
    const page = await openWith(plainWorld());
    const { recognized, recognizedOnceChanged, lettering } = await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js'),
        versions = await import('/dist/app/services/versions.service.js'),
        version = versions.saveVersion('Ancienne'),
        { lettering, unknownLandsEdge, blockRoofColor, ...olderFields } = JSON.parse(version.data);
      version.data = JSON.stringify(olderFields);
      const recognized = versions.currentVersionId() === version.id;
      appState.currentMap.lettering = 'plume';
      const recognizedOnceChanged = versions.currentVersionId() === version.id;
      versions.applyVersion(version.id);
      return { recognized, recognizedOnceChanged, lettering: appState.currentMap.lettering };
    });
    assert.ok(recognized);
    assert.ok(!recognizedOnceChanged);
    assert.equal(lettering, 'plume');
    return page;
  },

  "sans place pour garder l'état actuel, on ne change pas de version": async () => {
    const versions = Array.from({ length: 10 }, (_, i) => ({
      id: 'v' + i,
      name: 'Version ' + i,
      at: 1,
      data: JSON.stringify({ name: 'Ancien nom ' + i }),
    }));
    const page = await openWith(plainWorld({ versions }));
    const names = await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js'),
        { applyVersion, deleteVersion } = await import('/dist/app/services/versions.service.js');
      applyVersion('v0');
      const withoutRoom = appState.currentMap.name;
      deleteVersion('v9');
      applyVersion('v0');
      return { withoutRoom, withRoom: appState.currentMap.name, kept: appState.currentMap.versions.length };
    });
    assert.deepEqual(names, { withoutRoom: 'Monde', withRoom: 'Ancien nom 0', kept: 10 });
    return page;
  },

  'le cadre suit le style, sauf quand il a été choisi à la main': async () => {
    const page = await openWith(plainWorld());
    const frames = await page.evaluate(async () => {
      const app = '/dist/app/',
        { appState } = await import(app + 'core/state.js'),
        { undo } = await import(app + 'services/history.service.js'),
        { setLayoutOption } = await import(app + 'services/layout.service.js'),
        { setStyle } = await import(app + 'services/style.service.js'),
        frameNow = () => appState.currentMap.lay?.border,
        saved = frameNow();
      setStyle('pirate');
      const pirate = frameNow();
      undo();
      const undone = frameNow();
      setStyle('pirate');
      setStyle('aquarelle');
      const watercolor = frameNow();
      setLayoutOption('border', 'cordage');
      setStyle('brigandine');
      return { saved, pirate, undone, watercolor, chosen: frameNow() };
    });
    assert.equal(frames.undone, frames.saved);
    assert.equal(frames.pirate, 'brule');
    assert.equal(frames.watercolor, 'filetLave');
    assert.equal(frames.chosen, 'cordage');
    return page;
  },

  'une carte de région garde le décor peint du cadre': async () => {
    const page = await openWith(
      plainWorld({
        deco: [
          ['rocher', 200, 180, 1, 0.5],
          ['rocher', 20, 20, 1, 0.5],
        ],
      }),
    );
    await page.evaluate(async () => {
      const { createRegion } = await import('/dist/app/services/region.service.js');
      createRegion(160, 160, 320, 288);
    });
    assert.notEqual(await openMapField(page, 'parent'), '');
    const decorations = await openMapField(page, 'deco'),
      width = await openMapField(page, 'w');
    assert.equal(decorations.length, 1);
    // un quart du cadre vers la droite : un quart de la région aussi
    assert.ok(Math.abs(decorations[0][1] / (width * 8) - 0.25) < 0.01);
    return page;
  },

  'une carte de région et un plan de ville prennent le style du monde': async () => {
    const town = { id: 'o', t: 'ville', x: 200, y: 200, s: 1, r: 0, v: 0.4, label: 'Port-Noir' },
      layout = { border: 'cordage', cart: true, nameColors: { waters: '#112233' } },
      look = { style: 'pirate', lettering: 'onciale', icons: 'blason' };
    const page = await openWith(plainWorld({ ...look, objs: [town], lay: layout }));
    const linkedMaps = await page.evaluate(async () => {
      const app = '/dist/app/',
        { appState } = await import(app + 'core/state.js'),
        { openMap } = await import(app + 'services/maps.service.js'),
        { createCityMapOf, createRegion } = await import(app + 'services/region.service.js'),
        world = appState.currentMap,
        lookNow = () => {
          const { style, lettering, icons, lay } = appState.currentMap;
          return {
            look: { style, lettering, icons },
            border: lay.border,
            cart: !!lay.cart,
            nameColors: lay.nameColors,
          };
        };
      createRegion(160, 160, 320, 288);
      const region = lookNow(),
        sharesColors = appState.currentMap.lay.nameColors === world.lay.nameColors;
      openMap(world);
      await createCityMapOf(world.objs.find((place) => place.t === 'ville'));
      const { kind, paths } = appState.currentMap,
        streetKinds = [...new Set(paths.filter((path) => path.t === 'rue').map((path) => path.streetKind))];
      return { region, city: lookNow(), kind, streetKinds, sharesColors };
    });
    const expected = { look, border: 'cordage', cart: false, nameColors: layout.nameColors };
    assert.deepEqual(linkedMaps.region, expected);
    assert.deepEqual(linkedMaps.city, expected);
    assert.equal(linkedMaps.kind, 'city');
    assert.deepEqual(linkedMaps.streetKinds, ['rutted']);
    assert.ok(!linkedMaps.sharesColors);
    return page;
  },

  "l'écran de chargement couvre la page jusqu'à ce que la carte générée soit dessinée": async () => {
    const page = await openWith(plainWorld());
    await page.waitForFunction(() => !document.getElementById('loadingScreen'));
    await page.click('#mapBtn');
    await page.click('#newMapBtn');
    await page.click('#nSize [data-v="0"]');
    assert.ok(await page.locator('#nFine').isHidden(), 'une carte vierge n’a pas de réglages fins');
    await page.click('#nGen [data-v="1"]');
    await page.click('#nFine summary');
    await page.click('#nRealms [data-v="0"]');
    assert.equal(await page.textContent('#nFineSummary'), 'Aucun royaume');
    // le message de la carte générée ne doit jamais être affiché en même temps que l'écran de chargement
    await page.evaluate(() => {
      const toastElement = document.querySelector('#toast');
      window.toastsWhileLoading = [];
      toastElement.classList.remove('show');
      toastElement.textContent = '';
      new MutationObserver(() => {
        if (document.getElementById('loadingScreen')) window.toastsWhileLoading.push(toastElement.textContent);
      }).observe(toastElement, { childList: true });
    });
    // ce que montre la page juste après le clic, avant que la génération la bloque
    const atClick = await page.evaluate(() => {
      document.querySelector('#nCreate').click();
      return [document.getElementById('loadingText')?.textContent, document.querySelector('#mapName').textContent];
    });
    assert.deepEqual(atClick, ['Génération de la carte…', 'Monde']);
    assert.ok(await page.locator('#dMaps').isHidden(), 'la carte ouverte se voit sous le voile');
    await page.waitForFunction(() => !document.getElementById('loadingScreen'));
    assert.notEqual(await page.textContent('#mapName'), 'Monde');
    const isMapDrawn = await page.evaluate(() => {
      const { width, height } = document.querySelector('#cv'),
        pixel = document
          .querySelector('#cv')
          .getContext('2d')
          .getImageData(width / 2, height / 2, 1, 1).data;
      return pixel[3] === 255;
    });
    assert.ok(isMapDrawn, 'la carte est à l’écran quand le chargement disparaît');
    await page.waitForFunction(() => /^Carte générée/.test(document.querySelector('#toast.show')?.textContent));
    assert.deepEqual(await page.evaluate(() => window.toastsWhileLoading), []);
    return page;
  },

  'la pastille de chargement annonce une annulation, et deux touchers de suite annulent deux fois': async () => {
    const page = await openWith(plainWorld());
    const atClick = await page.evaluate(async () => {
      const { pushUndo } = await import('/dist/app/services/history.service.js');
      const { appState } = await import('/dist/app/core/state.js');
      for (const id of ['a', 'b', 'c']) {
        pushUndo();
        appState.currentMap.objs.push({ id, t: 'village', x: 60, y: 60, s: 1 });
      }
      document.querySelector('#undo').click();
      document.querySelector('#undo').click();
      return document.querySelector('.loading-badge')?.textContent;
    });
    assert.equal(atClick, 'Un instant…');
    await waitUntilLoaded(page);
    assert.deepEqual(
      (await openMapField(page, 'objs')).map(({ id }) => id),
      ['a'],
    );
    return page;
  },

  "poser un élément montre la pastille quand la carte est longue à redessiner, et pas quand c'est rapide": async () => {
    const page = await openWith(plainWorld());
    const badges = await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js');
      const { requestMapRedraw } = await import('/dist/app/services/scene.service.js');
      const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      /** Redessine la carte deux fois : la première mesure l'appareil, la seconde annonce ou non l'attente. */
      const isWaitShown = async (drawingMs) => {
        Object.defineProperty(appState.currentMap, 'paths', {
          configurable: true,
          get() {
            const end = performance.now() + drawingMs;
            while (performance.now() < end);
            return [];
          },
        });
        requestMapRedraw();
        for (let i = 0; i < 4; i++) await nextFrame();
        requestMapRedraw();
        await nextFrame();
        return !!document.querySelector('.loading-badge');
      };
      return [await isWaitShown(0), await isWaitShown(150)];
    });
    assert.deepEqual(badges, [false, true]);
    return page;
  },

  'la fiche montrée aux joueurs ne contient jamais la note secrète': async () => {
    const place = { id: 'v', t: 'village', x: 60, y: 60, label: 'Clairval', note: 'Le maire est un vampire' };
    const page = await openWith(
      plainWorld({ objs: [place, { ...place, id: 'w', x: 200, playerNote: 'Un village calme' }] }),
    );
    const ficheTexts = await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js');
      const { showFiche } = await import('/dist/app/components/fiche/fiche.component.js');
      return appState.currentMap.objs.map((item) => {
        showFiche(item);
        return document.querySelector('#fNote').innerText;
      });
    });
    assert.deepEqual(ficheTexts, ['', 'Un village calme']);
    return page;
  },

  "l'index imprimé ne contient la note secrète que si on la demande": async () => {
    const page = await openWith(plainWorld());
    const indexNotes = await page.evaluate(async () => {
      const { indexNoteOf } = await import('/dist/app/services/print.service.js');
      const place = { note: 'Vampire', playerNote: 'Calme' };
      return [false, true].map((secretNotes) => indexNoteOf(place, { playerNotes: true, secretNotes }));
    });
    assert.deepEqual(indexNotes, ['Calme', 'Calme\nMJ : Vampire']);
    return page;
  },

  "l'identifiant d'une version importée reste du texte": async () => {
    const id = '"><b id="intrus">';
    const page = await openWith(plainWorld({ versions: [{ id, name: 'Avant', at: 1, data: '{}' }] }));
    await page.evaluate(async () =>
      (await import('/dist/app/components/dialogs/versions-dialog/versions-dialog.component.js')).openVersions(),
    );
    assert.equal(await page.locator('#intrus').count(), 0);
    assert.equal(await page.locator('#verList .ver').getAttribute('data-id'), id);
    return page;
  },

  'une version importée garde ses liens': async () => {
    const town = { id: 'o', t: 'village', x: 50, y: 50, s: 1, r: 0, link: 'v' },
      zone = { id: 'z', link: 'r', rect: [0, 0, 80, 80], name: 'Coin' };
    const versions = [
      { id: 'bonne', name: 'Avant', at: 1, data: JSON.stringify({ name: 'Avant', objs: [town], zones: [zone] }) },
      { id: 'abimee', name: 'Abîmée', at: 2, data: '{illisible' },
    ];
    const linked = [
      plainWorld({ id: 'v', name: 'Plan', kind: 'city', cells: 'g'.repeat(COLUMNS * ROWS) }),
      plainWorld({ id: 'r', name: 'Région' }),
    ];
    const page = await openWith({ ...plainWorld({ objs: [town], zones: [zone], versions }), linked });
    const linkedNames = await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js');
      (await import('/dist/app/services/versions.service.js')).applyVersion('bonne');
      const { objs, zones } = appState.currentMap;
      return [objs[0].link, zones[0].link].map((id) => appState.savedMaps.find((map) => map.id === id)?.name);
    });
    assert.deepEqual(linkedNames, ['Plan', 'Région']);
    assert.equal((await openMapField(page, 'versions'))[1].data, '{illisible');
    return page;
  },

  'le bouton Aspect montre tous les styles de monstres dans tous les styles de carte': async () => {
    const monster = (id, t) => ({ id, t, x: 200, y: 200, s: 1, r: 0, v: 0.8, label: '' });
    const page = await openWith(plainWorld({ objs: [monster('mer', 'pieuvre'), monster('terre', 'dragon')] }));
    const galleryNames = () => page.locator('[data-act=o-aspect]').allTextContents();
    const select = (id, style) =>
      page.evaluate(
        async ([id, style]) => {
          const { appState } = await import('/dist/app/core/state.js'),
            { setStyle } = await import('/dist/app/services/style.service.js'),
            { renderOptionsPanel } = await import('/dist/app/components/panel/panel.component.js');
          if (style) setStyle(style);
          appState.selectedItem = { kind: 'obj', item: appState.currentMap.objs.find((item) => item.id === id) };
          renderOptionsPanel();
        },
        [id, style],
      );
    const mapDrawings = {
      aquarelle: 'Aquarelle',
      brigandine: 'Encre de Chine',
      dnd_encre: 'Détaillé',
      dnd_atlas: 'Bestiaire enluminé',
      pirate: 'Bêtes de carte marine',
    };
    for (const [style, drawing] of Object.entries(mapDrawings))
      for (const [id, count, first] of [
        ['mer', 8, drawing],
        ['terre', 6, 'Détaillé'],
      ]) {
        await select(id, style);
        await page.click('[data-act=o-aspects]');
        const names = await galleryNames();
        assert.equal(names.length, count, `${id}, ${style} : ${names}`);
        assert.ok(names[0].includes(`${first} (comme la carte)`), names[0]);
      }
    assert.equal(await page.locator('[data-act=o-monster-style]').count(), 0);

    // choisir un style l'enregistre sur ce monstre ; revenir au premier le fait de nouveau suivre la carte
    await select('mer');
    await page.click('[data-act=o-aspects]');
    assert.equal(await page.locator('[data-act=o-mood]').first().isVisible(), false);
    await page.locator('[data-act=o-aspect]', { hasText: 'Naïf' }).click();
    assert.equal((await openMapField(page, 'objs'))[0].monsterStyle, 'naif');
    assert.equal(await page.locator('[data-act=o-mood]').first().isVisible(), true);
    await page.locator('[data-act=o-aspect]').first().click();
    assert.equal('monsterStyle' in (await openMapField(page, 'objs'))[0], false);
    return page;
  },

  'au doigt, toucher juste à côté d’une ville prend la ville, pas la route': async () => {
    const town = { id: 'v', t: 'ville', x: 256, y: 192, label: 'Bourgneuf' },
      road = {
        id: 'r',
        t: 'route',
        pts: [
          [256, 192],
          [500, 192],
        ],
      },
      tablet = { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true },
      page = await openWith(plainWorld({ objs: [town], paths: [road] }), tablet);
    /** Touche ou clique la route à `margin` pixels du bord de la ville dessinée ; renvoie l'identifiant de ce qui est sélectionné. */
    const selectAt = async (margin, pointer) => {
      const point = await page.evaluate(async (margin) => {
        const { appState } = await import('/dist/app/core/state.js'),
          { assetDefinition, iconScale } = await import('/dist/app/drawing/assets.js'),
          town = appState.currentMap.objs[0],
          definition = assetDefinition(town.t),
          { x, y, s: scale } = appState.viewport,
          canvasBox = appState.canvas.getBoundingClientRect(),
          townRadius = definition.r * iconScale(town, definition, false) * scale;
        appState.selectedItem = null;
        return [canvasBox.x + x + town.x * scale + townRadius + margin, canvasBox.y + y + town.y * scale];
      }, margin);
      await (pointer === 'finger' ? page.touchscreen.tap(...point) : page.mouse.click(...point));
      return page.evaluate(async () => {
        const { selectedItem } = (await import('/dist/app/core/state.js')).appState;
        return (selectedItem?.item ?? selectedItem?.path)?.id;
      });
    };
    assert.equal(await selectAt(11, 'finger'), 'v');
    assert.ok(await page.locator('#panel [data-act=o-mk]:visible').isVisible());
    // plus loin sur la route, ou à la souris, la route se prend toujours
    assert.equal(await selectAt(40, 'finger'), 'r');
    assert.equal(await selectAt(11, 'mouse'), 'r');
    return page;
  },

  'avec la Main allumée, toucher une ville ou frotter le brouillard rappelle pourquoi l’outil ne marche pas':
    async () => {
      const town = { id: 'v', t: 'ville', x: 256, y: 192, label: 'Bourgneuf' },
        tablet = { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true },
        page = await openWith(plainWorld({ objs: [town] }), tablet),
        REMINDER = /^Mode Main allumé/,
        canvasBox = await page.locator('#cv').boundingBox(),
        middle = [canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2],
        devTools = await page.context().newCDPSession(page),
        /** Le message affiché après `gesture`, sans celui d'avant. */
        messageAfter = async (gesture) => {
          await page.evaluate(() => (document.querySelector('#toast').textContent = ''));
          await gesture();
          return page.locator('#toast').textContent();
        },
        tapTown = () => page.touchscreen.tap(...middle),
        rubMap = async () => {
          const [x, y] = middle,
            touch = (type, touchPoints) => devTools.send('Input.dispatchTouchEvent', { type, touchPoints });
          await touch('touchStart', [{ x, y }]);
          for (const shift of [20, 40, 60]) await touch('touchMove', [{ x: x + shift, y }]);
          // un doigt levé en plein élan fait ignorer au navigateur le toucher qui suit aussitôt
          await page.waitForTimeout(150);
          await touch('touchEnd', []);
        },
        chooseTool = (tool) =>
          page.evaluate(
            async (tool) => (await import('/dist/app/components/toolbar/toolbar.component.js')).setTool(tool),
            tool,
          );
      await chooseTool('main');
      await page.locator('#fHand').tap();
      assert.match(await messageAfter(tapTown), REMINDER);
      // déplacer la carte exprès, sans pinceau en main, ne dérange pas
      assert.equal(await messageAfter(rubMap), '');
      await chooseTool('fog');
      assert.match(await messageAfter(rubMap), REMINDER);
      assert.equal(await messageAfter(rubMap), '');
      await page.locator('#fHand').tap();
      assert.doesNotMatch(await messageAfter(tapTown), REMINDER);
      return page;
    },

  'le brouillard masqué ne se voit plus, reste enregistré et opaque pour les joueurs, et revient avec son outil':
    async () => {
      const page = await openWith(plainWorld()),
        fogView = page.locator('#fogView'),
        press = (action) => page.locator(`#panel [data-act=${action}]`).click(),
        chooseTool = (tool) =>
          page.evaluate(
            async (tool) => (await import('/dist/app/components/toolbar/toolbar.component.js')).setTool(tool),
            tool,
          ),
        /** Les pixels de la carte affichée, une fois redessinée. */
        mapPixels = async () => {
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          return page.evaluate(() => document.querySelector('#cv').toDataURL());
        },
        liftedPoints = () =>
          page.evaluate(async () =>
            (await import('/dist/app/core/state.js')).appState.currentMap.fog.lifted.reduce((sum, bit) => sum + bit, 0),
          ),
        present = async (isPresenting) => {
          await page.evaluate(
            async (isPresenting) =>
              (await import('/dist/app/components/header/header.component.js')).setPresent(isPresenting),
            isPresenting,
          );
          // la carte est recadrée un court instant après
          await page.waitForTimeout(150);
        };
      await chooseTool('fog');
      assert.ok(await fogView.isHidden());
      const withoutFog = await mapPixels();
      await press('fog-cover');
      const withFog = await mapPixels();
      assert.notEqual(withFog, withoutFog);
      await present(true);
      const shownToPlayers = await mapPixels();
      await present(false);

      await fogView.click();
      assert.equal(await mapPixels(), withoutFog);
      assert.equal(await fogView.textContent(), 'Afficher le brouillard');
      assert.equal(await liftedPoints(), 0);
      await present(true);
      assert.ok(await fogView.isHidden());
      assert.equal(await mapPixels(), shownToPlayers);
      await present(false);
      await fogView.click();
      assert.equal(await mapPixels(), withFog);

      await fogView.click();
      await page.locator('#cv').click();
      assert.notEqual(await mapPixels(), withoutFog);
      assert.equal(await fogView.textContent(), 'Masquer le brouillard');
      assert.ok((await liftedPoints()) > 0);
      return page;
    },

  'après une modification, repeindre la zone changée donne le même terrain que tout repeindre': async () => {
    const page = await openWith(plainWorld());
    const stalePixels = await page.evaluate(async () => {
      const app = '/dist/app/',
        { appState } = await import(app + 'core/state.js'),
        { editMapWithUndo } = await import(app + 'services/editing/map-edit.service.js'),
        { genCity } = await import(app + 'services/generators/city-generator.service.js'),
        { genWorld } = await import(app + 'services/generators/world-generator.service.js'),
        { openMap } = await import(app + 'services/maps.service.js'),
        { renderRegion } = await import(app + 'services/terrain-render.service.js'),
        // au bord de la zone repeinte, quelques pixels lissés diffèrent toujours un peu
        VISIBLE_DIFFERENCE = 32,
        terrainPixels = () => {
          const { terrainCanvas, terrainCtx } = appState;
          return terrainCtx.getImageData(0, 0, terrainCanvas.width, terrainCanvas.height).data;
        },
        /** Donne la lettre `letter` à un carré de cases au milieu de la carte. */
        paintSquare = (letters, letter) => {
          const { w: width, h: height } = appState.currentMap;
          for (let y = height / 2 - 3; y < height / 2 + 3; y++)
            for (let x = width / 2 - 3; x < width / 2 + 3; x++) letters[Math.floor(y) * width + x] = letter;
        },
        road = (type, points) => ({ id: type, t: type, w: 1, pts: points }),
        worldEdits = {
          forêt: (map) => paintSquare(map.cells, 'f'),
          lac: (map) => paintSquare(map.cells, 'l'),
          rivière: (map) =>
            map.paths.push(
              road('riviere', [
                [600, 400],
                [700, 440],
                [800, 460],
              ]),
            ),
          route: (map) =>
            map.paths.push(
              road('route', [
                [500, 500],
                [620, 520],
                [700, 600],
              ]),
            ),
          lieu: (map) => map.objs.splice(0, 1),
          tracés: (map) => map.paths.splice(0, 3),
        },
        cityEdits = {
          terre: (map) => paintSquare(map.cells, 'd'),
          rue: (map) =>
            map.paths.push(
              road('rue', [
                [300, 300],
                [420, 340],
                [600, 420],
              ]),
            ),
          bâtiments: (map) => map.objs.splice(0, 20),
        },
        stale = {};
      for (const [map, edits] of [
        [Object.assign(genWorld(192, 128, 8), { style: 'pirate' }), worldEdits],
        [genCity(72, 54, 'Port', { water: 'riviere' }), cityEdits],
      ]) {
        openMap(map);
        for (const [name, edit] of Object.entries(edits)) {
          editMapWithUndo(() => void edit(map), null);
          const repainted = terrainPixels();
          renderRegion(0, 0, map.w - 1, map.h - 1);
          const whole = terrainPixels();
          stale[name] = repainted.reduce(
            (count, channel, i) => count + (Math.abs(channel - whole[i]) > VISIBLE_DIFFERENCE ? 1 : 0),
            0,
          );
        }
      }
      return stale;
    });
    // un arbre oublié en ferait des centaines
    for (const [name, count] of Object.entries(stalePixels)) assert.ok(count < 200, `${name} : ${count} pixels`);
    return page;
  },

  'revenir sur une carte repose son terrain, avec ce qui a changé entre-temps': async () => {
    const page = await openWith(plainWorld());
    const stalePixels = await page.evaluate(async () => {
      const app = '/dist/app/',
        { appState } = await import(app + 'core/state.js'),
        { genCity } = await import(app + 'services/generators/city-generator.service.js'),
        { genWorld } = await import(app + 'services/generators/world-generator.service.js'),
        { openMap } = await import(app + 'services/maps.service.js'),
        { renderRegion } = await import(app + 'services/terrain-render.service.js'),
        VISIBLE_DIFFERENCE = 32,
        [world, otherWorld] = [genWorld(192, 128, 8), genWorld(192, 128, 8)],
        city = genCity(72, 54, 'Port', { water: 'mer' }),
        terrainPixels = () => {
          const { terrainCanvas, terrainCtx } = appState;
          return terrainCtx.getImageData(0, 0, terrainCanvas.width, terrainCanvas.height).data;
        },
        /** Pixels faux sur la carte ouverte, à côté du même terrain peint en entier. */
        countStalePixels = () => {
          const reopened = terrainPixels();
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          const whole = terrainPixels();
          return reopened.reduce(
            (count, channel, i) => count + (Math.abs(channel - whole[i]) > VISIBLE_DIFFERENCE ? 1 : 0),
            0,
          );
        },
        /** Ouvre les autres cartes, change le monde pendant qu'il est fermé, puis revient dessus. */
        reopenAfter = (change) => {
          openMap(otherWorld);
          openMap(city);
          change();
          openMap(world);
          return countStalePixels();
        };
      openMap(world);
      return {
        'sans changement': reopenAfter(() => {}),
        forêt: reopenAfter(() => world.cells.fill('f', 12000, 12012)),
        'terres inconnues': reopenAfter(() => world.cells.fill('I', 8000, 8030)),
        'lieu et route': reopenAfter(() => {
          world.objs.splice(0, 1);
          world.paths.pop();
        }),
        'style changé': reopenAfter(() => (world.style = 'pirate')),
      };
    });
    for (const [name, count] of Object.entries(stalePixels)) assert.ok(count < 200, `${name} : ${count} pixels`);
    return page;
  },

  'sur téléphone, chaque élément posé suit le curseur « Taille » d’un bout à l’autre': async () => {
    // une grande carte vue en entier sur un petit écran : le cas où les icônes sont agrandies pour rester lisibles
    const seaWorld = (type) =>
        plainWorld({ w: 128, h: 96, cells: 'e'.repeat(128 * 96), objs: [{ id: 'v', t: type, x: 512, y: 384 }] }),
      phone = { viewport: { width: 412, height: 839 }, hasTouch: true, isMobile: true };
    /** Règle le curseur de l'élément sélectionné à `percent`, et renvoie l'échelle à laquelle il est dessiné. */
    const drawnScaleAt = async (page, percent) => {
      if (await page.locator('#panel.min').count()) await page.click('#pCol');
      await page.locator('#panel [data-act=o-sc]').fill(String(percent));
      return page.evaluate(async () => {
        const { appState } = await import('/dist/app/core/state.js'),
          { assetDefinition, iconScale } = await import('/dist/app/drawing/assets.js'),
          [item] = appState.currentMap.objs;
        return iconScale(item, assetDefinition(item.t), false);
      });
    };
    let page;
    for (const type of ['vague', 'pieuvre', 'dragon', 'navire', 'ville']) {
      await page?.close();
      page = await openWith(seaWorld(type), phone);
      await page.locator('#tools [data-tool=main]').tap();
      const itemPoint = await page.evaluate(async () => {
        const { appState } = await import('/dist/app/core/state.js'),
          { x, y, s: scale } = appState.viewport,
          canvasBox = appState.canvas.getBoundingClientRect(),
          [item] = appState.currentMap.objs;
        return [canvasBox.x + x + item.x * scale, canvasBox.y + y + item.y * scale];
      });
      await page.touchscreen.tap(...itemPoint);
      const normalScale = await drawnScaleAt(page, 100);
      if (['vague', 'pieuvre', 'dragon'].includes(type)) assert.equal(normalScale, 1, type);
      else assert.ok(normalScale > 1, `${type} : agrandi pour rester lisible`);
      for (const percent of [30, 60, 300]) {
        const ratio = (await drawnScaleAt(page, percent)) / normalScale;
        assert.ok(Math.abs(ratio - percent / 100) < 1e-9, `${type} à ${percent} % : dessiné à ${ratio}`);
      }
    }
    return page;
  },

  'l’étape Décoration a ses éléments et sa gomme, et un monde généré n’a aucune décoration': async () => {
    const page = await openWith(
      plainWorld({
        objs: [
          { id: 'v', t: 'vague', x: 256, y: 192 },
          { id: 'c', t: 'village', x: 256, y: 192 },
        ],
        deco: [['rocher', 256, 192, 1, 0.5]],
      }),
    );
    /** Ce que propose l'outil Placer à cette étape, et ce qui reste une fois la gomme passée sur les éléments. */
    const tryStep = (step) =>
      page.evaluate(async (step) => {
        const app = '/dist/app/',
          { appState } = await import(app + 'core/state.js'),
          { setEditStep } = await import(app + 'components/toolbar/toolbar.component.js'),
          { currentAssetType } = await import(app + 'services/editing/tool-choice.js'),
          { eraseAt } = await import(app + 'services/editing/eraser.service.js'),
          { suggestedEntries } = await import(app + 'services/catalogue/catalogue-shelf.service.js');
        setEditStep(step);
        const placedType = currentAssetType(),
          suggestedKeys = suggestedEntries().map((entry) => entry.key);
        eraseAt({ x: 256, y: 192 });
        const { objs, deco } = appState.currentMap;
        return { placedType, suggestedKeys, itemTypes: objs.map((item) => item.t), decorCount: deco.length };
      }, step);
    const decoration = await tryStep('decoration');
    assert.equal(decoration.placedType, 'barque');
    assert.ok(!decoration.suggestedKeys.includes('village'));
    assert.deepEqual([decoration.itemTypes, decoration.decorCount], [['village'], 0]);

    await page.evaluate(async () => {
      const { appState } = await import('/dist/app/core/state.js');
      appState.currentMap.objs.push({ id: 'n', t: 'navire', x: 256, y: 192 });
    });
    const places = await tryStep('details');
    assert.equal(places.placedType, 'ville');
    assert.deepEqual(places.itemTypes, ['navire']);

    const generatedOrnaments = await page.evaluate(async () => {
      const { genWorld } = await import('/dist/app/services/generators/world-generator.service.js'),
        { WORLD_ORNAMENT_TYPES } = await import('/dist/app/models/catalogue.model.js'),
        worlds = ['ile', 'ilots', 'continents'].map((landform) => genWorld(128, 88, 8, landform));
      return worlds.flatMap(({ objs, deco }) => [
        ...objs.map((item) => item.t).filter((type) => WORLD_ORNAMENT_TYPES.includes(type) && type !== 'rose'),
        ...(deco ?? []).map(([type]) => type),
      ]);
    });
    assert.deepEqual(generatedOrnaments, []);
    return page;
  },
};

const wantedText = process.argv[2] ?? '';

try {
  for (const [name, runScenario] of Object.entries(SCENARIOS).filter(([name]) => name.includes(wantedText))) {
    try {
      const page = await runScenario();
      await page.close();
      console.log('  réussi  ' + name);
    } catch (error) {
      process.exitCode = 1;
      console.log('  ÉCHEC   ' + name + '\n' + error.stack.split('\n').slice(0, 14).join('\n'));
    }
  }
} finally {
  await browser.close();
  server.close();
}
