/**
 * harbor.service
 * Repère si un lieu habité touche l'eau (mer, lac ou rivière) et de quel côté,
 * pour lui dessiner un port tourné vers l'eau.
 */
import { appState } from '../core/state.js';
import { WATER_PATHS } from '../models/path.model.js';
import { nearestPointOnPaths } from './placement.service.js';

/**
 * Côté de l'eau : -1 à gauche, 1 à droite, 0 devant, 2 derrière (au nord) ;
 * `sea` : mer (sinon lac ou rivière) ; `river` : point du lit le plus proche (rivière seulement).
 */
interface Harbor {
  side: -1 | 0 | 1 | 2;
  sea: boolean;
  river?: [number, number];
}

/** Cases de mer (les glaces dérivantes et les récifs comptent) et de lac. */
const SEA = 'oexzri',
  LAKE = 'l';

const cache = new Map<string, { key: string; h: Harbor | null }>();

function sideOf(vx: number, vy: number): -1 | 0 | 1 | 2 {
  if (Math.abs(vy) > Math.abs(vx) * 1.2) return vy > 0 ? 0 : 2;
  return vx < 0 ? -1 : 1;
}

/** Ce point de la carte est-il dans l'eau (mer ou lac) ? */
export function wetAt(x: number, y: number) {
  const cx = Math.floor(x / appState.cellSize),
    cy = Math.floor(y / appState.cellSize);
  if (cx < 0 || cy < 0 || cx >= appState.currentMap.w || cy >= appState.currentMap.h) return false;
  const ch = appState.currentMap.cells[cy * appState.currentMap.w + cx];
  return SEA.includes(ch) || ch === LAKE;
}

/** Eau au bord d'un lieu de rayon d'icône `r` (en unités de carte), ou null. */
function detect(o, r: number): Harbor | null {
  const CS = appState.cellSize,
    W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    R = r * 1.6 + 24,
    x0 = Math.max(0, Math.floor((o.x - R) / CS)),
    x1 = Math.min(W - 1, Math.floor((o.x + R) / CS)),
    y0 = Math.max(0, Math.floor((o.y - R) / CS)),
    y1 = Math.min(H - 1, Math.floor((o.y + R) / CS));
  let vx = 0,
    vy = 0,
    sea = 0,
    lake = 0,
    all = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5) * CS - o.x,
        dy = (y + 0.5) * CS - o.y,
        d = Math.hypot(dx, dy);
      if (d > R) continue;
      all++;
      const ch = C[y * W + x],
        isSea = SEA.includes(ch);
      if (!isSea && ch !== LAKE) continue;
      if (isSea) sea++;
      else lake++;
      const w = 1 / Math.max(d, CS * 0.5);
      vx += dx * w;
      vy += dy * w;
    }
  if (sea + lake >= Math.max(2, all * 0.06)) return { side: sideOf(vx, vy), sea: sea >= lake };
  // pas d'étendue d'eau : une rivière ou un canal qui passe tout près ?
  const n = nearestPointOnPaths(o.x, o.y, WATER_PATHS);
  if (n && n.d < R) {
    const side = sideOf(n.x - o.x, n.y - o.y);
    let px = n.x,
      py = n.y;
    // rivière devant ou derrière : le bateau s'amarre plus loin sur le lit, pas sous le nom ni sur la ville
    if (side === 0 || side === 2) {
      const ux = Math.cos(n.ang) * (Math.cos(n.ang) < 0 ? -1 : 1),
        uy = Math.sin(n.ang) * (Math.cos(n.ang) < 0 ? -1 : 1),
        q = nearestPointOnPaths(n.x + ux * (r * 1.1 + 14), n.y + uy * (r * 1.1 + 14), WATER_PATHS);
      if (q) {
        px = q.x;
        py = q.y;
      }
    }
    return { side, sea: false, river: [px, py] };
  }
  return null;
}

/**
 * Port d'un lieu habité de la carte du monde : selon son réglage `port`
 * ('' automatique, 'oui', 'non') et l'eau qui l'entoure.
 */
export function harborOf(o, r: number): Harbor | null {
  if (!appState.currentMap || appState.currentMap.kind !== 'world' || o.port === 'non') return null;
  const key = [appState.currentMap.id, appState.currentMap.updated, appState.currentMap.paths.length, o.x, o.y, o.s, o.t].join('|');
  let c = cache.get(o.id);
  if (!c || c.key !== key) {
    c = { key, h: detect(o, r * (o.s || 1)) };
    cache.set(o.id, c);
    if (cache.size > 4000) cache.clear();
  }
  if (c.h) return c.h;
  return o.port === 'oui' ? { side: 1, sea: true } : null;
}
