/**
 * realm-tint
 * Lavis de couleur des royaumes : une image d'un pixel par case, que terrain-render agrandit et adoucit.
 * Le fond d'un pays et son bord (les cases qui touchent un autre pays) ont chacun leur opacité :
 * celle du style, ou celle choisie pour la carte.
 */
import { activeMapStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import { isOnWhitePaper } from '../drawing/style-filter.js';
import { currentMapLayout } from '../models/layout.model.js';
import type { MapData } from '../models/map.model.js';
import { isKnownLand } from '../models/terrain.model.js';
import { growBox } from './terrain-changes.js';
import type { CellBox } from './world-decor.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';

/** Opacité d'une couleur pleine, dans les pixels d'une image. */
const OPAQUE = 255;
/** Valeurs par pixel dans une image : rouge, vert, bleu, opacité. */
const CHANNELS_PER_PIXEL = 4;
/** Réglage le plus fort, en pourcentage : la couleur cache le terrain. */
export const MAX_REALM_OPACITY = 100;

/** Opacité du lavis des royaumes, en pourcentage (0 = invisible). */
export interface RealmOpacity {
  inside: number;
  edge: number;
}

const realmTintCanvas = createMemoryCanvas(),
  realmTintContext = realmTintCanvas.getContext('2d') as CanvasRenderingContext2D;

/** Opacité du fond et du bord des royaumes : celle choisie pour la carte, sinon celle du style (aucune sur papier blanc). */
export function currentRealmOpacity(): RealmOpacity {
  const { realmOpacity } = currentMapLayout(),
    [styleInside, styleEdge] = isOnWhitePaper() ? [0, 0] : activeMapStyle.current.realm;
  return {
    inside: realmOpacity?.inside ?? (styleInside / OPAQUE) * MAX_REALM_OPACITY,
    edge: realmOpacity?.edge ?? (styleEdge / OPAQUE) * MAX_REALM_OPACITY,
  };
}

/** Peint le lavis des royaumes, juste sur les cases de `box` seulement. Renvoie son image, ou null si elle est vide. */
export function paintRealmTint(box: CellBox): HTMLCanvasElement | null {
  const worldMap: MapData = appState.currentMap,
    { realm: realmCodes, w: width, h: height } = worldMap;
  if (!realmCodes) return null;
  if (realmTintCanvas.width !== width) realmTintCanvas.width = width;
  if (realmTintCanvas.height !== height) realmTintCanvas.height = height;
  const { x0, y0, x1, y1 } = growBox(box, 0),
    image = realmTintContext.createImageData(x1 - x0 + 1, y1 - y0 + 1),
    colors = new Map((worldMap.realms || []).map((realm) => [realm.c, hexToRgb(realm.col)])),
    edgeInk = activeMapStyle.current.realmEdgeInk,
    edgeColor = edgeInk ? hexToRgb(edgeInk) : null,
    opacity = currentRealmOpacity(),
    insideAlpha = Math.round((opacity.inside / MAX_REALM_OPACITY) * OPAQUE),
    edgeAlpha = Math.round((opacity.edge / MAX_REALM_OPACITY) * OPAQUE);
  let hasTint = false;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const cell = y * width + x,
        color = colors.get(realmCodes[cell]);
      if (!color || !isKnownLand(worldMap.cells[cell])) continue;
      hasTint = true;
      const isEdge = touchesOtherRealm(worldMap, realmCodes, cell);
      image.data.set(
        isEdge ? [...(edgeColor ?? color), edgeAlpha] : [...color, insideAlpha],
        ((y - y0) * image.width + x - x0) * CHANNELS_PER_PIXEL,
      );
    }
  realmTintContext.putImageData(image, x0, y0);
  return hasTint ? realmTintCanvas : null;
}

/** Vrai si une case de terre voisine est à un autre royaume, ou à aucun. */
function touchesOtherRealm(worldMap: MapData, realmCodes: string[], cell: number): boolean {
  const { w: width, h: height, cells } = worldMap,
    x = cell % width,
    y = Math.floor(cell / width),
    isOtherLand = (neighbor: number) => realmCodes[neighbor] !== realmCodes[cell] && isKnownLand(cells[neighbor]);
  return (
    (x + 1 < width && isOtherLand(cell + 1)) ||
    (x > 0 && isOtherLand(cell - 1)) ||
    (y + 1 < height && isOtherLand(cell + width)) ||
    (y > 0 && isOtherLand(cell - width))
  );
}
