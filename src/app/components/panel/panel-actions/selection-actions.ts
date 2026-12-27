/**
 * selection-actions
 * Ce que l’on peut faire de l’élément, du tracé ou de la zone sélectionnés : tourner, copier, supprimer…
 * Les boutons du panneau qui s’en servent sont dans `selection-buttons.ts`.
 */
import { type BlockRoofColor, CITY_BLOCK_TYPE } from '../../../models/city-block.model.js';
import { foldPanel } from '../phone-sheet.js';
import { selectPlacedItem, setPlaying } from '../../toolbar/toolbar.component.js';
import { appState } from '../../../core/state.js';
import { newUniqueId } from '../../../core/utils/math.util.js';
import { pushUndo } from '../../../services/history.service.js';
import { openMapBehindLoadingScreen } from '../../../services/maps.service.js';
import { anchorPointsExcept, waterTestFor } from '../../../services/path-surroundings.service.js';
import {
  applySinuosity,
  restrictSinuosityToBox,
  startSinuosityEdit,
} from '../../../services/path-sinuosity.service.js';
import { leaveShapeMode } from '../../../services/path-shape/path-shape-mode.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { canBeMirrored } from '../../../drawing/mirror.drawing.js';
import { toast } from '../../../shared/toast.service.js';
import { renderOptionsPanel } from '../panel.component.js';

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

/** Ferme la sélection. */
export function closeSelection() {
  if (appState.selectedItem?.shapeEdit) leaveShapeMode();
  appState.selectedItem = null;
}

/** Passe l'élément sélectionné devant tous les autres. */
export function bringSelectedItemToFront() {
  pushUndo();
  const map = appState.currentMap,
    { item } = appState.selectedItem;
  map.objs = map.objs.filter((other) => other !== item);
  map.objs.push(item);
  markMapModified();
  requestMapRedraw();
}

/** Agrandit (ou rapetisse) tous les éléments de la zone sélectionnée. */
export function resizeSelectedZone(factor: number) {
  if (appState.selectedItem?.kind !== 'multi') return;
  pushUndo();
  for (const item of appState.selectedItem.items) {
    if (item.t === 'text') item.size = Math.round(item.size * factor);
    else item.s = Math.round((item.s || 1) * factor * 100) / 100;
  }
  markMapModified();
  requestMapRedraw();
}

/** Règle la sinuosité sur une partie du tracé, à choisir avec un cadre, ou sur tout le tracé. */
export function setPathPortionMode(isPortionOnly: boolean) {
  if (appState.selectedItem?.kind !== 'path') return;
  appState.selectedItem.portionMode = isPortionOnly;
  // le réglage suivant repart de la forme actuelle, sur la partie qu'on va choisir ou sur tout le tracé
  delete appState.selectedItem.sinuosity;
}

/** Ouvre la carte reliée au lieu sélectionné. */
export function openLinkedMap() {
  const linkedMap = appState.savedMaps.find((map) => map.id === appState.selectedItem.item.link);
  if (linkedMap) openMapBehindLoadingScreen(linkedMap);
}

/** Sélectionne le dernier élément posé, prêt à être nommé. */
export function editLastPlacedItem() {
  const { currentMap, lastPlacedItem, optionsPanelEl } = appState;
  if (!lastPlacedItem || !currentMap.objs.includes(lastPlacedItem)) {
    toast("Posez d'abord un élément sur la carte");
    return;
  }
  selectPlacedItem(lastPlacedItem);
  foldPanel(false);
  optionsPanelEl.querySelector('[data-act=o-label]')?.focus();
}

/** Quitte le mode Jouer pour modifier le lieu qu'on y lisait. */
export function editPlayedPlace() {
  const place = appState.selectedItem.item;
  setPlaying(false);
  selectPlacedItem(place);
}
