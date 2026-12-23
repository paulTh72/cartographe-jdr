/**
 * river-finishing
 * Rivières automatiques, étapes 6 à 8 : delta, noms des fleuves, ponts et bilan.
 */
import { appState } from '../../core/state.js';
import { randomAt, round1, newUniqueId } from '../../core/utils/math.util.js';
import { generateInfrastructure } from '../placement.service.js';
import { randomName } from '../names.service.js';
import { toast } from '../../shared/toast.service.js';
import { isMarsh, isWater } from '../../models/terrain.model.js';
import { GENERATED_RIVER_COLOR } from '../../models/name-colors.model.js';
import { ALT, isSea } from './river-terrain.js';
import type { RiverGen } from './river-context.js';
import { crossesGeneratedRivers } from './river-crossings.js';

/** 6. Delta ou marais pour le plus grand fleuve, s'il finit en plaine. */
export function addDeltaOrMarsh(c: RiverGen) {
  const { H, W, cellPx, mainRivers, scale, seaAt, seed, terrainCells } = c;
  // 6. delta ou marais pour le plus grand fleuve, s'il finit en plaine
  mainRivers.sort((a, b) => b.acc - a.acc);
  const bigRiver = mainRivers[0];
  if (bigRiver && bigRiver.p.into && isSea(bigRiver.p.into)) {
    const cells = bigRiver.cells,
      tail = cells.slice(-4 * scale),
      lowland = tail.every((c) => (ALT[terrainCells[c]] ?? 1) <= 1.5),
      r = randomAt(seed, 3, 3);
    if (lowland && cells.length > 14 * scale && r < 0.5) {
      // les bras se séparent à terre, un peu en amont de la côte, et découpent la plaine
      // jusqu'à la mer en s'écartant du lit principal
      const pts = bigRiver.p.pts;
      let kc = pts.length - 1;
      while (kc > 0 && seaAt(pts[kc][0], pts[kc][1])) kc--;
      let qi = kc,
        run = 0;
      while (qi > 0 && run < 2.6 * scale * cellPx) {
        run += Math.hypot(pts[qi][0] - pts[qi - 1][0], pts[qi][1] - pts[qi - 1][1]);
        qi--;
      }
      const Pc = pts[kc],
        Q = pts[qi],
        dx = Pc[0] - Q[0],
        dy = Pc[1] - Q[1],
        L = Math.hypot(dx, dy) || 1,
        ux = dx / L,
        uy = dy / L,
        nx = -uy,
        ny = ux,
        bw = bigRiver.p.wd[qi] * 0.5;
      for (const sg of [-1, 1]) {
        let arm: number[][] = null;
        for (const d of [1.6, 2.2, 2.8])
          for (const fw of [0.4, 0.9, 1.4]) {
            if (arm) break;
            const E2 = [
              Pc[0] + (nx * sg * d + ux * fw) * scale * cellPx,
              Pc[1] + (ny * sg * d + uy * fw) * scale * cellPx,
            ];
            if (!seaAt(E2[0], E2[1])) continue;
            const K = [Pc[0] + nx * sg * d * 0.55 * scale * cellPx, Pc[1] + ny * sg * d * 0.55 * scale * cellPx],
              a2: number[][] = [];
            for (let k = 0; k <= 8; k++) {
              const t = k / 8,
                u = 1 - t;
              a2.push([
                u * u * Q[0] + 2 * u * t * K[0] + t * t * E2[0],
                u * u * Q[1] + 2 * u * t * K[1] + t * t * E2[1],
              ]);
            }
            // le bras traverse la terre (pas la mer) avant d'atteindre la côte
            if (a2.slice(1, 5).some((q) => seaAt(q[0], q[1]))) continue;
            // ni ne recoupe le fleuve (qui ondule jusqu'à la côte) ou un affluent qui le rejoint là
            if (crossesGeneratedRivers(a2)) continue;
            arm = a2;
          }
        if (!arm) continue;
        const E2 = arm[arm.length - 1],
          ci = Math.floor(E2[1] / cellPx) * W + Math.floor(E2[0] / cellPx);
        appState.currentMap.paths.push({
          id: newUniqueId(),
          t: 'riviere',
          pts: arm.map(([x, y]) => [round1(x), round1(y)]),
          wd: arm.map((_, k) => Math.round(bw * (0.85 - (0.25 * k) / 8) * 100) / 100),
          w: bw / 2.7,
          into: terrainCells[ci],
          auto: 'river',
          taper: true,
        });
      }
    } else if (lowland && cells.length > 9 * scale && r < 0.85) {
      // marais autour de l'embouchure (retiré si on régénère les rivières)
      const m = cells[cells.length - 1],
        mx = m % W,
        my = (m / W) | 0,
        rad = 2.5 * scale,
        changed: [number, string][] = [];
      for (let dy = -rad; dy <= rad; dy++)
        for (let dx = -rad; dx <= rad; dx++) {
          const x = mx + dx,
            y = my + dy,
            i = y * W + x;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          if (Math.hypot(dx, dy) > rad * (0.6 + randomAt(i, seed, 17) * 0.5)) continue;
          if (
            (ALT[terrainCells[i]] ?? 9) > 1.5 ||
            isWater(terrainCells[i]) ||
            terrainCells[i] === 'b' ||
            isMarsh(terrainCells[i])
          )
            continue;
          changed.push([i, terrainCells[i]]);
          terrainCells[i] = 'w';
        }
      if (changed.length) bigRiver.p.marsh = changed;
    }
  }
}

/** 7. Noms des grands fleuves, écrits le long de leur cours. */
export function nameGreatRivers(c: RiverGen) {
  const { cellPx, drawScale, handNamedLabels, mainRivers, scale, subSteps } = c;
  // 7. noms des grands fleuves, écrits le long de leur cours
  let namedCount = 0;
  for (const m of mainRivers) {
    if (namedCount >= 3) break;
    if (m.cells.length < 8 * scale) continue;
    const pts = m.p.pts,
      k = Math.round(pts.length * 0.45),
      a = pts[Math.max(0, k - 2 * subSteps)],
      b = pts[Math.min(pts.length - 1, k + 2 * subSteps)];
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (ang > Math.PI / 2) ang -= Math.PI;
    if (ang < -Math.PI / 2) ang += Math.PI;
    const size = Math.round(Math.max(10, Math.min(16, (namedCount ? 11 : 14) * drawScale))),
      off = (m.p.wd[k] || 2) / 2 + size * 0.75,
      x = pts[k][0] + Math.sin(ang) * off,
      y = pts[k][1] - Math.cos(ang) * off,
      prev = handNamedLabels.find((o) => Math.hypot(o.x - x, o.y - y) < cellPx * 10 * scale);
    appState.currentMap.objs.push({
      id: newUniqueId(),
      t: 'text',
      x: round1(x),
      y: round1(y),
      r: Math.round(ang * 100) / 100,
      text: prev ? prev.text : randomName(2),
      size,
      font: 'plume',
      col: GENERATED_RIVER_COLOR,
      curve: 0,
      auto: 'rivername',
      nameKind: 'water',
      ...(prev ? { hand: true } : {}),
    });
    namedCount++;
  }
  Object.assign(c, { namedCount });
}

/** 8. Ponts là où les routes traversent les nouvelles rivières, puis message de bilan. Renvoie vrai si au moins une rivière a été tracée. */
export function finishRivers(c: RiverGen): boolean {
  const { hasRelief, namedCount, quiet, riversMade } = c;
  // 8. ponts là où les routes traversent les nouvelles rivières
  if (appState.currentMap.paths.some((p) => p.t === 'route' || p.t === 'chemin')) generateInfrastructure('pont', true);

  if (!quiet)
    toast(
      riversMade
        ? riversMade +
            ' rivière' +
            (riversMade > 1 ? 's' : '') +
            ' tracée' +
            (riversMade > 1 ? 's' : '') +
            (namedCount ? ', ' + namedCount + ' nommée' + (namedCount > 1 ? 's' : '') : '')
        : hasRelief
          ? 'Aucun bassin assez grand pour une rivière'
          : 'Posez des montagnes ou des collines : les rivières y prennent leur source',
    );
  return riversMade > 0;
}
