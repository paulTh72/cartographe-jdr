/**
 * ice-plates
 * Peint les plaques d'une banquise.
 * Étapes : la tranche (avec les cannelures de la falaise) et la ligne d'eau, le dessus enneigé, son ombre douce et son
 * bord éclairé, les détails posés dessus, puis le contour à la plume.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { ICE_CLIFF, PANCAKE_ICE, type PackIceLetter } from '../../models/terrain.model.js';
import { foldLine, softSpot } from '../biomes/biome-brush.js';
import { mixColors } from '../biomes/biome-tones.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { smoothNoise } from '../marshes/marsh-water.js';
import { contoursIn, forEachSpot, growBox, icePath, inkContours, isSouthward } from './ice-brush.js';
import { drawIceDetails } from './ice-details.js';
import { ICE_THICKNESS } from './ice-levels.js';
import type { IceContour, IceShape } from './ice-shape.js';
import type { IceTones } from './ice-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Hauteur d'une couche de la tranche : la glace est faite de copies du contour, empilées. */
const SIDE_LAYER = 0.4;
/** Part de la couleur du pied dans la tranche d'une plaque basse. */
const LOW_SIDE_DEPTH = 0.35;
const CLIFF_FOOT_DEPTH = 0.75;
const CONTOUR_WIDTH = 0.42;
const FOOT_CONTOUR_WIDTH = 0.34;
/** Décalages de l'ombre douce le long du bord droit, et sa force à chaque couche. */
const EDGE_SHADE_SHIFTS: Point[] = [
  [-0.3, -0.25],
  [-0.65, -0.55],
  [-1.05, -0.9],
];
const EDGE_SHADE_OPACITY = 0.24;
/** Largeur du liseré de neige du bord éclairé. */
const LIT_EDGE_SHIFT: Point = [0.42, 0.42];
const LIT_EDGE_OPACITY = 0.9;
/** Débord ajouté autour du rectangle pour peindre « tout ce qui n'est pas la glace ». */
const FAR_AWAY = 40;
/** Nuances de neige et de glace nue. */
const SNOW_PATCHES_PER_BLOCK = 1;
const SNOW_PATCH_OPACITY = 0.6;
/** Largeur d'une cannelure de la falaise, en unités de décor. */
const FLUTE_WIDTH = 0.8;
const SEEDS = { patch: 1501, flute: 1511 };

/** Une banquise prête à peindre. */
export interface IceSheet {
  letter: PackIceLetter;
  shape: IceShape;
  tones: IceTones;
}

/** Peint les plaques qui touchent `box`. */
export function paintIcePlates(c: CanvasRenderingContext2D, sheet: IceSheet, box: UnitBox) {
  const { letter, shape, tones } = sheet,
    thickness = ICE_THICKNESS[letter],
    area = growBox(box, thickness + 2),
    plates = contoursIn(shape.plates, area);
  if (!plates.length) return;
  const path = icePath(plates);
  paintSides(c, path, tones, thickness);
  if (letter === ICE_CLIFF) drawFlutes(c, plates, tones, thickness, area);
  inkContours(c, plates, tones.ink, FOOT_CONTOUR_WIDTH, area, { drop: thickness });
  c.fillStyle = tones.top;
  c.fill(path, 'evenodd');
  c.save();
  c.clip(path, 'evenodd');
  shadeTop(c, path, tones, area);
  if (letter === PANCAKE_ICE) paintRims(c, shape, tones, area);
  drawIceDetails(c, sheet, box);
  c.restore();
  inkContours(c, plates, tones.ink, CONTOUR_WIDTH, area);
}

/** La tranche : des copies du contour, du pied vers le dessus. */
function paintSides(c: CanvasRenderingContext2D, plates: Path2D, tones: IceTones, thickness: number) {
  const layers = Math.ceil(thickness / SIDE_LAYER),
    isCliff = thickness === ICE_THICKNESS[ICE_CLIFF];
  for (let layer = layers; layer > 0; layer--) {
    const depth = layer / layers;
    c.save();
    c.translate(0, thickness * depth);
    c.fillStyle = mixColors(tones.side, tones.deepSide, isCliff ? depth ** 1.6 * CLIFF_FOOT_DEPTH : LOW_SIDE_DEPTH);
    c.fill(plates);
    c.restore();
  }
}

/** Cannelures de la falaise : rainures sombres et coulées claires, par groupes irréguliers. */
function drawFlutes(
  c: CanvasRenderingContext2D,
  plates: IceContour[],
  tones: IceTones,
  thickness: number,
  area: UnitBox,
) {
  for (const { points } of plates)
    points.forEach((start, i) => {
      const [x, y] = start,
        end = points[(i + 1) % points.length],
        column = Math.floor(x / FLUTE_WIDTH);
      if (x < area.left || x > area.right || y < area.top - thickness || y > area.bottom) return;
      // une seule cannelure par colonne
      if (!isSouthward(start, end) || column === Math.floor(end[0] / FLUTE_WIDTH)) return;
      const cluster = smoothNoise(x / 2.2, 9, SEEDS.flute),
        chance = randomAt(column, Math.floor(y / 16), SEEDS.flute);
      if (cluster < 0.42) {
        const reach = thickness * (0.35 + chance * 0.4);
        foldLine(c, [x, y + 0.3, x + 0.15, y + reach / 2, x, y + reach], 0.42, tones.mid, 0.75);
        return;
      }
      if (cluster < 0.47) return;
      const isDark = cluster > 0.62,
        top = y + (isDark ? 0.3 : thickness * 0.18),
        foot = Math.min(y + thickness - 0.2, top + thickness * (0.35 + chance * 0.6));
      foldLine(
        c,
        [x, top, x + 0.25, (top + foot) / 2, x - 0.05, foot],
        0.18 + chance * 0.16,
        isDark ? tones.ink : tones.deepSide,
        isDark ? 0.6 : 0.8,
      );
    });
}

/** Le dessus : nuances de neige, ombre douce le long du bord droit, liseré de neige à gauche. */
function shadeTop(c: CanvasRenderingContext2D, plates: Path2D, tones: IceTones, area: UnitBox) {
  forEachSpot(area, SNOW_PATCHES_PER_BLOCK, SEEDS.patch, (x, y, randomFor) => {
    const radius = 4 + randomFor(2) * 9;
    softSpot(c, [x, y], radius, radius * 0.45, randomFor(3) < 0.3 ? tones.shade : tones.mid, SNOW_PATCH_OPACITY);
  });
  for (const shift of EDGE_SHADE_SHIFTS) fillOutside(c, plates, shift, tones.shade, EDGE_SHADE_OPACITY, area);
  fillOutside(c, plates, LIT_EDGE_SHIFT, tones.snow, LIT_EDGE_OPACITY, area);
}

/** Peint tout ce qui n'est pas la glace, un peu décalé : comme on ne peint que sur la glace, il en reste un bord. */
function fillOutside(
  c: CanvasRenderingContext2D,
  plates: Path2D,
  shift: Point,
  color: string,
  opacity: number,
  area: UnitBox,
) {
  const { left, top, right, bottom } = growBox(area, FAR_AWAY);
  const outside = new Path2D(plates);
  outside.rect(left, top, right - left, bottom - top);
  c.save();
  c.translate(...shift);
  c.globalAlpha = opacity;
  c.fillStyle = color;
  c.fill(outside, 'evenodd');
  c.restore();
}

/** Crêpes : un bourrelet clair tout autour, et un creux à peine plus foncé au milieu. */
function paintRims(c: CanvasRenderingContext2D, shape: IceShape, tones: IceTones, area: UnitBox) {
  const rims = contoursIn(shape.rims, area);
  c.globalAlpha = 0.62;
  c.fillStyle = tones.shade;
  c.fill(icePath(rims));
  c.globalAlpha = 1;
  c.save();
  c.translate(0.2, 0.25);
  c.fillStyle = tones.mid;
  c.fill(icePath(contoursIn(shape.hollows, area)));
  c.restore();
  inkContours(c, rims, tones.line, 0.26, area);
}
