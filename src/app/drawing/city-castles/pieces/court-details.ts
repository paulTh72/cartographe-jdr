/**
 * court-details
 * Les petits objets de la cour d'un château : puits, fontaine, pierres tombées d'une brèche et voile tendue.
 */
import { TAU } from '../../../core/constants.js';
import { type Point, roundPoints } from '../../city-houses/house-pen.js';
import { drawAwning } from '../../city-houses/yard-details.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

const WELL_RADIUS = 1.9;
const WELL_STONES = 10;
/** Jets d'eau d'une fontaine. */
const FOUNTAIN_JETS = 6;

/** Ajoute un puits, avec la poutre qui porte son seau. */
export function addWell(scene: CastleScene, x: number, y: number) {
  const { pen, look, houseLook } = scene,
    rim = roundPoints(x, y, WELL_RADIUS, 16);
  scene.detail(() => {
    pen.castShadow(rim, 1.1);
    pen.fill(rim, shiftHex(look.wall, 0.12));
    for (let stone = 0; stone < WELL_STONES; stone++) {
      const angle = (stone / WELL_STONES) * TAU,
        at = (distance: number): Point => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
      pen.detail(at(WELL_RADIUS * 0.6), at(WELL_RADIUS), 1, 0.8);
    }
    scene.thinOutline(rim, 0.6);
    pen.disc(x, y, WELL_RADIUS * 0.58, pen.ink(0.9));
    pen.disc(x + 0.15, y + 0.2, WELL_RADIUS * 0.36, look.water);
    const reach = WELL_RADIUS * 1.12;
    pen.stroke([x - reach, y - 0.1], [x + reach, y - 0.1], 0.62, pen.ink(), 0, 0.95);
    pen.stroke([x - reach, y - 0.1], [x + reach, y - 0.1], 0.3, shiftHex(houseLook.wood, 0.3), 0, 0.95);
  });
}

/** Ajoute une fontaine à huit pans. */
export function addFountain(scene: CastleScene, x: number, y: number, radius: number) {
  const { pen, look } = scene,
    rim = roundPoints(x, y, radius, 8, TAU / 16),
    water = roundPoints(x, y, radius * 0.72, 8, TAU / 16);
  scene.detail(() => {
    pen.castShadow(rim, 0.9);
    pen.fill(rim, shiftHex(look.wall, 0.2));
    scene.thinOutline(rim, 0.6);
    pen.fill(water, look.water);
    pen.outline(water, 0.24);
    pen.disc(x, y, radius * 0.3, pen.ink());
    pen.disc(x, y, radius * 0.22, shiftHex(look.wall, 0.35));
    for (let jet = 0; jet < FOUNTAIN_JETS; jet++) {
      const angle = ((jet + 0.4) / FOUNTAIN_JETS) * TAU,
        at = (distance: number): Point => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
      pen.stroke(at(radius * 0.36), at(radius * 0.62), 0.22, 'rgba(255,255,245,.8)', 0.3);
    }
  });
}

/** Ajoute des pierres tombées, éparpillées à `spread` au plus de (x, y). */
export function addRubble(scene: CastleScene, x: number, y: number, count: number, spread: number) {
  const { pen, look } = scene;
  scene.detail(() => {
    for (let i = 0; i < count; i++) {
      const angle = pen.random(0, TAU),
        distance = pen.random(0, spread),
        stone = roundPoints(
          x + Math.cos(angle) * distance,
          y + Math.sin(angle) * distance,
          pen.random(0.45, 1.05),
          6,
          pen.random(0, 2),
        ).map(([u, v]): Point => [u + pen.random(-0.15, 0.15), v + pen.random(-0.15, 0.15)]);
      pen.castShadow(stone, 0.6);
      pen.fill(stone, shiftHex(look.wall, pen.random(-0.12, 0.25)));
      scene.thinOutline(stone, 0.5);
    }
  });
}

/** Ajoute une voile tendue pour faire de l'ombre ; elle est écrue, sauf dans un style tout en gris. */
export function addAwning(scene: CastleScene, x: number, y: number, width: number, height: number) {
  const { pen, houseLook } = scene;
  scene.detail(() => {
    pen.context.save();
    if (houseLook.isGrey) pen.context.filter = 'grayscale(1)';
    drawAwning(pen, { kind: 'awning', x, y, width, height });
    pen.context.restore();
  });
}
