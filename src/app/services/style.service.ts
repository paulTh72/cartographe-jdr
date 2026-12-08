/**
 * style.service
 * Changement du style de rendu de la carte ouverte.
 */
import { st } from '../core/state.js';
import { useStyle } from '../core/render-style.js';
import { STYLES } from '../models/style.model.js';
import { pushUndo } from './history.service.js';
import { renderRegion } from './terrain-render.service.js';
import { req } from './scene.service.js';
import { touch } from './storage.service.js';
import { toast } from '../shared/toast.service.js';

/** Style de la carte ouverte. */
export const styleOf = (m = st.M) => (m && STYLES[m.style] ? m.style : 'aquarelle');

/** Icônes des lieux de la carte : illustrées ou en blason. */
export function setIcons(v: string) {
  if (!st.M) return;
  const nv = v === 'blason' ? 'blason' : '';
  if ((st.M.icons || '') === nv) return;
  pushUndo();
  st.M.icons = nv;
  touch();
  req();
  toast(nv ? 'Lieux en blasons' : 'Lieux illustrés');
}

/** Applique un style à la carte ouverte et la redessine entièrement. */
export function setStyle(id: string) {
  if (!st.M || !STYLES[id] || styleOf() === id) return;
  pushUndo();
  st.M.style = id === 'aquarelle' ? '' : id;
  // le style Brigandine va avec son cadre en damier (modifiable dans la mise en page)
  if (id === 'brigandine') st.M.lay = { ...(st.M.lay || {}), border: 'damier', cart: true };
  // le style peint va avec sa bordure rouge et or
  if (id === 'dnd_atlas') st.M.lay = { ...(st.M.lay || {}), border: 'rouge' };
  useStyle(id);
  renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
  touch();
  req();
  toast('Style : ' + STYLES[id].name);
}
