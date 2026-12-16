/**
 * city-streets
 * Génération d'une ville : grandes rues, contour, rempart et réseau de rues.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { round1, newUniqueId } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';
import { isNearMapEdge } from './city-orientation.js';
import { stopAtShore, traceOrganicStreets } from './city-street-network.js';
import { distanceToPond } from './city-water.js';

/** Ville ronde : les maisons débordent du rempart jusqu'à cette part du rayon en plus, le long des rues. */
const ROUND_CITY_SPRAWL = 0.45;

/**
 * Le rempart passe à cette distance de la rive de l'étang, en unités de dessin : l'étang est peint en cases
 * de 16, dont le bord dépasse la rive d'une demi-case ou plus, et le mur a sa propre épaisseur.
 */
const WALL_DISTANCE_FROM_POND = 22;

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
  const { angleDiff, axes, centerX, centerY, organic, pond, radius, rand, shoreDistance, water } = c;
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
      // Berge de la rivière, rive de l'étang, ou bord de la carte (marge en haut pour le nom de la ville).
      if (
        shoreDistance(x, y) < (water === 'aucune' ? 8 : 34) ||
        (pond && distanceToPond(pond, x, y) < WALL_DISTANCE_FROM_POND) ||
        isNearMapEdge(c, x, y)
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
        axes.forEach(
          (b, i) =>
            (f += faubourgBulges[i] * c.population.roadsideSprawlFactor * Math.exp(-((angleDiff(a, b) / 0.16) ** 2))),
        );
        return radius * f;
      }
    : () => radius * (1 + ROUND_CITY_SPRAWL * c.population.roadsideSprawlFactor);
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

/** Rues de la ville : réseau en branches pour la ville organique, plan régulier pour la ville ronde. */
export function traceStreets(c: CityGen) {
  if (c.organic) traceOrganicStreets(c);
  else {
    c.streets = c.axes.map((direction) => ({ t: 'rue', pts: traceRoundMainStreet(c, direction), w: 1 }));
    addRingAndAlleys(c);
  }
  for (const s of c.streets) c.paths.push({ id: newUniqueId(), ...s });
}

/** Ville ronde : une grande rue presque droite du centre jusqu'au-delà du rempart. */
function traceRoundMainStreet(c: CityGen, direction: number): number[][] {
  const { centerX, centerY, radius, rand } = c;
  const points = [],
    normalX = -Math.sin(direction),
    normalY = Math.cos(direction);
  let offset = 0;
  for (let d = appState.cellSize * 3; d <= radius * 1.7; d += 34) {
    offset += (rand() - 0.5) * 10;
    offset = Math.max(-18, Math.min(18, offset));
    points.push([
      round1(centerX + Math.cos(direction) * d + normalX * offset),
      round1(centerY + Math.sin(direction) * d + normalY * offset),
    ]);
  }
  return stopAtShore(c, points);
}

/** Ville ronde : rue circulaire à mi-chemin du rempart, ruelles droites vers le rempart et vers le centre. */
function addRingAndAlleys(c: CityGen) {
  const { centerX, centerY, profile, radius, rand, streets, wallRadius } = c;
  // Ce tirage ne sert plus, mais le retirer changerait toutes les villes rondes.
  rand();
  const ringRadius = (a: number) => wallRadius(a) * 0.55,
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
  for (let k = 0; k < (profile.hasAlleys ? 8 : 0); k++) {
    const a0 = (k * Math.PI) / 4 + Math.PI / 8 + (rand() - 0.5) * 0.2,
      pts = [];
    for (let d = ringRadius(a0); d <= wallRadius(a0) * 0.95; d += 30)
      pts.push([round1(centerX + Math.cos(a0) * d), round1(centerY + Math.sin(a0) * d)]);
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
  for (let k = 0; k < (profile.hasAlleys ? 4 : 0); k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4 + (rand() - 0.5) * 0.3,
      pts = [];
    for (let d = radius * 0.22; d <= ringRadius(a); d += 26)
      pts.push([round1(centerX + Math.cos(a) * d), round1(centerY + Math.sin(a) * d)]);
    if (pts.length > 1) streets.push({ t: 'ruelle', pts, w: 1 });
  }
}
