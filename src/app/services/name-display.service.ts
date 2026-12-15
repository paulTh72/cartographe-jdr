/**
 * name-display.service
 * Choix des noms affichés sur la carte du monde : on masque ou on remet une famille de noms
 * (mers, forêts, montagnes…), pour une carte moins chargée. Le choix est enregistré avec la carte.
 */
import { appState } from '../core/state.js';
import { currentMapLayout } from '../models/layout.model.js';
import type { NameGroup } from '../models/name-groups.model.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';

/** Affiche ou masque des familles de noms (une seule étape d'annulation). */
export function setNameGroupsShown(groups: NameGroup[], shown: boolean) {
  const map = appState.currentMap;
  if (!map) return;
  pushUndo();
  const hiddenNames = new Set<string>(currentMapLayout().hiddenNames);
  for (const group of groups) {
    if (shown) hiddenNames.delete(group);
    else hiddenNames.add(group);
  }
  if (!map.lay) map.lay = {};
  map.lay.hiddenNames = [...hiddenNames];
  // un nom masqué ne reste pas sélectionné : on ne pourrait plus le voir ni le déplacer
  appState.selectedItem = null;
  markMapModified();
  requestMapRedraw();
}
