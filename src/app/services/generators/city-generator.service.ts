/**
 * city-generator.service
 * Génération procédurale d’une ville.
 */
import { INK, TAU } from '../../core/constants.js';
import { st } from '../../core/state.js';
import { densify, distPoly, pick, r1, uid } from '../../core/utils/math.util.js';
import { blank } from '../../models/map.model.js';
import { de, nm } from '../names.service.js';

/** Forme générale d'une ville générée : organique (par défaut) ou ronde (ancienne forme). */
export type CityShape = 'organique' | 'ronde';

export function genCity(W, H, name?, opts: { shape?: CityShape } = {}) {
  const organic = opts.shape !== 'ronde';
  const pCS = st.CS;
  st.CS = 16;
  const m = blank('city', W, H, ''),
    R0 = Math.random,
    Wu = W * st.CS,
    Hu = H * st.CS,
    cx = (Math.floor((Wu * 0.45) / st.CS) + 0.5) * st.CS,
    cy = (Math.floor((Hu * 0.53) / st.CS) + 0.5) * st.CS,
    R = Math.min(Wu, Hu) * 0.36,
    O = m.objs,
    P = m.paths,
    col = [];
  m.name = name || nm(2) + pick(['', 'bourg', 'ville', 'mont', 'port', 'castel', 'val', '']);
  const add = (t, x, y, r, s, rr, label?) => {
    const o = { id: uid(), t, x: r1(x), y: r1(y), r: r || 0, s: s || 1, v: R0(), label: label || '' };
    O.push(o);
    col.push([x, y, rr]);
    return o;
  };
  const px0 = Math.round(cx / st.CS - 3.5),
    py0 = Math.round(cy / st.CS - 2.5);
  for (let y = py0; y < py0 + 5; y++) for (let x = px0; x < px0 + 7; x++) m.cells[y * W + x] = 'q';
  const pl = { x0: px0 * st.CS, y0: py0 * st.CS, x1: (px0 + 7) * st.CS, y1: (py0 + 5) * st.CS };
  const rv0 = cx + R * (organic ? 0.72 + R0() * 0.14 : 0.66),
    ph = R0() * 10,
    rvx = (y) => rv0 + Math.sin(y / 140 + ph) * 34 + Math.sin(y / 53) * 8;
  const rp = [];
  for (let y = -30; y <= Hu + 30; y += 24) rp.push([r1(rvx(y)), y]);
  P.push({ id: uid(), t: 'riviere', pts: rp, w: 1 });
  // Grands axes : 4 en croix pour la ville ronde ; 3 à 5, irréguliers, pour la ville organique.
  let A;
  if (organic) {
    const n = 3 + ((R0() * 3) | 0),
      a0 = R0() * TAU;
    A = [];
    for (let i = 0; i < n; i++) A.push(a0 + ((i + (R0() - 0.5) * 0.5) * TAU) / n);
  } else A = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => a + (R0() - 0.5) * 0.25);
  const angD = (a, b) => Math.abs(((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
  // Obstacle naturel (étang ou butte rocheuse) dans le plus grand vide entre deux axes, loin de la rivière.
  let obs = null;
  if (organic) {
    const so = [...A].map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b);
    let best = -1;
    for (let i = 0; i < so.length; i++) {
      const a = so[i],
        b = i + 1 < so.length ? so[i + 1] : so[0] + TAU,
        mid = (a + b) / 2;
      if (b - a > best && angD(mid, 0) > 0.9) {
        best = b - a;
        obs = { a: mid };
      }
    }
    if (obs && R0() < 0.85) {
      obs.d = R * (1.0 + R0() * 0.12);
      obs.r = R * (0.24 + R0() * 0.12);
      obs.x = cx + Math.cos(obs.a) * obs.d;
      obs.y = cy + Math.sin(obs.a) * obs.d;
      obs.code = R0() < 0.7 ? 'e' : 'r';
      obs.ph = R0() * TAU;
    } else obs = null;
  }
  if (obs)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const X = (x + 0.5) * st.CS,
          Y = (y + 0.5) * st.CS,
          t = Math.atan2(Y - obs.y, X - obs.x),
          lim = obs.r * (1 + 0.16 * Math.sin(3 * t + obs.ph) + 0.08 * Math.sin(5 * t + obs.ph * 2));
        if (Math.hypot(X - obs.x, Y - obs.y) < lim) m.cells[y * W + x] = obs.code;
      }
  if (obs) {
    // Habillage : rochers et pierres sur la butte, roseaux sur les rives de l'étang.
    m.deco = m.deco || [];
    const n = obs.code === 'r' ? 70 : 55;
    for (let k = 0; k < n; k++) {
      const t = R0() * TAU,
        d = obs.code === 'r' ? Math.sqrt(R0()) * obs.r * 0.95 : obs.r * (0.92 + R0() * 0.2),
        x = obs.x + Math.cos(t) * d,
        y = obs.y + Math.sin(t) * d,
        ty = obs.code === 'r' ? (R0() < 0.85 ? 'rocher' : 'buisson') : R0() < 0.8 ? 'roseaux' : 'herbes';
      if (x > 0 && y > 0 && x < Wu && y < Hu) m.deco.push([ty, r1(x), r1(y), r1(1.6 + R0() * 1.2), r1(R0() * 1000) / 1000]);
    }
  }
  // Rayon de la ville selon la direction : contour irrégulier, étiré le long des routes, creusé par l'obstacle.
  const harm = organic
    ? [2, 3, 4, 5, 6].map((k) => ({ k, amp: (0.3 / k) * (0.4 + R0() * 1.2), ph: R0() * TAU }))
    : [];
  const lobe = organic ? A.map(() => 0.12 + R0() * 0.22) : [];
  const fb = organic ? A.map(() => 0.35 + R0() * 0.35) : [];
  const coreF = (a) => {
    let f = 0.9;
    for (const h of harm) f += h.amp * Math.sin(h.k * a + h.ph);
    A.forEach((b, i) => (f += lobe[i] * Math.exp(-((angD(a, b) / 0.32) ** 2))));
    if (obs) f -= 0.36 * Math.exp(-((angD(a, obs.a) / 0.42) ** 2));
    return Math.max(0.5, Math.min(1.3, f));
  };
  // Le rempart s’arrête sur la berge : la rivière borde la ville au lieu de la traverser.
  const toRiver = (a, rmax) => {
    for (let d = 0; d <= rmax; d += 3) {
      const x = cx + Math.cos(a) * d,
        y = cy + Math.sin(a) * d;
      // Berge de la rivière, ou bord de la carte (marge en haut pour le nom de la ville).
      if (x > rvx(y) - 24 || x < 30 || x > Wu - 30 || y < 96 || y > Hu - 30) return Math.max(R * 0.45, d);
    }
    return rmax;
  };
  const wallR = organic ? (a) => toRiver(a, R * coreF(a)) : () => R;
  // Faubourgs : la ville déborde du rempart le long des grandes routes.
  const extR = organic
    ? (a) => {
        let f = coreF(a);
        A.forEach((b, i) => (f += fb[i] * Math.exp(-((angD(a, b) / 0.16) ** 2))));
        return R * f;
      }
    : () => R * 1.45;
  const angOf = (x, y) => Math.atan2(y - cy, x - cx);
  const inWall = (x, y, m = 0) => Math.hypot(x - cx, y - cy) < wallR(angOf(x, y)) - m;
  const wall = [],
    NW = organic ? 30 : 20;
  for (let i = 0; i < NW; i++) {
    const a = -Math.PI + (i * TAU) / NW,
      rw = wallR(a) * (organic ? 0.985 + R0() * 0.03 : 0.97 + R0() * 0.06);
    wall.push([r1(cx + Math.cos(a) * rw), r1(cy + Math.sin(a) * rw)]);
  }
  wall.push(wall[0].slice());
  P.push({ id: uid(), t: 'rempart', pts: wall, w: 1 });
  const streets = [];
  for (const a0 of A) {
    const pts = [];
    let o = 0,
      a = a0,
      x = cx + Math.cos(a) * st.CS * 3,
      y = cy + Math.sin(a) * st.CS * 3;
    const nx = -Math.sin(a0),
      ny = Math.cos(a0);
    if (organic) {
      // Route sinueuse qui part du centre et rejoint le bord de la carte.
      let h = a0;
      for (let k = 0; k < 60; k++) {
        pts.push([r1(x), r1(y)]);
        if (x < -20 || y < -20 || x > Wu + 20 || y > Hu + 20) break;
        h += (R0() - 0.5) * 0.22;
        h = a0 + Math.max(-0.35, Math.min(0.35, h - a0));
        x += Math.cos(h) * 34;
        y += Math.sin(h) * 34;
      }
    } else
      for (let d = st.CS * 3; d <= R * 1.7; d += 34) {
        o += (R0() - 0.5) * 10;
        o = Math.max(-18, Math.min(18, o));
        pts.push([r1(cx + Math.cos(a) * d + nx * o), r1(cy + Math.sin(a) * d + ny * o)]);
      }
    streets.push({ t: 'rue', pts, w: 1 });
  }
  const rph = R0() * TAU,
    rrA = organic ? (a) => wallR(a) * (0.52 + 0.08 * Math.sin(2 * a + rph)) : (a) => wallR(a) * 0.55,
    ring = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    ring.push([
      r1(cx + Math.cos(a) * rrA(a) * (0.96 + R0() * 0.08)),
      r1(cy + Math.sin(a) * rrA(a) * (0.96 + R0() * 0.08)),
    ]);
  }
  ring.push(ring[0].slice());
  streets.push({ t: 'rue', pts: ring, w: 0.8 });
  const nOut = organic ? 6 + ((R0() * 5) | 0) : 8;
  for (let k = 0; k < nOut; k++) {
    // Ville organique : ruelles en nombre et angles variables, légèrement courbes.
    const a0 = organic
        ? ((k + (R0() - 0.5) * 0.7) * TAU) / nOut
        : (k * Math.PI) / 4 + Math.PI / 8 + (R0() - 0.5) * 0.2,
      bend = organic ? (R0() - 0.5) * 0.9 : 0,
      pts = [];
    const d0 = rrA(a0);
    for (let d = d0; ; d += 30) {
      const a = a0 + (bend * (d - d0)) / R;
      if (d > wallR(a) * 0.95) break;
      pts.push([r1(cx + Math.cos(a) * d), r1(cy + Math.sin(a) * d)]);
    }
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4 + (R0() - 0.5) * 0.3,
      pts = [];
    for (let d = R * 0.22; d <= rrA(a); d += 26) pts.push([r1(cx + Math.cos(a) * d), r1(cy + Math.sin(a) * d)]);
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (const s of streets) P.push({ id: uid(), ...s });
  const hw = { rue: 8.5, ruelle: 4.5, rempart: 6, palissade: 2 };
  const ok = (x, y, r) => {
    if (x < r || y < r || x > Wu - r || y > Hu - r) return false;
    if (x > pl.x0 - r * 0.7 && x < pl.x1 + r * 0.7 && y > pl.y0 - r * 0.7 && y < pl.y1 + r * 0.7)
      return false;
    if (Math.abs(x - rvx(y)) < 16 + r) return false;
    if (obs) {
      const ci = Math.floor(y / st.CS) * W + Math.floor(x / st.CS);
      if (m.cells[ci] === obs.code || Math.hypot(x - obs.x, y - obs.y) < obs.r * 0.9 + r) return false;
    }
    for (const p of P) {
      if (p.t === 'riviere') continue;
      if (distPoly(x, y, p.pts) < (hw[p.t] || 4) * (p.w || 1) + r * 0.72) return false;
    }
    for (const c of col) if (Math.hypot(x - c[0], y - c[1]) < (c[2] + r) * 0.8) return false;
    return true;
  };
  const sector = (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    const a = Math.atan2(y - cy, x - cx);
    if (d < wallR(a) * 0.3) return '2';
    if (Math.abs(a) < Math.PI / 4) return '6';
    if (a >= Math.PI / 4 && a <= (3 * Math.PI) / 4) return '3';
    if (Math.abs(a) > (3 * Math.PI) / 4) return '4';
    return '1';
  };
  add('fontaine', cx, cy, 0, 1.3, 14);
  add('marche', cx - 30, cy + 22, 0, 1, 20);
  add('statue', cx + 34, cy + 24, 0, 1, 7);
  add('puits', cx + 30, cy - 22, 0, 1, 7);
  for (const [x, y] of [
    [pl.x1 + 40, pl.y0 - 32],
    [pl.x0 - 40, pl.y0 - 32],
    [pl.x1 + 40, pl.y1 + 32],
  ])
    if (ok(x, y, 28)) {
      const e = add('eglise', x, y, 0, 1, 30, 'Église Saint-' + nm(2));
      if (ok(x + 60, y, 12)) add('tombes', x + 60, y, 0, 1, 12);
      break;
    }
  for (let t = 0; t < 12; t++) {
    const a = -2.3 + (R0() - 0.5) * 0.5,
      d = wallR(a) * (0.72 + R0() * 0.06),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d;
    if (ok(x, y, 28)) {
      add('chateau', x, y, a + Math.PI / 2, 1, 30, 'Château ' + de(nm(2)));
      break;
    }
  }
  for (let t = 0; t < 12; t++) {
    const a = 2.3 + (R0() - 0.5) * 0.6,
      d = wallR(a) * (0.32 + R0() * 0.1),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d;
    if (ok(x, y, 26)) {
      add('temple', x, y, a, 1, 27, 'Temple ' + de(nm(2)));
      break;
    }
  }
  const gates = [];
  for (const s of streets.slice(0, A.length)) {
    const dp = densify(s.pts, 4);
    let best = null,
      bd = 1e9;
    dp.forEach((q, i) => {
      const d = distPoly(q[0], q[1], wall);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best !== null && bd < 20) {
      const q = dp[best],
        nq = dp[Math.min(dp.length - 1, best + 1)],
        pq = dp[Math.max(0, best - 1)],
        a = Math.atan2(nq[1] - pq[1], nq[0] - pq[0]);
      add('porte', q[0], q[1], a + Math.PI / 2, 1, 15);
      gates.push(q);
    }
  }
  wall.slice(0, NW).forEach((q, i) => {
    if (
      i % 2 === 0 &&
      gates.every((g2) => Math.hypot(g2[0] - q[0], g2[1] - q[1]) > 44) &&
      Math.abs(q[0] - rvx(q[1])) > 24
    )
      add('tour', q[0], q[1], 0, 0.85, 10);
  });
  for (const s of streets) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1],
        b = s.pts[i],
        fa = a[0] - rvx(a[1]),
        fb = b[0] - rvx(b[1]);
      if (fa * fb < 0) {
        const t = fa / (fa - fb),
          x = a[0] + (b[0] - a[0]) * t,
          y = a[1] + (b[1] - a[1]) * t;
        add('pont', x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), 1.3 * (s.w || 1), 18);
      }
    }
  }
  for (const yy of [Hu * 0.16, Hu * 0.84]) {
    add('bateau', rvx(yy), yy, Math.PI / 2 + 0.08, 0.9, 14);
  }
  for (let t = 0; t < 20; t++) {
    const y = cy + (R0() - 0.5) * R,
      x = rvx(y) - 30;
    if (inWall(x, y, 14) && ok(x, y, 9)) {
      add('caisses', x, y, R0() * TAU, 1, 9);
      break;
    }
  }
  for (let t = 0; t < 20; t++) {
    const a = Math.PI + (R0() - 0.5) * 1.4,
      d = Math.max(wallR(a), R) * (1.15 + R0() * 0.25),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d;
    if (ok(x, y, 16)) {
      add('moulin', x, y, 0, 1, 16, 'Moulin');
      break;
    }
  }
  for (const s of streets) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1],
        b = s.pts[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]),
        nx = -Math.sin(ang),
        ny = Math.cos(ang);
      for (let t = 11; t < L; t += 21) {
        const px = a[0] + ((b[0] - a[0]) * t) / L,
          py = a[1] + ((b[1] - a[1]) * t) / L;
        for (const side of [-1, 1]) {
          const dc0 = Math.hypot(px - cx, py - cy);
          const sec = sector(px, py),
            rn = R0();
          let type = 'maison',
            rad = 12;
          if (rn < 0.05 && dc0 < R * 0.55) {
            type = 'taverne';
            rad = 15;
          } else if (sec === '3' && rn < 0.16) {
            type = 'forge';
            rad = 13;
          } else if (sec === '1' && rn < 0.22) {
            type = 'demeure';
            rad = 22;
          } else if (rn < 0.3) {
            type = 'maisonL';
            rad = 15;
          }
          const off2 =
              hw[s.t] * (s.w || 1) + (type === 'demeure' ? 18 : type === 'maisonL' ? 9 : 10) + R0() * 3,
            x = px + nx * side * off2,
            y = py + ny * side * off2,
            dc = Math.hypot(x - cx, y - cy),
            ac = angOf(x, y);
          if (dc > wallR(ac) - 16) {
            if (dc > extR(ac) || R0() < (organic ? (s.t === 'rue' ? 0.3 : 1) : 0.7)) continue;
          }
          if (ok(x, y, rad))
            add(
              type,
              x,
              y,
              ang + (R0() - 0.5) * 0.12,
              1,
              rad,
              type === 'taverne'
                ? 'Auberge ' +
                    pick(['du Sanglier', 'de la Licorne', 'du Dragon vert', 'des Trois Lunes', 'du Pendu'])
                : '',
            );
        }
      }
    }
  }
  for (let t = 0; t < 900; t++) {
    const a = R0() * TAU,
      d = Math.sqrt(R0()) * (wallR(a) - 18),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d,
      type = R0() < 0.25 ? 'maisonL' : 'maison',
      rad = type === 'maison' ? 12 : 15;
    if (ok(x, y, rad)) add(type, x, y, a + Math.PI / 2 + (R0() - 0.5) * 0.2, 1, rad);
  }
  const cellOut = (x, y) => {
    const X = (x + 0.5) * st.CS,
      Y = (y + 0.5) * st.CS;
    const a = angOf(X, Y);
    return (
      Math.hypot(X - cx, Y - cy) > Math.max(wallR(a) + 22, organic ? extR(a) + 10 : 0) &&
      Math.abs(X - rvx(Y)) > 26 &&
      !(obs && m.cells[y * W + x] === obs.code)
    );
  };
  for (let f = 0; f < 14; f++) {
    const a = R0() * TAU,
      d = wallR(a) + R * (0.2 + R0() * 0.6),
      fx = Math.floor((cx + Math.cos(a) * d) / st.CS),
      fy = Math.floor((cy + Math.sin(a) * d) / st.CS),
      fw = 3 + ((R0() * 4) | 0),
      fh = 2 + ((R0() * 3) | 0),
      code = R0() < 0.8 ? 'f' : 'k';
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++)
        if (x >= 0 && y >= 0 && x < W && y < H && cellOut(x, y)) m.cells[y * W + x] = code;
    if (R0() < 0.4) {
      const gx = (fx - 1) * st.CS,
        gy = (fy + fh / 2) * st.CS;
      if (ok(gx, gy, 20) && Math.hypot(gx - cx, gy - cy) > wallR(angOf(gx, gy)) + 20) add('grange', gx, gy, Math.PI / 2, 1, 20);
    }
  }
  const freeCell = (x, y) => {
    const i = Math.floor(y / st.CS) * W + Math.floor(x / st.CS);
    return m.cells[i] === 'g';
  };
  for (let k = 0; k < 12; k++) {
    const a = R0() * TAU,
      d = wallR(a) + R * (0.15 + R0() * 0.7),
      gx = cx + Math.cos(a) * d,
      gy = cy + Math.sin(a) * d;
    for (let t = 0; t < 16; t++) {
      const x = gx + (R0() - 0.5) * 120,
        y = gy + (R0() - 0.5) * 120;
      if (Math.hypot(x - cx, y - cy) > wallR(angOf(x, y)) + 16 && freeCell(x, y) && ok(x, y, 9))
        add(R0() < 0.85 ? 'arbre' : 'buisson', x, y, R0() * TAU, 0.8 + R0() * 0.5, 9);
    }
  }
  for (let t = 0; t < 14; t++) {
    const a = -Math.PI / 2 + (R0() - 0.5) * 1.4,
      d = wallR(a) * (0.6 + R0() * 0.3),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d;
    if (ok(x, y, 8)) add('arbre', x, y, R0() * TAU, 0.7, 8);
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const X = (x + 0.5) * st.CS,
        Y = (y + 0.5) * st.CS;
      if (inWall(X, Y, 6)) m.dist[y * W + x] = sector(X, Y);
    }
  const T = (text, x, y, size, font) =>
    O.push({ id: uid(), t: 'text', x: r1(x), y: r1(y), r: 0, text, size, font, col: INK });
  const TP = (text, a, k) => T(text, cx + Math.cos(a) * wallR(a) * k, cy + Math.sin(a) * wallR(a) * k, 17, 'plume');
  T(m.name.toUpperCase(), cx, Math.max(34, cy - Math.max(wallR(-Math.PI / 2), R) - 44), 32, 'titre');
  TP('Haute-Ville', -1.71, 0.73);
  TP('Quartier du Port', 0.15, organic ? 0.68 : 0.81);
  TP('Quartier des Artisans', Math.PI / 2, 0.74);
  TP('Bas-Quartier', Math.PI - 0.07, 0.74);
  T('Le Marché', cx, pl.y1 + 14, 14, 'plume');
  st.CS = pCS;
  return m;
}
