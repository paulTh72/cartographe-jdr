/**
 * river-flow
 * Rivières automatiques, étapes 1 à 3 : relief, écoulement de l'eau, débit et îles.
 */
import { appState } from "../../core/state.js";
import { fractalNoise, randomAt } from "../../core/utils/math.util.js";
import { NEIGHBORS_8 } from "../../models/terrain.model.js";
import { TOWN_RANK } from "../../models/asset.model.js";
import { toast } from "../../shared/toast.service.js";
import { toolOptions } from "../../models/editor.model.js";
import { ALT, RAIN, isRelief, isSea, Heap, blur } from "./river-terrain.js";
import type { RiverGen } from "./river-context.js";

/** 1. Relief : altitude du terrain adoucie en massifs, distance à la mer, un peu de bruit ; les villes creusent un peu le relief pour attirer les rivières. Renvoie faux s'il n'y a pas assez de terres. */
export function computeRelief(c: RiverGen): boolean {
  const {
    H,
    W,
    cellCount,
    cellPx,
    lengthBoost,
    quiet,
    scale,
    seaDistance,
    seed,
    terrainCells,
    windiness,
  } = c;
  // 1. relief : altitude du terrain, adoucie en massifs, + distance à la mer + un peu de bruit
  const terrainAlt = new Float32Array(cellCount);
  let landCells = 0,
    reliefCells = 0;
  for (let i = 0; i < cellCount; i++) {
    if (isSea(terrainCells[i])) continue;
    landCells++;
    if (isRelief(terrainCells[i])) reliefCells++;
    terrainAlt[i] = ALT[terrainCells[i]] ?? 1;
  }
  if (landCells < 30) {
    if (!quiet) toast("Pas assez de terres pour faire couler des rivières");
    return false;
  }
  const hasRelief = reliefCells >= 8 * scale * scale;
  const smoothAlt = blur(blur(terrainAlt, W, H, 2 * scale), W, H, 2 * scale);
  const elevation = new Float32Array(cellCount);
  for (let i = 0; i < cellCount; i++) {
    if (isSea(terrainCells[i])) continue;
    const x = i % W,
      y = (i / W) | 0;
    elevation[i] =
      terrainCells[i] === "l"
        ? 0.2 // un lac se remplit jusqu'à son exutoire
        : smoothAlt[i] * 1.6 * scale +
          terrainAlt[i] * 0.8 * scale +
          // la pente vers la côte la plus proche fait des fleuves courts : elle s'efface quand
          // la longueur augmente, au profit de grandes vallées qui drainent de vastes bassins
          (seaDistance[i] * 0.35) / (1 + lengthBoost) +
          (fractalNoise(
            x / (24 * scale),
            y / (24 * scale),
            (seed + 71) % 9973,
          ) -
            0.5) *
            3.5 *
            scale *
            lengthBoost +
          fractalNoise(x / (9 * scale), y / (9 * scale), seed % 9973) *
            2.5 *
            scale +
          // relief fin : les cours d'eau hésitent et serpentent au lieu de filer tout droit
          (fractalNoise(
            x / (3.5 * scale),
            y / (3.5 * scale),
            (seed + 313) % 9973,
          ) -
            0.5) *
            (0.6 + 0.6 * windiness) *
            scale +
          randomAt(i, seed, 11) * 0.3;
  }
  // les villes attirent les rivières : elles creusent un peu le relief autour d'elles. Le creux
  // le plus profond forme un anneau à r0 du centre : la rivière longe la ville au lieu de passer
  // sous son icône (et le pont de la route ne tombe pas sur la ville).
  const townRadius = 5 * scale,
    townRingRadius = 2 * scale;
  for (const o of appState.currentMap.objs) {
    if ((TOWN_RANK[o.t] ?? -1) < 2) continue;
    const cx = Math.floor(o.x / cellPx),
      cy = Math.floor(o.y / cellPx);
    for (let dy = -townRadius; dy <= townRadius; dy++)
      for (let dx = -townRadius; dx <= townRadius; dx++) {
        const x = cx + dx,
          y = cy + dy,
          d = Math.hypot(dx, dy);
        if (x < 0 || y < 0 || x >= W || y >= H || d > townRadius) continue;
        const i = y * W + x;
        if (!isSea(terrainCells[i]) && terrainCells[i] !== "l")
          elevation[i] -=
            2.5 *
            scale *
            (d < townRingRadius
              ? (d / townRingRadius) * (1 - townRingRadius / townRadius)
              : 1 - d / townRadius) *
            (TOWN_RANK[o.t] / 5 + 0.4);
      }
  }
  Object.assign(c, { landCells, hasRelief, elevation });
  return true;
}

/** 2. Remplissage par priorité depuis la mer : chaque case sait vers quelle case voisine son eau s'écoule. */
export function computeFlowDirections(c: RiverGen) {
  const { H, W, cellCount, elevation, terrainCells } = c;
  // 2. remplissage par priorité depuis la mer : chaque case sait vers où elle s'écoule
  const flowsTo = new Int32Array(cellCount).fill(-1),
    visited = new Uint8Array(cellCount),
    waterLevel = new Float32Array(cellCount),
    heap = new Heap(),
    fillOrder: number[] = [];
  for (let i = 0; i < cellCount; i++) {
    if (!isSea(terrainCells[i])) continue;
    visited[i] = 1;
    const x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of NEIGHBORS_8) {
      const nx = x + dx,
        ny = y + dy;
      if (
        nx >= 0 &&
        ny >= 0 &&
        nx < W &&
        ny < H &&
        !isSea(terrainCells[ny * W + nx])
      ) {
        heap.push(0, i);
        break;
      }
    }
  }
  while (heap.size) {
    const i = heap.pop(),
      x = i % W,
      y = (i / W) | 0;
    if (!isSea(terrainCells[i])) fillOrder.push(i);
    for (const [dx, dy] of NEIGHBORS_8) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (visited[j]) continue;
      visited[j] = 1;
      flowsTo[j] = i;
      waterLevel[j] = Math.max(
        elevation[j],
        waterLevel[i] + 0.01 * (dx && dy ? 1.41 : 1),
      );
      heap.push(waterLevel[j], j);
    }
  }
  Object.assign(c, { flowsTo, waterLevel, fillOrder });
}

/** 3. Débit cumulé de chaque case (la pluie de tout ce qui coule vers elle), et part venue du relief. */
export function accumulateFlow(c: RiverGen) {
  const { cellCount, fillOrder, flowsTo, terrainCells } = c;
  // 3. débit cumulé (pluie) et part venue du relief
  const flow = new Float32Array(cellCount),
    reliefFlow = new Float32Array(cellCount);
  for (const i of fillOrder) {
    flow[i] = RAIN[terrainCells[i]] ?? 1;
    reliefFlow[i] = isRelief(terrainCells[i]) ? 1 : 0;
  }
  for (let k = fillOrder.length - 1; k >= 0; k--) {
    const i = fillOrder[k],
      d = flowsTo[i];
    if (d >= 0 && !isSea(terrainCells[d])) {
      flow[d] += flow[i];
      reliefFlow[d] += reliefFlow[i];
    }
  }
  Object.assign(c, { flow, reliefFlow });
}

/** 3 bis. Rivières trop voisines : la plus petite est détournée vers la plus grande là où elles se rapprochent. */
export function mergeCloseRivers(c: RiverGen) {
  const {
    H,
    W,
    amountFactor,
    cellCount,
    fillOrder,
    flow,
    flowsTo,
    landCells,
    reliefFlow,
    scale,
    terrainCells,
    waterLevel,
  } = c;
  // 3 bis. rivières trop voisines : la plus petite est détournée vers la plus grande là où elles
  // se rapprochent ; elles ne font plus qu'une rivière, plus grosse, qui prend moins de place.
  if (toolOptions.mergeCloseRivers !== false) {
    const idx = new Int32Array(cellCount).fill(-1);
    fillOrder.forEach((c, k) => (idx[c] = k));
    const Tch =
        Math.max(
          1.2 * scale * scale,
          Math.max(3 * scale * scale, landCells / 700) / amountFactor,
        ) * 0.6, // seuil d'un cours visible
      Rm = Math.round(2.5 * scale), // distance sous laquelle deux cours d'eau fusionnent
      ridge = 0.3 * scale; // dénivelé toléré entre les deux : on ne franchit pas une crête
    // ajoute v au débit de toute la descente à partir de c
    const addDown = (c: number, v: number, rv: number) => {
      for (
        let k = 0;
        c >= 0 && !isSea(terrainCells[c]) && k < cellCount;
        k++, c = flowsTo[c]
      ) {
        flow[c] += v;
        reliefFlow[c] += rv;
      }
    };
    const clear = (a: number, b: number) => {
      const ax = a % W,
        ay = (a / W) | 0,
        bx = b % W,
        by = (b / W) | 0,
        n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let s = 1; s < n; s++) {
        const c =
          Math.round(ay + ((by - ay) * s) / n) * W +
          Math.round(ax + ((bx - ax) * s) / n);
        if (isSea(terrainCells[c]) || waterLevel[c] > waterLevel[a] + ridge)
          return false;
      }
      return true;
    };
    // de l'amont vers l'aval : la petite rivière est détournée là où elle s'approche de la grande
    for (let k = fillOrder.length - 1; k >= 0; k--) {
      const i = fillOrder[k];
      if (flow[i] < Tch || terrainCells[i] === "l") continue;
      const x = i % W,
        y = (i / W) | 0;
      let best = -1;
      for (let dy = -Rm; dy <= Rm; dy++)
        for (let dx = -Rm; dx <= Rm; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (
            nx < 0 ||
            ny < 0 ||
            nx >= W ||
            ny >= H ||
            dx * dx + dy * dy > Rm * Rm ||
            (!dx && !dy)
          )
            continue;
          const j = ny * W + nx;
          // la grande rivière : plus abondante, plus bas dans l'ordre d'écoulement (jamais de boucle)
          if (
            idx[j] < 0 ||
            idx[j] >= k ||
            flow[j] < Tch ||
            flow[j] < flow[i] ||
            terrainCells[j] === "l"
          )
            continue;
          if (
            waterLevel[j] > waterLevel[i] ||
            (best >= 0 && flow[j] <= flow[best])
          )
            continue;
          best = j;
        }
      if (best < 0 || !clear(i, best)) continue;
      // déjà la même rivière plus bas : rien à fusionner
      let same = false;
      for (
        let c = flowsTo[i], s = 0;
        c >= 0 && !isSea(terrainCells[c]) && s < cellCount;
        c = flowsTo[c], s++
      )
        if (c === best) {
          same = true;
          break;
        }
      if (same) continue;
      // seulement si elles coulent côte à côte : un peu plus bas, elles sont encore toutes proches
      const walk = (c: number) => {
        for (
          let s = 0;
          s < 2 * Rm && flowsTo[c] >= 0 && !isSea(terrainCells[flowsTo[c]]);
          s++
        )
          c = flowsTo[c];
        return c;
      };
      const a = walk(i),
        b = walk(best);
      if (
        Math.hypot((a % W) - (b % W), ((a / W) | 0) - ((b / W) | 0)) >
        Rm * 1.4
      )
        continue;
      addDown(flowsTo[i], -flow[i], -reliefFlow[i]);
      flowsTo[i] = best;
      addDown(best, flow[i], reliefFlow[i]);
    }
  }
}

/** Îles (morceaux de terre séparés par la mer) et leur taille, pour limiter les rivières des petites îles. */
export function measureIslands(c: RiverGen) {
  const { H, W, cellCount, scale, terrainCells } = c;
  // îles (composantes de terre) : taille, pour limiter les rivières des petites
  const islandOf = new Int32Array(cellCount).fill(-1),
    islandSize: number[] = [];
  for (let s = 0; s < cellCount; s++) {
    if (isSea(terrainCells[s]) || islandOf[s] >= 0) continue;
    const id = islandSize.length,
      q = [s];
    islandOf[s] = id;
    for (let h = 0; h < q.length; h++) {
      const i = q[h],
        x = i % W,
        y = (i / W) | 0;
      for (const [dx, dy] of NEIGHBORS_8) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (islandOf[j] < 0 && !isSea(terrainCells[j])) {
          islandOf[j] = id;
          q.push(j);
        }
      }
    }
    islandSize.push(q.length);
  }
  const onSmallIsland = (i) => islandSize[islandOf[i]] < 160 * scale * scale;
  Object.assign(c, { islandOf, islandSize, onSmallIsland });
}
