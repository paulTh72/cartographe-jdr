/**
 * selection-actions
 * Boutons qui modifient l’élément, le tracé ou la zone sélectionnés.
 */
import { type BlockRoofColor, blockRoofColorOf, CITY_BLOCK_TYPE } from '../../../models/city-block.model.js';
import { setTool } from '../../toolbar/toolbar.component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { newUniqueId } from '../../../core/utils/math.util.js';
import { copyZone } from '../../../services/clipboard.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { openMap } from '../../../services/maps.service.js';
import { anchorPointsExcept, waterTestFor } from '../../../services/path-surroundings.service.js';
import {
  applySinuosity,
  restrictSinuosityToBox,
  startSinuosityEdit,
} from '../../../services/path-sinuosity.service.js';
import { cityMapOf } from '../../../services/region.service.js';
import {
  enterShapeMode,
  leaveShapeMode,
  resetShapeToEntry,
} from '../../../services/path-shape/path-shape-mode.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { canBeMirrored } from '../../../drawing/mirror.drawing.js';
import { giveCrossingKindToAllSeaRoutes, giveCrossingKindToSelection } from './sea-crossing-actions.js';
import { QUAY_PATH_TYPES } from '../../../models/quay.model.js';
import { WALL_PATHS } from '../../../models/city-automation.model.js';
import type { MapPath } from '../../../models/map.model.js';
import { wallUnderItem } from '../../../drawing/wall-styles/styled-wall-items.js';
import { toast } from '../../../shared/toast.service.js';
import { renderOptionsPanel } from '../panel.component.js';
import { chooseAspect, toggleAspectGallery } from '../tool-options/aspect-gallery.js';
import { chooseBanner, chooseEmblem, toggleHeraldryGallery } from '../tool-options/heraldry-options.js';

/** Pas d'un quart de tour de l'élément sélectionné, en degrés. */
const TURN_STEP_DEGREES = 15;

/** Tourne l'élément sélectionné d'un pas, vers la droite (direction 1) ou vers la gauche (-1). */
export function turnSelectedItem(direction: number) {
  if (!appState.selectedItem || appState.selectedItem.kind !== 'obj') return;
  pushUndo();
  const step = (TURN_STEP_DEGREES * Math.PI) / 180,
    item = appState.selectedItem.item,
    angle = (item.r || 0) + direction * step;
  item.r = Math.round(angle / step) * step;
  markMapModified();
  requestMapRedraw();
}

/** Retourne l'élément sélectionné de gauche à droite (mode miroir), ou le remet à l'endroit. */
export function mirrorSelectedItem() {
  if (!appState.selectedItem || appState.selectedItem.kind !== 'obj') return;
  const item = appState.selectedItem.item;
  if (!canBeMirrored(item)) return;
  pushUndo();
  // on retire le champ plutôt que de garder « false » : la carte enregistrée reste la même qu'avant
  if (item.mirrored) delete item.mirrored;
  else item.mirrored = true;
  markMapModified();
  requestMapRedraw();
}

/** Donne la matière du quai ou de la jetée sélectionnée à tous les quais et jetées de la carte. */
function giveQuayKindToWholeHarbor() {
  const { quayKind } = appState.selectedItem.path;
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (QUAY_PATH_TYPES.includes(path.t)) path.quayKind = quayKind;
  });
}

/** Donne un modèle à une rue ; sans modèle, elle reprend son dessin d'origine. */
function giveStreetKind(street: MapPath, streetKind?: string) {
  if (streetKind) street.streetKind = streetKind;
  else delete street.streetKind;
}

/** Donne le modèle de la rue sélectionnée à toutes celles du même type. */
function giveStreetKindToSameType() {
  const { t, streetKind } = appState.selectedItem.path;
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (path.t === t) giveStreetKind(path, streetKind);
  });
}

/** La muraille sélectionnée, ou celle où est posée la tour ou la porte sélectionnée. */
function selectedWall(): MapPath | null {
  const selection = appState.selectedItem;
  if (!selection) return null;
  return selection.kind === 'path' ? selection.path : wallUnderItem(selection.item);
}

/** Donne un style à une muraille ; sans style, elle reprend son dessin d'origine. */
function giveWallStyle(wall: MapPath, style?: string) {
  if (style) wall.wallStyle = style;
  else delete wall.wallStyle;
}

/** Donne le style de la muraille sélectionnée à toutes celles du plan (une enceinte ouverte compte plusieurs morceaux). */
function giveWallStyleToAllWalls(style?: string) {
  editSelectedItem(() => {
    for (const path of appState.currentMap.paths) if (WALL_PATHS.includes(path.t)) giveWallStyle(path, style);
  });
}

/** Donne cette couleur de toits à toute la ville : les îlots qui avaient la leur la perdent. */
export function paintAllBlockRoofs(color: BlockRoofColor) {
  appState.currentMap.blockRoofColor = color;
  for (const item of appState.currentMap.objs) if (item.t === CITY_BLOCK_TYPE) delete item.roofColor;
}

/** Modifie l’élément ou le tracé sélectionné (une seule étape d’annulation par sélection), puis redessine. */
export function editSelectedItem(fn) {
  if (!appState.selectedItem) return;
  if (!appState.selectedItem.pushed) {
    pushUndo();
    appState.selectedItem.pushed = true;
  }
  fn(appState.selectedItem.kind === 'obj' ? appState.selectedItem.item : appState.selectedItem.path);
  markMapModified();
  requestMapRedraw();
}

/** Rend le tracé sélectionné plus droit (amount < 0) ou plus sinueux (amount > 0) que lorsqu'on l'a sélectionné. */
export function setSelectedPathSinuosity(amount: number) {
  const selection = appState.selectedItem;
  if (!selection || selection.kind !== 'path') return;
  // premier mouvement du curseur depuis la sélection : on part de la forme actuelle du tracé
  if (!selection.sinuosity || selection.sinuosity.path !== selection.path)
    selection.sinuosity = startSinuosityEdit(
      selection.path,
      appState.cellSize,
      anchorPointsExcept([selection.path]),
      waterTestFor(selection.path),
    );
  editSelectedItem(() => applySinuosity(selection.sinuosity, amount));
}

/**
 * Choisit la partie du tracé sélectionné, dans le cadre `box` [x0, y0, x1, y1], que le curseur « Sinuosité » modifiera.
 * Le réglage repart de la forme actuelle du tracé. Renvoie false si le cadre ne touche pas le tracé.
 */
export function selectPathPortion(box: number[]): boolean {
  const selection = appState.selectedItem;
  if (!selection || selection.kind !== 'path') return false;
  const edit = startSinuosityEdit(
    selection.path,
    appState.cellSize,
    anchorPointsExcept([selection.path]),
    waterTestFor(selection.path),
  );
  if (!restrictSinuosityToBox(edit, box)) return false;
  selection.sinuosity = edit;
  requestMapRedraw();
  return true;
}

/** Duplique l’élément ou la zone sélectionnés, un peu décalés, et sélectionne la copie. */
export function duplicateSelection() {
  if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
    pushUndo();
    const nl = appState.selectedItem.items.map((o) => ({
      ...o,
      id: newUniqueId(),
      x: o.x + 20,
      y: o.y + 20,
      link: '',
    }));
    appState.currentMap.objs.push(...nl);
    const [a, b, c2, d2] = appState.selectedItem.rect;
    appState.selectedItem = { kind: 'multi', items: nl, rect: [a + 20, b + 20, c2 + 20, d2 + 20] };
    appState.selectionBarKey = null;
    markMapModified();
    renderOptionsPanel();
    requestMapRedraw();
    return;
  }
  if (!appState.selectedItem || appState.selectedItem.kind !== 'obj') return;
  pushUndo();
  const o = {
    ...appState.selectedItem.item,
    id: newUniqueId(),
    x: appState.selectedItem.item.x + 14,
    y: appState.selectedItem.item.y + 14,
    link: '',
  };
  appState.currentMap.objs.push(o);
  appState.selectedItem = { kind: 'obj', item: o };
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

/** Supprime l’élément, le tracé ou les éléments sélectionnés. */
export function deleteSelection() {
  if (!appState.selectedItem) return;
  pushUndo();
  if (appState.selectedItem.kind === 'multi') {
    const L = appState.selectedItem.items;
    appState.currentMap.objs = appState.currentMap.objs.filter((o) => !L.includes(o));
  } else if (appState.selectedItem.kind === 'obj')
    appState.currentMap.objs = appState.currentMap.objs.filter((o) => o !== appState.selectedItem.item);
  else appState.currentMap.paths = appState.currentMap.paths.filter((p) => p !== appState.selectedItem.path);
  appState.selectedItem = null;
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

/**
 * Boutons qui modifient l’élément, le tracé ou la zone sélectionnés.
 * Renvoie true pour redessiner le panneau et la carte, false si c’est déjà fait, undefined si le bouton n’est pas de cette famille.
 */
export function selectionButtons(a: string, v: string): boolean | undefined {
  switch (a) {
    case 'o-font':
      editSelectedItem((o) => (o.font = v));
      return true;
    case 'o-col':
      // un nom recoloré à la main garde sa couleur au lieu de celle que le style donne à son type
      editSelectedItem((o) => {
        o.col = v;
        // le type reste connu : le nom obéit toujours au choix des noms affichés
        o.handColor = true;
      });
      return true;
    case 'o-dup':
      duplicateSelection();
      return false;
    case 'o-turn-left':
      turnSelectedItem(-1);
      return true;
    case 'o-turn-right':
      turnSelectedItem(1);
      return true;
    case 'o-mirror':
      mirrorSelectedItem();
      return true;
    case 'sel-close':
      if (appState.selectedItem && appState.selectedItem.shapeEdit) leaveShapeMode();
      appState.selectedItem = null;
      return true;
    case 'o-front': {
      pushUndo();
      appState.currentMap.objs = appState.currentMap.objs.filter((o) => o !== appState.selectedItem.item);
      appState.currentMap.objs.push(appState.selectedItem.item);
      markMapModified();
      requestMapRedraw();
      return true;
    }
    case 'o-del':
    case 'p-del':
      deleteSelection();
      return false;
    case 'm-copy':
      copyZone();
      return false;
    case 'm-big':
    case 'm-small':
      if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
        pushUndo();
        const f2 = a === 'm-big' ? 1.15 : 1 / 1.15;
        for (const o of appState.selectedItem.items) {
          if (o.t === 'text') o.size = Math.round(o.size * f2);
          else o.s = Math.round((o.s || 1) * f2 * 100) / 100;
        }
        markMapModified();
        requestMapRedraw();
      }
      return false;
    case 'm-var':
      $('#sbVar').click();
      return false;
    case 'o-type':
      editSelectedItem((o) => (o.t = v));
      return true;
    case 'o-population':
      editSelectedItem((o) => (v && v !== 'normale' ? (o.population = v) : delete o.population));
      return true;
    case 'o-roof':
      editSelectedItem((block) => (v ? (block.roofColor = v) : delete block.roofColor));
      return true;
    case 'o-house-roof':
      editSelectedItem((house) => (v ? (house.houseRoof = v) : delete house.houseRoof));
      return true;
    case 'o-roof-all':
      editSelectedItem((block) => paintAllBlockRoofs(blockRoofColorOf(block, appState.currentMap.blockRoofColor)));
      return true;
    case 'o-port':
      editSelectedItem((o) => (v ? (o.port = v) : delete o.port));
      return true;
    case 'o-mood':
      editSelectedItem((o) => (v ? (o.mood = v) : delete o.mood));
      return true;
    case 'o-monster-style':
      editSelectedItem((o) => (v ? (o.monsterStyle = v) : delete o.monsterStyle));
      return true;
    case 'o-monster-color':
      editSelectedItem((o) => (v ? (o.monsterColor = v) : delete o.monsterColor));
      return true;
    case 'o-role':
      editSelectedItem((o) => (v ? (o.role = v) : delete o.role));
      return true;
    case 'p-rev':
      editSelectedItem((p) => p.pts.reverse());
      return true;
    case 'p-quay-kind':
      editSelectedItem((path) => (path.quayKind = v));
      return true;
    case 'p-quay-all':
      giveQuayKindToWholeHarbor();
      return true;
    case 'p-street-kind':
      editSelectedItem((path) => giveStreetKind(path, v));
      return true;
    case 'p-street-all':
      giveStreetKindToSameType();
      return true;
    case 'p-crossing-kind':
      giveCrossingKindToSelection(v);
      return true;
    case 'p-crossing-all':
      giveCrossingKindToAllSeaRoutes();
      return true;
    case 'p-wall-style': {
      const wall = selectedWall();
      if (wall) editSelectedItem(() => giveWallStyle(wall, v));
      return true;
    }
    case 'p-wall-all':
      giveWallStyleToAllWalls(selectedWall()?.wallStyle);
      return true;
    case 'p-part':
      if (appState.selectedItem && appState.selectedItem.kind === 'path') {
        appState.selectedItem.portionMode = v === '1';
        // le réglage suivant repart de la forme actuelle, sur la partie qu'on va choisir ou sur tout le tracé
        delete appState.selectedItem.sinuosity;
      }
      return true;
    case 'p-shape':
      enterShapeMode();
      return true;
    case 'p-shape-done':
      leaveShapeMode();
      return true;
    case 'p-shape-reset':
      resetShapeToEntry();
      return false;
    case 'p-tap':
      editSelectedItem((p) => (p.taper = p.taper === false));
      return true;
    case 'o-heraldry':
      toggleHeraldryGallery(appState.selectedItem.item);
      return true;
    case 'o-emblem':
      editSelectedItem((place) => chooseEmblem(place, v));
      return false;
    case 'o-banner':
      editSelectedItem((place) => chooseBanner(place, v));
      return false;
    case 'o-aspects':
      toggleAspectGallery(appState.selectedItem.item);
      return true;
    case 'o-aspect':
      editSelectedItem((item) => chooseAspect(item, +v));
      return false;
    case 'o-mk':
      cityMapOf(appState.selectedItem.item);
      return false;
    case 'o-open': {
      const c = appState.savedMaps.find((x) => x.id === appState.selectedItem.item.link);
      if (c) openMap(c);
      return false;
    }
    case 'edit-last':
      if (appState.lastPlacedItem && appState.currentMap.objs.includes(appState.lastPlacedItem)) {
        const o = appState.lastPlacedItem;
        setTool('main');
        appState.selectedItem = { kind: 'obj', item: o };
        renderOptionsPanel();
        requestMapRedraw();
        const li = appState.optionsPanelEl.querySelector('[data-act=o-label]');
        if (li) li.focus();
      } else toast("Posez d'abord un élément sur la carte");
      return false;
  }
  return undefined;
}
