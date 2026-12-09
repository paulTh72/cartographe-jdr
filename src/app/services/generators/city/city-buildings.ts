/**
 * city-buildings
 * Génération d'une ville : règles de pose, monuments, portes, tours et maisons.
 */
import { TAU } from '../../../core/constants.js';
import { appState } from '../../../core/state.js';
import { densify, distToPolyline, pickRandom } from '../../../core/utils/math.util.js';
import { nameWithDe, randomName } from '../../names.service.js';
import type { CityGen } from './city-context.js';

/** Règles de pose : une place libre pour un bâtiment, et le quartier d'un point. */
export function definePlacementRules(c: CityGen) {
  const { W, centerX, centerY, cityMap, footprints, heightPx, paths, plaza, pond, shoreDistance, wallRadius, widthPx } =
    c;
  const STREET_HALF_WIDTH = { rue: 8.5, ruelle: 4.5, rempart: 6, palissade: 2, quai: 7, ponton: 4.5 };
  const isFree = (x, y, r) => {
    if (x < r || y < r || x > widthPx - r || y > heightPx - r) return false;
    if (x > plaza.x0 - r * 0.7 && x < plaza.x1 + r * 0.7 && y > plaza.y0 - r * 0.7 && y < plaza.y1 + r * 0.7)
      return false;
    if (shoreDistance(x, y) < r) return false;
    if (pond) {
      const ci = Math.floor(y / appState.cellSize) * W + Math.floor(x / appState.cellSize);
      if (cityMap.cells[ci] === pond.code || Math.hypot(x - pond.x, y - pond.y) < pond.r * 0.9 + r) return false;
    }
    for (const p of paths) {
      if (p.t === 'riviere') continue;
      if (distToPolyline(x, y, p.pts) < (STREET_HALF_WIDTH[p.t] || 4) * (p.w || 1) + r * 0.72) return false;
    }
    for (const c of footprints) if (Math.hypot(x - c[0], y - c[1]) < (c[2] + r) * 0.8) return false;
    return true;
  };
  const districtAt = (x, y) => {
    const d = Math.hypot(x - centerX, y - centerY);
    const a = Math.atan2(y - centerY, x - centerX);
    if (d < wallRadius(a) * 0.3) return '2';
    if (Math.abs(a) < Math.PI / 4) return '6';
    if (a >= Math.PI / 4 && a <= (3 * Math.PI) / 4) return '3';
    if (Math.abs(a) > (3 * Math.PI) / 4) return '4';
    return '1';
  };
  Object.assign(c, { STREET_HALF_WIDTH, isFree, districtAt });
}

/** Monuments : fontaine, marché, statue et puits sur la place, église, château et temple. */
export function placeLandmarks(c: CityGen) {
  const { addItem, centerX, centerY, isFree, plaza, rand, wallRadius } = c;
  addItem('fontaine', centerX, centerY, 0, 1.3, 14);
  addItem('marche', centerX - 30, centerY + 22, 0, 1, 20);
  addItem('statue', centerX + 34, centerY + 24, 0, 1, 7);
  addItem('puits', centerX + 30, centerY - 22, 0, 1, 7);
  for (const [x, y] of [
    [plaza.x1 + 40, plaza.y0 - 32],
    [plaza.x0 - 40, plaza.y0 - 32],
    [plaza.x1 + 40, plaza.y1 + 32],
  ])
    if (isFree(x, y, 28)) {
      addItem('eglise', x, y, 0, 1, 30, 'Église Saint-' + randomName(2));
      if (isFree(x + 60, y, 12)) addItem('tombes', x + 60, y, 0, 1, 12);
      break;
    }
  for (let t = 0; t < 12; t++) {
    const a = -2.3 + (rand() - 0.5) * 0.5,
      d = wallRadius(a) * (0.72 + rand() * 0.06),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d;
    if (isFree(x, y, 28)) {
      addItem('chateau', x, y, a + Math.PI / 2, 1, 30, 'Château ' + nameWithDe(randomName(2)));
      break;
    }
  }
  for (let t = 0; t < 12; t++) {
    const a = 2.3 + (rand() - 0.5) * 0.6,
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
  const { addItem, axes, shoreDistance, streets, wallPointCount, wallPts } = c;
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
      for (let t = 11; t < L; t += 21) {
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
            if (dc > outerRadius(ac) || rand() < (organic ? (s.t === 'rue' ? 0.3 : 1) : 0.7)) continue;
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
  for (let t = 0; t < 900; t++) {
    const a = rand() * TAU,
      d = Math.sqrt(rand()) * (wallRadius(a) - 18),
      x = centerX + Math.cos(a) * d,
      y = centerY + Math.sin(a) * d,
      type = rand() < 0.25 ? 'maisonL' : 'maison',
      rad = type === 'maison' ? 12 : 15;
    if (isFree(x, y, rad)) addItem(type, x, y, a + Math.PI / 2 + (rand() - 0.5) * 0.2, 1, rad);
  }
}
