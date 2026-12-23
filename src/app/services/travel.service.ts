/**
 * travel.service
 * Règle de voyage : un trajet en plusieurs étapes, sa distance à l'échelle de la carte
 * et la durée du voyage selon le moyen de transport, le terrain traversé et les routes.
 */
import { appState } from '../core/state.js';
import { round1 } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { smoothPts } from '../drawing/paths.drawing.js';
import type { MapItem } from '../models/map.model.js';
import type { MapPoint } from '../models/pointer-gesture.model.js';
import { currentMapLayout } from '../models/layout.model.js';
import { isPackIce, isWater, withTerrainVariants } from '../models/terrain.model.js';

/** Coût de marche hors route, par terrain du monde (1 = sur une route). */
const COST: Record<string, number> = withTerrainVariants({
  p: 1.25,
  c: 1.25,
  s: 1.3,
  b: 1.35,
  u: 1.4,
  h: 1.6,
  f: 1.8,
  t: 1.8,
  d: 1.8,
  k: 2,
  j: 2.6,
  w: 2.6,
  m: 3,
  v: 3,
  n: 3,
  g: 3,
  a: 4,
});

/** Vitesses de voyage, en km par jour de route (environ 8 h de marche). */
const SPEEDS = { pied: 30, cheval: 60, chariot: 35, bateau: 120 };

/** Kilomètres dans une unité de distance saisie dans la mise en page. */
function unitKm(u: string) {
  const s = (u || 'km').toLowerCase().trim();
  if (/^m(è|e)?t?r?e?s?$/.test(s) || s === 'm') return 0.001;
  if (s.startsWith('mi')) return 1.609;
  if (s.startsWith('lieue')) return 4;
  return 1;
}

/** Un point posé à moins de cette distance d'un lieu, en pixels à l'écran, se cale dessus. */
const SNAP_PIXELS = 16;

/** Le lieu le plus proche de ce point, s'il est assez près pour s'y caler. */
export function placeNear({ x, y }: MapPoint): MapItem | null {
  let nearest: MapItem | null = null,
    nearestDistance = SNAP_PIXELS / appState.viewport.s;
  for (const item of appState.currentMap.objs) {
    if (item.t === 'text' || !assetDefinition(item.t)) continue;
    const distance = Math.hypot(item.x - x, item.y - y);
    if (distance >= nearestDistance) continue;
    nearest = item;
    nearestDistance = distance;
  }
  return nearest;
}

/** Ajoute une étape ; se cale sur un lieu proche pour mesurer « de ville à ville ». */
export function addMeasurePoint(point: MapPoint) {
  if (!appState.travelSteps) appState.travelSteps = [];
  const place = placeNear(point),
    { x, y } = place ?? point;
  appState.travelSteps.push([round1(x), round1(y), place?.label || '']);
}

/** Cases traversées par les routes (1) et les chemins (2). */
function roadGrid() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    CS = appState.cellSize,
    g = new Uint8Array(W * H);
  for (const p of appState.currentMap.paths) {
    const k = p.t === 'route' ? 1 : p.t === 'chemin' ? 2 : 0;
    if (!k || !p.pts || p.pts.length < 2) continue;
    const s = smoothPts(p.pts);
    for (let i = 1; i < s.length; i++) {
      const [ax, ay] = s[i - 1],
        [bx, by] = s[i],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CS / 2)));
      for (let j = 0; j <= n; j++) {
        const cx = Math.floor((ax + ((bx - ax) * j) / n) / CS),
          cy = Math.floor((ay + ((by - ay) * j) / n) / CS);
        if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
        const q = cy * W + cx;
        if (!g[q] || k < g[q]) g[q] = k;
      }
    }
  }
  return g;
}

/** Distances et durées d'un trajet. */
export interface TravelStats {
  km: number;
  dist: number;
  unit: string;
  seaKm: number;
  roadKm: number;
  /** Durées en jours, par moyen de transport. */
  days: { pied: number; cheval: number; chariot: number; bateau: number | null } | null;
  /** Plans de ville : minutes de marche. */
  walkMin?: number;
  /** Distance cumulée (dans l'unité de la carte) à chaque étape. */
  legs: number[];
}

/** Distance et durées du trajet `pts` (coordonnées de la carte). */
export function travelStats(pts: number[][]): TravelStats | null {
  if (!pts || pts.length < 2) return null;
  const L = currentMapLayout(),
    per = +L.per || 10,
    unit = L.unit || 'km',
    k = unitKm(unit),
    CS = appState.cellSize,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    world = appState.currentMap.kind === 'world';
  // une case de la carte = CS unités ; la barre d'échelle compte « per » unités pour 16
  const toDist = (u) => (u / 16) * per;
  const roads = world ? roadGrid() : null;
  let total = 0,
    seaKm = 0,
    roadKm = 0,
    landEff = 0,
    landKm = 0;
  const legs = [0];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i],
      len = Math.hypot(bx - ax, by - ay),
      n = Math.max(1, Math.ceil(len / 2));
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        x = ax + (bx - ax) * t,
        y = ay + (by - ay) * t,
        piece = toDist(len / n) * k;
      if (!world) continue;
      const cx = Math.max(0, Math.min(W - 1, Math.floor(x / CS))),
        cy = Math.max(0, Math.min(H - 1, Math.floor(y / CS))),
        ch = appState.currentMap.cells[cy * W + cx];
      if (isWater(ch) && !isPackIce(ch)) {
        seaKm += piece;
        continue;
      }
      const r = roads[cy * W + cx];
      const c = r === 1 ? 1 : r === 2 ? 1.15 : COST[ch] || 1.3;
      if (r) roadKm += piece;
      landKm += piece;
      landEff += piece * c;
    }
    total += len;
    legs.push(toDist(total));
  }
  const km = toDist(total) * k;
  if (!world) {
    return { km, dist: toDist(total), unit, seaKm: 0, roadKm: 0, days: null, walkMin: (km / 5) * 60, legs };
  }
  const boat = seaKm / SPEEDS.bateau;
  return {
    km,
    dist: toDist(total),
    unit,
    seaKm,
    roadKm,
    days: {
      pied: landEff / SPEEDS.pied + boat,
      cheval: landEff / SPEEDS.cheval + boat,
      chariot: landEff / SPEEDS.chariot + boat,
      // tout le trajet par la mer n'a de sens que s'il est surtout maritime
      bateau: seaKm > landKm ? km / SPEEDS.bateau : null,
    },
    legs,
  };
}

/** « 3 j ½ », « 5 h », « 2 sem. » : durée lisible (un jour de voyage = 8 h). */
export function formatTravelTime(d: number) {
  if (d < 1 / 8) return 'moins d’1 h';
  if (d < 1) return Math.round(d * 8) + ' h';
  if (d >= 14) return Math.round(d) + ' j (≈ ' + Math.round(d / 7) + ' sem.)';
  const whole = Math.floor(d),
    f = d - whole;
  const half = f >= 0.75 ? 1 : f >= 0.25 ? 0.5 : 0;
  const n = whole + (half === 1 ? 1 : 0);
  return n + (half === 0.5 ? ' j ½' : ' j');
}

/** Distance lisible dans l'unité de la carte. */
export function formatDistance(v: number, unit: string) {
  const r = v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100;
  return r.toLocaleString('fr-FR') + ' ' + unit;
}
