/**
 * city-buildings
 * Génération d'une ville : règles de pose, monuments, portes, tours et maisons.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { densify, distToPolyline, pickRandom } from '../../../core/utils/math.util.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { CityGen } from './city-context.js';
import type { PopulationSettings } from './city-population.js';
import { furnishPlaza } from './city-plaza.js';
import { findParvis, pointsAroundSquare } from './city-squares.js';

/** Règles de pose : une place libre pour un bâtiment, et le quartier d'un point. */
export function definePlacementRules(c: CityGen) {
  const { W, cityMap, footprints, heightPx, paths, plaza, pond, population, shoreDistance, squareCells, widthPx } = c;
  const STREET_HALF_WIDTH = { rue: 8.5, ruelle: 4.5, rempart: 6, palissade: 2, quai: 7, ponton: 4.5 };
  const isFree = (x, y, r) => {
    if (x < r || y < r || x > widthPx - r || y > heightPx - r) return false;
    if (x > plaza.x0 - r * 0.7 && x < plaza.x1 + r * 0.7 && y > plaza.y0 - r * 0.7 && y < plaza.y1 + r * 0.7)
      return false;
    if (shoreDistance(x, y) < r) return false;
    if (squareCells.size && isOnSquare(c, x, y, r)) return false;
    if (pond) {
      const ci = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
      if (cityMap.cells[ci] === pond.code || Math.hypot(x - pond.x, y - pond.y) < pond.r * 0.9 + r) return false;
    }
    for (const p of paths) {
      if (p.t === 'riviere') continue;
      if (distToPolyline(x, y, p.pts) < (STREET_HALF_WIDTH[p.t] || 4) * (p.w || 1) + r * 0.72) return false;
    }
    for (const c of footprints)
      if (Math.hypot(x - c[0], y - c[1]) < (c[2] + r) * 0.8 * population.houseGapFactor) return false;
    return true;
  };
  const districtAt = (x: number, y: number) => findDistrict(c, x, y);
  Object.assign(c, { STREET_HALF_WIDTH, isFree, districtAt });
}

/** Une des autres places (parvis, petites places…) touche-t-elle un élément de ce rayon ? */
function isOnSquare(c: CityGen, x: number, y: number, r: number): boolean {
  const reach = r * 0.7;
  return [
    [x, y],
    [x - reach, y],
    [x + reach, y],
    [x, y - reach],
    [x, y + reach],
  ].some(([px, py]) =>
    c.squareCells.has(Math.floor(py / appState.cellSize) * c.W + Math.floor(px / appState.cellSize)),
  );
}

/** Quartier d'un point : celui du centre près de la place, sinon celui du quart (est, sud, ouest, nord) où il se trouve. */
function findDistrict(c: CityGen, x: number, y: number): string {
  const { centerX, centerY, profile, wallRadius, water } = c;
  const layout = profile.districts;
  if (!layout) return '';
  const d = Math.hypot(x - centerX, y - centerY);
  const a = Math.atan2(y - centerY, x - centerX);
  if (d < wallRadius(a) * layout.centerShare) return layout.center;
  if (Math.abs(a) < Math.PI / 4) return water === 'aucune' ? layout.eastWithoutWater : layout.east;
  if (a >= Math.PI / 4 && a <= (3 * Math.PI) / 4) return layout.south;
  if (Math.abs(a) > (3 * Math.PI) / 4) return layout.west;
  return layout.north;
}

/** Monuments : fontaine, marché, statue et puits sur la place, église, château et temple, selon le type de lieu. */
export function placeLandmarks(c: CityGen) {
  placePlazaFeatures(c);
  if (c.profile.hasChurch) placeChurch(c);
  if (c.profile.hasCastle) placeCastle(c);
  if (c.profile.hasTemple) placeTemple(c);
}

/** La grande place : aménagement tiré au hasard (un simple puits pour un hameau). Note s'il y a un marché, pour son nom. */
function placePlazaFeatures(c: CityGen) {
  const { addItem, plaza, profile } = c,
    centerX = (plaza.x0 + plaza.x1) / 2,
    centerY = (plaza.y0 + plaza.y1) / 2;
  if (!profile.hasMarket) {
    addItem('puits', centerX, centerY, 0, 1, 7);
    c.plazaHasMarket = false;
    return;
  }
  const area = { x: centerX, y: centerY, halfWidth: (plaza.x1 - plaza.x0) / 2, halfHeight: (plaza.y1 - plaza.y0) / 2 };
  c.plazaHasMarket = furnishPlaza(c, area) > 0;
}

/** L'église (une cathédrale, plus grande, dans une capitale) et son cimetière : au bord du parvis, sinon à un coin de la place. */
function placeChurch(c: CityGen) {
  const { addItem, isFree, plaza, profile } = c;
  const scale = profile.landmarkScale,
    parvis = findParvis(c);
  const spots = parvis
    ? pointsAroundSquare(parvis, parvis.radius + 30 * scale)
    : [
        [plaza.x1 + 40 * scale, plaza.y0 - 32 * scale],
        [plaza.x0 - 40 * scale, plaza.y0 - 32 * scale],
        [plaza.x1 + 40 * scale, plaza.y1 + 32 * scale],
      ];
  for (const [x, y] of spots)
    if (isFree(x, y, 28 * scale)) {
      addItem(
        'eglise',
        x,
        y,
        0,
        scale,
        30 * scale,
        (scale > 1 ? 'Cathédrale Saint-' : 'Église Saint-') + randomName(2),
      );
      if (isFree(x + 60 * scale, y, 12)) addItem('tombes', x + 60 * scale, y, 0, 1, 12);
      break;
    }
}

/** Essais pour poser le château ou le temple : les rues de la ville organique laissent peu de grandes places libres. */
const LANDMARK_ATTEMPTS = 40;
/** Après les 12 premiers essais, on cherche de plus en plus loin de la direction prévue. */
const LANDMARK_FIRST_ATTEMPTS = 12;
const LANDMARK_SPREAD_GROWTH = 0.12;

/** Largeur (radians) de la zone où l'on cherche une place libre pour un monument, au t-ième essai. */
function landmarkSpread(attempt: number, firstSpread: number): number {
  return firstSpread + Math.max(0, attempt - LANDMARK_FIRST_ATTEMPTS) * LANDMARK_SPREAD_GROWTH;
}

/** Le château (un palais, plus grand, dans une capitale), au nord-ouest près de l'enceinte. */
function placeCastle(c: CityGen) {
  const { addItem, centerX, centerY, isFree, profile, rand, wallRadius } = c;
  const scale = profile.landmarkScale;
  for (let t = 0; t < LANDMARK_ATTEMPTS; t++) {
    const a = -2.3 + (rand() - 0.5) * landmarkSpread(t, 0.5),
      d = wallRadius(a) * (0.72 + rand() * 0.06),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 28 * scale)) {
      const name = scale > 1 ? 'Palais ' + nameWithDe(randomName(2)) : 'Château ' + nameWithDe(randomName(2));
      addItem('chateau', x, y, a + Math.PI / 2, scale, 30 * scale, name);
      break;
    }
  }
}

/** Le temple, au sud-ouest, entre la place et l'enceinte. */
function placeTemple(c: CityGen) {
  const { addItem, centerX, centerY, isFree, rand, wallRadius } = c;
  for (let t = 0; t < LANDMARK_ATTEMPTS; t++) {
    const a = 2.3 + (rand() - 0.5) * landmarkSpread(t, 0.6),
      d = wallRadius(a) * (0.32 + rand() * 0.1),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 26)) {
      addItem('temple', x, y, a, 1, 27, 'Temple ' + nameWithDe(randomName(2)));
      break;
    }
  }
}

/** Portes là où les grandes rues franchissent le rempart, et tours le long du rempart. */
export function placeGatesAndTowers(c: CityGen) {
  const { addItem, axes, profile, shoreDistance, streets, wallPointCount, wallPts } = c;
  if (profile.walls !== 'rampart') return;
  const gates = [];
  for (const s of streets.slice(0, axes.length)) {
    const dp = densify(s.pts, 4);
    let best = null,
      bd = 1e9;
    dp.forEach((q, i) => {
      const d = distToPolyline(q[0], q[1], wallPts);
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
      addItem('porte', q[0], q[1], a + Math.PI / 2, 1, 15);
      gates.push(q);
    }
  }
  wallPts.slice(0, wallPointCount).forEach((q, i) => {
    if (
      i % 2 === 0 &&
      gates.every((g2) => Math.hypot(g2[0] - q[0], g2[1] - q[1]) > 44) &&
      shoreDistance(q[0], q[1]) > 8
    )
      addItem('tour', q[0], q[1], 0, 0.85, 10);
  });
}

/** Maisons, tavernes, forges et demeures le long des rues, puis maisons pour remplir les îlots. */
export function placeHouses(c: CityGen) {
  const {
    STREET_HALF_WIDTH,
    addItem,
    angleFromCenter,
    centerX,
    centerY,
    districtAt,
    isFree,
    organic,
    outerRadius,
    population,
    radius,
    rand,
    streets,
    wallRadius,
  } = c;
  for (const s of streets) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1],
        b = s.pts[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]),
        nx = -Math.sin(ang),
        ny = Math.cos(ang);
      for (let t = 11; t < L; t += population.streetHouseSpacing) {
        const px = a[0] + ((b[0] - a[0]) * t) / L,
          py = a[1] + ((b[1] - a[1]) * t) / L;
        for (const side of [-1, 1]) {
          const dc0 = Math.hypot(px - centerX, py - centerY);
          const sec = districtAt(px, py),
            rn = rand();
          let type = 'maison',
            rad = 12;
          if (rn < 0.05 && dc0 < radius * 0.55) {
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
              STREET_HALF_WIDTH[s.t] * (s.w || 1) +
              (type === 'demeure' ? 18 : type === 'maisonL' ? 9 : 10) +
              rand() * 3,
            x = px + nx * side * off2,
            y = py + ny * side * off2,
            dc = Math.hypot(x - centerX, y - centerY),
            ac = angleFromCenter(x, y);
          if (dc > wallRadius(ac) - 16) {
            const skipChance = outsideWallsSkipChance(organic ? (s.t === 'rue' ? 0.3 : 1) : 0.7, population);
            if (dc > outerRadius(ac) || rand() < skipChance) continue;
          }
          if (isFree(x, y, rad))
            addItem(
              type,
              x,
              y,
              ang + (rand() - 0.5) * 0.12,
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
  const fillAttempts = Math.round(c.profile.houseFillAttempts * population.houseFillFactor);
  for (let t = 0; t < fillAttempts; t++) {
    const a = rand() * TAU,
      d = Math.sqrt(rand()) * (wallRadius(a) - 18),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d,
      type = rand() < 0.25 ? 'maisonL' : 'maison',
      rad = type === 'maison' ? 12 : 15;
    if (isFree(x, y, rad)) addItem(type, x, y, a + Math.PI / 2 + (rand() - 0.5) * 0.2, 1, rad);
  }
}

/**
 * Chance de ne pas bâtir une maison le long d'une rue, hors des murs : plus faible dans une ville peuplée.
 * Population normale : la chance de base telle quelle (un calcul l'arrondirait autrement, et changerait les villes).
 */
function outsideWallsSkipChance(baseChance: number, population: PopulationSettings) {
  if (population.outsideWallsHouseFactor === 1) return baseChance;
  return 1 - Math.min(1, (1 - baseChance) * population.outsideWallsHouseFactor);
}
