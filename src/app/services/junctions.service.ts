/**
 * junctions.service
 * Raccords automatiques à la fin d'un tracé, pour des cartes propres :
 *  - une rivière qui en rencontre une autre s'y jette (affluent coupé au point de rencontre) ;
 *  - une rivière qui finit près de la mer ou d'un lac va jusqu'à l'eau ;
 *  - une route ou un chemin qui finit près d'une route, d'un chemin ou d'une ville s'y raccorde ;
 *  - un pont est posé à chaque croisement entre une route et une rivière (ou un canal).
 */
import { st } from '../core/state.js';
import { r1, segX, uid } from '../core/utils/math.util.js';
import { defOf } from '../drawing/assets.js';
import { opt } from '../models/editor.model.js';
import { WATER_PATHS } from '../models/path.model.js';
import { isW } from '../models/terrain.model.js';
import { nearestOn } from './placement.service.js';

const ROADS = ['route', 'chemin'];

/** Distance de raccord, en unités de carte (au moins 10, environ 16 pixels à l'écran). */
const snapD = () => Math.max(10, 16 / st.view.s);

/** Premier croisement du tracé `pts` avec un tracé des types donnés : indice du segment et point. */
function firstCrossing(pts, types, self) {
  let best = null;
  for (const q of st.M.paths) {
    if (q === self || !types.includes(q.t)) continue;
    for (let i = 1; i < pts.length; i++)
      for (let j = 1; j < q.pts.length; j++) {
        const X = segX(pts[i - 1], pts[i], q.pts[j - 1], q.pts[j]);
        if (!X) continue;
        // on ignore un contact au tout début (tracé qui part d'une rivière)
        if (i === 1 && Math.hypot(X.x - pts[0][0], X.y - pts[0][1]) < 2) continue;
        if (!best || i < best.i || (i === best.i && Math.hypot(X.x - pts[i - 1][0], X.y - pts[i - 1][1]) < best.d))
          best = { i, x: X.x, y: X.y, d: Math.hypot(X.x - pts[i - 1][0], X.y - pts[i - 1][1]) };
      }
  }
  return best;
}

/** Point d'eau (mer, lac) le plus proche de (x, y) dans un rayon donné. */
function nearestWater(x, y, rad) {
  const CS = st.CS,
    W = st.M.w,
    H = st.M.h,
    cx = Math.floor(x / CS),
    cy = Math.floor(y / CS),
    R = Math.ceil(rad / CS);
  let best = null;
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const nx = cx + dx,
        ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || !isW(st.M.cells[ny * W + nx])) continue;
      const px = (nx + 0.5) * CS,
        py = (ny + 0.5) * CS,
        d = Math.hypot(px - x, py - y);
      if (d <= rad && (!best || d < best.d)) best = { x: px, y: py, d };
    }
  return best;
}

/** Lieu habité ou point d'intérêt le plus proche (pour raccorder une route). */
function nearestPlace(x, y, rad) {
  let best = null;
  for (const o of st.M.objs) {
    if (o.t === 'text' || !defOf(o.t)) continue;
    const d = Math.hypot(o.x - x, o.y - y);
    if (d <= rad && (!best || d < best.d)) best = { x: o.x, y: o.y, d };
  }
  return best;
}

/** Croisements d'un tracé avec les tracés des types donnés. */
function crossingsOf(p, types) {
  const out = [];
  for (const q of st.M.paths) {
    if (q === p || !types.includes(q.t)) continue;
    for (let i = 1; i < p.pts.length; i++)
      for (let j = 1; j < q.pts.length; j++) {
        const X = segX(p.pts[i - 1], p.pts[i], q.pts[j - 1], q.pts[j]);
        if (X) out.push({ x: X.x, y: X.y, roadAng: ROADS.includes(p.t) ? X.aA : X.aB });
      }
  }
  return out;
}

/** Pose un pont à chaque croisement route / rivière qui n'en a pas encore. */
function bridges(p) {
  const types = ROADS.includes(p.t) ? WATER_PATHS : WATER_PATHS.includes(p.t) ? ROADS : null;
  if (!types || st.M.kind !== 'world') return 0;
  let n = 0;
  for (const X of crossingsOf(p, types)) {
    if (st.M.objs.some((o) => (o.t === 'pont' || o.t === 'gue') && Math.hypot(o.x - X.x, o.y - X.y) < 14)) continue;
    st.M.objs.push({ id: uid(), t: 'pont', x: r1(X.x), y: r1(X.y), r: X.roadAng, s: 1, v: Math.random(), label: '', note: '', auto: true });
    n++;
  }
  return n;
}

/**
 * Ajuste un tracé qu'on vient de finir et pose les ponts.
 * Renvoie un petit compte rendu à afficher (ou une chaîne vide).
 */
export function finishTrace(p) {
  if (opt.smartTrace === false) return '';
  const msgs = [];
  const D = snapD();
  if (p.t === 'riviere' && st.M.kind === 'world') {
    // affluent : la rivière s'arrête là où elle rencontre une autre rivière
    const X = firstCrossing(p.pts, ['riviere'], p);
    if (X) {
      p.pts = [...p.pts.slice(0, X.i), [r1(X.x), r1(X.y)]];
      msgs.push('affluent raccordé');
    } else {
      const end = p.pts[p.pts.length - 1],
        on = nearestOn(end[0], end[1], ['riviere']);
      const other = on && on.p !== p && on.d <= D ? on : null;
      if (other) {
        p.pts.push([r1(other.x), r1(other.y)]);
        msgs.push('affluent raccordé');
      } else {
        // embouchure : prolonge jusqu'à la mer ou au lac tout proche
        const w = nearestWater(end[0], end[1], D * 1.6);
        if (w && w.d > 1) {
          p.pts.push([r1(w.x), r1(w.y)]);
          msgs.push('embouchure');
        }
      }
    }
  }
  if (ROADS.includes(p.t)) {
    // raccords aux deux bouts : route ou chemin existant, sinon lieu proche
    for (const atEnd of [false, true]) {
      const q = atEnd ? p.pts[p.pts.length - 1] : p.pts[0],
        on = nearestOn(q[0], q[1], ROADS);
      let tgt = on && on.p !== p && on.d <= D && on.d > 0.5 ? on : null;
      const pl = nearestPlace(q[0], q[1], D * 1.3);
      if (pl && (!tgt || pl.d < tgt.d) && pl.d > 0.5) tgt = pl;
      if (tgt) {
        if (atEnd) p.pts.push([r1(tgt.x), r1(tgt.y)]);
        else p.pts.unshift([r1(tgt.x), r1(tgt.y)]);
      }
    }
  }
  const nb = bridges(p);
  if (nb) msgs.push(nb + ' pont' + (nb > 1 ? 's' : '') + ' posé' + (nb > 1 ? 's' : ''));
  return msgs.join(', ');
}
