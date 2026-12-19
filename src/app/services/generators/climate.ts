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
  /** Quantité de montagnes (1 à 10) ; par défaut, le réglage de l'éditeur. */
  mountains?: number;
}

/**
 * Décalage des seuils d'altitude du relief (pics, montagnes, volcans et collines)
 * selon la quantité de montagnes voulue (1 à 10). Plus le décalage est grand, plus il faut
 * monter haut pour trouver une montagne : les massifs se réduisent à leur cœur.
 * Les collines suivent : elles restent une bande étroite au pied des montagnes.
 */
const MOUNTAIN_SHIFT = [0.12, 0.09, 0.06, 0.04, 0.02, 0, -0.015, -0.03, -0.045, -0.06];
/** Quantité de montagnes par défaut, si ni l'appel ni l'éditeur n'en donnent une. */
const DEFAULT_MOUNTAIN_AMOUNT = 6;
/**
 * Largeur de la bande de collines sous les montagnes : plus le nombre est grand, plus la bande
 * est étroite. À 0, les collines couvrent tous les piémonts ; vers 0,08, il n'en reste plus.
 */
const HILL_BAND_NARROWING = 0.05;

function mountainShift(level?: number) {
  const clampedLevel = Math.min(MOUNTAIN_SHIFT.length, Math.max(1, Math.round(level ?? DEFAULT_MOUNTAIN_AMOUNT)));
  return MOUNTAIN_SHIFT[clampedLevel - 1];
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

/** Seuils du relief, pour le réglage de montagnes par défaut (altitude de 0 à 1, crêtes de 0 à 1). */
const RELIEF_THRESHOLDS = {
  /** Pics : très haut et sur une crête. */
  peakElevation: 0.78,
  peakRidge: 0.75,
  /** Au-dessous de cette température, un pic est enneigé. */
  snowyPeakTemperature: 0.55,
  /** Volcans : tout en haut, là où un bruit à part est fort. */
  volcanoElevation: 0.82,
  volcanoNoise: 0.86,
  /** Montagnes : assez haut, ou sur une crête marquée à mi-hauteur. */
  mountainElevation: 0.73,
  mountainRidge: 0.9,
  mountainRidgeElevation: 0.58,
  /** Au-dessous de cette température, une montagne est enneigée. */
  snowyMountainTemperature: 0.08,
  /** Collines : même règle, plus bas. */
  hillElevation: 0.65,
  hillRidge: 0.84,
  hillRidgeElevation: 0.55,
  /** Canyons et terres rouges, à la place des collines : chaud et sec. */
  canyonTemperature: 0.68,
  canyonMoisture: 0.3,
};
/** Les seuils de crête bougent plus vite que ceux d'altitude, pour que les crêtes suivent le réglage. */
const RIDGE_SHIFT_FACTOR = 1.5;

/**
 * Relief d'une case de terre (pic, volcan, montagne, colline ou canyon),
 * ou null si elle est trop basse. reliefShift relève tous les seuils d'altitude.
 */
function reliefOf(
  elevation: number,
  ridge: number,
  temperature: number,
  moisture: number,
  noise: number,
  reliefShift: number,
) {
  const thresholds = RELIEF_THRESHOLDS,
    hillShift = reliefShift + HILL_BAND_NARROWING;
  if (elevation > thresholds.peakElevation + reliefShift && ridge > thresholds.peakRidge)
    return temperature < thresholds.snowyPeakTemperature ? 'a' : 'm';
  if (elevation > thresholds.volcanoElevation + reliefShift && noise > thresholds.volcanoNoise) return 'v';
  const onMountainRidge =
    ridge > thresholds.mountainRidge + reliefShift * RIDGE_SHIFT_FACTOR &&
    elevation > thresholds.mountainRidgeElevation + reliefShift;
  if (elevation > thresholds.mountainElevation + reliefShift || onMountainRidge)
    return temperature < thresholds.snowyMountainTemperature ? 'a' : 'm';
  const onHillRidge =
    ridge > thresholds.hillRidge + hillShift * RIDGE_SHIFT_FACTOR &&
    elevation > thresholds.hillRidgeElevation + hillShift;
  if (elevation > thresholds.hillElevation + hillShift || onHillRidge)
    return temperature > thresholds.canyonTemperature && moisture < thresholds.canyonMoisture ? 'k' : 'h';
  return null;
}

/**
 * Biome d'une case de terre.
 * temperature : 0 glacial … 1 torride ; moisture : 0 aride … 1 détrempé ; ridge : crêtes (0…1).
 */
function biomeOf(
  elevation: number,
  ridge: number,
  temperature: number,
  moisture: number,
  noise: number,
  reliefShift: number,
) {
  const relief = reliefOf(elevation, ridge, temperature, moisture, noise, reliefShift);
  if (relief) return relief;
  if (temperature < 0.12) return 'n';
  if (temperature < 0.24) return moisture > 0.55 ? 't' : 'u';
  if (temperature < 0.42) return moisture > 0.5 ? 't' : moisture > 0.3 ? 'p' : 'u';
  if (temperature < 0.7) {
    if (moisture < 0.2) return temperature > 0.55 ? 'd' : 's';
    if (moisture < 0.44) return 'p';
    if (moisture < 0.74) return 'f';
    return elevation < 0.56 ? 'w' : 'f';
  }
  if (moisture < 0.24) return 'd';
  if (moisture < 0.44) return 's';
  if (moisture < 0.64) return 'p';
  if (moisture < 0.8 || elevation > 0.6) return 'j';
  return 'w';
}

/** Attribue un biome à chaque case de terre selon le climat. */
export function applyClimate(I: ClimateInput) {
  const { C, E, W, H, f, sd } = I,
    dw = distWater(C, W, H),
    M = moisture(I, dw),
    reliefShift = mountainShift(I.mountains ?? toolOptions.mountainAmount);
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
      C[i] = biomeOf(e, rid, T, M[i], n, reliefShift);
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
