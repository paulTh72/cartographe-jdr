/**
 * timber
 * Les ouvrages de bois : pont-levis, escalier de la motte, palissade de rondins, plateformes de guet, et la coque de
 * navire retournée qui sert de grande salle aux forbans.
 */
import { boxPoints, type HousePen, type Point } from '../../city-houses/house-pen.js';
import { drawTower } from '../../city-houses/house-details.js';
import { distanceBetween, insetPolygon, signedArea } from '../castle-geometry.js';
import type { CastleRoof } from '../castle-looks.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';
import { drawFlag } from './flag.js';
import { drawHatch } from './towers.js';

/** Largeur d'une planche de pont ou d'escalier. */
const PLANK_WIDTH = 1.05;
/** Palissade : largeur du chemin de ronde, écart des rondins et hauteur. */
const WALKWAY_WIDTH = 2.6;
const LOG_SPACING = 1.55;
const PALISADE_HEIGHT = 3;
/** Toit d'une plateforme, en part de son côté : il déborde un peu des poteaux. */
const PLATFORM_ROOF_SHARE = 0.66;

export interface PalisadeOptions {
  /** Faux : la ligne ne revient pas à son point de départ. */
  isClosed: boolean;
  /** Pans qui manquent, par rang. */
  missingSides: number[];
  walkwayWidth: number;
}
const DEFAULT_PALISADE: PalisadeOptions = { isClosed: true, missingSides: [], walkwayWidth: WALKWAY_WIDTH };

export interface PlatformOptions {
  angle: number;
  roof?: CastleRoof;
  height: number;
  hasFlag: boolean;
}
const DEFAULT_PLATFORM: PlatformOptions = { angle: 0, height: 6, hasFlag: false };

/** Ajoute un pont de planches posé à plat, de `from` à `to`. */
export function addPlankBridge(scene: CastleScene, from: Point, to: Point, width: number) {
  const { pen, houseLook } = scene,
    length = distanceBetween(from, to);
  scene.onGround(() =>
    pen.placed(from[0], from[1], Math.atan2(to[1] - from[1], to[0] - from[0]), () => {
      const deck = boxPoints(length / 2, 0, length, width);
      pen.castShadow(deck, 1.4);
      pen.fill(deck, shiftHex(houseLook.wood, 0.2));
      pen.inside(deck, () => {
        for (let x = 0; x < length; x += PLANK_WIDTH) {
          pen.fill(boxPoints(x + 0.5, 0, 0.9, width), shiftHex(houseLook.wood, pen.random(0, 0.36)));
          pen.detail([x, -width / 2], [x, width / 2], 1.2, 0.8);
        }
      });
      scene.thinOutline(deck, 0.7);
      for (const side of [-1, 1])
        pen.stroke([0, (side * width) / 2], [length, (side * width) / 2], 0.75, pen.ink(), 0, 0.9);
    }),
  );
}

/** Ajoute une palissade. Ouverte de deux points, son dehors est à droite, du premier au second. */
export function addPalisade(scene: CastleScene, line: Point[], options: Partial<PalisadeOptions> = {}) {
  const { isClosed, missingSides, walkwayWidth } = { ...DEFAULT_PALISADE, ...options },
    isClockwise = signedArea(line) > 0;
  for (let i = 0; i < (isClosed ? line.length : line.length - 1); i++) {
    if (missingSides.includes(i)) continue;
    const side: [Point, Point] = [line[i], line[(i + 1) % line.length]],
      // les rondins sont du côté du dehors
      [from, to] = isClockwise ? side.reverse() : side,
      length = distanceBetween(from, to),
      footprint: Point[] = [from, to, [to[0] + 1, to[1] + 1], [from[0] + 1, from[1] + 1]];
    scene.standing(footprint, PALISADE_HEIGHT, () =>
      scene.pen.placed(from[0], from[1], Math.atan2(to[1] - from[1], to[0] - from[0]), () => {
        drawWalkway(scene, length, walkwayWidth);
        drawLogs(scene, length);
      }),
    );
  }
}

/** Chemin de ronde en planches, derrière les rondins. */
function drawWalkway(scene: CastleScene, length: number, width: number) {
  const { pen, houseLook } = scene,
    floor = boxPoints(length / 2, -width / 2, length, width);
  pen.castShadow(floor, 0.8);
  pen.fill(floor, shiftHex(houseLook.wood, 0.24));
  for (let x = 0; x < length; x += pen.random(0.85, 1.2)) {
    if (pen.chance(0.4))
      pen.fill(boxPoints(x + 0.5, -width / 2, 0.9, width), shiftHex(houseLook.wood, pen.random(0.05, 0.4)));
    pen.detail([x, -width], [x, 0], 1.1, 0.7);
  }
  scene.thinOutline(floor, 0.6);
}

/** Rondins plantés debout, vus par leur bout coupé. */
function drawLogs(scene: CastleScene, length: number) {
  const { pen, houseLook } = scene,
    count = Math.max(1, Math.round(length / LOG_SPACING));
  for (let log = 0; log <= count; log++) {
    const x = (log / count) * length,
      y = 0.15 + pen.random(-0.12, 0.12),
      radius = pen.random(0.84, 1);
    pen.disc(x, y, radius + 0.18, pen.ink(), 14);
    pen.disc(x, y, radius - 0.14, shiftHex(houseLook.wood, pen.random(-0.08, 0.12)), 12);
    pen.disc(x + pen.light[0] * 0.2, y + pen.light[1] * 0.2, radius * 0.5, shiftHex(houseLook.wood, 0.38), 9);
    pen.detail([x - 0.3, y], [x + 0.3, y + 0.1], 0.8, 0.7);
  }
}

/** Ajoute une plateforme de guet carrée, sur quatre poteaux, couverte ou non. */
export function addPlatform(
  scene: CastleScene,
  x: number,
  y: number,
  side: number,
  options: Partial<PlatformOptions> = {},
) {
  const { angle, roof, height, hasFlag } = { ...DEFAULT_PLATFORM, ...options },
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    outline = boxPoints(0, 0, side, side).map(([u, v]): Point => [x + u * cos - v * sin, y + u * sin + v * cos]);
  scene.standing(outline, height, () => {
    scene.pen.castShadow(outline, 2.4);
    scene.pen.placed(x, y, angle, () => drawPlatformFloor(scene, side, !roof));
    if (roof) {
      const pen = scene.pens[roof];
      pen.placed(x, y, angle, () =>
        drawTower(pen, { kind: 'tower', x: 0, y: 0, radius: side * PLATFORM_ROOF_SHARE, sides: 4, tone: 0 }),
      );
    }
    if (hasFlag) drawFlag(scene, x, y);
  });
}

function drawPlatformFloor(scene: CastleScene, side: number, hasHatch: boolean) {
  const { pen, houseLook } = scene,
    floor = boxPoints(0, 0, side, side),
    half = side / 2;
  pen.fill(floor, shiftHex(houseLook.wood, 0.1));
  pen.inside(floor, () => {
    for (let x = -half; x < half; x += 1.1) {
      pen.fill(boxPoints(x + 0.55, 0, 1, side), shiftHex(houseLook.wood, pen.random(0, 0.36)));
      pen.detail([x, -half], [x, half], 1.2, 0.75);
    }
  });
  pen.outline(floor);
  scene.thinOutline(insetPolygon(floor, 0.8), 0.6);
  if (hasHatch) drawHatch(scene, 0.4, 0.3, 1.9);
  for (const [x, y] of floor) drawPost(pen, x, y, houseLook.wood);
}

function drawPost(pen: HousePen, x: number, y: number, wood: string) {
  pen.disc(x, y, 1.05, pen.ink(), 14);
  pen.disc(x, y, 0.72, shiftHex(wood, 0.22), 12);
  pen.disc(x + pen.light[0] * 0.25, y + pen.light[1] * 0.25, 0.3, shiftHex(wood, 0.5), 8);
}
