/**
 * rivers.service
 * Rivières automatiques.
 */
import { st } from '../core/state.js';
import { fbm, hh, r1, uid } from '../core/utils/math.util.js';
import { HT, N8, isW } from '../models/terrain.model.js';
import { distFrom } from './editing.service.js';
import { toast } from '../shared/toast.service.js';

export function autoRivers(quiet) {
  const W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    f = Math.max(1, Math.round(16 / st.CS)),
    h = distFrom(isW),
    // graine tirée à chaque appel : un nouveau réseau de rivières à chaque clic
    rs = (Math.random() * 1e6) | 0;
  st.M.paths = st.M.paths.filter((p) => p.auto !== 'river');
  const mask = new Int32Array(W * H).fill(-1),
    src = [];
  for (let i = 0; i < W * H; i++) {
    const c2 = C[i];
    if (isW(c2)) continue;
    if ((c2 === 'm' || c2 === 'a' || c2 === 'h' || c2 === 'v') && hh(i, 7, 13 + rs) < 0.25 / (f * f)) src.push(i);
    else if (h[i] >= 3 * f && hh(i, 8, 13 + rs) < 0.07 / (f * f)) src.push(i);
  }
  // ordre des sources : surtout aléatoire (sinon ce sont toujours les mêmes sommets qui gagnent),
  // avec une légère préférence pour les points éloignés de la mer
  const key = new Map(src.map((i) => [i, h[i] * (0.35 + hh(i, rs, 2))]));
  src.sort((a, b) => key.get(b) - key.get(a));
  let made = 0;
  const maxR = Math.max(2, Math.round((W * H) / (f * f) / 600));
  for (const s0 of src) {
    if (made >= maxR) break;
    if (mask[s0] >= 0) continue;
    let i = s0;
    const seen = new Set([i]),
      path = [i];
    let end = null,
      join = -1;
    for (let k = 0; k < 400 * f; k++) {
      const x = i % W,
        y = (i / W) | 0;
      let best = -1,
        bv = 1e9;
      for (const [dx, dy] of N8) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (seen.has(j) || h[j] > h[i] || (h[j] === h[i] && hh(j, s0 + rs, 9) < 0.6)) continue;
        const v =
          (h[j] - h[i]) * 0.9 +
          (HT[C[j]] || 0) * 0.1 +
          fbm(nx / (4 * f), ny / (4 * f), (s0 + rs) % 997) * 2.2 +
          hh(j, k + rs, 5) * 0.5;
        if (v < bv) {
          bv = v;
          best = j;
        }
      }
      if (best < 0) break;
      seen.add(best);
      path.push(best);
      i = best;
      if (isW(C[i])) {
        end = 'sea';
        break;
      }
      if (mask[i] >= 0) {
        end = 'join';
        join = mask[i];
        break;
      }
    }
    if (!end || path.length < 4 * f) continue;
    made++;
    const pid = uid();
    for (const j of path) if (mask[j] < 0) mask[j] = made;
    const pts = path
      .filter((j, k) => k % f === 0 || k === path.length - 1)
      .map((j) => [
        r1(((j % W) + 0.5) * st.CS + (hh(j, rs, 3) - 0.5) * st.CS * 0.5),
        r1((((j / W) | 0) + 0.5) * st.CS + (hh(j, rs, 4) - 0.5) * st.CS * 0.5),
      ]);
    st.M.paths.push({ id: pid, t: 'riviere', pts, w: end === 'join' ? 0.8 : 1.1, auto: 'river', taper: true });
    if (end === 'sea' && path.length > 28 * f && hh(s0, rs, 3) < 0.55) {
      const P = pts[pts.length - 1],
        Q = pts[Math.max(0, pts.length - 1 - Math.round(5))],
        dx = P[0] - Q[0],
        dy = P[1] - Q[1],
        L = Math.hypot(dx, dy) || 1,
        nx = -dy / L,
        ny = dx / L;
      for (const sg of [-1, 1]) {
        const E = [
            P[0] + nx * sg * st.CS * 2.2 * f + (dx / L) * st.CS * f,
            P[1] + ny * sg * st.CS * 2.2 * f + (dy / L) * st.CS * f,
          ],
          ci = Math.floor(E[1] / st.CS) * W + Math.floor(E[0] / st.CS);
        if (ci >= 0 && ci < W * H && isW(C[ci]))
          st.M.paths.push({
            id: uid(),
            t: 'riviere',
            pts: [
              Q.slice(),
              [r1((Q[0] + E[0]) / 2 + nx * sg * st.CS * 0.6), r1((Q[1] + E[1]) / 2 + ny * sg * st.CS * 0.6)],
              [r1(E[0]), r1(E[1])],
            ],
            w: 0.6,
            auto: 'river',
            taper: true,
          });
      }
    }
  }
  if (!quiet)
    toast(
      made
        ? made +
            ' rivière' +
            (made > 1 ? 's' : '') +
            ' tracée' +
            (made > 1 ? 's' : '') +
            ' (affluents et deltas compris)'
        : "Pas de montagnes ou collines d'où partir",
    );
  return made > 0;
}

export function withMap(m, fn) {
  const pM = st.M,
    pC = st.CS;
  st.M = m;
  st.CS = m.cs || 16;
  try {
    fn();
  } finally {
    st.M = pM;
    st.CS = pC;
  }
}
