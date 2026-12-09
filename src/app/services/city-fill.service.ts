/**
 * city-fill.service
 * Remplissage de zones de ville.
 */
import { TAU } from '../core/constants.js';
import { st } from '../core/state.js';
import { distPoly, distSeg, hh, pip, r1, uid } from '../core/utils/math.util.js';
import { defOf } from '../drawing/assets.js';
import { poly } from '../drawing/primitives.js';
import { opt } from '../models/editor.model.js';
import { pushUndo, updUndo } from './history.service.js';
import { req } from './scene.service.js';
import { touch } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function fillZone(poly) {
  const kind = opt.fillKind,
    hwC = { rue: 8.5, ruelle: 4.5, rempart: 6, palissade: 2, riviere: 15, quai: 7, ponton: 4.5 };
  pushUndo();
  let n = 0,
    cellsCh = false;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [a, b] of poly) {
    x0 = Math.min(x0, a);
    y0 = Math.min(y0, b);
    x1 = Math.max(x1, a);
    y1 = Math.max(y1, b);
  }
  const okP = (x, y, r) => {
    if (!pip(x, y, poly) || x < r || y < r || x > st.M.w * st.CS - r || y > st.M.h * st.CS - r) return false;
    for (const p of st.M.paths)
      if (distPoly(x, y, p.pts) < (hwC[p.t] || 4) * (p.w || 1) + r * 0.72) return false;
    for (const o of st.M.objs) {
      if (o.t === 'text') continue;
      const d = defOf(o.t);
      if (d && Math.hypot(x - o.x, y - o.y) < (d.r * (o.s || 1) + r) * 0.8) return false;
    }
    return true;
  };
  const add = (t, x, y, ang, sc) => {
    st.M.objs.push({
      id: uid(),
      t,
      x: r1(x),
      y: r1(y),
      r: ang,
      s: sc || 1,
      v: Math.random(),
      label: '',
      note: '',
    });
    n++;
  };
  const nearAng = (x, y) => {
    let best = 1e9,
      a = Math.random() * TAU;
    for (const p of st.M.paths) {
      if (p.t === 'riviere' || p.t === 'rempart' || p.t === 'palissade') continue;
      for (let i = 1; i < p.pts.length; i++) {
        const d = distSeg(x, y, p.pts[i - 1][0], p.pts[i - 1][1], p.pts[i][0], p.pts[i][1]);
        if (d < best) {
          best = d;
          a = Math.atan2(p.pts[i][1] - p.pts[i - 1][1], p.pts[i][0] - p.pts[i - 1][0]);
        }
      }
    }
    return a;
  };
  const pickT = (L) => {
    let r = Math.random();
    for (const it of L) {
      r -= it[2];
      if (r <= 0) return it;
    }
    return L[0];
  };
  const rnd = () => [x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0)];
  if (kind === 'bois') {
    for (let t = 0; t < 600; t++) {
      const [x, y] = rnd();
      const sc = 0.7 + Math.random() * 0.6;
      if (okP(x, y, 7 * sc)) add(Math.random() < 0.85 ? 'arbre' : 'buisson', x, y, Math.random() * TAU, sc);
    }
  } else if (kind === 'ferme') {
    const W = st.M.w;
    for (let y = Math.floor(y0 / st.CS); y <= Math.floor(y1 / st.CS); y++)
      for (let x = Math.floor(x0 / st.CS); x <= Math.floor(x1 / st.CS); x++) {
        if (x < 0 || y < 0 || x >= W || y >= st.M.h) continue;
        if (pip((x + 0.5) * st.CS, (y + 0.5) * st.CS, poly) && st.M.cells[y * W + x] !== 'e') {
          st.M.cells[y * W + x] = hh(x >> 2, y >> 2, 5) < 0.15 ? 'k' : 'f';
          cellsCh = true;
        }
      }
    let g2 = 0;
    for (let t = 0; t < 80 && g2 < 3; t++) {
      const [x, y] = rnd();
      if (okP(x, y, 20)) {
        add(Math.random() < 0.6 ? 'grange' : 'maisonL', x, y, nearAng(x, y), 1);
        g2++;
      }
    }
    for (let t = 0; t < 120; t++) {
      const [x, y] = rnd();
      if (okP(x, y, 8) && Math.random() < 0.5) add('arbre', x, y, Math.random() * TAU, 0.8);
    }
  } else {
    const T =
      kind === 'riche'
        ? [
            ['demeure', 22, 0.45],
            ['maison', 12, 0.35],
            ['maisonL', 15, 0.2],
          ]
        : [
            ['maison', 12, 0.62],
            ['maisonL', 15, 0.28],
            ['taverne', 15, 0.03],
            ['forge', 13, 0.07],
          ];
    for (const p of st.M.paths) {
      if (p.t !== 'rue' && p.t !== 'ruelle') continue;
      for (let i = 1; i < p.pts.length; i++) {
        const a = p.pts[i - 1],
          b = p.pts[i],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          ang = Math.atan2(b[1] - a[1], b[0] - a[0]),
          nx = -Math.sin(ang),
          ny = Math.cos(ang);
        for (let t = 11; t < L; t += 21) {
          const px = a[0] + ((b[0] - a[0]) * t) / L,
            py = a[1] + ((b[1] - a[1]) * t) / L;
          for (const sd of [-1, 1]) {
            const it = pickT(T),
              off2 = hwC[p.t] * (p.w || 1) + (it[0] === 'demeure' ? 18 : 10) + Math.random() * 3,
              x = px + nx * sd * off2,
              y = py + ny * sd * off2;
            if (okP(x, y, it[1])) add(it[0], x, y, ang + (Math.random() - 0.5) * 0.12, 1);
          }
        }
      }
    }
    for (let t = 0; t < 700; t++) {
      const [x, y] = rnd(),
        it = pickT(T);
      if (okP(x, y, it[1])) add(it[0], x, y, nearAng(x, y) + (Math.random() - 0.5) * 0.15, 1);
    }
    if (kind === 'riche')
      for (let t = 0; t < 80; t++) {
        const [x, y] = rnd();
        if (okP(x, y, 7)) add('arbre', x, y, Math.random() * TAU, 0.7);
      }
  }
  if (cellsCh) renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
  if (!n && !cellsCh) {
    st.undoS.pop();
    updUndo();
    toast('Pas de place libre dans cette zone');
    req();
    return;
  }
  touch();
  req();
  toast(
    n +
      ' élément' +
      (n > 1 ? 's' : '') +
      ' ajouté' +
      (n > 1 ? 's' : '') +
      (cellsCh ? ' et champs semés' : ''),
  );
}
