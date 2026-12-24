/**
 * breach-scene
 * Le repère d'une brèche de muraille : `along` suit le mur, `across` va vers la campagne, l'origine est au milieu de
 * la brèche. Les points sont tournés un par un au lieu de tourner le dessin : la lumière vient toujours d'en haut à gauche.
 */
import type { WallStyle } from '../../models/wall-style.model.js';
import { type WallPalette, isInkStyle, wallPalette } from '../city-walls/wall-palette.js';
import { shadeColor } from '../plazas/plaza-colors.js';
import { PlazaShape, polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import { quayTone } from '../quays/quay-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';

/** Direction de la muraille, et côté de la campagne : +1 si elle est à droite de cette direction, -1 sinon. */
export interface BreachSetting {
  angle: number;
  outwardSide: number;
  /** Style de la muraille percée, ou null pour le dessin d'origine. */
  wallStyle: WallStyle | null;
}

/** Pierres des murailles qui ne sont pas grises : leurs éboulis ont la même couleur. */
const COLORED_STONES: Partial<Record<WallStyle, string[]>> = {
  limestone: ['#d3b67b', '#dfc58d', '#e6d09c'],
  basalt: ['#616a71', '#6f787e', '#7b8387'],
  brick: ['#a65740', '#b5654a', '#c27658'],
  mossy: ['#9ea08f', '#aea58e', '#b6b19c'],
};
/** Murailles de bois : leurs éboulis sont des bouts de troncs et de planches. */
const WOODEN_STYLES: WallStyle[] = ['logs', 'ironwood', 'earthwork'];
/** De combien le dessous d'une pierre de couleur est plus sombre. */
const STONE_DARKENING = -0.3;

/** Les couleurs de la muraille d'origine, ou les mêmes avec les pierres de son style. */
function paletteFor(pen: PlazaPen, wallStyle: WallStyle | null): WallPalette {
  const palette = wallPalette(),
    stones = COLORED_STONES[wallStyle];
  if (WOODEN_STYLES.includes(wallStyle)) {
    const { wood, woodLight, woodDark } = palette;
    return { ...palette, stone: wood, merlon: woodLight, walkway: wood, stoneDark: woodDark };
  }
  if (!stones || isInkStyle()) return palette;
  const [stone, merlon, walkway] = stones.map((color) => quayTone(pen.tones, color));
  return { ...palette, stone, merlon, walkway, stoneDark: shadeColor(stone, STONE_DARKENING) };
}

export class BreachScene {
  readonly palette: WallPalette;
  /** La muraille est-elle en bois ? */
  readonly isWooden: boolean;

  constructor(
    readonly pen: PlazaPen,
    readonly setting: BreachSetting,
  ) {
    this.isWooden = WOODEN_STYLES.includes(setting.wallStyle);
    this.palette = paletteFor(pen, setting.wallStyle);
  }

  /** Le point du dessin à cette place dans le repère de la brèche. */
  at(along: number, across: number): Point {
    const { angle, outwardSide } = this.setting,
      cosine = Math.cos(angle),
      sine = Math.sin(angle);
    return [along * cosine - across * outwardSide * sine, along * sine + across * outwardSide * cosine];
  }

  /** Forme d'un polygone donné dans le repère de la brèche. */
  shape(points: Point[]): PlazaShape {
    return polygonShape(this.points(points));
  }

  points(points: Point[]): Point[] {
    return points.map(([along, across]) => this.at(along, across));
  }

  /** Trait de plume entre deux points du repère de la brèche. */
  line(from: Point, to: Point, width: number, color = this.palette.outline, bow?: number) {
    this.pen.line(this.at(...from), this.at(...to), width, color, bow);
  }
}
