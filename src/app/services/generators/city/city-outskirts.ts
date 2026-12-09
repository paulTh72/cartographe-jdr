/**
 * city-outskirts
 * Génération d'une ville : hors les murs (moulin, faubourgs, champs, arbres).
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { densify, round1, newUniqueId, shuffle } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';

/** Un moulin hors les murs, du côté opposé à l'eau. */
export function placeMill(c: CityGen) {
  const { addItem, centerX, centerY, isFree, radius, rand, wallRadius } = c;
  for (let t = 0; t < 20; t++) {
    const a = Math.PI + (rand() - 0.5) * 1.4,
      d = Math.max(wallRadius(a), radius) * (1.15 + rand() * 0.25),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 16)) {
      addItem('moulin', x, y, 0, 1, 16, 'Moulin');
      break;
    }
  }
}

/** Faubourgs pauvres hors les murs : masures sur terre battue, devant les portes, le long des routes. */
export function buildFaubourgs(c: CityGen) {
  const {
    H,
    W,
    addItem,
    axes,
    centerX,
    centerY,
    cityMap,
    heightPx,
    insideWalls,
    isFree,
    paths,
    profile,
    radius,
    rand,
    shoreDistance,
    streets,
    wallRadius,
    widthPx,
  } = c;
  if (!profile.hasFaubourgs) {
    Object.assign(c, { faubourgs: [] });
    return;
  }
  // Faubourgs pauvres hors les murs : masures sur terre battue, devant les portes, le long des routes.
  const faubourgs = [],
    // Ordre des routes mélangé au hasard (mélange de Fisher-Yates : un tri avec un comparateur
    // au hasard ne donne pas toujours le même résultat pour les mêmes tirages).
    roadsOut = shuffle(
      streets
        .slice(0, axes.length)
        .map((s) => densify(s.pts, 6))
        .filter((dp) => dp.length > 12),
    ),
    faubourgCount = Math.min(roadsOut.length, 1 + ((rand() * 2) | 0) + (rand() < 0.35 ? 1 : 0));
  for (const dp of roadsOut) {
    if (faubourgs.length >= faubourgCount) break;
    const k = dp.findIndex((q) => !insideWalls(q[0], q[1], -34));
    if (k < 0 || k + 6 >= dp.length) continue;
    const q = dp[k + 6],
      q2 = dp[Math.min(dp.length - 1, k + 7)],
      ra = Math.atan2(q2[1] - q[1], q2[0] - q[0]),
      fr = radius * (0.24 + rand() * 0.1),
      f = { x: q[0], y: q[1], r: fr, a: ra, ph: rand() * TAU };
    // Pas collé au bord de la carte, ni sous le nom de la ville en haut.
    const m0 = fr * 0.7,
      titleY = Math.max(34, centerY - Math.max(wallRadius(-Math.PI / 2), radius) - 44);
    if (f.x < m0 || f.y < m0 || f.x > widthPx - m0 || f.y > heightPx - m0 || shoreDistance(f.x, f.y) < 30) continue;
    if (Math.abs(f.x - centerX) < 260 && f.y - fr < titleY + 24) continue;
    if (faubourgs.some((g) => Math.hypot(g.x - f.x, g.y - f.y) < g.r + f.r)) continue;
    faubourgs.push(f);
    const inF = (x, y, m2 = 0) => {
      const t = Math.atan2(y - f.y, x - f.x),
        lim = f.r * (1 + 0.22 * Math.sin(3 * t + f.ph) + 0.1 * Math.sin(5 * t + 2 * f.ph));
      return (
        Math.hypot(x - f.x, y - f.y) < lim - m2 &&
        !insideWalls(x, y, -16) &&
        shoreDistance(x, y) > 6 &&
        x > 8 &&
        y > 8 &&
        x < widthPx - 8 &&
        y < heightPx - 8
      );
    };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const X = (x + 0.5) * appState.cellSize,
          Y = (y + 0.5) * appState.cellSize;
        if (cityMap.cells[y * W + x] === 'g' && inF(X, Y)) {
          cityMap.cells[y * W + x] = 'd';
          cityMap.dist[y * W + x] = '4';
        }
      }
    // Venelles de terre qui partent de la route.
    const nL = 3 + ((rand() * 3) | 0);
    for (let l = 0; l < nL; l++) {
      const s0 = dp[Math.max(k + 2, Math.min(dp.length - 1, k + 2 + ((rand() * 14) | 0)))],
        side = rand() < 0.5 ? -1 : 1;
      let h = ra + side * (Math.PI / 2 + (rand() - 0.5) * 0.7),
        x = s0[0],
        y = s0[1];
      const pts = [[round1(x), round1(y)]];
      for (let st2 = 0; st2 < 8; st2++) {
        h += (rand() - 0.5) * 0.5;
        x += Math.cos(h) * 18;
        y += Math.sin(h) * 18;
        if (!inF(x, y, 6)) break;
        pts.push([round1(x), round1(y)]);
      }
      if (pts.length > 2) paths.push({ id: newUniqueId(), t: 'ruelle', pts, w: 0.75 });
    }
    // Masures serrées, orientées au hasard autour de la route.
    for (let t = 0, n = 0; t < 400 && n < 70; t++) {
      const a = rand() * TAU,
        d = Math.sqrt(rand()) * f.r * 1.3,
        x = f.x + Math.cos(a) * d,
        y = f.y + Math.sin(a) * d;
      if (!inF(x, y, 4)) continue;
      const rn = rand(),
        type = rn < 0.8 ? 'masure' : 'maison',
        rad = type === 'masure' ? 8 : 11;
      if (isFree(x, y, rad)) {
        addItem(
          type,
          x,
          y,
          ra + (rand() < 0.5 ? 0 : Math.PI / 2) + (rand() - 0.5) * 0.6,
          type === 'maison' ? 0.8 : 1,
          rad,
        );
        n++;
      }
    }
    for (let t = 0; t < 20; t++) {
      const x = f.x + (rand() - 0.5) * f.r,
        y = f.y + (rand() - 0.5) * f.r;
      if (inF(x, y, 10) && isFree(x, y, 7)) {
        addItem('puits', x, y, 0, 0.9, 7);
        break;
      }
    }
  }
  Object.assign(c, { faubourgs });
}

/** Champs, jardins et granges autour de la ville, arbres hors les murs et dans les jardins de la haute ville. */
export function addFieldsAndTrees(c: CityGen) {
  const {
    H,
    W,
    addItem,
    angleFromCenter,
    centerX,
    centerY,
    cityMap,
    isFree,
    organic,
    outerRadius,
    pond,
    radius,
    rand,
    shoreDistance,
    wallRadius,
  } = c;
  const isFarmlandCell = (x, y) => {
    const X = (x + 0.5) * appState.cellSize,
      Y = (y + 0.5) * appState.cellSize;
    const a = angleFromCenter(X, Y);
    return (
      Math.hypot(X - centerX, Y - centerY) > Math.max(wallRadius(a) + 22, organic ? outerRadius(a) + 10 : 0) &&
      shoreDistance(X, Y) > 10 &&
      cityMap.cells[y * W + x] !== 'd' &&
      !(pond && cityMap.cells[y * W + x] === pond.code)
    );
  };
  for (let f = 0; f < c.profile.fieldCount; f++) {
    const a = rand() * TAU,
      d = wallRadius(a) + radius * (0.2 + rand() * 0.6),
      fx = Math.floor((centerX + Math.cos(a) * d) / appState.cellSize),
      fy = Math.floor((centerY + Math.sin(a) * d) / appState.cellSize),
      fw = 3 + ((rand() * 4) | 0),
      fh = 2 + ((rand() * 3) | 0),
      code = rand() < 0.8 ? 'f' : 'k';
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++)
        if (x >= 0 && y >= 0 && x < W && y < H && isFarmlandCell(x, y)) cityMap.cells[y * W + x] = code;
    if (rand() < 0.4) {
      const gx = (fx - 1) * appState.cellSize,
        gy = (fy + fh / 2) * appState.cellSize;
      if (isFree(gx, gy, 20) && Math.hypot(gx - centerX, gy - centerY) > wallRadius(angleFromCenter(gx, gy)) + 20)
        addItem('grange', gx, gy, Math.PI / 2, 1, 20);
    }
  }
  const isGrassAt = (x, y) => {
    const i = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
    return cityMap.cells[i] === 'g';
  };
  for (let k = 0; k < 12; k++) {
    const a = rand() * TAU,
      d = wallRadius(a) + radius * (0.15 + rand() * 0.7),
      gx = centerX + Math.cos(a) * d,
      gy = centerY + Math.sin(a) * d;
    for (let t = 0; t < 16; t++) {
      const x = gx + (rand() - 0.5) * 120,
        y = gy + (rand() - 0.5) * 120;
      if (
        Math.hypot(x - centerX, y - centerY) > wallRadius(angleFromCenter(x, y)) + 16 &&
        isGrassAt(x, y) &&
        isFree(x, y, 9)
      )
        addItem(rand() < 0.85 ? 'arbre' : 'buisson', x, y, rand() * TAU, 0.8 + rand() * 0.5, 9);
    }
  }
  for (let t = 0; t < 14; t++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.4,
      d = wallRadius(a) * (0.6 + rand() * 0.3),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 8)) addItem('arbre', x, y, rand() * TAU, 0.7, 8);
  }
}
