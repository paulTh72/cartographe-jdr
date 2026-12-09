/**
 * notes.service
 * Annotations MJ (gomme).
 */
import { appState } from '../core/state.js';
import { distToPolyline } from '../core/utils/math.util.js';

export function eraseNotes(w, rad) {
  if (!appState.currentMap.notes || !appState.currentMap.notes.length) return false;
  const n0 = appState.currentMap.notes.length;
  appState.currentMap.notes = appState.currentMap.notes.filter((n) => {
    if (n.t === 'circle')
      return Math.abs(Math.hypot(w.x - n.x, w.y - n.y) - n.r) > rad && Math.hypot(w.x - n.x, w.y - n.y) > rad;
    if (n.t === 'note')
      return !(w.x > n.x - rad && w.x < n.x + 150 + rad && w.y > n.y - rad && w.y < n.y + 40 + rad);
    return distToPolyline(w.x, w.y, n.t === 'zone' ? n.pts.concat([n.pts[0]]) : n.pts) > rad;
  });
  return appState.currentMap.notes.length !== n0;
}
