/**
 * ice-water
 * L'eau autour de la banquise : plus sombre au ras des plaques, la glace devinée sous la surface, et quelques rides.
 */
import { foldLine } from '../biomes/biome-brush.js';
import { mixColors } from '../biomes/biome-tones.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { contoursIn, forEachSpot, growBox, icePath } from './ice-brush.js';
import type { IceContour, IceShape } from './ice-shape.js';
import type { IceTones } from './ice-tones.js';

/** Largeurs des traits qui assombrissent l'eau : superposés, ils font un bord fondu. */
const DEEP_SEA_WIDTHS = [12, 8.5, 5.5, 3];
const DEEP_SEA_OPACITY = 0.18;
/** La glace sous l'eau dépasse d'autant sous le pied des plaques. */
const UNDERWATER_DROP = 0.9;
const UNDERWATER_WIDTHS = [2, 1];
const UNDERWATER_OPACITY = 0.3;
const RIPPLES_PER_BLOCK = 3;
const RIPPLE_SEED = 1401;
/** Sous ce niveau de glace, l'eau est libre ; plus bas, on est hors de la banquise. */
const FREE_WATER_LEVEL = -0.4;
const OUTSIDE_LEVEL = -5;
/** Part de blanc dans les rides claires. */
const RIPPLE_LIGHT_SHARE = 0.55;

/** Peint l'eau d'une banquise dans `box` ; `thickness` est l'épaisseur visible de sa glace. */
export function paintIceWater(
  c: CanvasRenderingContext2D,
  shape: IceShape,
  tones: IceTones,
  thickness: number,
  box: UnitBox,
) {
  const plates = contoursIn(shape.plates, growBox(box, DEEP_SEA_WIDTHS[0] + thickness));
  c.save();
  c.lineJoin = 'round';
  strokeLayers(c, plates, thickness * 0.6, DEEP_SEA_WIDTHS, tones.deepSea, DEEP_SEA_OPACITY);
  strokeLayers(c, plates, thickness + UNDERWATER_DROP, UNDERWATER_WIDTHS, tones.underwater, UNDERWATER_OPACITY);
  c.restore();
  drawIceRipples(c, shape, tones, thickness, box);
}

/** Des traits de plus en plus étroits le long des plaques : la couleur se perd vers l'extérieur. */
function strokeLayers(
  c: CanvasRenderingContext2D,
  plates: IceContour[],
  drop: number,
  widths: number[],
  color: string,
  opacity: number,
) {
  const path = icePath(plates);
  c.save();
  c.translate(0, drop);
  c.globalAlpha = opacity;
  c.strokeStyle = color;
  for (const width of widths) {
    c.lineWidth = width;
    c.stroke(path);
  }
  c.restore();
}

/** Quelques rides dans les chenaux, là où une ride tient tout entière. */
function drawIceRipples(
  c: CanvasRenderingContext2D,
  { levelAt }: IceShape,
  tones: IceTones,
  thickness: number,
  box: UnitBox,
) {
  const light = mixColors(tones.sea, tones.snow, RIPPLE_LIGHT_SHARE);
  forEachSpot(box, RIPPLES_PER_BLOCK, RIPPLE_SEED, (x, y, randomFor) => {
    const reach = 0.7 + randomFor(2) * 1.8,
      isFree = [-reach, 0, reach].every(
        (shift) => levelAt(x + shift, y) < FREE_WATER_LEVEL && levelAt(x + shift, y - thickness - 0.6) < 0,
      );
    if (!isFree || levelAt(x, y) < OUTSIDE_LEVEL) return;
    const isLight = randomFor(3) < 0.67;
    foldLine(c, [x - reach, y, x, y - 0.4, x + reach, y], 0.2, isLight ? light : tones.ink, isLight ? 0.75 : 0.4);
  });
}
