/**
 * climate
 * Biomes selon le climat : température (latitude et altitude), humidité apportée
 * par un vent dominant (pluie sur les versants au vent, désert dans l'ombre
 * pluviométrique des montagnes), proximité de la mer et des rivières.
 * Utilisé par la génération de monde et par « Colorier automatiquement ».
 */
import { fractalNoise } from '../../core/utils/math.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { isWater } from '../../models/terrain.model.js';

interface ClimateInput {
  /** Cases de la carte (modifiées sur place pour les terres). */
  C: string[];
  /** Altitude de chaque case (eau < 0,5 environ, sommets vers 0,8). */
  E: Float32Array;
  W: number;
  H: number;
  /** Cases par carreau de 16 unités (1 ou 2). */
  f: number;
  sd: number;
  /** Cases de rivière (1) : vallées plus humides. */
  river?: Uint8Array;
  /** Ne pas toucher aux plages déjà posées. */
  keepBeach?: boolean;
  /** Quantité de collines (1 à 10) ; par défaut, le réglage de l'éditeur. */
  hills?: number;
}

/**
 * Décalage du seuil d'altitude des collines selon la quantité voulue (1 à 10).
 * 7 garde l'ancien partage ; en dessous, la bande de collines s'amincit par le bas
 * (les piémonts redeviennent prairies ou forêts), au-dessus elle s'élargit.
 * Au-delà de 0,08 environ, il ne reste plus aucune colline : le niveau 1 en garde quelques-unes.
 */
const HILL_SHIFT = [0.075, 0.065, 0.055, 0.045, 0.03, 0.02, 0, -0.015, -0.03, -0.045];
/** Quantité de collines par défaut, si ni l'appel ni l'éditeur n'en donnent une. */
const DEFAULT_HILL_AMOUNT = 6;
function hillShift(level?: number) {
  const clampedLevel = Math.min(HILL_SHIFT.length, Math.max(1, Math.round(level ?? DEFAULT_HILL_AMOUNT)));
  return HILL_SHIFT[clampedLevel - 1];
}

/** Distance (en cases) à l'eau la plus proche, par propagation. */
function distWater(C: string[], W: number, H: number) {
  const d = new Int16Array(W * H).fill(-1),
    q: number[] = [];
  for (let i = 0; i < W * H; i++)
    if (isWater(C[i])) {
      d[i] = 0;
      q.push(i);
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (d[j] < 0) {
        d[j] = d[i] + 1;
        q.push(j);
      }
    }
  }
  return d;
}

/** Humidité de chaque case : vent dominant d'ouest ou d'est, pluie orographique. */
function moisture(I: ClimateInput, dw: Int16Array) {
  const { C, E, W, H, f, sd, river } = I,
    M = new Float32Array(W * H),
    fromWest = sd % 2 === 0;
  for (let y = 0; y < H; y++) {
    let budget = 0.7;
    for (let k = 0; k < W; k++) {
      const x = fromWest ? k : W - 1 - k,
        i = y * W + x,
        px = fromWest ? x - 1 : x + 1;
      if (isWater(C[i])) {
        budget = Math.min(1, budget + 0.06 / f);
        M[i] = 1;
        continue;
      }
      const prev = px >= 0 && px < W ? E[y * W + px] : E[i],
        rise = Math.max(0, E[i] - prev);
      // l'air qui monte se refroidit et pleut ; il en reste moins derrière les crêtes
      const rain = budget * Math.min(0.5, (0.018 + rise * 9) / f);
      budget = Math.max(0, budget - rain + 0.003 / f);
      M[i] = budget;
    }
  }
  for (let i = 0; i < W * H; i++) {
    if (isWater(C[i])) continue;
    const x = i % W,
      y = (i / W) | 0,
      coast = dw[i] >= 0 ? Math.max(0, 1 - dw[i] / (5 * f)) : 0,
      n = fractalNoise(x / (10 * f) + 70, y / (10 * f), sd + 21) - 0.5;
    let m = M[i] * 0.85 + coast * 0.18 + n * 0.34;
    if (river && river[i]) m += 0.25;
    M[i] = Math.max(0, Math.min(1, m));
  }
  // les rivières humidifient aussi leurs rives
  if (river)
    for (let i = 0; i < W * H; i++) {
      if (!river[i]) continue;
      const x = i % W,
        y = (i / W) | 0,
        r = 2 * f;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (!isWater(C[j])) M[j] = Math.min(1, M[j] + 0.12 * (1 - Math.hypot(dx, dy) / (r + 1)));
        }
    }
  return M;
}

/**
 * Biome d'une case de terre.
 * T : 0 glacial … 1 torride ; Mo : 0 aride … 1 détrempé ; rid : crêtes (0…1).
 */
function biomeOf(e: number, rid: number, T: number, Mo: number, n: number, hs = 0) {
  if (e > 0.78 && rid > 0.75) return T < 0.55 ? 'a' : 'm';
  if (e > 0.82 && n > 0.86) return 'v';
  if (e > 0.73 || (rid > 0.9 && e > 0.58)) return T < 0.08 ? 'a' : 'm';
  if (e > 0.65 + hs || (rid > 0.84 + hs * 1.5 && e > 0.55 + hs)) return T > 0.68 && Mo < 0.3 ? 'k' : 'h';
  if (T < 0.12) return 'n';
  if (T < 0.24) return Mo > 0.55 ? 't' : 'u';
  if (T < 0.42) return Mo > 0.5 ? 't' : Mo > 0.3 ? 'p' : 'u';
  if (T < 0.7) {
    if (Mo < 0.2) return T > 0.55 ? 'd' : 's';
    if (Mo < 0.44) return 'p';
    if (Mo < 0.74) return 'f';
    return e < 0.56 ? 'w' : 'f';
  }
  if (Mo < 0.24) return 'd';
  if (Mo < 0.44) return 's';
  if (Mo < 0.64) return 'p';
  if (Mo < 0.8 || e > 0.6) return 'j';
  return 'w';
}

/** Attribue un biome à chaque case de terre selon le climat. */
export function applyClimate(I: ClimateInput) {
  const { C, E, W, H, f, sd } = I,
    dw = distWater(C, W, H),
    M = moisture(I, dw),
    hs = hillShift(I.hills ?? toolOptions.hillAmount);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (isWater(C[i]) || (I.keepBeach && C[i] === 'b')) continue;
      const X = x / f,
        Y = y / f,
        lat = y / H,
        e = E[i],
        rid = 1 - Math.abs(2 * fractalNoise(X / 11, Y / 11, sd + 9) - 1),
        tn = (fractalNoise(X / 18 + 11, Y / 18, sd + 33) - 0.5) * 0.16,
        // nord froid, sud chaud ; on perd de la chaleur en montant
        T = Math.max(0, Math.min(1, lat * 1.05 - 0.03 - Math.max(0, e - 0.55) * 1.4 + tn)),
        n = fractalNoise(X / 5 + 3, Y / 5, sd + 51);
      C[i] = biomeOf(e, rid, T, M[i], n, hs);
    }
}

/** Cases traversées par les rivières tracées (pour humidifier les vallées). */
export function riverMask(paths: any[], W: number, H: number, CS: number) {
  const m = new Uint8Array(W * H);
  for (const p of paths) {
    if (p.t !== 'riviere' || !p.pts) continue;
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, ay] = p.pts[i - 1],
        [bx, by] = p.pts[i],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CS / 2)));
      for (let k = 0; k <= n; k++) {
        const x = Math.floor((ax + ((bx - ax) * k) / n) / CS),
          y = Math.floor((ay + ((by - ay) * k) / n) / CS);
        if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = 1;
      }
    }
  }
  return m;
}
