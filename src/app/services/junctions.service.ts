/**
 * junctions.service
 * Raccords automatiques à la fin d'un tracé, pour des cartes propres :
 *  - une rivière qui en rencontre une autre s'y jette (affluent coupé au point de rencontre) ;
 *  - une rivière qui finit près de la mer ou d'un lac va jusqu'à l'eau ;
 *  - une route ou un chemin qui finit près d'une route, d'un chemin ou d'une ville s'y raccorde ;
 *  - un pont est posé à chaque croisement entre une route et une rivière (ou un canal).
 */
import { appState } from '../core/state.js';
import { round1, segmentIntersection, newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { toolOptions } from '../models/editor.model.js';
import { WATER_PATHS } from '../models/path.model.js';
import { isWater } from '../models/terrain.model.js';
import { nearestPointOnPaths } from './placement.service.js';

const ROADS = ['route', 'chemin'];

/** Distance de raccord, en unités de carte (au moins 10, environ 16 pixels à l'écran). */
const snapD = () => Math.max(10, 16 / appState.viewport.s);

/**
 * Où couper une rivière qu'on vient de tracer pour en faire un affluent : le premier croisement
 * avec une autre rivière qui tombe dans la fin du tracé (on a « débordé » sur la rivière visée).
 * Les croisements au départ (tracé qui part d'une rivière) ou au milieu (on la traverse exprès)
 * sont ignorés : couper là ne laisserait qu'un petit bout de la rivière dessinée.
 */
function junctionCut(pts, types, self, D) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = at[at.length - 1],
    tail = Math.max(3 * D, 0.3 * L);
  let best = null;
  for (const q of appState.currentMap.paths) {
    if (q === self || !types.includes(q.t)) continue;
    for (let i = 1; i < pts.length; i++)
      for (let j = 1; j < q.pts.length; j++) {
        const X = segmentIntersection(pts[i - 1], pts[i], q.pts[j - 1], q.pts[j]);
        if (!X) continue;
        const a = at[i - 1] + Math.hypot(X.x - pts[i - 1][0], X.y - pts[i - 1][1]);
        if (a < Math.max(D, 0.15 * L) || L - a > tail) continue;
        if (!best || a < best.a) best = { i, x: X.x, y: X.y, a, q };
      }
  }
  return best;
}

/** Point d'eau (mer, lac) le plus proche de (x, y) dans un rayon donné. */
function nearestWater(x, y, rad) {
  const CS = appState.cellSize,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    cx = Math.floor(x / CS),
    cy = Math.floor(y / CS),
    R = Math.ceil(rad / CS);
  let best = null;
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      const nx = cx + dx,
        ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || !isWater(appState.currentMap.cells[ny * W + nx])) continue;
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
  for (const o of appState.currentMap.objs) {
    if (o.t === 'text' || !assetDefinition(o.t)) continue;
    const d = Math.hypot(o.x - x, o.y - y);
    if (d <= rad && (!best || d < best.d)) best = { x: o.x, y: o.y, d };
  }
  return best;
}

/** Croisements d'un tracé avec les tracés des types donnés. */
function crossingsOf(p, types) {
  const out = [];
  for (const q of appState.currentMap.paths) {
    if (q === p || !types.includes(q.t)) continue;
    for (let i = 1; i < p.pts.length; i++)
      for (let j = 1; j < q.pts.length; j++) {
        const X = segmentIntersection(p.pts[i - 1], p.pts[i], q.pts[j - 1], q.pts[j]);
        if (X) out.push({ x: X.x, y: X.y, roadAng: ROADS.includes(p.t) ? X.aA : X.aB });
      }
  }
  return out;
}

/** Pose un pont à chaque croisement route / rivière qui n'en a pas encore. */
function bridges(p) {
  const types = ROADS.includes(p.t) ? WATER_PATHS : WATER_PATHS.includes(p.t) ? ROADS : null;
  if (!types || appState.currentMap.kind !== 'world') return 0;
  let n = 0;
  for (const X of crossingsOf(p, types)) {
    if (appState.currentMap.objs.some((o) => (o.t === 'pont' || o.t === 'gue') && Math.hypot(o.x - X.x, o.y - X.y) < 14)) continue;
    appState.currentMap.objs.push({ id: newUniqueId(), t: 'pont', x: round1(X.x), y: round1(X.y), r: X.roadAng, s: 1, v: Math.random(), label: '', note: '', auto: true });
    n++;
  }
  return n;
}

/** Largeur dessinée d'une rivière près de (x, y). */
function riverWidthAt(q, x, y) {
  const P = q.pts,
    n = P.length;
  let k = 0,
    bd = Infinity;
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(P[i][0] - x, P[i][1] - y);
    if (d < bd) {
      bd = d;
      k = i;
    }
  }
  if (Array.isArray(q.wd) && q.wd.length === n) return { k, w: q.wd[k] };
  return { k, w: (0.8 + (k / Math.max(1, n - 1)) * 1.9) * (q.w || 1) };
}

/**
 * Largeur automatique d'une rivière tracée à la main : fine à la source, elle s'élargit avec la
 * longueur du cours. Si elle se jette dans une autre rivière, elle reste plus étroite qu'elle ;
 * si elle est plus abondante, c'est la rivière qui la reçoit qui grossit en aval de la confluence.
 */
function autoWidth(p, into) {
  const pts = p.pts,
    n = pts.length,
    U = appState.cellSize * Math.max(1, Math.round(16 / appState.cellSize)),
    at = [0];
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = at[n - 1] || 1,
    k = toolOptions.pathWidth || 1;
  let wEnd = Math.min(6, 0.6 + 0.9 * Math.log2(1 + L / (5 * U))) * k;
  if (into) {
    const { k: j, w: tw } = riverWidthAt(into.q, into.x, into.y),
      q = into.q;
    if (wEnd > tw * 0.8) {
      // la rivière qui reçoit grossit à partir de la confluence (débits qui s'ajoutent)
      const m = q.pts.length;
      if (!(Array.isArray(q.wd) && q.wd.length === m))
        q.wd = q.pts.map((_, i) => Math.round((0.8 + (i / Math.max(1, m - 1)) * 1.9) * (q.w || 1) * 100) / 100);
      const grown = Math.min(7, Math.hypot(tw, wEnd));
      for (let i = j; i < m; i++) q.wd[i] = Math.round(Math.max(q.wd[i], grown * Math.min(1, 0.6 + (i - j) * 0.2)) * 100) / 100;
      q.w = Math.round((q.wd[m - 1] / 2.7) * 100) / 100;
      wEnd = Math.min(wEnd, Math.max(tw, grown) * 0.8);
    }
  }
  const w0 = Math.min(0.55 * k, wEnd * 0.5);
  p.wd = at.map((a) => Math.round((w0 + (wEnd - w0) * Math.sqrt(a / L)) * 100) / 100);
  p.w = Math.round((wEnd / 2.7) * 100) / 100;
}

/**
 * Ajuste un tracé qu'on vient de finir et pose les ponts.
 * Renvoie un petit compte rendu à afficher (ou une chaîne vide).
 */
export function finishTrace(p) {
  if (toolOptions.autoConnectPaths === false) return '';
  const msgs = [];
  const D = snapD();
  if (p.t === 'riviere' && appState.currentMap.kind === 'world') {
    // tracé parti d'une rivière vers l'amont : on le retourne, il s'y jette
    {
      const a = p.pts[0],
        b = p.pts[p.pts.length - 1],
        onA = nearestPointOnPaths(a[0], a[1], ['riviere']),
        onB = nearestPointOnPaths(b[0], b[1], ['riviere']);
      if (onA && onA.p !== p && onA.d <= D && !(onB && onB.p !== p && onB.d <= D) && !nearestWater(b[0], b[1], D * 1.6))
        p.pts.reverse();
    }
    let into = null;
    // affluent : la rivière s'arrête là où, en fin de tracé, elle rencontre une autre rivière
    const X = junctionCut(p.pts, ['riviere'], p, D);
    if (X) {
      p.pts = [...p.pts.slice(0, X.i), [round1(X.x), round1(X.y)]];
      into = { q: X.q, x: X.x, y: X.y };
      msgs.push('affluent raccordé');
    } else {
      const end = p.pts[p.pts.length - 1],
        on = nearestPointOnPaths(end[0], end[1], ['riviere']);
      const other = on && on.p !== p && on.d <= D ? on : null;
      if (other) {
        p.pts.push([round1(other.x), round1(other.y)]);
        into = { q: other.p, x: other.x, y: other.y };
        msgs.push('affluent raccordé');
      } else {
        // embouchure : prolonge jusqu'à la mer ou au lac tout proche
        const w = nearestWater(end[0], end[1], D * 1.6);
        if (w && w.d > 1) {
          p.pts.push([round1(w.x), round1(w.y)]);
          msgs.push('embouchure');
        }
      }
    }
    autoWidth(p, into);
  }
  if (ROADS.includes(p.t)) {
    // raccords aux deux bouts : route ou chemin existant, sinon lieu proche
    for (const atEnd of [false, true]) {
      const q = atEnd ? p.pts[p.pts.length - 1] : p.pts[0],
        on = nearestPointOnPaths(q[0], q[1], ROADS);
      let tgt = on && on.p !== p && on.d <= D && on.d > 0.5 ? on : null;
      const pl = nearestPlace(q[0], q[1], D * 1.3);
      if (pl && (!tgt || pl.d < tgt.d) && pl.d > 0.5) tgt = pl;
      if (tgt) {
        if (atEnd) p.pts.push([round1(tgt.x), round1(tgt.y)]);
        else p.pts.unshift([round1(tgt.x), round1(tgt.y)]);
      }
    }
  }
  const nb = bridges(p);
  if (nb) msgs.push(nb + ' pont' + (nb > 1 ? 's' : '') + ' posé' + (nb > 1 ? 's' : ''));
  return msgs.join(', ');
}
