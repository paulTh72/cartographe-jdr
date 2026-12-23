/**
 * port-assets
 * Le port de la carte du monde (outil Lieux et routes) : ses bâtiments sur leur quai, et son navire toujours sur l'eau.
 * Étapes : trouver où mouille le navire, tourner le port vers lui, puis dessiner la jetée, le quai et le navire.
 */
import type { MapItem } from '../../models/map.model.js';
import { portModelOf } from '../../models/port.model.js';
import type { PortWater } from '../city-roles/town-port-plan.js';
import { SHIP_ASSETS } from '../ship-assets.js';
import type { Point } from '../ships/ship-surfaces.js';
import { drawJetty } from './pieces/quay.js';
import { drawPortBuildings, portPen } from './port-image.js';
import { FISHING_BOAT, PORT_MODELS } from './port-models.js';
import { findMooring, type Mooring, type PortFacing, usualMooring } from './port-mooring.js';

/** Taille sur la carte : unités de carte pour une unité de dessin, comme les autres lieux. */
const DRAWING_SCALE = 0.37;
const RADIUS = 13;
/** Le repère du dessin est posé à cette part du rayon sous le centre de l'icône. */
const FOOT_OFFSET = 0.5;
/** Vignettes : le port et son navire tiennent en largeur, ramenés au milieu. */
const PREVIEW = { scale: 0.66, shiftX: -17, shiftY: 26 };
/** Départ de la jetée, sur le côté du quai. */
const JETTY_Y = -1.2;
/** Un navire plus haut que cette ligne est derrière le port : on le dessine d'abord. */
const BEHIND_PORT_Y = -10;
/** Points au pied du quai : s'ils sont surtout dans l'eau, le quai a son écume. */
const QUAY_FOOT_POINTS: Point[] = [
  [-32, 10],
  [-13, 10],
  [8, 10],
];

/** Dessine le navire du port à sa place. */
function drawMooredShip(c: CanvasRenderingContext2D, { ship, x, y }: Mooring) {
  c.save();
  c.translate(x, y);
  SHIP_ASSETS[ship.key].drawAtWaterline(c, ship.scale, 1);
  c.restore();
}

/** Dessine la jetée, le quai et le navire, dans l'ordre du fond vers l'avant. */
function drawPortScene(
  c: CanvasRenderingContext2D,
  modelIndex: number,
  facing: PortFacing,
  mooring: Mooring | null,
  isWet: boolean,
) {
  const isShipBehind = mooring !== null && mooring.y < BEHIND_PORT_Y;
  c.save();
  c.scale(facing, 1);
  if (isShipBehind) drawMooredShip(c, mooring);
  if (mooring?.jettyLength)
    drawJetty(portPen(c, modelIndex), PORT_MODELS[modelIndex].jettyX, JETTY_Y, mooring.jettyLength);
  drawPortBuildings(c, modelIndex, isWet);
  if (mooring && !isShipBehind) drawMooredShip(c, mooring);
  c.restore();
}

/**
 * Dessine un port posé sur la carte, centré sur l'origine. `water` dit où est l'eau autour de l'icône ; `river` est le
 * point du lit d'une rivière toute proche. Sans eau autour, le port n'a pas de navire.
 */
export function drawPortOnMap(
  c: CanvasRenderingContext2D,
  item: MapItem,
  water: PortWater,
  river: [number, number] | null,
) {
  const modelIndex = portModelOf(item.v),
    preferredFacing = item.mirrored ? -1 : 1,
    toIcon = ([x, y]: Point): Point => [x * DRAWING_SCALE, y * DRAWING_SCALE + RADIUS * FOOT_OFFSET],
    waterAroundDrawing: PortWater = {
      isWater: (x, y) => water.isWater(...toIcon([x, y])),
      isOpenWater: (x, y) => water.isOpenWater(...toIcon([x, y])),
    },
    mooring = nearestMooring(
      findMooring(PORT_MODELS[modelIndex], waterAroundDrawing, preferredFacing),
      river && mooringOnRiver(river, preferredFacing),
    ),
    facing = mooring?.facing ?? preferredFacing,
    wetPoints = QUAY_FOOT_POINTS.filter(([x, y]) => waterAroundDrawing.isWater(facing * x, y));
  c.save();
  c.translate(0, RADIUS * FOOT_OFFSET);
  c.scale(DRAWING_SCALE, DRAWING_SCALE);
  drawPortScene(c, modelIndex, facing, mooring, wetPoints.length > QUAY_FOOT_POINTS.length / 2);
  c.restore();
}

/** Le navire au bout de la jetée d'abord ; sinon, du large ou de la rivière, la place la plus proche du port. */
function nearestMooring(openWater: Mooring | null, river: Mooring | null): Mooring | null {
  if (!openWater || !river) return openWater ?? river;
  if (openWater.jettyLength) return openWater;
  return Math.hypot(river.x, river.y) < Math.hypot(openWater.x, openWater.y) ? river : openWater;
}

/** Une barque au milieu du lit d'une rivière, le port tourné vers lui. */
function mooringOnRiver([riverX, riverY]: [number, number], preferredFacing: PortFacing): Mooring {
  const x = riverX / DRAWING_SCALE,
    y = (riverY - RADIUS * FOOT_OFFSET) / DRAWING_SCALE,
    facing = x === 0 ? preferredFacing : x < 0 ? -1 : 1;
  return { ship: FISHING_BOAT, facing, x: x * facing, y, jettyLength: 0 };
}

/** Le port, à ajouter aux icônes du monde ; `d` dessine les vignettes, sans l'eau de la carte. */
export const PORT_ASSETS = {
  port: {
    n: 'Port',
    r: RADIUS,
    d(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const modelIndex = portModelOf(item.v),
        scale = DRAWING_SCALE * PREVIEW.scale;
      c.save();
      c.scale(scale, scale);
      c.translate(PREVIEW.shiftX, PREVIEW.shiftY);
      drawPortScene(c, modelIndex, 1, usualMooring(PORT_MODELS[modelIndex]), true);
      c.restore();
    },
  },
};
