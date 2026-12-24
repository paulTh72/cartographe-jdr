/**
 * style.service
 * Changement du style de rendu de la carte ouverte.
 */
import { appState } from '../core/state.js';
import { useStyle } from '../core/render-style.js';
import { loadLetteringFonts } from '../core/map-fonts.js';
import { LETTERINGS } from '../models/lettering.model.js';
import { STYLES } from '../models/style.model.js';
import { pushUndo } from './history.service.js';
import { matchCityDecorToStyle } from './pirate-city-decor.service.js';
import { renderRegion } from './terrain-render.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { toast } from '../shared/toast.service.js';

/** Style de la carte ouverte. */
export const styleOf = (m = appState.currentMap) => (m && STYLES[m.style] ? m.style : 'aquarelle');

/** Icônes des lieux de la carte : illustrées ou en blason. */
export function setIcons(v: string) {
  if (!appState.currentMap) return;
  const nv = v === 'blason' ? 'blason' : '';
  if ((appState.currentMap.icons || '') === nv) return;
  pushUndo();
  appState.currentMap.icons = nv;
  markMapModified();
  requestMapRedraw();
  toast(nv ? 'Lieux en blasons' : 'Lieux illustrés');
}

/** Applique un style à la carte ouverte et la redessine entièrement. */
export function setStyle(id: string) {
  if (!appState.currentMap || !STYLES[id] || styleOf() === id) return;
  pushUndo();
  matchCityDecorToStyle(appState.currentMap, styleOf(), id);
  appState.currentMap.style = id === 'aquarelle' ? '' : id;
  // le style Brigandine va avec son cadre en damier (modifiable dans la mise en page)
  if (id === 'brigandine') appState.currentMap.lay = { ...(appState.currentMap.lay || {}), border: 'damier', cart: true };
  // le style peint va avec sa bordure rouge et or
  if (id === 'dnd_atlas') appState.currentMap.lay = { ...(appState.currentMap.lay || {}), border: 'rouge' };
  useStyle(id);
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  markMapModified();
  requestMapRedraw();
  toast('Style : ' + STYLES[id].name);
}

/** Choisit l'écriture des noms de la carte ouverte ; '' reprend celle de son style. */
export function setLettering(id: string) {
  const map = appState.currentMap;
  if (!map || (id && !LETTERINGS[id]) || (map.lettering || '') === id) return;
  pushUndo();
  if (id) map.lettering = id;
  else delete map.lettering;
  markMapModified();
  requestMapRedraw();
  // la carte est redessinée une seconde fois quand les polices de l'écriture sont arrivées
  if (id) loadLetteringFonts([LETTERINGS[id]]).then(requestMapRedraw);
  toast('Écriture : ' + (id ? LETTERINGS[id].name : 'celle du style'));
}
