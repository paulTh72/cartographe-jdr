/**
 * shallow-water.service
 * Peint les eaux côtières (lettre 'e') sur la carte du monde avec un bord lissé.
 * Dans l'image de fond, une case vaut un pixel agrandi : la bande d'eau claire le long des côtes
 * y avait des bords en marches d'escalier. Ici, la bande est remplie le long d'un contour lissé
 * (contour.service), floutée comme un lavis, et limitée à la mer par le tracé des côtes.
 */
import { appState } from '../core/state.js';
import { coastLines, shallowWaterLines, tracePath } from './contour.service.js';

/** Flou du bord des eaux côtières, en part d'une case : assez pour un lavis, pas assez pour baver sur le large. */
const SHALLOW_WATER_BLUR_IN_CELLS = 0.35;
/** Marge autour de la carte gardée dans le masque de la mer, en pixels. */
const OUTSIDE_MARGIN = 1e4;

/** Restreint le dessin à la mer : la carte entière moins l'intérieur des côtes. */
function clipToSea(c: CanvasRenderingContext2D) {
  const mapWidth = appState.currentMap.w * appState.cellSize,
    mapHeight = appState.currentMap.h * appState.cellSize;
  c.beginPath();
  c.rect(-OUTSIDE_MARGIN, -OUTSIDE_MARGIN, mapWidth + 2 * OUTSIDE_MARGIN, mapHeight + 2 * OUTSIDE_MARGIN);
  tracePath(c, coastLines());
  c.clip('evenodd');
}

/** Remplit les eaux côtières de la couleur `color`, avec un bord lissé et fondu. */
export function paintShallowWater(c: CanvasRenderingContext2D, color: string) {
  const lines = shallowWaterLines();
  if (!lines.length) return;
  c.save();
  clipToSea(c);
  if ('filter' in c)
    c.filter = `blur(${(appState.cellSize * appState.terrainScale * SHALLOW_WATER_BLUR_IN_CELLS).toFixed(1)}px)`;
  c.fillStyle = color;
  c.beginPath();
  tracePath(c, lines);
  c.fill('evenodd');
  c.restore();
}
