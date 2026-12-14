/**
 * legend.service
 * Réglages de la légende : l'afficher ou non, choisir ses lignes.
 * Quand la légende prend le coin bas droit, la rose des vents qui s'y trouve passe à sa gauche,
 * et y revient quand on la retire.
 */
import { appState } from '../core/state.js';
import { compassRadius, COMPASS_GAP, legendCornerBox } from '../drawing/legend/legend.drawing.js';
import { currentMapLayout } from '../models/layout.model.js';
import { COMPASS_ROSE_INSET } from './generators/world/world-labels.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';

/** Écart toléré pour reconnaître une rose des vents rangée à gauche de la légende. */
const SNAPPED_COMPASS_TOLERANCE = 1;

/** Rectangle de la légende telle qu'elle est réglée maintenant, ou null si elle n'est pas affichée. */
function currentLegendBox() {
  if (!currentMapLayout().legend) return null;
  const map = appState.currentMap;
  return legendCornerBox(appState.canvasCtx, map.w * appState.cellSize, map.h * appState.cellSize);
}

/** Abscisse d'une rose des vents rangée juste à gauche de la légende. */
function compassXBeside(box: { left: number }, radius: number): number {
  return box.left - radius - COMPASS_GAP;
}

/**
 * Range les roses des vents après un changement de la légende (`boxBefore` : sa place avant).
 * Une rose couverte par la légende, ou déjà rangée à côté d'elle, se met à sa gauche ;
 * sans légende, une rose qui y était rangée retourne dans le coin.
 */
function placeCompassesBesideLegend(boxBefore: { left: number } | null) {
  const boxAfter = currentLegendBox(),
    mapWidth = appState.currentMap.w * appState.cellSize;
  for (const place of appState.currentMap.objs) {
    if (place.t !== 'rose') continue;
    const radius = compassRadius(place),
      wasBeside = boxBefore && Math.abs(place.x - compassXBeside(boxBefore, radius)) < SNAPPED_COMPASS_TOLERANCE,
      isCovered =
        boxAfter &&
        place.x + radius > boxAfter.left &&
        place.x - radius < boxAfter.right &&
        place.y + radius > boxAfter.top &&
        place.y - radius < boxAfter.bottom;
    if (boxAfter && (wasBeside || isCovered)) place.x = compassXBeside(boxAfter, radius);
    else if (!boxAfter && wasBeside) place.x = mapWidth - COMPASS_ROSE_INSET;
  }
}

/** Change un réglage de la légende (une seule étape d'annulation), puis range la rose des vents. */
function changeLegend(applyChange: (layout: Record<string, unknown>) => void) {
  const map = appState.currentMap;
  if (!map) return;
  pushUndo();
  const boxBefore = currentLegendBox();
  if (!map.lay) map.lay = {};
  applyChange(map.lay);
  placeCompassesBesideLegend(boxBefore);
  markMapModified();
  requestMapRedraw();
}

/** Affiche ou masque la légende. */
export function setLegendShown(shown: boolean) {
  changeLegend((layout) => (layout.legend = shown));
}

/** Montre ou masque des lignes de la légende (clés comme `terrain:f`). */
export function setLegendEntriesShown(keys: string[], shown: boolean) {
  changeLegend((layout) => {
    const hidden = new Set(currentMapLayout().legendHidden);
    for (const key of keys) {
      if (shown) hidden.delete(key);
      else hidden.add(key);
    }
    layout.legendHidden = [...hidden];
  });
}
