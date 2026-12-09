/**
 * city-streets
 * Génération d'une ville : grandes rues, contour, rempart et réseau de rues.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { round1, newUniqueId } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';

/** Directions des grandes rues qui partent du centre (une descend toujours vers la mer ou le lac). */
export function chooseMainAxes(c: CityGen) {
  const { centerX, centerY, lake, organic, rand, water } = c;
  // Grands axes : 4 en croix pour la ville ronde ; 3 à 5, irréguliers, pour la ville organique.
  let axes;
  if (organic) {
    const n = 3 + ((rand() * 3) | 0),
      a0 = rand() * TAU;
    axes = [];
    for (let i = 0; i < n; i++) axes.push(a0 + ((i + (rand() - 0.5) * 0.5) * TAU) / n);
  } else axes = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => a + (rand() - 0.5) * 0.25);
  const angleDiff = (a, b) => Math.abs(((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
  // Mer ou lac : une grande rue descend toujours vers l'eau (port, jetée).
  if (water === 'mer' || water === 'lac') {
    const wa = water === 'mer' ? 0 : Math.atan2(lake.y - centerY, lake.x - centerX);
    if (axes.every((a) => angleDiff(a, wa) > 0.45)) {
      const k = axes.reduce((bi, a, i) => (angleDiff(a, wa) < angleDiff(axes[bi], wa) ? i : bi), 0);
      if (organic && axes.length > 3) axes[k] = wa + (rand() - 0.5) * 0.2;
      else axes.push(wa + (rand() - 0.5) * 0.2);
    }
  }
  Object.assign(c, { axes, angleDiff });
}

/** Contour de la ville : rayon du rempart et des faubourgs selon la direction. */
export function shapeOutline(c: CityGen) {
  const { angleDiff, axes, centerX, centerY, heightPx, organic, pond, radius, rand, shoreDistance, water, widthPx } = c;
  // Rayon de la ville selon la direction : contour irrégulier, étiré le long des routes, creusé par l'obstacle.
  const outlineWaves = organic
    ? [2, 3, 4, 5, 6].map((k) => ({ k, amp: (0.3 / k) * (0.4 + rand() * 1.2), ph: rand() * TAU }))
    : [];
  const axisLobes = organic ? axes.map(() => 0.12 + rand() * 0.22) : [];
  const faubourgBulges = organic ? axes.map(() => 0.35 + rand() * 0.35) : [];
  const outlineFactor = (a) => {
    let f = 0.9;
    for (const h of outlineWaves) f += h.amp * Math.sin(h.k * a + h.ph);
    axes.forEach((b, i) => (f += axisLobes[i] * Math.exp(-((angleDiff(a, b) / 0.32) ** 2))));
    if (pond) f -= 0.36 * Math.exp(-((angleDiff(a, pond.a) / 0.42) ** 2));
    return Math.max(0.5, Math.min(1.3, f));
  };
  // Le rempart s’arrête sur la berge : la rivière borde la ville au lieu de la traverser.
  const radiusUntilShore = (a, rmax) => {
    for (let d = 0; d <= rmax; d += 3) {
      const x = centerX + Math.cos(a) * d,
        y = centerY + Math.sin(a) * d;
      // Berge de la rivière, ou bord de la carte (marge en haut pour le nom de la ville).
      if (
        shoreDistance(x, y) < (water === 'aucune' ? 8 : 34) ||
        x < 30 ||
        x > widthPx - 30 ||
        y < 96 ||
        y > heightPx - 30
      )
        return Math.max(radius * 0.45, d);
    }
    return rmax;
  };
  const wallRadius =
    organic || water === 'mer' || water === 'lac'
      ? (a) => radiusUntilShore(a, radius * (organic ? outlineFactor(a) : 1))
      : () => radius;
  // Faubourgs : la ville déborde du rempart le long des grandes routes.
  const outerRadius = organic
    ? (a) => {
        let f = outlineFactor(a);
        axes.forEach((b, i) => (f += faubourgBulges[i] * Math.exp(-((angleDiff(a, b) / 0.16) ** 2))));
        return radius * f;
      }
    : () => radius * 1.45;
  const angleFromCenter = (x, y) => Math.atan2(y - centerY, x - centerX);
  const insideWalls = (x, y, margin = 0) =>
    Math.hypot(x - centerX, y - centerY) < wallRadius(angleFromCenter(x, y)) - margin;
  Object.assign(c, { wallRadius, outerRadius, angleFromCenter, insideWalls });
}

/** Nom du tracé de chaque enceinte (valeurs enregistrées dans les cartes). */
const WALL_PATH_TYPES = { palisade: 'palissade', rampart: 'rempart' };

/** Enceinte autour de la ville : rempart ou palissade (et tours de chaque côté de la rivière qui traverse une ville ronde). */
export function buildRamparts(c: CityGen) {
  const { addItem, centerX, centerY, organic, paths, profile, rand, riverX, shoreDistance, wallRadius, water } = c;
  const wallPts = [],
    wallPointCount = organic ? 30 : 20;
  for (let i = 0; i < wallPointCount; i++) {
    const a = -Math.PI + (i * TAU) / wallPointCount,
      rw = wallRadius(a) * (organic ? 0.985 + rand() * 0.03 : 0.97 + rand() * 0.06);
    wallPts.push([round1(centerX + Math.cos(a) * rw), round1(centerY + Math.sin(a) * rw)]);
  }
  wallPts.push(wallPts[0].slice());
  // Sans enceinte (hameau, village), le contour sert encore à savoir où s'arrêtent les maisons.
  if (profile.walls !== 'none')
    paths.push({ id: newUniqueId(), t: WALL_PATH_TYPES[profile.walls], pts: wallPts, w: 1 });
  // Ville ronde : la rivière traverse l'enceinte. Le rempart la franchit par une porte d'eau,
  // gardée par une tour sur chaque rive.
  if (water === 'riviere' && !organic && profile.walls === 'rampart')
    for (let i = 1; i < wallPts.length; i++) {
      const a = wallPts[i - 1],
        b = wallPts[i],
        fa = a[0] - riverX(a[1]),
        fb = b[0] - riverX(b[1]);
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
        while (d < 90 && shoreDistance(x + ux * d * sg, y + uy * d * sg) < 10) d += 2;
        addItem('tour', x + ux * d * sg, y + uy * d * sg, 0, 1, 14);
      }
    }
  Object.assign(c, { wallPts, wallPointCount });
}

/** Grandes rues, rue circulaire et ruelles. */
export function traceStreets(c: CityGen) {
  const {
    axes,
    centerX,
    centerY,
    heightPx,
    organic,
    paths,
    profile,
    radius,
    rand,
    shoreDistance,
    wallRadius,
    water,
    widthPx,
  } = c;
  const streets = [];
  for (const a0 of axes) {
    const pts = [];
    let o = 0,
      a = a0,
      x = centerX + Math.cos(a) * appState.cellSize * 3,
      y = centerY + Math.sin(a) * appState.cellSize * 3;
    const nx = -Math.sin(a0),
      ny = Math.cos(a0);
    if (organic) {
      // Route sinueuse qui part du centre et rejoint le bord de la carte.
      let h = a0;
      for (let k = 0; k < 60; k++) {
        pts.push([round1(x), round1(y)]);
        if (x < -20 || y < -20 || x > widthPx + 20 || y > heightPx + 20) break;
        h += (rand() - 0.5) * 0.22;
        h = a0 + Math.max(-0.35, Math.min(0.35, h - a0));
        x += Math.cos(h) * 34;
        y += Math.sin(h) * 34;
      }
    } else
      for (let d = appState.cellSize * 3; d <= radius * 1.7; d += 34) {
        o += (rand() - 0.5) * 10;
        o = Math.max(-18, Math.min(18, o));
        pts.push([round1(centerX + Math.cos(a) * d + nx * o), round1(centerY + Math.sin(a) * d + ny * o)]);
      }
    if (water === 'mer' || water === 'lac') {
      const k = pts.findIndex((q) => shoreDistance(q[0], q[1]) < 14);
      if (k >= 0) {
        // La rue s'arrête sur le quai.
        const q = pts[Math.max(0, k - 1)],
          r2 = pts[k],
          l = Math.hypot(r2[0] - q[0], r2[1] - q[1]) || 1;
        let ex = q[0],
          ey = q[1];
        for (let d = 0; d < l && shoreDistance(ex, ey) > 11; d += 2) {
          ex = q[0] + ((r2[0] - q[0]) * d) / l;
          ey = q[1] + ((r2[1] - q[1]) * d) / l;
        }
        pts.length = Math.max(1, k);
        pts.push([round1(ex), round1(ey)]);
      }
    }
    streets.push({ t: 'rue', pts, w: 1 });
  }
  const ringPhase = rand() * TAU,
    ringRadius = organic
      ? (a) => wallRadius(a) * (0.52 + 0.08 * Math.sin(2 * a + ringPhase))
      : (a) => wallRadius(a) * 0.55,
    ringPts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    ringPts.push([
      round1(centerX + Math.cos(a) * ringRadius(a) * (0.96 + rand() * 0.08)),
      round1(centerY + Math.sin(a) * ringRadius(a) * (0.96 + rand() * 0.08)),
    ]);
  }
  ringPts.push(ringPts[0].slice());
  if (profile.hasRingStreet) streets.push({ t: 'rue', pts: ringPts, w: 0.8 });
  const alleyCount = !profile.hasAlleys ? 0 : organic ? 6 + ((rand() * 5) | 0) : 8;
  for (let k = 0; k < alleyCount; k++) {
    // Ville organique : ruelles en nombre et angles variables, légèrement courbes.
    const a0 = organic
        ? ((k + (rand() - 0.5) * 0.7) * TAU) / alleyCount
        : (k * Math.PI) / 4 + Math.PI / 8 + (rand() - 0.5) * 0.2,
      bend = organic ? (rand() - 0.5) * 0.9 : 0,
      pts = [];
    const d0 = ringRadius(a0);
    for (let d = d0; ; d += 30) {
      const a = a0 + (bend * (d - d0)) / radius;
      if (d > wallRadius(a) * 0.95) break;
      pts.push([round1(centerX + Math.cos(a) * d), round1(centerY + Math.sin(a) * d)]);
    }
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (let k = 0; k < (profile.hasAlleys ? 4 : 0); k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4 + (rand() - 0.5) * 0.3,
      pts = [];
    for (let d = radius * 0.22; d <= ringRadius(a); d += 26)
      pts.push([round1(centerX + Math.cos(a) * d), round1(centerY + Math.sin(a) * d)]);
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (const s of streets) paths.push({ id: newUniqueId(), ...s });
  Object.assign(c, { streets });
}
