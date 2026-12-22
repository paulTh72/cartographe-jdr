/**
 * stone-slabs
 * Toit de pierre : des lauzes épaisses et irrégulières, plus grandes vers la gouttière, avec un peu de mousse.
 */
import { cssColor, rgbOf } from '../../ships/ship-tones.js';
import { type HousePen, type Point, shiftTone } from '../house-pen.js';
import type { DrawRoofTexture, RoofArea } from './roof-area.js';

/** Hauteur du premier rang, et ce que gagne chaque rang suivant. */
const FIRST_ROW_HEIGHT = 1.25;
const ROW_GROWTH = 1.13;
/** Largeur d'une lauze, pour un rang de hauteur moyenne. */
const SLAB_WIDTH = [1.3, 2.9];
const AVERAGE_ROW_HEIGHT = 1.5;
/** Écart du bas d'une lauze à la ligne du rang. */
const EDGE_WOBBLE = 0.3;
/** Une tache de mousse pour cette surface de toit. */
const MOSS_AREA = 45;
/** Écarts de ton entre lauzes voisines. */
const SLAB_TONES = [-0.17, -0.17, 0.24, 0.24, 0.08, -0.05];

export const drawStoneSlabs: DrawRoofTexture = (pen, area) => {
  for (let v = -0.2, height = FIRST_ROW_HEIGHT; v < area.depth; v += height, height *= ROW_GROWTH)
    for (let u = area.startU - pen.random(0, 2); u < area.endU; ) {
      const width = pen.random(SLAB_WIDTH[0], SLAB_WIDTH[1]) * (height / AVERAGE_ROW_HEIGHT);
      drawSlab(pen, [u, v], width, height, area.tone);
      u += width;
    }
  if (!pen.look.isGrey) growMoss(pen, area);
};

/** Une lauze : son ombre sur le rang d'en dessous, sa face, ses bords et parfois un éclat ou une fissure. */
function drawSlab(pen: HousePen, [u, v]: Point, width: number, height: number, tone: string) {
  const left = v + height + pen.random(-EDGE_WOBBLE, EDGE_WOBBLE),
    right = v + height + pen.random(-EDGE_WOBBLE, EDGE_WOBBLE),
    bevel = pen.random(0.18, 0.45),
    slab: Point[] = [
      [u + 0.07, v],
      [u + width - 0.07, v],
      [u + width - 0.05, right - bevel],
      [u + width - bevel, right],
      [u + bevel, left],
      [u + 0.05, left - bevel],
    ];
  pen.fill(
    slab.map(([x, y]): Point => [x + 0.05, y + 0.28]),
    pen.shade(0.42),
  );
  pen.fill(slab, shiftTone(tone, SLAB_TONES[Math.floor(pen.random(0, SLAB_TONES.length))]));
  pen.detail(slab[4], slab[3], 1.35, 0.85, 0.06);
  if (pen.chance(0.8)) pen.detail(slab[1], slab[2], 1, 0.7, 0.05);
  if (pen.chance(0.4)) {
    const end: Point = [u + width * pen.random(0.5, 0.8), v + height * 0.42];
    pen.stroke([u + width * 0.25, v + height * 0.35], end, 0.28, shiftTone(tone, 0.42), 0.1);
  }
  if (pen.chance(0.2))
    pen.detail([u + width * 0.4, v + height * 0.3], [u + width * 0.6, v + height * 0.75], 0.6, 0.6, 0.2);
}

/** Quelques petits coussins de mousse vers le bas du pan. */
function growMoss(pen: HousePen, { startU, endU, depth }: RoofArea) {
  const color = cssColor(rgbOf(pen.look.leaf), 0.55);
  for (let i = 0; i < ((endU - startU) * depth) / MOSS_AREA; i++) {
    const u = pen.random(startU, endU),
      v = pen.random(depth * 0.4, depth);
    for (let tuft = 0; tuft < 5; tuft++)
      pen.disc(u + pen.random(-0.7, 0.7), v + pen.random(-0.4, 0.4), pen.random(0.15, 0.38), color, 7);
  }
}
