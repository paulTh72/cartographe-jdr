/**
 * style.service
 * Changement du style de rendu de la carte ouverte.
 */
import { state } from '../core/state.js';
import { useStyle } from '../core/render-style.js';
import { STYLES } from '../models/style.model.js';
import { pushUndo } from './history.service.js';
import { renderRegion } from './terrain-render.service.js';
import { requestRedraw } from './scene.service.js';
import { markModified } from './storage.service.js';
import { toast } from '../shared/toast.service.js';

/** Style de la carte ouverte. */
export const styleOf = (m = state.map) => (m && STYLES[m.style] ? m.style : 'aquarelle');

/** Icônes des lieux de la carte : illustrées ou en blason. */
export function setIcons(v: string) {
  if (!state.map) return;
  const nv = v === 'blason' ? 'blason' : '';
  if ((state.map.icons || '') === nv) return;
  pushUndo();
  state.map.icons = nv;
  markModified();
  requestRedraw();
  toast(nv ? 'Lieux en blasons' : 'Lieux illustrés');
}

/** Applique un style à la carte ouverte et la redessine entièrement. */
export function setStyle(id: string) {
  if (!state.map || !STYLES[id] || styleOf() === id) return;
  pushUndo();
  state.map.style = id === 'aquarelle' ? '' : id;
  // le style Brigandine va avec son cadre en damier (modifiable dans la mise en page)
  if (id === 'brigandine') state.map.lay = { ...(state.map.lay || {}), border: 'damier', cart: true };
  // le style peint va avec sa bordure rouge et or
  if (id === 'dnd_atlas') state.map.lay = { ...(state.map.lay || {}), border: 'rouge' };
  useStyle(id);
  renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
  markModified();
  requestRedraw();
  toast('Style : ' + STYLES[id].name);
}
