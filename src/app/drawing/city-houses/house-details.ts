/**
 * house-details
 * Ce qui dépasse d'un toit : cheminée, tour à toit pointu, planche de réparation, échelle.
 */
import { TAU } from '../../core/constants.js';
import type { ChimneyPart, SmallPart, TowerPart } from './house-parts.js';
import { boxPoints, type HousePen, type Point, roundPoints, shiftTone } from './house-pen.js';

/** Une tour ronde est un polygone de ce nombre de côtés, avec moins de traits rayonnants. */
const ROUND_TOWER_SIDES = 26;
const ROUND_TOWER_RAYS = 11;
/** Longueur de l'ombre d'une cheminée et d'une tour. */
const CHIMNEY_SHADOW = 2;
const TOWER_SHADOW = 3.2;

/** Une souche de pierre, avec ses conduits noirs. */
export function drawChimney(pen: HousePen, { x, y, width, height, flues }: ChimneyPart) {
  const stack = boxPoints(x, y, width, height),
    top = y - height * 0.38;
  pen.castShadow(stack, CHIMNEY_SHADOW, 1.2);
  pen.fill(stack, pen.look.stone);
  pen.fill(boxPoints(x + width * 0.2, y + height * 0.2, width * 0.6, height * 0.6), pen.shade(0.18));
  pen.outline(stack, pen.look.outlineWidth * 0.7);
  for (let i = 0; i < flues; i++) {
    const flueX = x + ((i - (flues - 1) / 2) * width) / flues;
    pen.disc(flueX, y, Math.min(width / flues, height) * 0.27, pen.ink(0.85), 9);
  }
  pen.stroke([x - width * 0.4, top], [x + width * 0.4, top], 0.2, 'rgba(255,250,235,.8)', 0);
}

/** Un toit pointu vu du dessus : des pans plus sombres à l'opposé de la lumière, des rangs de tuiles, une boule au sommet. */
export function drawTower(pen: HousePen, { x, y, radius, sides, tone }: TowerPart) {
  const count = sides || ROUND_TOWER_SIDES,
    points = roundPoints(x, y, radius, count, TAU / count / 2),
    color = pen.roofTone(tone);
  pen.castShadow(points, TOWER_SHADOW);
  points.forEach((from, i) => {
    const to = points[(i + 1) % count],
      shadow = pen.shadowOf((from[0] + to[0]) / 2 - x, (from[1] + to[1]) / 2 - y);
    pen.fill([[x, y], from, to], shiftTone(color, 0.24 - 0.5 * shadow));
  });
  pen.placed(x, y, 0, () => drawTowerTiles(pen, radius, sides));
  pen.outline(points);
  pen.disc(x, y, 0.75, pen.ink());
  pen.disc(x - 0.12, y - 0.15, 0.4, shiftTone(pen.look.stone, 0.2));
}

/** Rangs de tuiles en cercles coupés, et traits du sommet vers le bord. */
function drawTowerTiles(pen: HousePen, radius: number, sides: number) {
  const count = Math.round((sides || ROUND_TOWER_SIDES) * 1.2),
    rays = sides || ROUND_TOWER_RAYS;
  const at = (angle: number, distance: number): Point => [Math.cos(angle) * distance, Math.sin(angle) * distance];
  for (let row = radius * 0.3; row < radius; row += radius * 0.23)
    for (let i = 0; i < count; i++) {
      if (!pen.chance(0.62)) continue;
      const angle = (i / count) * TAU;
      pen.detail(at(angle, row), at(angle + (TAU / count) * 0.95, row), 1, 0.65, 0.05);
    }
  for (let i = 0; i < rays; i++) {
    const angle = ((i + 0.5) / rays) * TAU,
      start = sides ? 0 : radius * pen.random(0.15, 0.5);
    pen.detail(at(angle, start), at(angle, radius), sides ? 2 : 1, 0.7, 0.03);
  }
}

/** Trois planches clouées sur un trou ; seulement sur un toit de planches. */
export function drawPatch(pen: HousePen, { x, y, width, height, angle }: SmallPart) {
  if (pen.roofLook.texture !== 'planks') return;
  pen.placed(x, y, angle, () => {
    const board = boxPoints(0, 0, width, height);
    pen.fill(board, shiftTone(pen.roofTone(2), 0.24));
    for (const side of [-1, 1]) pen.detail([-width / 2, (side * height) / 6], [width / 2, (side * height) / 6], 1, 0.8);
    pen.outline(board, pen.look.outlineWidth * 0.6);
    for (const [nailX, nailY] of boxPoints(0, 0, width * 0.78, height * 0.7))
      pen.disc(nailX, nailY, 0.16, pen.ink(0.9), 6);
  });
}

/** Une échelle appuyée au bord du toit. */
export function drawLadder(pen: HousePen, { x, y, width, height, angle }: SmallPart) {
  pen.placed(x, y, angle, () => {
    for (const side of [-1, 1]) {
      const top: Point = [(side * width) / 2, -height / 2],
        bottom: Point = [(side * width) / 2, height / 2];
      pen.stroke(top, bottom, 0.5, pen.ink(), 0, 0.9);
      pen.stroke(top, bottom, 0.22, shiftTone(pen.look.wood, 0.35), 0, 0.9);
    }
    for (let rung = 0.7 - height / 2; rung < height / 2; rung += 1)
      pen.stroke([-width / 2, rung], [width / 2, rung], 0.3, pen.ink());
  });
}
