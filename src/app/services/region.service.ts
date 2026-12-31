/**
 * region.service
 * Cartes de région et plans de ville liés.
 */
import { applyStep, setTool } from '../components/toolbar/toolbar.component.js';
import { appState } from '../core/state.js';
import { distToPolyline, fractalNoise, round1, newUniqueId } from '../core/utils/math.util.js';
import { TOWN_RANK } from '../models/asset.model.js';
import type { PlacedDecoration } from '../models/deco.model.js';
import { toolOptions } from '../models/editor.model.js';
import { newMap, type MapItem } from '../models/map.model.js';
import { isWater } from '../models/terrain.model.js';
import { CLIFF, HILL, SLOPE, type CityTerrainChoice } from '../models/city-relief.model.js';
import { genCity, type CityWater } from './generators/city-generator.service.js';
import { SETTLEMENT_PROFILES, type SettlementType } from './generators/city/city-profiles.js';
import { pushUndo } from './history.service.js';
import { inheritStyle } from './inherited-style.service.js';
import { openMap } from './maps.service.js';
import { nearestPointOnPaths } from './placement.service.js';
import { nameWithDe, randomName } from './names.service.js';
import { saveLocal, markMapModified } from './storage.service.js';
import { toast } from '../shared/toast.service.js';
import { isPaperMark } from '../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import { runBehindLoadingScreen } from '../shared/loading-screen.service.js';

/** Hauteur du nom écrit en haut d'une carte de région : plus près du bord, le cadre le recouvre. */
const REGION_TITLE_Y = 80;

/** Crée la carte détaillée de la partie du monde comprise dans ce cadre, et l'ouvre. */
export function createRegion(x0, y0, x1, y1) {
  const src = appState.currentMap,
    W = src.w,
    H = src.h,
    cs = appState.cellSize;
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W * cs, x1);
  y1 = Math.min(H * cs, y1);
  const cwF = (x1 - x0) / cs,
    chF = (y1 - y0) / cs;
  if (cwF < 6 || chF < 4) {
    toast('Cadre trop petit : entourez une zone plus grande');
    return;
  }
  const F = Math.max(1.5, Math.min(256 / cwF, 176 / chF, 8)),
    Nw = Math.max(16, Math.round(cwF * F)),
    Nh = Math.max(12, Math.round(chF * F)),
    sc = (Nw * 8) / (x1 - x0);
  const inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1,
    big = src.objs
      .filter((o) => TOWN_RANK[o.t] !== undefined && inR(o.x, o.y))
      .sort((a, b) => TOWN_RANK[b.t] - TOWN_RANK[a.t])[0];
  const name = 'Région ' + (big && big.label ? nameWithDe(big.label) : nameWithDe(randomName(2)));
  pushUndo();
  const m = newMap('world', Nw, Nh, name, 8),
    sd = (Math.random() * 1e5) | 0,
    cx0 = x0 / cs,
    cy0 = y0 / cs;
  for (let y = 0; y < Nh; y++)
    for (let x = 0; x < Nw; x++) {
      let u = cx0 + (x + 0.5) / F,
        v = cy0 + (y + 0.5) / F;
      u +=
        (fractalNoise(x / (F * 1.6), y / (F * 1.6), sd) - 0.5) * 1.1 +
        (fractalNoise(x / (F * 0.5), y / (F * 0.5), sd + 3) - 0.5) * 0.35;
      v +=
        (fractalNoise(x / (F * 1.6) + 50, y / (F * 1.6), sd + 1) - 0.5) * 1.1 +
        (fractalNoise(x / (F * 0.5) + 50, y / (F * 0.5), sd + 4) - 0.5) * 0.35;
      const si = Math.max(0, Math.min(W - 1, Math.floor(u))),
        sj = Math.max(0, Math.min(H - 1, Math.floor(v)));
      m.cells[y * Nw + x] = src.cells[sj * W + si];
      if (src.realm) {
        if (!m.realm) m.realm = Array(Nw * Nh).fill('0');
        m.realm[y * Nw + x] = src.realm[sj * W + si];
      }
    }
  if (src.realms) m.realms = JSON.parse(JSON.stringify(src.realms));
  m.culture = src.culture || '';
  const T = (x, y) => [round1((x - x0) * sc), round1((y - y0) * sc)],
    kz = Math.min(2.5, Math.max(1, sc / 2));
  for (const o of src.objs) {
    // la rose et l'usure du papier appartiennent à la feuille, pas au pays : la région ne les reprend pas
    if (!inR(o.x, o.y) || o.t === 'rose' || isPaperMark(o.t)) continue;
    const [x, y] = T(o.x, o.y);
    m.objs.push(
      o.t === 'text'
        ? { ...o, id: newUniqueId(), x, y, size: Math.min(64, Math.round(o.size * Math.min(1.6, kz))) }
        : { ...o, id: newUniqueId(), x, y, s: Math.round((o.s || 1) * Math.min(1.6, kz) * 100) / 100 },
    );
  }
  for (const p of src.paths) {
    let run = [];
    const flush = () => {
      if (run.length > 1) m.paths.push({ ...p, id: newUniqueId(), pts: run, w: round1((p.w || 1) * kz) });
      run = [];
    };
    const mg = 24;
    for (const q of p.pts) {
      if (q[0] >= x0 - mg && q[0] <= x1 + mg && q[1] >= y0 - mg && q[1] <= y1 + mg) run.push(T(q[0], q[1]));
      else flush();
    }
    flush();
  }
  m.deco = (src.deco || [])
    .filter(([, x, y]) => inR(x, y))
    .map(([type, x, y, size, look]): PlacedDecoration => {
      const [regionX, regionY] = T(x, y);
      return [type, regionX, regionY, round1(size * Math.min(1.8, kz)), look];
    });
  m.objs.push({
    id: newUniqueId(),
    t: 'text',
    x: (Nw * 8) / 2,
    y: REGION_TITLE_Y,
    r: 0,
    text: name.toUpperCase(),
    size: 28,
    font: 'titre',
    col: '#5a2a22',
    curve: 0,
  });
  m.parent = src.id;
  m.shade = src.shade;
  inheritStyle(m, src);
  m.dscale = Math.max(1, Math.min(2.5, Math.round(kz * 2) / 2));
  // la région garde les routes de sa carte : en pointillés si elle date d'avant le ruban
  m.roadLook = src.roadLook;
  if (src.unknownLandsEdge) m.unknownLandsEdge = src.unknownLandsEdge;
  src.zones = (src.zones || []).concat({
    id: newUniqueId(),
    link: m.id,
    rect: [round1(x0), round1(y0), round1(x1), round1(y1)],
    name,
  });
  markMapModified();
  appState.savedMaps.push(m);
  saveLocal();
  openMap(m);
  toolOptions.worldBuildStep = 'terrain';
  applyStep();
  setTool('paint');
  toast(
    name +
      ' créée (×' +
      Math.round(F * 10) / 10 +
      '). Affinez côtes et terrain, puis « ← » pour revenir au monde.',
  );
}

export function zoneLabelHit(w) {
  if (!appState.currentMap.zones) return null;
  for (const z of appState.currentMap.zones) {
    const [x0, y0] = z.rect,
      lw = ((z.name || '').length * 7.5 + 40) / appState.viewport.s,
      lh = 24 / appState.viewport.s;
    if (
      w.x >= x0 &&
      w.x <= x0 + lw &&
      w.y >= y0 - lh &&
      w.y <= y0 + 2 / appState.viewport.s &&
      appState.savedMaps.some((m) => m.id === z.link)
    )
      return z;
  }
  return null;
}

export function drawZones(c) {
  if (!appState.currentMap.zones || !appState.currentMap.zones.length) return;
  for (const z of appState.currentMap.zones) {
    if (!appState.savedMaps.some((m) => m.id === z.link)) continue;
    const [x0, y0, x1, y1] = z.rect,
      k = 1 / appState.viewport.s;
    c.save();
    c.strokeStyle = 'rgba(43,35,30,.8)';
    c.lineWidth = 1.4 * k;
    c.setLineDash([7 * k, 5 * k]);
    c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.setLineDash([]);
    c.font = `500 ${12 * k}px "Alegreya Sans", sans-serif`;
    const t = '' + (z.name || 'Région');
    const tw = c.measureText(t).width + 14 * k;
    c.fillStyle = 'rgba(12,29,32,.88)';
    c.fillRect(x0, y0 - 22 * k, tw, 20 * k);
    c.fillStyle = '#ebf2ee';
    c.textBaseline = 'middle';
    c.fillText(t, x0 + 7 * k, y0 - 12 * k);
    c.restore();
  }
}

/** Distance, en cases du monde, jusqu'où une rivière qui passe près d'un lieu borde encore son plan. */
const RIVER_SEARCH_CELLS = 6;

/** Eau autour d'un lieu de la carte du monde : mer, lac, rivière ou aucune (pour son plan de ville). */
function waterAround(o): CityWater {
  const M = appState.currentMap,
    cs = appState.cellSize,
    gx = Math.floor(o.x / cs),
    gy = Math.floor(o.y / cs);
  let sea = 0,
    lake = 0;
  for (let y = gy - 3; y <= gy + 3; y++)
    for (let x = gx - 3; x <= gx + 3; x++) {
      if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue;
      const ch = M.cells[y * M.w + x];
      if (ch === 'l') lake++;
      else if (isWater(ch)) sea++;
    }
  if (sea) return sea >= lake ? 'mer' : 'lac';
  if (lake) return 'lac';
  // Une rivière compte de plus loin que la mer : l'icône d'une ville déborde de sa case.
  if ((M.paths || []).some((p) => p.t === 'riviere' && distToPolyline(o.x, o.y, p.pts) < cs * RIVER_SEARCH_CELLS))
    return 'riviere';
  return 'aucune';
}

/** Lettres des collines et des montagnes sur la carte du monde (valeurs enregistrées). */
const WORLD_HILLS = 'h';
const WORLD_MOUNTAINS = ['m', 'a'];
/** Rayon, en cases du monde, où l'on regarde le relief autour d'un lieu. */
const RELIEF_SEARCH_CELLS = 3;
/** Autant de cases de montagne autour du lieu : la ville est au pied d'une falaise (ou sur une pente, près d'une rivière). */
const MOUNTAIN_CELLS_FOR_CLIFF = 3;
/** Autant de cases de collines : la ville est sur une colline ; moins, mais au moins une : sur une pente. */
const HILL_CELLS_FOR_HILL = 4;

/** Relief autour d'un lieu de la carte du monde, pour son plan de ville : au hasard s'il n'y a ni collines ni montagnes. */
function terrainAround(o: MapItem, water: CityWater): CityTerrainChoice {
  const M = appState.currentMap,
    gx = Math.floor(o.x / appState.cellSize),
    gy = Math.floor(o.y / appState.cellSize);
  let hills = 0,
    mountains = 0;
  for (let y = gy - RELIEF_SEARCH_CELLS; y <= gy + RELIEF_SEARCH_CELLS; y++)
    for (let x = gx - RELIEF_SEARCH_CELLS; x <= gx + RELIEF_SEARCH_CELLS; x++) {
      if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue;
      const terrain = M.cells[y * M.w + x];
      if (terrain === WORLD_HILLS) hills++;
      if (WORLD_MOUNTAINS.includes(terrain)) mountains++;
    }
  if (mountains >= MOUNTAIN_CELLS_FOR_CLIFF) return water === 'riviere' ? SLOPE : CLIFF;
  if (hills >= HILL_CELLS_FOR_HILL) return HILL;
  if (hills || mountains) return SLOPE;
  return 'hasard';
}

/** Distance, en cases du monde, jusqu'où l'on cherche la mer ou le lac pour savoir de quel côté du lieu il se trouve. */
const WATER_SEARCH_CELLS = 5;

/**
 * Direction de l'eau vue d'un lieu de la carte du monde (radians, 0 = est, π/2 = sud), pour tourner son plan,
 * ou undefined si on ne la trouve pas. Mer ou lac : moyenne des cases d'eau proches, les plus proches comptant plus.
 * Rivière : perpendiculaire au cours d'eau, du côté où il passe, pour qu'elle coule dans le même sens sur le plan.
 */
function waterDirection(o: MapItem, water: CityWater): number | undefined {
  if (water === 'riviere') return riverDirection(o);
  if (water === 'aucune') return undefined;
  const M = appState.currentMap,
    cellSize = appState.cellSize,
    column = Math.floor(o.x / cellSize),
    row = Math.floor(o.y / cellSize);
  let towardX = 0,
    towardY = 0;
  for (let y = row - WATER_SEARCH_CELLS; y <= row + WATER_SEARCH_CELLS; y++)
    for (let x = column - WATER_SEARCH_CELLS; x <= column + WATER_SEARCH_CELLS; x++) {
      if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue;
      const terrain = M.cells[y * M.w + x];
      if (water === 'lac' ? terrain !== 'l' : terrain === 'l' || !isWater(terrain)) continue;
      const dx = (x + 0.5) * cellSize - o.x,
        dy = (y + 0.5) * cellSize - o.y,
        weight = 1 / Math.max(cellSize / 2, Math.hypot(dx, dy)) ** 2;
      towardX += dx * weight;
      towardY += dy * weight;
    }
  return towardX || towardY ? Math.atan2(towardY, towardX) : undefined;
}

/** Direction de la rivière la plus proche, perpendiculaire à son cours (le plan la fait couler de haut en bas, à l'est). */
function riverDirection(o: MapItem): number | undefined {
  const nearest = nearestPointOnPaths(o.x, o.y, ['riviere']);
  if (!nearest) return undefined;
  const toward = Math.atan2(nearest.y - o.y, nearest.x - o.x),
    side = Math.cos(nearest.ang + Math.PI / 2 - toward) >= 0 ? 1 : -1;
  return nearest.ang + (side * Math.PI) / 2;
}

/** Génère le plan d'un lieu habité de la carte du monde, à sa taille (hameau… capitale) et avec son eau, puis l'ouvre. */
function cityMapOf(o) {
  const settlement: SettlementType = o.t in SETTLEMENT_PROFILES ? o.t : 'ville',
    { mapWidth, mapHeight } = SETTLEMENT_PROFILES[settlement];
  if (!o.label) o.label = randomName(2);
  pushUndo();
  const water = waterAround(o);
  const c = genCity(mapWidth, mapHeight, o.label, {
    shape: appState.newCityShape ? appState.newCityShape() : 'hasard',
    water,
    settlement,
    population: o.population,
    fabric: appState.newCityFabric ? appState.newCityFabric() : 'hasard',
    waterAngle: waterDirection(o, water),
    terrain: terrainAround(o, water),
  });
  c.parent = appState.currentMap.id;
  inheritStyle(c, appState.currentMap);
  o.link = c.id;
  markMapModified();
  appState.savedMaps.push(c);
  saveLocal();
  openMap(c);
  toast('Plan de ' + c.name + ' créé. La flèche ← ramène au monde.');
}

/** Crée le plan d'un lieu derrière l'écran de chargement. */
export const createCityMapOf = (place: MapItem) =>
  runBehindLoadingScreen('Génération de la ville…', () => cityMapOf(place));
