/**
 * realm-tint
 * Lavis de couleur des royaumes : une image d'un pixel par case, que terrain-render agrandit et adoucit.
 * Le fond d'un pays et son bord (les cases qui touchent un autre pays) ont chacun leur opacité :
 * celle du style, ou celle choisie pour la carte.
 */
import { activeMapStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import { currentMapLayout } from '../models/layout.model.js';
import type { MapData } from '../models/map.model.js';
import { isKnownLand } from '../models/terrain.model.js';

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

const realmTintCanvas = document.createElement('canvas'),
  realmTintContext = realmTintCanvas.getContext('2d') as CanvasRenderingContext2D;

/** Opacité du fond et du bord des royaumes : celle choisie pour la carte, sinon celle du style. */
export function currentRealmOpacity(): RealmOpacity {
  const { realmOpacity } = currentMapLayout(),
    [styleInside, styleEdge] = activeMapStyle.current.realm;
  return {
    inside: realmOpacity?.inside ?? (styleInside / OPAQUE) * MAX_REALM_OPACITY,
    edge: realmOpacity?.edge ?? (styleEdge / OPAQUE) * MAX_REALM_OPACITY,
  };
}

/** Peint le lavis des royaumes de la carte. Renvoie son image, ou null s'il n'y a rien à montrer. */
export function paintRealmTint(): HTMLCanvasElement | null {
  const worldMap: MapData = appState.currentMap,
    { realm: realmCodes, w: width, h: height } = worldMap;
  if (!realmCodes) return null;
  realmTintCanvas.width = width;
  realmTintCanvas.height = height;
  const image = realmTintContext.createImageData(width, height),
    colors = new Map((worldMap.realms || []).map((realm) => [realm.c, hexToRgb(realm.col)])),
    opacity = currentRealmOpacity(),
    insideAlpha = Math.round((opacity.inside / MAX_REALM_OPACITY) * OPAQUE),
    edgeAlpha = Math.round((opacity.edge / MAX_REALM_OPACITY) * OPAQUE);
  let hasTint = false;
  realmCodes.forEach((code, cell) => {
    const color = colors.get(code);
    if (!color || !isKnownLand(worldMap.cells[cell])) return;
    hasTint = true;
    image.data.set(
      [...color, touchesOtherRealm(worldMap, realmCodes, cell) ? edgeAlpha : insideAlpha],
      cell * CHANNELS_PER_PIXEL,
    );
  });
  realmTintContext.putImageData(image, 0, 0);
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
