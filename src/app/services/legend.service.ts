/**
 * legend.service
 * Réglages de la légende : l'afficher ou non, choisir ses lignes.
 * Quand la légende prend le coin bas droit, la rose des vents qui s'y trouve passe dans le coin bas gauche,
 * et revient à droite quand on retire la légende.
 */
import { appState } from '../core/state.js';
import { compassRadius, legendCornerBox } from '../drawing/legend/legend.drawing.js';
import { currentMapLayout } from '../models/layout.model.js';
import { COMPASS_ROSE_INSET } from './generators/world/world-labels.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';

/** Écart toléré pour reconnaître une rose des vents rangée dans le coin gauche. */
const SNAPPED_COMPASS_TOLERANCE = 1;

/** Rectangle de la légende telle qu'elle est réglée maintenant, ou null si elle n'est pas affichée. */
function currentLegendBox() {
  // avant la mise en place de la carte à l'écran, rien pour mesurer les textes : on ne range rien
  if (!currentMapLayout().legend || !appState.canvasCtx) return null;
  const map = appState.currentMap;
  return legendCornerBox(appState.canvasCtx, map.w * appState.cellSize, map.h * appState.cellSize);
}

/**
 * Range les roses des vents après un changement de la légende (`legendWasShown` : affichée avant).
 * Une rose couverte par la légende passe dans le coin bas gauche, à la même hauteur ;
 * sans légende, une rose rangée là par la légende retourne dans le coin bas droit.
 */
function moveCompassesAwayFromLegend(legendWasShown: boolean) {
  const boxAfter = currentLegendBox(),
    mapWidth = appState.currentMap.w * appState.cellSize;
  for (const place of appState.currentMap.objs) {
    if (place.t !== 'rose') continue;
    const radius = compassRadius(place),
      wasMovedLeft = legendWasShown && Math.abs(place.x - COMPASS_ROSE_INSET) < SNAPPED_COMPASS_TOLERANCE,
      isCovered =
        boxAfter &&
        place.x + radius > boxAfter.left &&
        place.x - radius < boxAfter.right &&
        place.y + radius > boxAfter.top &&
        place.y - radius < boxAfter.bottom;
    if (isCovered) place.x = COMPASS_ROSE_INSET;
    else if (!boxAfter && wasMovedLeft) place.x = mapWidth - COMPASS_ROSE_INSET;
  }
}

/** Change un réglage de la légende (une seule étape d'annulation), puis range la rose des vents. */
function changeLegend(applyChange: (layout: Record<string, unknown>) => void) {
  const map = appState.currentMap;
  if (!map) return;
  pushUndo();
  const legendWasShown = currentLegendBox() !== null;
  if (!map.lay) map.lay = {};
  applyChange(map.lay);
  moveCompassesAwayFromLegend(legendWasShown);
  markMapModified();
  requestMapRedraw();
}

/**
 * À l'ouverture d'une carte : si sa légende est affichée (carte enregistrée avant que la rose
 * ne se range toute seule), la rose des vents qu'elle couvre passe dans le coin bas gauche.
 */
export function keepCompassClearOfLegend() {
  if (!appState.currentMap || !currentMapLayout().legend) return;
  const positionsBefore = appState.currentMap.objs.map((place) => place.x).join();
  moveCompassesAwayFromLegend(true);
  if (appState.currentMap.objs.map((place) => place.x).join() !== positionsBefore) markMapModified();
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
