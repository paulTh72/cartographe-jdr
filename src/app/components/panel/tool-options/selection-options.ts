/**
 * selection-options
 * Réglages de l’outil de sélection (élément, tracé ou zone sélectionnés).
 */
import { automaticBlockHtml, blockHtml, colorsHtml, rangeHtml, segmentedHtml } from '../panel-ui.js';
import { appState } from '../../../core/state.js';
import { escapeHtml } from '../../../core/utils/dom.util.js';
import { assetDefinition } from '../../../drawing/assets.js';
import { WORLD_ASSETS } from '../../../drawing/world-assets.js';
import { SETTLE } from '../../../models/asset.model.js';
import { toolOptions } from '../../../models/editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../../models/path.model.js';
import { PORT_MODES, ROLES } from '../../../drawing/city-roles/role-choices.js';
import { BLOCK_ROOF_COLOR_CHOICES, CITY_BLOCK_TYPE } from '../../../models/city-block.model.js';
import { shortestSpanOf, worldBridgeKindOf } from '../../../models/bridge.model.js';
import { BRIDGE_TYPE, LONGEST_CITY_BRIDGE_SPAN, SHORTEST_CITY_BRIDGE_SPAN } from '../../../models/city-bridge.model.js';
import { ROOFED_HOUSE_TYPES } from '../../../models/house-roof.model.js';
import { TRADE_CHOICES, canCarryTradeLogo } from '../../../drawing/trade-logos.js';
import { canBeMirrored } from '../../../drawing/mirror.drawing.js';
import { hasCoatOfArms } from '../../../drawing/heraldry/signs/place-signs.js';
import { harborOf } from '../../../services/harbor.service.js';
import { POPULATION_CHOICES } from '../../../services/generators/city/city-population.js';
import { LAND_MONSTER_ASSETS } from '../../../drawing/land-monsters/land-monster-assets.js';
import { LAND_MONSTER_STYLE_CHOICES } from '../../../drawing/land-monsters/land-monster-styles.js';
import { MONSTER_ASSETS, monsterStyleOfItem } from '../../../drawing/sea-monsters/monster-assets.js';
import { MOOD_CHOICES } from '../../../drawing/sea-monsters/moods.js';
import { MONSTER_STYLE_CHOICES, hasStyledDrawings } from '../../../drawing/sea-monsters/monster-styles.js';
import type { MapItem } from '../../../models/map.model.js';
import { QUAY_PATH_TYPES } from '../../../models/quay.model.js';
import { SEA_ROUTE } from '../../../models/sea-crossing.model.js';
import { hasStreetKinds } from '../../../models/street-kind.model.js';
import { WALL_PATHS } from '../../../models/city-automation.model.js';
import { wallUnderItem } from '../../../drawing/wall-styles/styled-wall-items.js';
import { aspectGalleryHtml, isAspectGalleryOpen } from './aspect-gallery.js';
import { heraldryOptionsHtml } from './heraldry-options.js';
import { houseRoofOptionsHtml } from './house-roof-options.js';
import { quaySelectionHtml } from './quay-options.js';
import { crossingSelectionHtml } from './sea-crossing-options.js';
import { streetSelectionHtml } from './street-options.js';
import { wallStyleHtml } from './wall-options.js';
import { monsterColorHtml } from './monster-color-options.js';
import type { ToolOptionsPanel } from './tool-options.js';
import { sinuosityPortionPoints } from '../../../services/path-sinuosity.service.js';
import { MAX_SHAPE_POINTS, MIN_SHAPE_POINTS } from '../../../services/path-shape/path-shape-edit.service.js';
import type { PathShapeEdit } from '../../../services/path-shape/path-shape-edit.service.js';

/** Choix du style de dessin d'un monstre ; le premier choix suit celui de la carte. */
function monsterStyleHtml(monster: MapItem, styles: [string, string][]): string {
  const choices: [string, string][] = [['', 'Comme la carte'], ...styles];
  return blockHtml(
    'Style',
    segmentedHtml('o-monster-style', choices, monster.monsterStyle || '').replace('class="seg"', 'class="seg wrap"'),
  );
}

/**
 * Réglages d'un monstre marin : son style de dessin, puis son humeur,
 * qui ne se voit que sur le dessin naïf.
 */
function monsterOptionsHtml(monster: MapItem) {
  const styleHtml = hasStyledDrawings(monster.t) ? monsterStyleHtml(monster, MONSTER_STYLE_CHOICES) : '',
    moodHtml =
      monsterStyleOfItem(monster) === 'naif' || !hasStyledDrawings(monster.t)
        ? blockHtml('Humeur', segmentedHtml('o-mood', MOOD_CHOICES, monster.mood || ''))
        : '';
  return styleHtml + moodHtml;
}

/** Ce que la détection d'eau a trouvé autour d'une ville. */
function portHelp(o, d) {
  if (o.port === 'non') return 'Ni port ni bateau, même au bord de l’eau.';
  const h = harborOf(o, d.r);
  if (!h)
    return 'Aucune eau tout près : la ville n’a pas de port. Posez-la au bord de la mer, d’un lac ou d’une rivière.';
  const where = h.side === 0 ? 'devant' : h.side === 2 ? 'derrière' : h.side < 0 ? 'à gauche' : 'à droite';
  return o.port === 'oui' && !harborOf({ ...o, port: '' }, d.r)
    ? 'Port forcé, sans eau détectée.'
    : `Port ${h.sea ? 'de mer' : 'de lac ou de rivière'}, quai ${where}. ${h.sea ? 'Navires selon la taille de la ville, jusqu’au galion pour une capitale.' : 'Navires jusqu’à la caravelle sur un lac, une barque sur une rivière.'}`;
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
    (QUAY_PATH_TYPES.includes(path.t) ? quaySelectionHtml(path) : '') +
    (hasStreetKinds(path.t) ? streetSelectionHtml(path) : '') +
    (path.t === SEA_ROUTE ? crossingSelectionHtml(path) : '') +
    (WALL_PATHS.includes(path.t) ? wallStyleHtml(path) : '') +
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

/** Couleur des toits d'un îlot serré : la sienne, ou celle de toute la ville. */
function blockRoofOptionsHtml(block: MapItem) {
  return (
    blockHtml(
      'Couleur des toits de cet îlot',
      segmentedHtml('o-roof', [['', 'Comme la ville'], ...BLOCK_ROOF_COLOR_CHOICES], block.roofColor || '', 'seg wrap'),
    ) +
    `<div class="btns blk"><button class="btn" data-act="o-roof-all">Donner cette couleur à toute la ville</button></div>`
  );
}

/** Outil « Choisir », ou tout outil quand un élément est sélectionné : la sélection, ses actions et ses réglages. */
export function selectionToolOptions(world: boolean): ToolOptionsPanel {
  const selection = appState.selectedItem;
  if (selection && selection.kind === 'multi') return { title: 'Sélection', html: multiSelectionHtml() };
  if (selection && selection.kind === 'obj' && !toolOptions.multiSelect)
    return { title: 'Sélection', html: itemSelectionHtml(selection.item, world) };
  if (selection && selection.kind === 'path')
    return {
      title: 'Sélection',
      html: selectionHeaderHtml(pathTypeName(selection.path, world), 'Tracé') + pathSelectionOptionsHtml(world),
    };
  return { title: 'Choisir et modifier', html: noSelectionHtml(world) };
}

/** Nom du type d'un tracé (« Rivière », « Rue »…). */
function pathTypeName(path: { t: string }, world: boolean): string {
  const pathTypes = world ? WORLD_PATH_TYPES : CITY_PATH_TYPES;
  return pathTypes[path.t] ? pathTypes[path.t].n : 'Tracé';
}

/** En-tête de la sélection : son nom, ce que c'est, et un bouton pour la quitter. */
function selectionHeaderHtml(name: string, kindName: string): string {
  return `<div class="selhead"><div><b>${escapeHtml(name)}</b><small>${escapeHtml(kindName)}</small></div><button class="ib" data-act="sel-close" title="Fermer la sélection (Échap)"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
}

/** Un bouton de la rangée d'actions : une icône et un mot. */
const selectionActionHtml = (act: string, icon: string, label: string, extraClass = '') =>
  `<button class="selact${extraClass}" data-act="${act}"><svg class="i" viewBox="0 0 24 24">${icon}</svg>${label}</button>`;

/** Icônes des actions, les mêmes que celles de l'ancienne barre de sélection. */
const ACTION_ICONS = {
  city: '<path d="M3 21h18M5 21V10l4-3 4 3v11M13 21V6l3-2 3 2v15M8 13h2M8 17h2M15 10h2M15 14h2"/>',
  turnLeft: '<path d="M4 4v5h5"/><path d="M4.6 9A8 8 0 1 1 6 17"/>',
  turnRight: '<path d="M20 4v5h-5"/><path d="M19.4 9A8 8 0 1 0 18 17"/>',
  mirror: '<path d="M12 3v18"/><path d="M9 7L3 17h6z"/><path d="M15 7l6 10h-6z"/>',
  aspect:
    '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
  duplicate:
    '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  front: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
};

/** Actions d'un élément sélectionné : plan de ville, tourner, miroir, aspects, dupliquer, mettre devant, supprimer. */
function itemActionsHtml(item: MapItem, world: boolean): string {
  const linkedPlan = item.link && appState.savedMaps.find((map) => map.id === item.link),
    cityAction =
      world && SETTLE.includes(item.t)
        ? selectionActionHtml(
            linkedPlan ? 'o-open' : 'o-mk',
            ACTION_ICONS.city,
            linkedPlan ? 'Ouvrir le plan' : 'Plan de ville',
            ' pri',
          )
        : '';
  return (
    `<div class="selacts">${cityAction}` +
    selectionActionHtml('o-turn-left', ACTION_ICONS.turnLeft, 'À gauche') +
    selectionActionHtml('o-turn-right', ACTION_ICONS.turnRight, 'À droite') +
    (canBeMirrored(item) ? selectionActionHtml('o-mirror', ACTION_ICONS.mirror, 'Miroir') : '') +
    (item.t !== 'text'
      ? selectionActionHtml('o-aspects', ACTION_ICONS.aspect, 'Aspect', isAspectGalleryOpen(item) ? ' on' : '')
      : '') +
    selectionActionHtml('o-dup', ACTION_ICONS.duplicate, 'Dupliquer') +
    selectionActionHtml('o-front', ACTION_ICONS.front, 'Devant') +
    selectionActionHtml('o-del', ACTION_ICONS.trash, 'Supprimer', ' dng') +
    `</div>`
  );
}

/** Curseurs de rotation et de taille, placés sous les actions : ce sont les réglages les plus utilisés. */
function rotationAndSizeHtml(item: MapItem, world: boolean): string {
  const degrees = Math.round(((item.r || 0) * 180) / Math.PI),
    sizeHtml =
      item.t === 'text'
        ? rangeHtml('o-size', 'Taille', 8, 90, 1, item.size, '')
        : rangeHtml('o-sc', 'Taille', 30, 300, 5, Math.round((item.s || 1) * 100), '%');
  return blockHtml(
    '',
    rangeHtml('o-rot', 'Rotation', -180, 180, 5, degrees, '°') +
      sizeHtml +
      (item.t === BRIDGE_TYPE ? bridgeLengthHtml(item, world) : ''),
  );
}

/** Un élément sélectionné : en-tête, actions, rotation et taille, puis ses autres réglages (texte ou icône). */
function itemSelectionHtml(item: MapItem, world: boolean): string {
  const name = item.t === 'text' ? item.text : item.label || assetDefinition(item.t).n,
    kindName = item.t === 'text' ? 'Texte' : assetDefinition(item.t).n;
  return (
    selectionHeaderHtml(name, kindName) +
    itemActionsHtml(item, world) +
    rotationAndSizeHtml(item, world) +
    aspectGalleryHtml(item) +
    (item.t === 'text' ? textSelectionHtml(item) : iconSelectionHtml(item, world))
  );
}

/** Réglages d'un texte sélectionné. */
function textSelectionHtml(text: MapItem): string {
  return (
    blockHtml('Texte', `<input class="txt" data-act="o-text" value="${escapeHtml(text.text)}" maxlength="80">`) +
    blockHtml(
      'Style',
      segmentedHtml(
        'o-font',
        [
          ['titre', 'Titre'],
          ['plume', 'Plume'],
        ],
        text.font,
      ),
    ) +
    rangeHtml('o-curve', 'Courbure', -100, 100, 5, text.curve || 0, '') +
    blockHtml('Couleur', colorsHtml('o-col', text.col))
  );
}

/** Longueur d'un pont ; seul un pont de plan de ville peut aussi raccourcir. */
function bridgeLengthHtml(bridge: MapItem, world: boolean): string {
  const shortest = world ? shortestSpanOf(worldBridgeKindOf(bridge)) : SHORTEST_CITY_BRIDGE_SPAN,
    current = Math.round((bridge.span || 1) * 100);
  return rangeHtml('o-span', 'Longueur', shortest * 100, LONGEST_CITY_BRIDGE_SPAN * 100, 10, current, '%');
}

/** Réglages d'une icône sélectionnée (lieu, bâtiment, monstre…). */
function iconSelectionHtml(item: MapItem, world: boolean): string {
  const wall = wallUnderItem(item);
  return (
    `<p class="help"><b>Faites-le glisser</b> du doigt pour le déplacer.</p>` +
    blockHtml(
      'Nom affiché',
      `<input class="txt" data-act="o-label" value="${escapeHtml(item.label)}" placeholder="${world ? 'Ex. Port-Brume' : 'Ex. Auberge du Sanglier'}" maxlength="60">`,
    ) +
    (world && SETTLE.includes(item.t) ? settlementOptionsHtml(item) : '') +
    (world && hasCoatOfArms(item.t) ? heraldryOptionsHtml(item) : '') +
    (item.t === CITY_BLOCK_TYPE ? blockRoofOptionsHtml(item) : '') +
    (!world && ROOFED_HOUSE_TYPES.includes(item.t) ? houseRoofOptionsHtml(item) : '') +
    (!world && canCarryTradeLogo(item.t) ? tradeOptionsHtml(item) : '') +
    (wall ? wallStyleHtml(wall) : '') +
    (item.t in MONSTER_ASSETS ? monsterOptionsHtml(item) : '') +
    (item.t in LAND_MONSTER_ASSETS ? monsterStyleHtml(item, LAND_MONSTER_STYLE_CHOICES) : '') +
    (item.t in MONSTER_ASSETS || item.t in LAND_MONSTER_ASSETS ? monsterColorHtml(item) : '') +
    notesHtml(item) +
    (world && SETTLE.includes(item.t) ? automaticBlockHtml('place', automaticSurroundingsHtml()) : '')
  );
}

/** Les deux notes d'un lieu : celle que les joueurs lisent, et celle que le MJ garde pour lui. */
function notesHtml(item: MapItem): string {
  return (
    blockHtml(
      'Note pour les joueurs',
      `<textarea class="txt note" data-act="o-player-note" placeholder="Ce que le groupe voit ou apprend en arrivant…" maxlength="4000">${escapeHtml(item.playerNote || '')}</textarea>` +
        `<p class="help">Les joueurs la lisent en touchant le lieu, en mode Présenter ou dans leur fichier.</p>`,
    ) +
    blockHtml(
      'Note secrète du MJ',
      `<textarea class="txt note" data-act="o-note" placeholder="Secrets, PNJ, accroches de scénario…" maxlength="4000">${escapeHtml(item.note || '')}</textarea>` +
        `<p class="help">Jamais montrée aux joueurs.</p>`,
    )
  );
}

/** Champs et routes ajoutés automatiquement autour du lieu sélectionné. */
function automaticSurroundingsHtml(): string {
  return (
    `<div class="btns"><button class="btn pri" data-act="o-fields">Semer des champs autour</button>` +
    `<button class="btn pri" data-act="o-roads">Relier par la route</button></div>` +
    `<p class="help" style="margin-top:8px">Pour ce lieu seulement : des champs selon sa taille, et une route vers les villes et les bourgs les plus proches, raccordée aux routes déjà là.</p>`
  );
}

/** Réglages d'un lieu habité de la carte du monde : taille, population, port, vocation. */
function settlementOptionsHtml(place: MapItem): string {
  const linkedPlan = place.link && appState.savedMaps.find((map) => map.id === place.link);
  return (
    blockHtml(
      'Taille du lieu',
      segmentedHtml(
        'o-type',
        SETTLE.map((type) => [type, WORLD_ASSETS[type].n]),
        place.t,
      ).replace('class="seg"', 'class="seg wrap"'),
    ) +
    (linkedPlan
      ? ''
      : blockHtml(
          'Population',
          segmentedHtml('o-population', POPULATION_CHOICES, place.population || 'normale').replace(
            'class="seg"',
            'class="seg wrap"',
          ),
        ) +
        `<p class="help">Plus la ville est peuplée, plus ses maisons sont serrées et plus elle déborde de ses murs, en faubourgs, quand on génère son plan.</p>`) +
    blockHtml('Port et bateaux', segmentedHtml('o-port', PORT_MODES, place.port || '')) +
    `<p class="help">${portHelp(place, assetDefinition(place.t))}</p>` +
    blockHtml('Vocation', segmentedHtml('o-role', ROLES, place.role || '').replace('class="seg"', 'class="seg wrap"'))
  );
}

/** Plusieurs éléments sélectionnés par un cadre. */
function multiSelectionHtml(): string {
  const count = appState.selectedItem.items.length,
    plural = count > 1 ? 's' : '';
  return (
    selectionHeaderHtml(`${count} élément${plural}`, 'Sélection par cadre') +
    `<p class="help">Glissez l'un d'eux pour tout déplacer${toolOptions.multiSelect ? ' ; avec ce mode, deux doigts (ou clic droit) déplacent la carte' : ''}.</p><div class="btns blk"><button class="btn" data-act="m-big">Plus grand</button><button class="btn" data-act="m-small">Plus petit</button><button class="btn" data-act="m-var">Autre aspect</button></div><div class="btns"><button class="btn pri" data-act="m-copy">Copier la zone (terrain compris)</button><button class="btn" data-act="o-dup">Dupliquer</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`
  );
}

/** Rien n'est sélectionné : le mode de sélection, la carte de région, et l'aide. */
function noSelectionHtml(world: boolean): string {
  return (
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
      : '') +
    (toolOptions.multiSelect
      ? `<p class="help"><b>Tracez un cadre</b> du doigt autour des éléments à sélectionner. Deux doigts (ou clic droit) pour déplacer la carte. Sur ordinateur, Maj + glisser marche aussi en mode « Un élément ».</p>`
      : '') +
    `<p class="help">Glissez pour vous déplacer, pincez ou utilisez la molette pour zoomer.</p><p class="help"><b>Touchez un élément</b> (bâtiment, nom, rivière…) pour le déplacer, le renommer, le tourner ou le supprimer.</p><p class="help">La <b>loupe</b>, à côté du nom de la carte, liste et retrouve tous vos lieux.</p><p class="help">Raccourcis : les chiffres 1, 2, 3… pour les outils, dans l'ordre de la barre de gauche ; Ctrl+Z pour annuler, Suppr pour effacer la sélection.</p>` +
    (world
      ? `<div class="btns blk"><button class="btn${toolOptions.regionDrawMode ? ' pri' : ''}" data-act="region">${toolOptions.regionDrawMode ? 'Tracez un cadre autour de la région…' : 'Créer une carte de région détaillée'}</button></div>`
      : '')
  );
}
