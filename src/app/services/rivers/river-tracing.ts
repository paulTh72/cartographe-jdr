/**
 * river-tracing
 * Rivières automatiques, étapes 4 et 5 : choix des rivières et tracés.
 *
 * Le tracé d'une rivière se fait en trois temps, un fichier par temps :
 *   1. `river-course.ts` : les cases qu'elle suit, de sa source à son embouchure, et ses affluents ;
 *   2. `river-line.ts` : la ligne dessinée le long de ces cases, enregistrée dans la carte ;
 *   3. `river-meanders.ts` : les méandres ajoutés à cette ligne.
 * Ce que ces temps partagent est dans `river-tracing-context.ts`.
 */
import { appState } from '../../core/state.js';
import { round1 } from '../../core/utils/math.util.js';
import type { RiverGen } from './river-context.js';
import { traceRiverCourse } from './river-course.js';
import { isSea } from './river-terrain.js';
import { POINTS_PER_CELL_STEP, startRiverTracing } from './river-tracing-context.js';

/** 4. Quelles rivières garder : seuils de débit, embouchures espacées, une seule par petite île. */
export function chooseRiverMouths(c: RiverGen) {
  const {
    W,
    amountFactor,
    amountSetting,
    fillOrder,
    flow,
    flowsTo,
    hasRelief,
    islandOf,
    islandSize,
    landCells,
    onSmallIsland,
    reliefFlow,
    scale,
    terrainCells,
  } = c;
  // 4. quelles rivières garder
  // T0 : débit de référence (largeurs) ; T : seuil d'un fleuve ; Tk : seuil d'un affluent, plus bas
  const refFlow = Math.max(3 * scale * scale, landCells / 700),
    riverThreshold = Math.max(1.2 * scale * scale, refFlow / amountFactor),
    tributaryThreshold = riverThreshold * 0.6,
    // Ts : une rivière remonte jusqu'à ce petit débit (vraie source, loin en amont)
    sourceThreshold = Math.max(scale * scale, tributaryThreshold * 0.6),
    comesFromRelief = (i, k) => !hasRelief || reliefFlow[i] >= k * scale * scale,
    tributariesOf = new Map<number, number[]>(),
    candidates: number[] = [];
  for (const i of fillOrder) {
    if (flow[i] < sourceThreshold) continue;
    const d = flowsTo[i];
    if (d < 0) continue;
    if (isSea(terrainCells[d])) {
      // un grand fleuve de plaine est gardé même s'il ne descend pas d'une montagne
      if (flow[i] >= riverThreshold && (comesFromRelief(i, 2 / amountFactor) || flow[i] >= 3 * riverThreshold))
        candidates.push(i);
    } else {
      let a = tributariesOf.get(d);
      if (!a) tributariesOf.set(d, (a = []));
      a.push(i);
    }
  }
  candidates.sort((a, b) => flow[b] - flow[a]);
  const mouthsPerIsland = new Map<number, number>(),
    mouths: number[] = [],
    minMouthGap = (6 * scale) / Math.sqrt(amountFactor);
  for (const m of candidates) {
    const id = islandOf[m],
      cap = onSmallIsland(m)
        ? amountSetting >= 4
          ? 2
          : 1
        : Math.max(1, Math.round((amountFactor * islandSize[id]) / (scale * scale) / (hasRelief ? 220 : 450)));
    if ((mouthsPerIsland.get(id) || 0) >= cap) continue;
    const mx = m % W,
      my = (m / W) | 0;
    // embouchures espacées
    if (mouths.some((o) => Math.hypot((o % W) - mx, ((o / W) | 0) - my) < minMouthGap)) continue;
    mouthsPerIsland.set(id, (mouthsPerIsland.get(id) || 0) + 1);
    mouths.push(m);
  }
  Object.assign(c, {
    refFlow,
    riverThreshold,
    tributaryThreshold,
    comesFromRelief,
    tributariesOf,
    mouths,
  });
}

/** 5. Tracés : chaque rivière remonte de son embouchure vers sa source, avec ses affluents, en méandres de plus en plus amples en plaine. */
export function traceRivers(c: RiverGen) {
  const tracing = startRiverTracing(c);
  // la file s'allonge en route : chaque rivière tracée y ajoute ses affluents
  while (tracing.riversToTrace.length) traceRiverCourse(tracing, tracing.riversToTrace.shift());
  const { seaAt, drawScale, mainRivers, riversMade } = tracing;
  Object.assign(c, { seaAt, drawScale, subSteps: POINTS_PER_CELL_STEP, mainRivers, riversMade });
}

/** 5 bis. Un affluent finit sur la rivière qu'il rejoint, pas à quelques pixels d'elle. */
export function snapTributaries(c: RiverGen) {
  const { cellPx } = c;
  // 5 bis. un affluent finit sur la rivière qu'il rejoint, pas à quelques pixels d'elle
  const generatedRivers = appState.currentMap.paths.filter((p) => p.auto === 'river');
  for (const p of generatedRivers) {
    if (p.into) continue;
    const e = p.pts[p.pts.length - 1];
    let best: number[] = null,
      bd = Infinity;
    for (const q of generatedRivers) {
      if (q === p) continue;
      for (let k = 1; k < q.pts.length; k++) {
        const a = q.pts[k - 1],
          b = q.pts[k],
          vx = b[0] - a[0],
          vy = b[1] - a[1],
          l2 = vx * vx + vy * vy || 1,
          t = Math.max(0, Math.min(1, ((e[0] - a[0]) * vx + (e[1] - a[1]) * vy) / l2)),
          px = a[0] + vx * t,
          py = a[1] + vy * t,
          d = Math.hypot(e[0] - px, e[1] - py);
        if (d < bd) {
          bd = d;
          best = [px, py];
        }
      }
    }
    if (best && bd > 1 && bd < 4 * cellPx) p.pts[p.pts.length - 1] = [round1(best[0]), round1(best[1])];
  }
}
