/**
 * harbor.service
 * Repère si un lieu habité touche l'eau (mer, lac ou rivière) et de quel côté,
 * pour lui dessiner un port tourné vers l'eau.
 */
import { st } from '../core/state.js';
import { WATER_PATHS } from '../models/path.model.js';
import { nearestOn } from './placement.service.js';

/** Côté de l'eau : -1 à gauche, 1 à droite, 0 devant ; `sea` : mer (sinon lac ou rivière). */
export interface Harbor {
  side: -1 | 0 | 1;
  sea: boolean;
}

/** Cases de mer (les glaces dérivantes et les récifs comptent) et de lac. */
const SEA = 'oexzri',
  LAKE = 'l';

const cache = new Map<string, { key: string; h: Harbor | null }>();

function sideOf(vx: number, vy: number): -1 | 0 | 1 {
  if (vy > 0 && vy > Math.abs(vx) * 1.2) return 0;
  return vx < 0 ? -1 : 1;
}

/** Eau au bord d'un lieu de rayon d'icône `r` (en unités de carte), ou null. */
function detect(o, r: number): Harbor | null {
  const CS = st.CS,
    W = st.M.w,
    H = st.M.h,
    C = st.M.cells,
    R = r * 1.4 + CS * 0.75,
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
  const n = nearestOn(o.x, o.y, WATER_PATHS);
  if (n && n.d < r * 1.1) return { side: sideOf(n.x - o.x, n.y - o.y), sea: false };
  return null;
}

/**
 * Port d'un lieu habité de la carte du monde : selon son réglage `port`
 * ('' automatique, 'oui', 'non') et l'eau qui l'entoure.
 */
export function harborOf(o, r: number): Harbor | null {
  if (!st.M || st.M.kind !== 'world' || o.port === 'non') return null;
  const key = [st.M.id, st.M.updated, st.M.paths.length, o.x, o.y, o.s, o.t].join('|');
  let c = cache.get(o.id);
  if (!c || c.key !== key) {
    c = { key, h: detect(o, r * (o.s || 1)) };
    cache.set(o.id, c);
    if (cache.size > 4000) cache.clear();
  }
  if (c.h) return c.h;
  return o.port === 'oui' ? { side: 1, sea: true } : null;
}
