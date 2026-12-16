/**
 * city-harbor
 * Génération d'une ville : ponts, port, bateaux et marchandises.
 */
import { TAU } from '../../../core/constants.js';
import { distToPolyline, round1, newUniqueId } from '../../../core/utils/math.util.js';
import type { CityGen } from './city-context.js';

/** Ponts là où les rues franchissent la rivière, et barques sur la rivière. */
export function addBridgesAndRiverBoats(c: CityGen) {
  const { addItem, heightPx, riverWidth, riverX, streets, water } = c;
  for (const s of water === 'riviere' ? streets : []) {
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1],
        b = s.pts[i],
        fa = a[0] - riverX(a[1]),
        fb = b[0] - riverX(b[1]);
      if (fa * fb < 0) {
        const t = fa / (fa - fb),
          x = a[0] + (b[0] - a[0]) * t,
          y = a[1] + (b[1] - a[1]) * t;
        addItem('pont', x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), 1.3 * (s.w || 1) * Math.max(1, riverWidth), 18);
      }
    }
  }
  if (water === 'riviere')
    for (const yy of [heightPx * 0.16, heightPx * 0.84]) {
      addItem('bateau', riverX(yy), yy, Math.PI / 2 + 0.08, 0.9, 14);
    }
}

/** Le quai ne dépasse le rempart que de cette distance, au bout de la ville (en unités de dessin). */
const QUAY_MAX_DISTANCE_FROM_WALL = 60;

/** Garde le plus long morceau du quai qui longe le rempart : le quai ne file pas au-delà de la ville. */
function keepQuayAlongWall(c: CityGen, quay: number[][]) {
  if (c.profile.walls === 'none' || !c.wallPts) return;
  let best: number[][] = [],
    current: number[][] = [];
  for (const point of quay) {
    current = distToPolyline(point[0], point[1], c.wallPts) < QUAY_MAX_DISTANCE_FROM_WALL ? [...current, point] : [];
    if (current.length > best.length) best = current;
  }
  quay.splice(0, quay.length, ...best);
}

/** Port : quai de pierre le long de la rive, pontons, navires et entrepôts. Petit port fluvial, port lacustre moyen ou grand port de mer. */
export function buildHarbor(c: CityGen) {
  const {
    addItem,
    centerX,
    centerY,
    coastX,
    heightPx,
    isFree,
    lake,
    lakeRadiusAt,
    paths,
    radius,
    profile,
    rand,
    riverWidth,
    riverX,
    shoreDistance,
    water,
    widthPx,
  } = c;
  // Mer ou lac : jetées au bout des rues qui descendent à l'eau, barques au mouillage.
  // Port : quai de pierre le long de la rive, pontons, navires et entrepôts.
  // Sa taille dépend de l'eau : petit port fluvial, port lacustre moyen, grand port de mer.
  if (water !== 'aucune') {
    // Un hameau, un village ou un bourg n'a qu'un petit port, même au bord de la mer.
    const big = water === 'mer' && !profile.hasSmallHarborOnly,
      mid = water === 'lac' && !profile.hasSmallHarborOnly,
      grad = (x, y) => {
        const gx = shoreDistance(x + 2, y) - shoreDistance(x - 2, y),
          gy = shoreDistance(x, y + 2) - shoreDistance(x, y - 2),
          l = Math.hypot(gx, gy) || 1;
        return [gx / l, gy / l];
      };
    // Point de rive à une distance donnée de l'eau, sur la ligne qui part du centre.
    const shoreAt = (u, off) => {
      let x, y;
      if (water === 'lac') {
        const t0 = Math.atan2(centerY - lake.y, centerX - lake.x),
          t = t0 + u / lake.r;
        x = lake.x + Math.cos(t) * (lakeRadiusAt(t) + off);
        y = lake.y + Math.sin(t) * (lakeRadiusAt(t) + off);
      } else {
        y = centerY + u;
        x = (water === 'mer' ? coastX(y) : riverX(y) - 16 * riverWidth) - off;
      }
      return [x, y];
    };
    const Lq = radius * (big ? 1.4 : mid ? 0.9 : 0.75),
      quai = [];
    for (let u = -Lq / 2; u <= Lq / 2; u += 18) {
      const q = shoreAt(u, 9);
      if (q[0] > 20 && q[1] > 60 && q[0] < widthPx - 20 && q[1] < heightPx - 20)
        quai.push([round1(q[0]), round1(q[1])]);
    }
    keepQuayAlongWall(c, quai);
    if (quai.length > 2) {
      paths.push({ id: newUniqueId(), t: 'quai', pts: quai, w: 1 });
      const nP = big ? 4 + ((rand() * 3) | 0) : mid ? 3 : 2,
        ships = big ? 2 + ((rand() * 3) | 0) : mid ? (rand() < 0.6 ? 1 : 0) : 0;
      let shipN = 0;
      for (let k = 0; k < nP; k++) {
        const q = quai[Math.round(((k + 0.5) * (quai.length - 1)) / nP)],
          [gx, gy] = grad(q[0], q[1]),
          dx = -gx,
          dy = -gy,
          len = big ? 70 + rand() * 50 : mid ? 40 + rand() * 25 : 22,
          pts = [];
        for (let d = 0; d <= len; d += Math.min(20, len)) pts.push([round1(q[0] + dx * d), round1(q[1] + dy * d)]);
        const e = pts[pts.length - 1];
        if (e[0] < 10 || e[1] < 10 || e[0] > widthPx - 10 || e[1] > heightPx - 10 || shoreDistance(e[0], e[1]) > -4)
          continue;
        paths.push({ id: newUniqueId(), t: 'ponton', pts, w: big ? 1.2 : 1 });
        const ang = Math.atan2(dy, dx);
        // Navires à quai le long des grands pontons, barques ailleurs.
        for (const side of [-1, 1]) {
          const along = len * (0.45 + rand() * 0.3),
            ship = shipN < ships && len > 50 && rand() < 0.7,
            sd = ship ? 22 : 14,
            bx = q[0] + dx * along - dy * side * sd,
            by = q[1] + dy * along + dx * side * sd;
          if (shoreDistance(bx, by) > (ship ? -18 : water === 'riviere' ? -1 : -8)) continue;
          if (ship) {
            addItem('voilier', bx, by, ang, 1, 24);
            shipN++;
          } else if (rand() < (water === 'riviere' ? 0.9 : 0.6))
            addItem('bateau', bx, by, ang + (rand() - 0.5) * 0.3, 0.85, 10);
        }
      }
      // Entrepôts et marchandises derrière le quai.
      const nE = big ? 3 : mid ? 2 : 1;
      for (let t = 0, n = 0; t < 80 && n < nE; t++) {
        const u = (rand() - 0.5) * Lq * 0.9,
          [x, y] = shoreAt(u, 24 + rand() * 16),
          [gx, gy] = grad(x, y);
        if (isFree(x, y, 18)) {
          addItem('entrepot', x, y, Math.atan2(gy, gx) + Math.PI / 2, 1, 22);
          n++;
          const [x2, y2] = shoreAt(u + 26, 20);
          if (isFree(x2, y2, 9)) addItem('caisses', x2, y2, rand() * TAU, 1, 9);
        }
      }
    }
  }
}

/** Barques au mouillage sur la mer ou le lac, et caisses de marchandises près de l'eau. */
export function addBoatsAndCrates(c: CityGen) {
  const {
    addItem,
    centerX,
    centerY,
    footprints,
    heightPx,
    insideWalls,
    isFree,
    radius,
    rand,
    shoreDistance,
    water,
    widthPx,
  } = c;
  if (water === 'mer' || water === 'lac')
    for (let t = 0, n = 0; t < 300 && n < (water === 'mer' ? 7 : 5); t++) {
      const x = rand() * widthPx,
        y = rand() * heightPx,
        d = shoreDistance(x, y);
      if (d < -24 && d > -160 && footprints.every((c) => Math.hypot(x - c[0], y - c[1]) > 40)) {
        addItem('bateau', x, y, rand() * TAU, 0.9, 14);
        n++;
      }
    }
  for (let t = 0; t < (water === 'aucune' ? 0 : 40); t++) {
    const y = centerY + (rand() - 0.5) * radius,
      x = centerX + (rand() - 0.2) * radius * 1.4;
    if (shoreDistance(x, y) > 26 || shoreDistance(x, y) < 12) continue;
    if (insideWalls(x, y, 14) && isFree(x, y, 9)) {
      addItem('caisses', x, y, rand() * TAU, 1, 9);
      break;
    }
  }
}
