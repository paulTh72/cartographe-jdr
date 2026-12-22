/**
 * tiles
 * Toits de tuiles : écailles au lavis ou à la plume, et grosses tuiles peintes du style DnD peint.
 */
import { cssColor, mixColors, type Rgb, rgbOf } from '../../ships/ship-tones.js';
import { type HousePen, type Point, shiftTone } from '../house-pen.js';
import type { DrawRoofTexture } from './roof-area.js';

/** Une écaille : largeur et hauteur visible. */
const TILE = { width: 1.25, height: 1.35 };
/** Tuile peinte : plus grosse, sans contour. */
const PAINTED_TILE = { width: 1.65, height: 1.75 };
/** Quelques tuiles refaites, d'une terre plus rose. */
const NEW_TILE_COLOR: Rgb = [201, 141, 106];
const NEW_TILE_SHARE = 0.3;

export const drawTiles: DrawRoofTexture = (pen, { startU, endU, depth, shadow, tone }) => {
  const { width, height } = TILE;
  for (let v = 0, row = 0; v < depth; v += height, row++)
    for (let u = startU - ((row % 2) * width) / 2; u < endU; u += width) {
      tintTile(pen, [u, v], tone);
      if (!pen.chance(0.38 + shadow * 0.45)) continue;
      const bottomRight: Point = [u + width * 0.92, v + height * 0.85];
      pen.detail([u + 0.08, v + height * 0.8], bottomRight, pen.random(0.7, 1.2), pen.random(0.35, 0.8), 0.3);
      if (pen.chance(0.4)) pen.detail([u, v + 0.2], [u, v + height * 0.8], 0.7, 0.4);
    }
};

/** Une tuile sur deux a son propre ton : plus foncée, plus claire, ou refaite. */
function tintTile(pen: HousePen, [u, v]: Point, tone: string) {
  const { width, height } = TILE,
    draw = pen.random();
  if (draw > 0.55) return;
  const newTile = pen.look.isGrey
    ? shiftTone(tone, 0.07)
    : cssColor(mixColors(rgbOf(tone), NEW_TILE_COLOR, NEW_TILE_SHARE));
  pen.fill(
    [
      [u, v],
      [u + width, v],
      [u + width * 0.9, v + height * 0.95],
      [u + width * 0.5, v + height * 1.15],
      [u + width * 0.1, v + height * 0.95],
    ],
    draw < 0.24 ? shiftTone(tone, -0.16) : draw < 0.42 ? shiftTone(tone, 0.2) : newTile,
  );
}

export const drawPaintedTiles: DrawRoofTexture = (pen, { startU, endU, depth, shadow, tone }) => {
  const { width, height } = PAINTED_TILE;
  for (let v = 0, row = 0; v < depth; v += height, row++) {
    pen.fill(
      [
        [startU, v + height * 0.72],
        [endU, v + height * 0.72],
        [endU, v + height],
        [startU, v + height],
      ],
      shiftTone(tone, -0.24),
    );
    for (let u = startU - (row % 2) * 0.8; u < endU; u += width) {
      const draw = pen.random();
      pen.fill(
        [
          [u + 0.08, v],
          [u + 1.55, v],
          [u + 1.5, v + height * 0.75],
          [u + 0.8, v + height * 0.98],
          [u + 0.12, v + height * 0.75],
        ],
        shiftTone(tone, draw < 0.25 ? -0.1 : draw < 0.6 ? 0.14 : 0.02),
      );
      if (pen.chance(0.6 - shadow * 0.3))
        pen.stroke([u + 0.3, v + height * 0.35], [u + 1.2, v + height * 0.38], 0.4, shiftTone(tone, 0.42), 0.1);
    }
  }
};
