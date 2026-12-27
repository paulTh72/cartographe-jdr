/**
 * selection-buttons
 * Boutons de l’élément sélectionné (noms en `o-`), du tracé sélectionné (`p-`) ou de la zone sélectionnée (`m-`).
 */
import { $ } from '../../../core/utils/dom.util.js';
import { appState } from '../../../core/state.js';
import { blockRoofColorOf } from '../../../models/city-block.model.js';
import type { MapItem } from '../../../models/map.model.js';
import { copyZone } from '../../../services/clipboard.service.js';
import {
  enterShapeMode,
  leaveShapeMode,
  resetShapeToEntry,
} from '../../../services/path-shape/path-shape-mode.service.js';
import { createCityMapOf } from '../../../services/region.service.js';
import { chooseAspect, toggleAspectGallery } from '../tool-options/aspect-gallery.js';
import { chooseBanner, chooseEmblem, toggleHeraldryGallery } from '../tool-options/heraldry-options.js';
import { showNotes, showSettings, startRenaming } from '../tool-options/quick-actions.js';
import { type PanelButtonFamily, type PanelButtonTable, runPanelButton } from './panel-button.js';
import {
  giveQuayKindToWholeHarbor,
  giveStreetKind,
  giveStreetKindToSameType,
  giveWallStyle,
  giveWallStyleToAllWalls,
  selectedWall,
} from './path-style-actions.js';
import { giveCrossingKindToAllSeaRoutes, giveCrossingKindToSelection } from './sea-crossing-actions.js';
import {
  bringSelectedItemToFront,
  closeSelection,
  deleteSelection,
  duplicateSelection,
  editLastPlacedItem,
  editPlayedPlace,
  editSelectedItem,
  mirrorSelectedItem,
  openLinkedMap,
  paintAllBlockRoofs,
  resizeSelectedZone,
  setPathPortionMode,
  turnSelectedItem,
} from './selection-actions.js';

/** Un appui sur « Plus grand » ou « Plus petit » multiplie ou divise la taille par ce nombre. */
const ZONE_RESIZE_FACTOR = 1.15;

/** Bouton qui choisit un champ de l'élément ; une valeur vide enlève le champ, et l'élément reprend son dessin normal. */
const chooseField = (field: string) => (value: string) =>
  editSelectedItem((item: MapItem) => (value ? (item[field] = value) : delete item[field]));

/** Recolore un texte à la main : il garde sa couleur au lieu de celle que le style donne à son type. */
function recolorText(text: MapItem, color: string) {
  text.col = color;
  // le type reste connu : le nom obéit toujours au choix des noms affichés
  text.handColor = true;
}

/** Après ces boutons, le panneau et la carte sont à redessiner : élément sélectionné. */
const ITEM_BUTTONS: PanelButtonTable = {
  'sel-close': () => closeSelection(),
  'o-font': (font) => editSelectedItem((text) => (text.font = font)),
  'o-col': (color) => editSelectedItem((text) => recolorText(text, color)),
  'o-turn-left': () => turnSelectedItem(-1),
  'o-turn-right': () => turnSelectedItem(1),
  'o-mirror': () => mirrorSelectedItem(),
  'o-front': () => bringSelectedItemToFront(),
  'o-type': (type) => editSelectedItem((item) => (item.t = type)),
  'o-population': (population) => chooseField('population')(population === 'normale' ? '' : population),
  'o-roof': chooseField('roofColor'),
  'o-house-roof': chooseField('houseRoof'),
  'o-roof-all': () =>
    editSelectedItem((block) => paintAllBlockRoofs(blockRoofColorOf(block, appState.currentMap.blockRoofColor))),
  'o-port': chooseField('port'),
  'o-mood': chooseField('mood'),
  'o-monster-color': chooseField('monsterColor'),
  'o-role': chooseField('role'),
  'o-heraldry': () => toggleHeraldryGallery(appState.selectedItem.item),
  'o-aspects': () => toggleAspectGallery(appState.selectedItem.item),
};

/** Après ces boutons, le panneau et la carte sont à redessiner : tracé sélectionné. */
const PATH_BUTTONS: PanelButtonTable = {
  'p-rev': () => editSelectedItem((path) => path.pts.reverse()),
  'p-tap': () => editSelectedItem((path) => (path.taper = path.taper === false)),
  'p-quay-kind': (quayKind) => editSelectedItem((path) => (path.quayKind = quayKind)),
  'p-quay-all': () => giveQuayKindToWholeHarbor(),
  'p-street-kind': (streetKind) => editSelectedItem((path) => giveStreetKind(path, streetKind)),
  'p-street-all': () => giveStreetKindToSameType(),
  'p-crossing-kind': (crossingKind) => giveCrossingKindToSelection(crossingKind),
  'p-crossing-all': () => giveCrossingKindToAllSeaRoutes(),
  'p-wall-style': (style) => {
    const wall = selectedWall();
    if (wall) editSelectedItem(() => giveWallStyle(wall, style));
  },
  'p-wall-all': () => giveWallStyleToAllWalls(selectedWall()?.wallStyle),
  'p-part': (value) => setPathPortionMode(value === '1'),
  'p-shape': () => enterShapeMode(),
  'p-shape-done': () => leaveShapeMode(),
};

const SELECTION_BUTTONS: PanelButtonFamily = {
  redrawing: { ...ITEM_BUTTONS, ...PATH_BUTTONS },
  selfDrawing: {
    'sel-rename': () => startRenaming(),
    'sel-edit': () => editPlayedPlace(),
    'sel-notes': () => showNotes(),
    'sel-settings': () => showSettings(),
    'o-dup': () => duplicateSelection(),
    'o-del': () => deleteSelection(),
    'p-del': () => deleteSelection(),
    'm-copy': () => copyZone(),
    'm-big': () => resizeSelectedZone(ZONE_RESIZE_FACTOR),
    'm-small': () => resizeSelectedZone(1 / ZONE_RESIZE_FACTOR),
    'm-var': () => $('#sbVar').click(),
    'p-shape-reset': () => resetShapeToEntry(),
    'o-emblem': (emblem) => editSelectedItem((place) => chooseEmblem(place, emblem)),
    'o-banner': (banner) => editSelectedItem((place) => chooseBanner(place, banner)),
    'o-aspect': (aspect) => editSelectedItem((item) => chooseAspect(item, +aspect)),
    'o-mk': () => createCityMapOf(appState.selectedItem.item),
    'o-open': () => openLinkedMap(),
    'edit-last': () => editLastPlacedItem(),
  },
};

/** Applique un bouton de la sélection ; undefined si le bouton n’est pas de cette famille (voir `runPanelButton`). */
export const selectionButtons = (buttonName: string, value: string) =>
  runPanelButton(SELECTION_BUTTONS, buttonName, value);
