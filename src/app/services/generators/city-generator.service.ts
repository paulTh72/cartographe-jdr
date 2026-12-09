/**
 * city-generator.service
 * Génération procédurale d’une ville.
 */
import { INK, TAU } from '../../core/constants.js';
import { appState } from '../../core/state.js';
import { densify, distToPolyline, pickRandom, round1, newUniqueId, shuffle } from '../../core/utils/math.util.js';
import { newMap } from '../../models/map.model.js';
import { nameWithDe, randomName } from '../names.service.js';

/** Forme générale d'une ville générée : organique (par défaut) ou ronde (ancienne forme). */
export type CityShape = 'organique' | 'ronde';
/** Eau qui borde la ville : rivière, bord de mer, grand lac, ou aucune. */
export type CityWater = 'riviere' | 'mer' | 'lac' | 'aucune';

export function genCity(W, H, name?, opts: { shape?: CityShape; water?: CityWater | 'hasard' } = {}) {
  const organic = opts.shape !== 'ronde';
  const water: CityWater =
    opts.water && opts.water !== 'hasard'
      ? opts.water
      : (() => {
          const r = Math.random();
          return r < 0.45 ? 'riviere' : r < 0.65 ? 'mer' : r < 0.82 ? 'lac' : 'aucune';
        })();
  const pCS = appState.cellSize;
  appState.cellSize = 16;
  const m = newMap('city', W, H, ''),
    R0 = Math.random,
    Wu = W * appState.cellSize,
    Hu = H * appState.cellSize,
    cx = (Math.floor((Wu * 0.45) / appState.cellSize) + 0.5) * appState.cellSize,
    cy = (Math.floor((Hu * 0.53) / appState.cellSize) + 0.5) * appState.cellSize,
    R = Math.min(Wu, Hu) * 0.36,
    O = m.objs,
    P = m.paths,
    col = [];
  m.name =
    name ||
    randomName(2) + pickRandom(['', 'bourg', 'ville', 'mont', water === 'aucune' ? 'bourg' : 'port', 'castel', 'val', '']);
  const add = (t, x, y, r, s, rr, label?) => {
    const o = { id: newUniqueId(), t, x: round1(x), y: round1(y), r: r || 0, s: s || 1, v: R0(), label: label || '' };
    O.push(o);
    col.push([x, y, rr]);
    return o;
  };
  const px0 = Math.round(cx / appState.cellSize - 3.5),
    py0 = Math.round(cy / appState.cellSize - 2.5);
  for (let y = py0; y < py0 + 5; y++) for (let x = px0; x < px0 + 7; x++) m.cells[y * W + x] = 'q';
  const pl = { x0: px0 * appState.cellSize, y0: py0 * appState.cellSize, x1: (px0 + 7) * appState.cellSize, y1: (py0 + 5) * appState.cellSize };
  const rv0 = cx + R * (organic || water !== 'riviere' ? 0.72 + R0() * 0.14 : 0.66),
    ph = R0() * 10,
    // largeur et tracé de la rivière : variés d'une ville à l'autre (tirés de ph, sans nouveau tirage)
    kW = 0.8 + ((ph * 7.31) % 1) * 0.55,
    amp = 24 + ((ph * 3.77) % 1) * 16,
    rvx = (y) => rv0 + Math.sin(y / 140 + ph) * amp + Math.sin(y / 53 + ph * 1.7) * 8,
    coastX = (y) => rv0 + 10 + Math.sin(y / 170 + ph) * 42 + Math.sin(y / 61 + ph * 2) * 14,
    lake = {
      x: cx + R * (1.55 + R0() * 0.2),
      y: cy + (R0() - 0.5) * R * 0.6,
      r: R * (1.0 + R0() * 0.2),
    },
    lakeR = (t) => lake.r * (1 + 0.12 * Math.sin(2 * t + ph) + 0.07 * Math.sin(3 * t + ph * 2));
  // Distance signée au bord de l'eau : positive sur la terre ferme, négative dans l'eau.
  const shoreD = (x, y) =>
    water === 'riviere'
      ? Math.abs(x - rvx(y)) - 16 * kW
      : water === 'mer'
        ? coastX(y) - x
        : water === 'lac'
          ? Math.hypot(x - lake.x, y - lake.y) - lakeR(Math.atan2(y - lake.y, x - lake.x))
          : 1e9;
  if (water === 'riviere') {
    const rp = [];
    for (let y = -30; y <= Hu + 30; y += 24) rp.push([round1(rvx(y)), y]);
    P.push({ id: newUniqueId(), t: 'riviere', pts: rp, w: round1(kW * 100) / 100 });
  } else if (water !== 'aucune')
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d = shoreD((x + 0.5) * appState.cellSize, (y + 0.5) * appState.cellSize);
        if (d < 0) m.cells[y * W + x] = 'e';
        else if (d < 14 && water === 'mer') m.cells[y * W + x] = 's';
      }
  // Grands axes : 4 en croix pour la ville ronde ; 3 à 5, irréguliers, pour la ville organique.
  let A;
  if (organic) {
    const n = 3 + ((R0() * 3) | 0),
      a0 = R0() * TAU;
    A = [];
    for (let i = 0; i < n; i++) A.push(a0 + ((i + (R0() - 0.5) * 0.5) * TAU) / n);
  } else A = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => a + (R0() - 0.5) * 0.25);
  const angD = (a, b) => Math.abs(((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
  // Mer ou lac : une grande rue descend toujours vers l'eau (port, jetée).
  if (water === 'mer' || water === 'lac') {
    const wa = water === 'mer' ? 0 : Math.atan2(lake.y - cy, lake.x - cx);
    if (A.every((a) => angD(a, wa) > 0.45)) {
      const k = A.reduce((bi, a, i) => (angD(a, wa) < angD(A[bi], wa) ? i : bi), 0);
      if (organic && A.length > 3) A[k] = wa + (R0() - 0.5) * 0.2;
      else A.push(wa + (R0() - 0.5) * 0.2);
    }
  }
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
    // Obstacle : uniquement un étang (pas de butte rocheuse), jamais pour une ville « Sans eau ».
    if (obs && water !== 'aucune' && R0() < (water === 'riviere' ? 0.6 : 0.3)) {
      obs.d = R * (1.0 + R0() * 0.12);
      obs.r = R * (0.24 + R0() * 0.12);
      obs.x = cx + Math.cos(obs.a) * obs.d;
      obs.y = cy + Math.sin(obs.a) * obs.d;
      obs.code = 'e';
      obs.ph = R0() * TAU;
    } else obs = null;
  }
  if (obs)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const X = (x + 0.5) * appState.cellSize,
          Y = (y + 0.5) * appState.cellSize,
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
      if (x > 0 && y > 0 && x < Wu && y < Hu)
        m.deco.push([ty, round1(x), round1(y), round1(1.6 + R0() * 1.2), round1(R0() * 1000) / 1000]);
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
      if (shoreD(x, y) < (water === 'aucune' ? 8 : 34) || x < 30 || x > Wu - 30 || y < 96 || y > Hu - 30)
        return Math.max(R * 0.45, d);
    }
    return rmax;
  };
  const wallR =
    organic || water === 'mer' || water === 'lac' ? (a) => toRiver(a, R * (organic ? coreF(a) : 1)) : () => R;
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
    wall.push([round1(cx + Math.cos(a) * rw), round1(cy + Math.sin(a) * rw)]);
  }
  wall.push(wall[0].slice());
  P.push({ id: newUniqueId(), t: 'rempart', pts: wall, w: 1 });
  // Ville ronde : la rivière traverse l'enceinte. Le rempart la franchit par une porte d'eau,
  // gardée par une tour sur chaque rive.
  if (water === 'riviere' && !organic)
    for (let i = 1; i < wall.length; i++) {
      const a = wall[i - 1],
        b = wall[i],
        fa = a[0] - rvx(a[1]),
        fb = b[0] - rvx(b[1]);
      if (fa * fb >= 0) continue;
      const t = fa / (fa - fb),
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t,
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        ux = (b[0] - a[0]) / L,
        uy = (b[1] - a[1]) / L;
      // chaque tour sur la berge, hors de l'eau, même si le rempart coupe la rivière en biais
      for (const sg of [-1, 1]) {
        let d = 8;
        while (d < 90 && shoreD(x + ux * d * sg, y + uy * d * sg) < 10) d += 2;
        add('tour', x + ux * d * sg, y + uy * d * sg, 0, 1, 14);
      }
    }
  const streets = [];
  for (const a0 of A) {
    const pts = [];
    let o = 0,
      a = a0,
      x = cx + Math.cos(a) * appState.cellSize * 3,
      y = cy + Math.sin(a) * appState.cellSize * 3;
    const nx = -Math.sin(a0),
      ny = Math.cos(a0);
    if (organic) {
      // Route sinueuse qui part du centre et rejoint le bord de la carte.
      let h = a0;
      for (let k = 0; k < 60; k++) {
        pts.push([round1(x), round1(y)]);
        if (x < -20 || y < -20 || x > Wu + 20 || y > Hu + 20) break;
        h += (R0() - 0.5) * 0.22;
        h = a0 + Math.max(-0.35, Math.min(0.35, h - a0));
        x += Math.cos(h) * 34;
        y += Math.sin(h) * 34;
      }
    } else
      for (let d = appState.cellSize * 3; d <= R * 1.7; d += 34) {
        o += (R0() - 0.5) * 10;
        o = Math.max(-18, Math.min(18, o));
        pts.push([round1(cx + Math.cos(a) * d + nx * o), round1(cy + Math.sin(a) * d + ny * o)]);
      }
    if (water === 'mer' || water === 'lac') {
      const k = pts.findIndex((q) => shoreD(q[0], q[1]) < 14);
      if (k >= 0) {
        // La rue s'arrête sur le quai.
        const q = pts[Math.max(0, k - 1)],
          r2 = pts[k],
          l = Math.hypot(r2[0] - q[0], r2[1] - q[1]) || 1;
        let ex = q[0],
          ey = q[1];
        for (let d = 0; d < l && shoreD(ex, ey) > 11; d += 2) {
          ex = q[0] + ((r2[0] - q[0]) * d) / l;
          ey = q[1] + ((r2[1] - q[1]) * d) / l;
        }
        pts.length = Math.max(1, k);
        pts.push([round1(ex), round1(ey)]);
      }
    }
    streets.push({ t: 'rue', pts, w: 1 });
  }
  const rph = R0() * TAU,
    rrA = organic ? (a) => wallR(a) * (0.52 + 0.08 * Math.sin(2 * a + rph)) : (a) => wallR(a) * 0.55,
    ring = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    ring.push([
      round1(cx + Math.cos(a) * rrA(a) * (0.96 + R0() * 0.08)),
      round1(cy + Math.sin(a) * rrA(a) * (0.96 + R0() * 0.08)),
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
      pts.push([round1(cx + Math.cos(a) * d), round1(cy + Math.sin(a) * d)]);
    }
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4 + (R0() - 0.5) * 0.3,
      pts = [];
    for (let d = R * 0.22; d <= rrA(a); d += 26)
      pts.push([round1(cx + Math.cos(a) * d), round1(cy + Math.sin(a) * d)]);
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (const s of streets) P.push({ id: newUniqueId(), ...s });
  const hw = { rue: 8.5, ruelle: 4.5, rempart: 6, palissade: 2, quai: 7, ponton: 4.5 };
  const ok = (x, y, r) => {
    if (x < r || y < r || x > Wu - r || y > Hu - r) return false;
    if (x > pl.x0 - r * 0.7 && x < pl.x1 + r * 0.7 && y > pl.y0 - r * 0.7 && y < pl.y1 + r * 0.7)
      return false;
    if (shoreD(x, y) < r) return false;
    if (obs) {
      const ci = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
      if (m.cells[ci] === obs.code || Math.hypot(x - obs.x, y - obs.y) < obs.r * 0.9 + r) return false;
    }
    for (const p of P) {
      if (p.t === 'riviere') continue;
      if (distToPolyline(x, y, p.pts) < (hw[p.t] || 4) * (p.w || 1) + r * 0.72) return false;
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
      add('eglise', x, y, 0, 1, 30, 'Église Saint-' + randomName(2));
      if (ok(x + 60, y, 12)) add('tombes', x + 60, y, 0, 1, 12);
      break;
    }
  for (let t = 0; t < 12; t++) {
    const a = -2.3 + (R0() - 0.5) * 0.5,
      d = wallR(a) * (0.72 + R0() * 0.06),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d;
    if (ok(x, y, 28)) {
      add('chateau', x, y, a + Math.PI / 2, 1, 30, 'Château ' + nameWithDe(randomName(2)));
      break;
    }
  }
  for (let t = 0; t < 12; t++) {
    const a = 2.3 + (R0() - 0.5) * 0.6,
      d = wallR(a) * (0.32 + R0() * 0.1),
      x = cx + Math.cos(a) * d,
      y = cy + Math.sin(a) * d;
    if (ok(x, y, 26)) {
      add('temple', x, y, a, 1, 27, 'Temple ' + nameWithDe(randomName(2)));
      break;
    }
  }
  const gates = [];
  for (const s of streets.slice(0, A.length)) {
    const dp = densify(s.pts, 4);
    let best = null,
      bd = 1e9;
    dp.forEach((q, i) => {
      const d = distToPolyline(q[0], q[1], wall);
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
      shoreD(q[0], q[1]) > 8
    )
      add('tour', q[0], q[1], 0, 0.85, 10);
  });
  for (const s of water === 'riviere' ? streets : []) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1],
        b = s.pts[i],
        fa = a[0] - rvx(a[1]),
        fb = b[0] - rvx(b[1]);
      if (fa * fb < 0) {
        const t = fa / (fa - fb),
          x = a[0] + (b[0] - a[0]) * t,
          y = a[1] + (b[1] - a[1]) * t;
        add('pont', x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), 1.3 * (s.w || 1) * Math.max(1, kW), 18);
      }
    }
  }
  if (water === 'riviere')
    for (const yy of [Hu * 0.16, Hu * 0.84]) {
      add('bateau', rvx(yy), yy, Math.PI / 2 + 0.08, 0.9, 14);
    }
  // Mer ou lac : jetées au bout des rues qui descendent à l'eau, barques au mouillage.
  // Port : quai de pierre le long de la rive, pontons, navires et entrepôts.
  // Sa taille dépend de l'eau : petit port fluvial, port lacustre moyen, grand port de mer.
  if (water !== 'aucune') {
    const big = water === 'mer',
      mid = water === 'lac',
      grad = (x, y) => {
        const gx = shoreD(x + 2, y) - shoreD(x - 2, y),
          gy = shoreD(x, y + 2) - shoreD(x, y - 2),
          l = Math.hypot(gx, gy) || 1;
        return [gx / l, gy / l];
      };
    // Point de rive à une distance donnée de l'eau, sur la ligne qui part du centre.
    const shoreAt = (u, off) => {
      let x, y;
      if (water === 'lac') {
        const t0 = Math.atan2(cy - lake.y, cx - lake.x),
          t = t0 + u / lake.r;
        x = lake.x + Math.cos(t) * (lakeR(t) + off);
        y = lake.y + Math.sin(t) * (lakeR(t) + off);
      } else {
        y = cy + u;
        x = (water === 'mer' ? coastX(y) : rvx(y) - 16 * kW) - off;
      }
      return [x, y];
    };
    const Lq = R * (big ? 1.4 : mid ? 0.9 : 0.75),
      quai = [];
    for (let u = -Lq / 2; u <= Lq / 2; u += 18) {
      const q = shoreAt(u, 9);
      if (q[0] > 20 && q[1] > 60 && q[0] < Wu - 20 && q[1] < Hu - 20) quai.push([round1(q[0]), round1(q[1])]);
    }
    if (quai.length > 2) {
      P.push({ id: newUniqueId(), t: 'quai', pts: quai, w: 1 });
      const nP = big ? 4 + ((R0() * 3) | 0) : mid ? 3 : 2,
        ships = big ? 2 + ((R0() * 3) | 0) : mid ? (R0() < 0.6 ? 1 : 0) : 0;
      let shipN = 0;
      for (let k = 0; k < nP; k++) {
        const q = quai[Math.round(((k + 0.5) * (quai.length - 1)) / nP)],
          [gx, gy] = grad(q[0], q[1]),
          dx = -gx,
          dy = -gy,
          len = big ? 70 + R0() * 50 : mid ? 40 + R0() * 25 : 22,
          pts = [];
        for (let d = 0; d <= len; d += Math.min(20, len)) pts.push([round1(q[0] + dx * d), round1(q[1] + dy * d)]);
        const e = pts[pts.length - 1];
        if (e[0] < 10 || e[1] < 10 || e[0] > Wu - 10 || e[1] > Hu - 10 || shoreD(e[0], e[1]) > -4) continue;
        P.push({ id: newUniqueId(), t: 'ponton', pts, w: big ? 1.2 : 1 });
        const ang = Math.atan2(dy, dx);
        // Navires à quai le long des grands pontons, barques ailleurs.
        for (const side of [-1, 1]) {
          const along = len * (0.45 + R0() * 0.3),
            ship = shipN < ships && len > 50 && R0() < 0.7,
            sd = ship ? 22 : 14,
            bx = q[0] + dx * along - dy * side * sd,
            by = q[1] + dy * along + dx * side * sd;
          if (shoreD(bx, by) > (ship ? -18 : water === 'riviere' ? -1 : -8)) continue;
          if (ship) {
            add('voilier', bx, by, ang, 1, 24);
            shipN++;
          } else if (R0() < (water === 'riviere' ? 0.9 : 0.6))
            add('bateau', bx, by, ang + (R0() - 0.5) * 0.3, 0.85, 10);
        }
      }
      // Entrepôts et marchandises derrière le quai.
      const nE = big ? 3 : mid ? 2 : 1;
      for (let t = 0, n = 0; t < 80 && n < nE; t++) {
        const u = (R0() - 0.5) * Lq * 0.9,
          [x, y] = shoreAt(u, 24 + R0() * 16),
          [gx, gy] = grad(x, y);
        if (ok(x, y, 18)) {
          add('entrepot', x, y, Math.atan2(gy, gx) + Math.PI / 2, 1, 22);
          n++;
          const [x2, y2] = shoreAt(u + 26, 20);
          if (ok(x2, y2, 9)) add('caisses', x2, y2, R0() * TAU, 1, 9);
        }
      }
    }
  }
  if (water === 'mer' || water === 'lac')
    for (let t = 0, n = 0; t < 300 && n < (water === 'mer' ? 7 : 5); t++) {
      const x = R0() * Wu,
        y = R0() * Hu,
        d = shoreD(x, y);
      if (d < -24 && d > -160 && col.every((c) => Math.hypot(x - c[0], y - c[1]) > 40)) {
        add('bateau', x, y, R0() * TAU, 0.9, 14);
        n++;
      }
    }
  for (let t = 0; t < (water === 'aucune' ? 0 : 40); t++) {
    const y = cy + (R0() - 0.5) * R,
      x = cx + (R0() - 0.2) * R * 1.4;
    if (shoreD(x, y) > 26 || shoreD(x, y) < 12) continue;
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
                    pickRandom(['du Sanglier', 'de la Licorne', 'du Dragon vert', 'des Trois Lunes', 'du Pendu'])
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
  // Faubourgs pauvres hors les murs : masures sur terre battue, devant les portes, le long des routes.
  const fbg = [],
    // Ordre des routes mélangé au hasard (mélange de Fisher-Yates : un tri avec un comparateur
    // au hasard ne donne pas toujours le même résultat pour les mêmes tirages).
    roadsOut = shuffle(
      streets
        .slice(0, A.length)
        .map((s) => densify(s.pts, 6))
        .filter((dp) => dp.length > 12),
    ),
    nF = Math.min(roadsOut.length, 1 + ((R0() * 2) | 0) + (R0() < 0.35 ? 1 : 0));
  for (const dp of roadsOut) {
    if (fbg.length >= nF) break;
    const k = dp.findIndex((q) => !inWall(q[0], q[1], -34));
    if (k < 0 || k + 6 >= dp.length) continue;
    const q = dp[k + 6],
      q2 = dp[Math.min(dp.length - 1, k + 7)],
      ra = Math.atan2(q2[1] - q[1], q2[0] - q[0]),
      fr = R * (0.24 + R0() * 0.1),
      f = { x: q[0], y: q[1], r: fr, a: ra, ph: R0() * TAU };
    // Pas collé au bord de la carte, ni sous le nom de la ville en haut.
    const m0 = fr * 0.7,
      titleY = Math.max(34, cy - Math.max(wallR(-Math.PI / 2), R) - 44);
    if (f.x < m0 || f.y < m0 || f.x > Wu - m0 || f.y > Hu - m0 || shoreD(f.x, f.y) < 30) continue;
    if (Math.abs(f.x - cx) < 260 && f.y - fr < titleY + 24) continue;
    if (fbg.some((g) => Math.hypot(g.x - f.x, g.y - f.y) < g.r + f.r)) continue;
    fbg.push(f);
    const inF = (x, y, m2 = 0) => {
      const t = Math.atan2(y - f.y, x - f.x),
        lim = f.r * (1 + 0.22 * Math.sin(3 * t + f.ph) + 0.1 * Math.sin(5 * t + 2 * f.ph));
      return (
        Math.hypot(x - f.x, y - f.y) < lim - m2 &&
        !inWall(x, y, -16) &&
        shoreD(x, y) > 6 &&
        x > 8 &&
        y > 8 &&
        x < Wu - 8 &&
        y < Hu - 8
      );
    };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const X = (x + 0.5) * appState.cellSize,
          Y = (y + 0.5) * appState.cellSize;
        if (m.cells[y * W + x] === 'g' && inF(X, Y)) {
          m.cells[y * W + x] = 'd';
          m.dist[y * W + x] = '4';
        }
      }
    // Venelles de terre qui partent de la route.
    const nL = 3 + ((R0() * 3) | 0);
    for (let l = 0; l < nL; l++) {
      const s0 = dp[Math.max(k + 2, Math.min(dp.length - 1, k + 2 + ((R0() * 14) | 0)))],
        side = R0() < 0.5 ? -1 : 1;
      let h = ra + side * (Math.PI / 2 + (R0() - 0.5) * 0.7),
        x = s0[0],
        y = s0[1];
      const pts = [[round1(x), round1(y)]];
      for (let st2 = 0; st2 < 8; st2++) {
        h += (R0() - 0.5) * 0.5;
        x += Math.cos(h) * 18;
        y += Math.sin(h) * 18;
        if (!inF(x, y, 6)) break;
        pts.push([round1(x), round1(y)]);
      }
      if (pts.length > 2) P.push({ id: newUniqueId(), t: 'ruelle', pts, w: 0.75 });
    }
    // Masures serrées, orientées au hasard autour de la route.
    for (let t = 0, n = 0; t < 400 && n < 70; t++) {
      const a = R0() * TAU,
        d = Math.sqrt(R0()) * f.r * 1.3,
        x = f.x + Math.cos(a) * d,
        y = f.y + Math.sin(a) * d;
      if (!inF(x, y, 4)) continue;
      const rn = R0(),
        type = rn < 0.8 ? 'masure' : 'maison',
        rad = type === 'masure' ? 8 : 11;
      if (ok(x, y, rad)) {
        add(
          type,
          x,
          y,
          ra + (R0() < 0.5 ? 0 : Math.PI / 2) + (R0() - 0.5) * 0.6,
          type === 'maison' ? 0.8 : 1,
          rad,
        );
        n++;
      }
    }
    for (let t = 0; t < 20; t++) {
      const x = f.x + (R0() - 0.5) * f.r,
        y = f.y + (R0() - 0.5) * f.r;
      if (inF(x, y, 10) && ok(x, y, 7)) {
        add('puits', x, y, 0, 0.9, 7);
        break;
      }
    }
  }
  const cellOut = (x, y) => {
    const X = (x + 0.5) * appState.cellSize,
      Y = (y + 0.5) * appState.cellSize;
    const a = angOf(X, Y);
    return (
      Math.hypot(X - cx, Y - cy) > Math.max(wallR(a) + 22, organic ? extR(a) + 10 : 0) &&
      shoreD(X, Y) > 10 &&
      m.cells[y * W + x] !== 'd' &&
      !(obs && m.cells[y * W + x] === obs.code)
    );
  };
  for (let f = 0; f < 14; f++) {
    const a = R0() * TAU,
      d = wallR(a) + R * (0.2 + R0() * 0.6),
      fx = Math.floor((cx + Math.cos(a) * d) / appState.cellSize),
      fy = Math.floor((cy + Math.sin(a) * d) / appState.cellSize),
      fw = 3 + ((R0() * 4) | 0),
      fh = 2 + ((R0() * 3) | 0),
      code = R0() < 0.8 ? 'f' : 'k';
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++)
        if (x >= 0 && y >= 0 && x < W && y < H && cellOut(x, y)) m.cells[y * W + x] = code;
    if (R0() < 0.4) {
      const gx = (fx - 1) * appState.cellSize,
        gy = (fy + fh / 2) * appState.cellSize;
      if (ok(gx, gy, 20) && Math.hypot(gx - cx, gy - cy) > wallR(angOf(gx, gy)) + 20)
        add('grange', gx, gy, Math.PI / 2, 1, 20);
    }
  }
  const freeCell = (x, y) => {
    const i = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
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
      const X = (x + 0.5) * appState.cellSize,
        Y = (y + 0.5) * appState.cellSize;
      if (inWall(X, Y, 6)) m.dist[y * W + x] = sector(X, Y);
    }
  const T = (text, x, y, size, font) =>
    O.push({ id: newUniqueId(), t: 'text', x: round1(x), y: round1(y), r: 0, text, size, font, col: INK });
  const TP = (text, a, k) =>
    T(text, cx + Math.cos(a) * wallR(a) * k, cy + Math.sin(a) * wallR(a) * k, 17, 'plume');
  T(m.name.toUpperCase(), cx, Math.max(34, cy - Math.max(wallR(-Math.PI / 2), R) - 44), 32, 'titre');
  TP('Haute-Ville', -1.71, 0.73);
  TP(water === 'aucune' ? 'Quartier Neuf' : 'Quartier du Port', 0.15, organic ? 0.68 : 0.81);
  TP('Quartier des Artisans', Math.PI / 2, 0.74);
  TP('Bas-Quartier', Math.PI - 0.07, 0.74);
  // Noms des faubourgs, à l'écart de la route.
  const fNames = shuffle([
    'Les Masures',
    'Faubourg Saint-' + randomName(2),
    'La Bourbe',
    'Faubourg des Tanneurs',
    'Les Gueux',
    'Bas-Faubourg',
  ]);
  fbg.forEach((f, i) => {
    const lx = f.x - Math.sin(f.a) * f.r * 0.55,
      ly = f.y + Math.cos(f.a) * f.r * 0.55;
    T(fNames[i % fNames.length], lx, ly, 15, 'plume');
  });
  T('Le Marché', cx, pl.y1 + 14, 14, 'plume');
  // Une fois sur deux, plan retourné de gauche à droite : l'eau (rivière, mer ou lac)
  // n'est pas toujours à l'est de la ville.
  if (R0() < 0.5) {
    for (const o of O) {
      o.x = round1(Wu - o.x);
      if (o.t !== 'text') o.r = round1((Math.PI - (o.r || 0)) * 1000) / 1000;
    }
    for (const p of P) p.pts = p.pts.map(([x, y]) => [round1(Wu - x), y]);
    if (m.deco) for (const d of m.deco) d[1] = round1(Wu - d[1]);
    const flip = (a) => {
      for (let y = 0; y < H; y++) {
        const row = a.slice(y * W, y * W + W).reverse();
        for (let x = 0; x < W; x++) a[y * W + x] = row[x];
      }
    };
    flip(m.cells);
    if (m.dist) flip(m.dist);
  }
  appState.cellSize = pCS;
  return m;
}
