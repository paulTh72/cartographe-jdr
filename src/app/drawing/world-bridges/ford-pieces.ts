/**
 * ford-pieces
 * Les pièces des gués : pierres qui sortent de l'eau, haut-fond de sable, galets, rides du courant et piquets.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { boundsOf } from '../ships/ship-pen.js';
import { cssColor, rgbOf, shipColor } from '../ships/ship-tones.js';
import { BridgeLayer, type BridgeScene } from './bridge-scene.js';
import { BRIDGE_COLORS, outlineShape, varyTone } from './bridge-surfaces.js';
import { paintBeam } from './bridge-timber.js';

/** Une pierre : son milieu, ses demi-dimensions, sa hauteur hors de l'eau, et son contour (part du rayon par coin). */
export interface FordStone {
  u: number;
  v: number;
  halfLength: number;
  halfWidth: number;
  height: number;
  corners: number[];
  /** 0 : pierre brute, 1 : dalle taillée au carré. */
  squareness: number;
  color: string;
}

/** Couleurs propres aux gués. */
export const FORD_COLORS = { sand: '#d8c596', wetSand: '#b39a68', moss: '#7d9455' };

/** Nombre de coins d'une pierre et d'un galet, et irrégularité de leur contour. */
const STONE_CORNERS = 9;
const PEBBLE_CORNERS = 6;
const CORNER_VARIATION = 0.24;
/** Demi-longueur du gué de la planche validée par Paul, qui compte le nombre ordinaire de galets. */
const USUAL_HALF_LENGTH = 22;
/** Part de rive à chaque bout : le sable du haut-fond reste dans l'eau. */
const BANK_LENGTH = 5;
/** Le milieu du passage reste sans galets, pour la route. */
const CLEAR_HALF_WIDTH = 3.4;
/** Le pied d'une pierre est plus large que son dessus. */
const FOOT_WIDENING = 1.08;
/** Lumière douce sur le bord haut gauche d'une pierre. */
const STONE_GLINT = 'rgba(255,250,236,.35)';
/** Finesse du flanc d'une pierre, dessiné par tranches. */
const SIDE_STEP = 0.3;

/** Tire le contour d'une pierre. */
export function nextCorners(scene: BridgeScene, count = STONE_CORNERS): number[] {
  return Array.from({ length: count }, () => 1 - scene.pen.nextFixed() * CORNER_VARIATION);
}

/** Le contour d'une pierre à une hauteur donnée, à l'écran. */
export function stoneOutline(scene: BridgeScene, stone: FordStone, z: number, scale = 1): Point[] {
  const { u, v, halfLength, halfWidth, corners, squareness } = stone;
  return corners.map((corner, i): Point => {
    const angle = ((i + 0.5 - squareness * 0.5) * Math.PI * 2) / corners.length,
      [along, across] = [Math.cos(angle), Math.sin(angle)],
      toSquare = 1 / Math.max(Math.abs(along), Math.abs(across)),
      radius = corner * scale * (1 + (toSquare - 1) * squareness);
    return scene.at(u + along * halfLength * radius, v + across * halfWidth * radius, z);
  });
}

/** Un contour adouci, sans coin. */
const smoothOutline = (outline: Point[]) => smoothCurve([...outline, outline[0]], 3).slice(0, -1);

/** Une pierre plate : ombre sur l'eau, flanc mouillé, dessus nuancé, fentes et mousse. */
export function paintStone(scene: BridgeScene, stone: FordStone) {
  const { pen } = scene,
    { height, color } = stone,
    foot = stoneOutline(scene, stone, 0, FOOT_WIDENING),
    top = stoneOutline(scene, stone, height);
  pen.fill(
    foot.map(([x, y]): Point => [x + 1, y + 0.9]),
    pen.shadeColor(0.9),
  );
  outlineShape(scene, foot, 1.1);
  for (let z = 0; z < height; z += SIDE_STEP) {
    const slice = stoneOutline(scene, stone, z, FOOT_WIDENING - (FOOT_WIDENING - 1) * (z / height));
    pen.fill(slice, pen.color(color));
    pen.fill(slice, pen.shadeColor(1.1));
  }
  pen.fill(top, pen.color(color));
  varyTone(scene, top);
  const { left, top: highest, right, bottom } = boundsOf(top),
    light = pen.context.createLinearGradient(left, highest, right, bottom);
  light.addColorStop(0, STONE_GLINT);
  light.addColorStop(0.45, pen.shadeColor(0));
  light.addColorStop(1, pen.shadeColor(0.7));
  pen.fill(top, light);
  pen.context.save();
  pen.trace([top]);
  pen.context.clip();
  paintStoneDetails(scene, stone);
  pen.context.restore();
  outlineShape(scene, top, 0.75);
}

/** Fentes et touffe de mousse, sur le dessus d'une pierre. */
function paintStoneDetails(scene: BridgeScene, { u, v, halfLength, halfWidth, height }: FordStone) {
  const { pen } = scene,
    [x, y] = scene.at(u, v, height),
    size = Math.min(halfLength, halfWidth);
  for (let crack = 0; crack < 3; crack++) {
    const startX = x + (pen.nextFixed() - 0.5) * size * 1.7,
      startY = y + (pen.nextFixed() - 0.5) * size * 1.5,
      length = size * (0.3 + pen.nextFixed() * 0.5);
    pen.inkLine(
      [
        [startX, startY],
        [startX + length * 0.5, startY + length * 0.12],
        [startX + length, startY + length * 0.5],
      ],
      0.28,
      0.6,
      3,
    );
  }
  if (pen.nextFixed() > 0.6) return;
  for (let tuft = 0; tuft < 5; tuft++)
    pen.dot(
      [x - size * (0.5 + pen.nextFixed() * 0.6), y + size * (pen.nextFixed() * 0.9 - 0.1)],
      0.35 + pen.nextFixed() * 0.4,
      pen.color(FORD_COLORS.moss),
    );
}

/** Ajoute une pierre, avec l'écume que le courant fait à son pied. */
export function addStone(scene: BridgeScene, stone: FordStone) {
  scene.add(BridgeLayer.Deck, stone.u, stone.v, () => {
    paintFoam(scene, stone);
    paintStone(scene, stone);
  });
}

/** Deux arcs d'écume, l'un contre la pierre, l'autre plus loin et coupé. */
function paintFoam(scene: BridgeScene, stone: FordStone) {
  const { pen } = scene;
  for (const [scale, from, share, width] of [
    [1.24, 0.02, 0.5, 0.75],
    [1.46, 0.1, 0.26, 0.5],
  ]) {
    const ring = smoothOutline(stoneOutline(scene, stone, 0, scale)),
      start = Math.floor((from + pen.nextFixed() * 0.08) * ring.length);
    pen.taperedLine(ring.slice(start, start + Math.floor(share * ring.length)), width, pen.style.foam, 0.2, 2);
  }
}

/** Haut-fond : le sable se voit à travers l'eau peu profonde, de plus en plus clair vers le milieu du passage. */
export function addShoal(scene: BridgeScene, halfWidth: number) {
  const { pen, halfLength } = scene,
    wobble = Array.from({ length: 4 }, () => pen.nextFixed() * Math.PI * 2),
    outlineAt = (scale: number): Point[] =>
      Array.from({ length: 48 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 48,
          edge = 1 + 0.07 * Math.sin(angle * 3 + wobble[0]) + 0.05 * Math.sin(angle * 7 + wobble[1]),
          // une ellipse aplatie : le passage garde sa largeur jusqu'aux rives
          across = Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** 0.6;
        return scene.at(Math.cos(angle) * (halfLength - BANK_LENGTH) * edge, across * halfWidth * edge * scale, 0);
      });
  scene.add(BridgeLayer.Ground, 0, 0, () => {
    for (const [scale, color, alpha] of [
      [1.2, FORD_COLORS.wetSand, 0.32],
      [1, FORD_COLORS.wetSand, 0.5],
      [0.8, FORD_COLORS.sand, 0.65],
    ] as [number, string, number][])
      pen.fill(outlineAt(scale), cssColor(shipColor(pen.style, color), alpha));
  });
}

/** Ajoute des galets épars, à demi noyés, de chaque côté du passage ; un gué plus long en a davantage. */
export function addPebbles(scene: BridgeScene, usualCount: number, halfWidth: number, largest: number) {
  const { pen, halfLength } = scene,
    count = Math.round((usualCount * halfLength) / USUAL_HALF_LENGTH),
    colors = [BRIDGE_COLORS.oldStone, BRIDGE_COLORS.stone, BRIDGE_COLORS.paleStone];
  for (let i = 0; i < count; i++) {
    const size = largest * (0.4 + pen.nextFixed() * 0.6),
      pebble: FordStone = {
        // les galets sont répartis de proche en proche, sinon ils font des paquets et des trous
        u: ((((i * 0.618) % 1) * 2 - 1) * 0.86 + (pen.nextFixed() - 0.5) * 0.06) * halfLength,
        v: (i % 2 ? 1 : -1) * (CLEAR_HALF_WIDTH + (halfWidth - CLEAR_HALF_WIDTH) * pen.nextFixed()),
        halfLength: size,
        halfWidth: size * 0.8,
        height: size * 0.4,
        corners: nextCorners(scene, PEBBLE_CORNERS),
        squareness: 0,
        color: colors[i % colors.length],
      };
    scene.add(BridgeLayer.Under, pebble.u, pebble.v, () => paintPebble(scene, pebble));
  }
}

function paintPebble(scene: BridgeScene, pebble: FordStone) {
  const { pen } = scene,
    foot = smoothOutline(stoneOutline(scene, pebble, 0)),
    top = smoothOutline(stoneOutline(scene, pebble, pebble.height, 0.86));
  pen.fill(
    foot.map(([x, y]): Point => [x + 0.5, y + 0.5]),
    pen.shadeColor(0.8),
  );
  pen.fill(foot, pen.color(pebble.color));
  pen.fill(foot, pen.shadeColor(1));
  pen.fill(top, pen.color(pebble.color));
  varyTone(scene, top);
  outlineShape(scene, foot, 0.6);
}

/** Ajoute les rides claires du courant, en travers du passage. */
export function addRipples(scene: BridgeScene, count: number, halfWidth: number) {
  const { pen, halfLength } = scene;
  scene.add(BridgeLayer.Under, 0, -halfWidth * 2, () => {
    for (let i = 0; i < count; i++) {
      const u = (((i * 0.618 + 0.3) % 1) * 1.6 - 0.8) * halfLength,
        v = (((i + 0.5) / count) * 2 - 1) * halfWidth,
        length = 1.6 + pen.nextFixed() * 2.2;
      pen.taperedLine(
        [scene.at(u - length, v, 0), scene.at(u - length * 0.3, v + 0.7, 0), scene.at(u + length, v - 0.2, 0)],
        0.6,
        cssColor(rgbOf(pen.style.foam), 0.85),
        0.15,
        5,
      );
    }
  });
}

/** Ajoute une rangée de piquets de bois au bord du passage, reliés par une corde qui pend. */
export function addRopedStakes(scene: BridgeScene, positions: number[], v: number, height: number) {
  const layer = v < 0 ? BridgeLayer.FarSide : BridgeLayer.Above,
    { pen } = scene;
  positions.forEach((u, i) => {
    const next = positions[i + 1];
    scene.add(layer, u, v, () => {
      if (next !== undefined) pen.rope(scene.at(u, v, height * 0.8), scene.at(next, v, height * 0.8), 1.5, 0.8, 1);
      pen.dot(scene.at(u + 0.5, v + 0.3, 0), 1.3, pen.shadeColor(0.9));
      paintBeam(scene, [u, v, -0.3], [u + 0.4, v, height], 1.5);
      pen.rope(scene.at(u - 0.8, v, height * 0.8), scene.at(u + 0.9, v, height * 0.8), 0.3, 0.9, 1);
    });
  });
}
