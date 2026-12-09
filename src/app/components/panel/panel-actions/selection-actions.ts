/**
 * selection-actions
 * Boutons qui modifient l’élément, le tracé ou la zone sélectionnés.
 */
import { setTool } from '../../toolbar/toolbar.component.js';
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { distToPolyline, newUniqueId } from '../../../core/utils/math.util.js';
import { copyZone } from '../../../services/clipboard.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { openMap } from '../../../services/maps.service.js';
import type { MapPath } from '../../../models/map.model.js';
import { SNAP_TO_PATHS } from '../../../services/placement.service.js';
import { CITY_PATH_TYPES, SEA_PATHS, WATER_PATHS, WORLD_PATH_TYPES } from '../../../models/path.model.js';
import { isWater } from '../../../models/terrain.model.js';
import {
  applySinuosity,
  applySoftness,
  restrictSinuosityToBox,
  startSinuosityEdit,
} from '../../../services/path-sinuosity.service.js';
import type { SinuosityEdit } from '../../../services/path-sinuosity.service.js';
import { cityMapOf } from '../../../services/region.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';
import { renderOptionsPanel } from '../panel.component.js';

/** Écart gardé entre une route rendue sinueuse et le bord d'une rivière, en unités de dessin. */
const RIVER_BANK_MARGIN = 1.5;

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

/** Points de la carte qui tiennent un tracé en place : bouts des autres tracés, ponts, gués, barrages, postes-frontière. */
function anchorsOnPath(path: MapPath): number[][] {
  const anchors: number[][] = [];
  for (const other of appState.currentMap.paths)
    if (other !== path && other.pts.length) anchors.push(other.pts[0], other.pts[other.pts.length - 1]);
  for (const item of appState.currentMap.objs) if (SNAP_TO_PATHS[item.t]) anchors.push([item.x, item.y]);
  return anchors;
}

/**
 * Pour un tracé terrestre, dit si un point est dans l'eau : case de mer, de lac ou d'eau, ou lit d'une rivière
 * ou d'un canal. Null pour un tracé d'eau, qui peut aller partout.
 */
function waterTestFor(path: MapPath): ((x: number, y: number) => boolean) | null {
  if (WATER_PATHS.includes(path.t) || SEA_PATHS.includes(path.t)) return null;
  const map = appState.currentMap,
    cellSize = appState.cellSize,
    pathTypes = map.kind === 'world' ? WORLD_PATH_TYPES : CITY_PATH_TYPES,
    rivers = map.paths
      .filter((other) => other !== path && WATER_PATHS.includes(other.t) && other.pts.length > 1)
      .map((river) => ({ points: river.pts, halfWidth: riverHalfWidth(river, pathTypes) }));
  return (x, y) => {
    const cellX = Math.floor(x / cellSize),
      cellY = Math.floor(y / cellSize);
    if (cellX >= 0 && cellY >= 0 && cellX < map.w && cellY < map.h && isWater(map.cells[cellY * map.w + cellX]))
      return true;
    return rivers.some((river) => distToPolyline(x, y, river.points) < river.halfWidth);
  };
}

/** Demi-largeur du lit d'une rivière ou d'un canal, avec une petite marge pour que la route ne le frôle pas. */
function riverHalfWidth(river: MapPath, pathTypes: Record<string, { hw: number }>): number {
  const scale = river.w || 1,
    widest = Array.isArray(river.wd) && river.wd.length ? Math.max(...river.wd) : 0,
    typeWidth = (pathTypes[river.t] ? pathTypes[river.t].hw : 1) * scale;
  return Math.max(widest / 2, typeWidth) + RIVER_BANK_MARGIN;
}

/** Réglage de forme du tracé sélectionné ; au premier mouvement d'un curseur depuis la sélection, il part de sa forme actuelle. */
function selectedPathShapeEdit(): SinuosityEdit | null {
  const selection = appState.selectedItem;
  if (!selection || selection.kind !== 'path') return null;
  if (!selection.sinuosity || selection.sinuosity.path !== selection.path)
    selection.sinuosity = startSinuosityEdit(
      selection.path,
      appState.cellSize,
      anchorsOnPath(selection.path),
      waterTestFor(selection.path),
    );
  return selection.sinuosity;
}

/** Rend le tracé sélectionné plus droit (amount < 0) ou plus sinueux (amount > 0) que lorsqu'on l'a sélectionné. */
export function setSelectedPathSinuosity(amount: number) {
  const edit = selectedPathShapeEdit();
  if (edit) editSelectedItem(() => applySinuosity(edit, amount));
}

/** Adoucit les angles et les crans du tracé sélectionné (raccord entre deux tracés…), de 0 à 100. */
export function setSelectedPathSoftness(softness: number) {
  const edit = selectedPathShapeEdit();
  if (edit) editSelectedItem(() => applySoftness(edit, softness));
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
    anchorsOnPath(selection.path),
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
      editSelectedItem((o) => (o.col = v));
      return true;
    case 'o-dup':
      duplicateSelection();
      return false;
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
    case 'o-port':
      editSelectedItem((o) => (v ? (o.port = v) : delete o.port));
      return true;
    case 'o-role':
      editSelectedItem((o) => (v ? (o.role = v) : delete o.role));
      return true;
    case 'p-rev':
      editSelectedItem((p) => p.pts.reverse());
      return true;
    case 'p-part':
      if (appState.selectedItem && appState.selectedItem.kind === 'path') {
        appState.selectedItem.portionMode = v === '1';
        // le réglage suivant repart de la forme actuelle, sur la partie qu'on va choisir ou sur tout le tracé
        delete appState.selectedItem.sinuosity;
      }
      return true;
    case 'p-tap':
      editSelectedItem((p) => (p.taper = p.taper === false));
      return true;
    case 'o-reroll':
      editSelectedItem((o) => (o.v = Math.random()));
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
