/**
 * selection-options
 * Réglages de l’outil de sélection (élément, tracé ou zone sélectionnés).
 */
import { blockHtml, colorsHtml, rangeHtml, segmentedHtml } from '../panel-ui.js';
import { appState } from '../../../core/state.js';
import { escapeHtml } from '../../../core/utils/dom.util.js';
import { assetDefinition } from '../../../drawing/assets.js';
import { WORLD_ASSETS } from '../../../drawing/world-assets.js';
import { SETTLE } from '../../../models/asset.model.js';
import { toolOptions } from '../../../models/editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../../models/path.model.js';
import { PORT_MODES, ROLES } from '../../../drawing/city-roles.js';
import { TRADE_CHOICES, canCarryTradeLogo } from '../../../drawing/trade-logos.js';
import { harborOf } from '../../../services/harbor.service.js';
import { POPULATION_CHOICES } from '../../../services/generators/city/city-population.js';
import { MONSTER_ASSETS, monsterStyleOfItem } from '../../../drawing/sea-monsters/monster-assets.js';
import { MOOD_CHOICES } from '../../../drawing/sea-monsters/moods.js';
import { MONSTER_STYLE_CHOICES, hasStyledDrawings } from '../../../drawing/sea-monsters/monster-styles.js';
import type { MapItem } from '../../../models/map.model.js';
import type { ToolOptionsPanel } from './tool-options.js';
import { sinuosityPortionPoints } from '../../../services/path-sinuosity.service.js';
import { MAX_SHAPE_POINTS, MIN_SHAPE_POINTS } from '../../../services/path-shape/path-shape-edit.service.js';
import type { PathShapeEdit } from '../../../services/path-shape/path-shape-edit.service.js';

/**
 * Réglages d'un monstre marin : son style de dessin (le premier choix suit celui de la carte), puis son humeur,
 * qui ne se voit que sur le dessin naïf.
 */
function monsterOptionsHtml(monster: MapItem) {
  const styleChoices: [string, string][] = [['', 'Comme la carte'], ...MONSTER_STYLE_CHOICES],
    styleHtml = hasStyledDrawings(monster.t)
      ? blockHtml(
          'Style',
          segmentedHtml('o-monster-style', styleChoices, monster.monsterStyle || '').replace(
            'class="seg"',
            'class="seg wrap"',
          ),
        )
      : '',
    moodHtml =
      monsterStyleOfItem(monster) === 'naif' || !hasStyledDrawings(monster.t)
        ? blockHtml('Humeur', segmentedHtml('o-mood', MOOD_CHOICES, monster.mood || ''))
        : '';
  return styleHtml + moodHtml;
}

/** Ce que la détection d'eau a trouvé autour d'une ville. */
function portHelp(o, d) {
  if (o.port === 'non') return 'Pas de port, même au bord de l’eau.';
  const h = harborOf(o, d.r);
  if (!h)
    return 'Aucune eau tout près : la ville n’a pas de port. Posez-la au bord de la mer, d’un lac ou d’une rivière.';
  const where = h.side === 0 ? 'devant' : h.side === 2 ? 'derrière' : h.side < 0 ? 'à gauche' : 'à droite';
  return o.port === 'oui' && !harborOf({ ...o, port: '' }, d.r)
    ? 'Port forcé, sans eau détectée.'
    : `Port ${h.sea ? 'de mer' : 'de lac ou de rivière'}, quai ${where}. ${h.sea ? 'Navires selon la taille de la ville, jusqu’au galion pour une capitale.' : 'Navires jusqu’à la caravelle.'}`;
}

/** Ce que règle le curseur « Sinuosité » : tout le tracé, ou la partie choisie par un cadre. */
const SINUOSITY_PARTS = [
  ['0', 'Tout le tracé'],
  ['1', 'Une partie'],
];

/** Mode « Modifier la forme » du tracé sélectionné : nombre de points, forme d'origine, sortie du mode. */
function shapeModeOptionsHtml(edit: PathShapeEdit, pathName: string): string {
  return (
    `<p class="help"><b>${escapeHtml(pathName)}</b> : modifier la forme. <b>Tirez un point</b> du tracé : la courbe passe toujours par les points, en douceur. La partie en orange suit, le reste ne bouge pas. Les affluents, les ponts et les routes raccordés suivent aussi.</p>` +
    rangeHtml('p-shape-n', 'Nombre de points', MIN_SHAPE_POINTS, MAX_SHAPE_POINTS, 1, edit.pointCount, '') +
    `<p class="help">Peu de points : on tord de grandes courbes. Beaucoup : on retouche des détails.</p>` +
    `<div class="btns"><button class="btn" data-act="p-shape-reset">Forme d'origine</button><button class="btn pri" data-act="p-shape-done">Terminé</button></div>`
  );
}

/** Réglages du tracé sélectionné : épaisseur, forme, sinuosité, sens d'une rivière. */
function pathSelectionOptionsHtml(world: boolean): string {
  const selection = appState.selectedItem,
    path = selection.path,
    pathTypes = world ? WORLD_PATH_TYPES : CITY_PATH_TYPES,
    pathName = pathTypes[path.t] ? pathTypes[path.t].n : 'Tracé';
  if (selection.shapeEdit) return shapeModeOptionsHtml(selection.shapeEdit, pathName);
  // le réglage de sinuosité repart de 0 quand on sélectionne à nouveau le tracé (ou après une annulation)
  const edit = selection.sinuosity && selection.sinuosity.path === path ? selection.sinuosity : null,
    sinuosity = edit ? edit.amount : 0,
    portionChosen = !!(edit && sinuosityPortionPoints(edit)),
    riverButtons =
      path.t === 'riviere' && world
        ? `<button class="btn" data-act="p-rev">Inverser le sens (source ↔ embouchure)</button><button class="btn" data-act="p-tap">${path.taper === false ? "Largeur qui s'évase" : 'Largeur constante'}</button>`
        : '';
  return (
    `<p class="help"><b>${escapeHtml(pathName)}</b> sélectionné.</p>` +
    rangeHtml('p-w', 'Épaisseur', 30, 300, 10, Math.round((path.w || 1) * 100), '%') +
    `<div class="btns blk"><button class="btn pri" data-act="p-shape">Modifier la forme (points à tirer)</button></div>` +
    blockHtml('Sinuosité', segmentedHtml('p-part', SINUOSITY_PARTS, selection.portionMode ? '1' : '0')) +
    (selection.portionMode
      ? `<p class="help">${portionChosen ? 'Partie choisie, en orange. Glissez à nouveau pour en choisir une autre.' : '<b>Tracez un cadre</b> du doigt autour de la partie du tracé à modifier.'}</p>`
      : '') +
    rangeHtml('p-sin', 'Sinuosité', -100, 100, 5, sinuosity, '') +
    `<p class="help">À gauche, le tracé se redresse ; à droite, il serpente davantage. Ses deux bouts ne bougent pas.</p>` +
    `<div class="btns">${riverButtons}<button class="btn dng" data-act="p-del">Supprimer le tracé</button></div>`
  );
}

/** Choix du métier d'un bâtiment de plan de ville, peint en logo sur son toit. */
function tradeOptionsHtml(building: MapItem) {
  const current = building.trade || '',
    options = TRADE_CHOICES.map(
      ([key, name]) => `<option value="${key}"${key === current ? ' selected' : ''}>${escapeHtml(name)}</option>`,
    ).join('');
  return blockHtml('Métier', `<select class="txt" data-act="o-trade">${options}</select>`);
}

/** Outil « Choisir » (choisir et modifier) : la sélection et ses réglages. */
export function selectionToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  title = 'Choisir et modifier';
  if (world)
    h += `<div class="btns blk"><button class="btn${toolOptions.regionDrawMode ? ' pri' : ''}" data-act="region">${toolOptions.regionDrawMode ? 'Tracez un cadre autour de la région…' : 'Créer une carte de région détaillée'}</button></div>`;
  h +=
    blockHtml(
      'Sélection',
      segmentedHtml(
        'multi',
        [
          ['0', 'Un élément'],
          ['1', 'Plusieurs (cadre)'],
        ],
        toolOptions.multiSelect ? 1 : 0,
      ),
    ) +
    (appState.mapClipboard
      ? `<div class="btns blk"><button class="btn${toolOptions.pasteMode ? ' pri' : ''}" data-act="paste">${toolOptions.pasteMode ? 'Touchez la carte pour coller…' : 'Coller la zone copiée'}</button></div>`
      : '');
  if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
    h += `<p class="help"><b>${appState.selectedItem.items.length} élément${appState.selectedItem.items.length > 1 ? 's' : ''}</b> sélectionné${appState.selectedItem.items.length > 1 ? 's' : ''}. Glissez l'un d'eux pour tout déplacer${toolOptions.multiSelect ? ' ; avec ce mode, deux doigts (ou clic droit) déplacent la carte' : ''}.</p><div class="btns blk"><button class="btn" data-act="m-big">Plus grand</button><button class="btn" data-act="m-small">Plus petit</button><button class="btn" data-act="m-var">Autre aspect</button></div><div class="btns"><button class="btn pri" data-act="m-copy">Copier la zone (terrain compris)</button><button class="btn" data-act="o-dup">Dupliquer</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`;
  } else if (!toolOptions.multiSelect && appState.selectedItem && appState.selectedItem.kind === 'obj') {
    const o = appState.selectedItem.item;
    if (o.t === 'text') {
      h +=
        blockHtml('Texte', `<input class="txt" data-act="o-text" value="${escapeHtml(o.text)}" maxlength="80">`) +
        blockHtml(
          'Style',
          segmentedHtml(
            'o-font',
            [
              ['titre', 'Titre'],
              ['plume', 'Plume'],
            ],
            o.font,
          ),
        ) +
        rangeHtml('o-size', 'Taille', 8, 90, 1, o.size, '') +
        rangeHtml('o-curve', 'Courbure', -100, 100, 5, o.curve || 0, '') +
        rangeHtml('o-rot', 'Rotation', -180, 180, 5, Math.round(((o.r || 0) * 180) / Math.PI), '°') +
        blockHtml('Couleur', colorsHtml('o-col', o.col));
    } else {
      const d = assetDefinition(o.t),
        lk = o.link && appState.savedMaps.find((x) => x.id === o.link);
      h +=
        `<p class="help"><b>${escapeHtml(d.n)}</b> sélectionné. <b>Faites-le glisser</b> du doigt pour le déplacer.</p>` +
        (world && SETTLE.includes(o.t)
          ? `<div class="btns blk">` +
            (lk
              ? `<button class="btn pri" data-act="o-open">Ouvrir le plan de ${escapeHtml(lk.name)}</button>`
              : `<button class="btn pri" data-act="o-mk">Générer le plan de cette ville</button>`) +
            `</div>`
          : '') +
        blockHtml(
          'Nom affiché',
          `<input class="txt" data-act="o-label" value="${escapeHtml(o.label)}" placeholder="${world ? 'Ex. Port-Brume' : 'Ex. Auberge du Sanglier'}" maxlength="60">`,
        ) +
        (world && SETTLE.includes(o.t)
          ? blockHtml(
              'Taille du lieu',
              segmentedHtml(
                'o-type',
                SETTLE.map((t) => [t, WORLD_ASSETS[t].n]),
                o.t,
              ).replace('class="seg"', 'class="seg wrap"'),
            ) +
            (lk
              ? ''
              : blockHtml(
                  'Population',
                  segmentedHtml('o-population', POPULATION_CHOICES, o.population || 'normale').replace(
                    'class="seg"',
                    'class="seg wrap"',
                  ),
                ) +
                `<p class="help">Plus la ville est peuplée, plus ses maisons sont serrées et plus elle déborde de ses murs, en faubourgs, quand on génère son plan.</p>`) +
            blockHtml('Port', segmentedHtml('o-port', PORT_MODES, o.port || '')) +
            `<p class="help">${portHelp(o, d)}</p>` +
            blockHtml(
              'Vocation',
              segmentedHtml('o-role', ROLES, o.role || '').replace('class="seg"', 'class="seg wrap"'),
            )
          : '') +
        (!world && canCarryTradeLogo(o.t) ? tradeOptionsHtml(o) : '') +
        (o.t in MONSTER_ASSETS ? monsterOptionsHtml(o) : '') +
        blockHtml(
          'Notes',
          `<textarea class="txt note" data-act="o-note" placeholder="Histoire, habitants, PNJ, secrets, accroches de scénario…" maxlength="4000">${escapeHtml(o.note || '')}</textarea>`,
        ) +
        rangeHtml('o-rot', 'Rotation', -180, 180, 5, Math.round(((o.r || 0) * 180) / Math.PI), '°') +
        rangeHtml('o-sc', 'Taille', 30, 300, 5, Math.round((o.s || 1) * 100), '%') +
        (o.t === 'pont' ? rangeHtml('o-span', 'Longueur', 100, 800, 10, Math.round((o.span || 1) * 100), '%') : '');
    }
    h += `<div class="btns">${o.t !== 'text' ? '<button class="btn" data-act="o-reroll">Changer d\'aspect</button>' : ''}<button class="btn" data-act="o-dup">Dupliquer</button><button class="btn" data-act="o-front">Devant</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`;
  } else if (appState.selectedItem && appState.selectedItem.kind === 'path') {
    h += pathSelectionOptionsHtml(world);
  } else
    h +=
      (toolOptions.multiSelect
        ? `<p class="help"><b>Tracez un cadre</b> du doigt autour des éléments à sélectionner. Deux doigts (ou clic droit) pour déplacer la carte. Sur ordinateur, Maj + glisser marche aussi en mode « Un élément ».</p>`
        : '') +
      (world
        ? `<p class="help"><b>Étape ${{ forme: '1 · Terres', terrain: '2 · Relief et eaux', details: '3 · Lieux et routes' }[toolOptions.worldBuildStep]}.</b> Changez d'étape en haut de l'écran.</p>`
        : '') +
      `<p class="help">Glissez pour vous déplacer, pincez ou utilisez la molette pour zoomer.</p><p class="help"><b>Touchez un élément</b> (bâtiment, nom, rivière…) pour le déplacer, le renommer, le tourner ou le supprimer.</p><p class="help">La <b>loupe</b>, à côté du nom de la carte, liste et retrouve tous vos lieux.</p><p class="help">Raccourcis : les chiffres 1, 2, 3… pour les outils, dans l'ordre de la barre de gauche ; Ctrl+Z pour annuler, Suppr pour effacer la sélection.</p>`;
  return { title, html: h };
}
