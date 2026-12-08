/**
 * notes.service
 * Annotations MJ (gomme).
 */
import { st } from '../core/state.js';
import { distPoly } from '../core/utils/math.util.js';

export function eraseNotes(w, rad) {
  if (!st.M.notes || !st.M.notes.length) return false;
  const n0 = st.M.notes.length;
  st.M.notes = st.M.notes.filter((n) => {
    if (n.t === 'circle')
      return Math.abs(Math.hypot(w.x - n.x, w.y - n.y) - n.r) > rad && Math.hypot(w.x - n.x, w.y - n.y) > rad;
    if (n.t === 'note')
      return !(w.x > n.x - rad && w.x < n.x + 150 + rad && w.y > n.y - rad && w.y < n.y + 40 + rad);
    return distPoly(w.x, w.y, n.t === 'zone' ? n.pts.concat([n.pts[0]]) : n.pts) > rad;
  });
  return st.M.notes.length !== n0;
}
