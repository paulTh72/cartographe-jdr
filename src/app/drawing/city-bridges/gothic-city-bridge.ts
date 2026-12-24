/**
 * gothic-city-bridge
 * Le pont de pierre gothique de Brigandine sur un plan de ville : une flèche sur chaque pile et à chaque bout, et une
 * rosace de pavés au milieu de la chaussée.
 */
import { TAU } from '../../core/constants.js';
import { type Point, roundPoints, shiftTone } from '../city-houses/house-pen.js';
import type { SacredPen } from '../sacred-buildings/sacred-pen.js';
import { drawRimmedDisc, smoothClosed } from '../street-furniture/shape-tools.js';
import { pointAround, pointBetween } from '../trade-houses/hand-shapes.js';
import type { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import { evenSpots } from './bridge-layout.js';
import { type CityBridgeBuilder, HALF_WIDTH } from './city-bridge-builder.js';

/** Piles : distance de la dernière au bout du pont, écart et épaisseur. */
const PIER_INSET = 9;
const PIER_SPACING = 9;
const PIER_THICKNESS = 4.4;
/** Flèches : distance à l'axe et rayon, sur une pile puis à un bout évasé du pont. */
const PIER_SPIRE = { y: 7.6, radius: 2.1 };
const END_SPIRE = { y: 7.1, radius: 1.6 };
const SPIRE_SIDES = 6;
const SPIRE_RISE = 3;
/** Rosace de la chaussée : rayon et nombre de pétales. */
const ROSE_RADIUS = 4.3;
const ROSE_PETALS = 8;
/** Demi-pétale : écart d'angle en radians, puis distance au centre. */
const PETAL_SIDE_ANGLE = 0.33;
const PETAL_REACHES = { base: 1.1, side: 2.8, tip: 3.9 };

/** Pont de pierre gothique ; plus long, il gagne des piles et des flèches. */
export function buildGothicStoneBridge(bridge: CityBridgeBuilder) {
  const { halfLength, scene } = bridge,
    piers = evenSpots(halfLength - PIER_INSET, PIER_SPACING);
  bridge.piers(piers, HALF_WIDTH + 0.4, PIER_THICKNESS).stoneDeck(halfLength, HALF_WIDTH);
  scene.addDetail(() => drawPavedRose(scene.pen));
  for (const side of [-1, 1]) {
    for (const x of piers) addSpire(scene, x, side * PIER_SPIRE.y, PIER_SPIRE.radius);
    for (const end of [-1, 1]) addSpire(scene, end * (halfLength - 1), side * END_SPIRE.y, END_SPIRE.radius);
  }
}

/** La rosace : un fond de pierre sombre, et des pétales clairs autour d'un bouton. */
function drawPavedRose(pen: SacredPen) {
  const { stone } = pen.look,
    { base, side, tip } = PETAL_REACHES,
    ground = roundPoints(0, 0, ROSE_RADIUS, 32);
  pen.fill(ground, shiftTone(stone, -0.35));
  pen.outline(ground, 0.45);
  for (let i = 0; i < ROSE_PETALS; i++) {
    const angle = (i / ROSE_PETALS) * TAU,
      petal = smoothClosed(
        [
          pointAround(0, 0, angle, base),
          pointAround(0, 0, angle - PETAL_SIDE_ANGLE, side),
          pointAround(0, 0, angle, tip),
          pointAround(0, 0, angle + PETAL_SIDE_ANGLE, side),
        ],
        3,
      );
    pen.fill(petal, shiftTone(stone, 0.4));
    pen.outline(petal, 0.28);
  }
  drawRimmedDisc(pen, 0, 0, 0.9, 0.25, shiftTone(stone, 0.5));
}

/** Ajoute une flèche à six pans, vue du dessus. */
function addSpire(scene: TradeHouseScene, x: number, y: number, radius: number) {
  const corners = roundPoints(x, y, radius, SPIRE_SIDES, TAU / SPIRE_SIDES / 2);
  scene.add({ outlines: [corners], rise: SPIRE_RISE, draw: () => drawSpire(scene.pen, [x, y], corners) });
}

/** Une flèche : ses pans modelés par la lumière, ses arêtes, puis la boule de sa pointe. */
function drawSpire(pen: SacredPen, tip: Point, corners: Point[]) {
  const { stone } = pen.look;
  pen.castShadow(corners, 1.6);
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % corners.length],
      [middleX, middleY] = pointBetween(corner, next, 0.5),
      shadow = pen.shadowOf(middleX - tip[0], middleY - tip[1]);
    pen.fill([tip, corner, next], shiftTone(stone, 0.45 - 0.95 * shadow));
  });
  for (const corner of corners) pen.stroke(tip, corner, 0.3, pen.ink(), 0.01, 0.7);
  pen.outline(corners, 0.62);
  drawRimmedDisc(pen, tip[0], tip[1], 0.38, 0.2, shiftTone(stone, 0.6));
}
