/**
 * trade-house-scene
 * La scène où se construit une taverne, une forge, une grange, un moulin, un entrepôt ou une grue : on y ajoute
 * des pièces, du sol vers le haut. Elle dessine d'abord l'ombre de tout le bâtiment sur le sol, puis chaque pièce,
 * précédée de son ombre sur celles déjà dessinées.
 */
import { boxPoints, type Point } from '../city-houses/house-pen.js';
import type { SacredPen } from '../sacred-buildings/sacred-pen.js';
import { addOutline } from '../sacred-buildings/sacred-shadows.js';
import { cssColor } from '../ships/ship-tones.js';
import type { TradeHouseLook } from './trade-house-looks.js';

/** Écart entre deux copies du contour, le long de l'ombre. */
const SHADOW_STEP = 0.15;

/** Une pièce : ses contours au sol, la longueur de son ombre, et son dessin. */
export interface ScenePiece {
  outlines: Point[][];
  rise: number;
  /** Une pièce suspendue, comme les ailes d'un moulin : son ombre ne commence qu'à cette distance d'elle. */
  shadowStart?: number;
  /** Une aile est à la hauteur de son toit : elle fait de l'ombre au sol, mais pas sur lui. */
  shadesGroundOnly?: boolean;
  draw: () => void;
}

export class TradeHouseScene {
  private readonly pieces: ScenePiece[] = [];

  constructor(
    readonly pen: SacredPen,
    readonly look: TradeHouseLook,
  ) {}

  add(piece: ScenePiece) {
    this.pieces.push(piece);
  }

  /** Ajoute un petit objet, qui dessine lui-même son ombre. */
  addDetail(draw: () => void) {
    this.add({ outlines: [], rise: 0, draw });
  }

  /** Dessine tout le bâtiment. */
  draw() {
    const { context } = this.pen,
      covered = new Path2D();
    this.fillShadow(this.pieces);
    for (const piece of this.pieces) {
      if (piece.rise && !piece.shadesGroundOnly) {
        context.save();
        context.clip(covered, 'nonzero');
        this.fillShadow([piece]);
        context.restore();
      }
      piece.draw();
      for (const outline of piece.outlines) addOutline(covered, outline);
    }
  }

  /** Les contours étirés à l'opposé de la lumière, remplis d'un coup : l'ombre ne se superpose pas à elle-même. */
  private fillShadow(pieces: ScenePiece[]) {
    const { context, light, look } = this.pen,
      shadow = new Path2D();
    for (const { outlines, rise, shadowStart = 0 } of pieces)
      for (let reach = shadowStart; rise && reach <= rise; reach += SHADOW_STEP)
        for (const outline of outlines)
          addOutline(
            shadow,
            outline.map(([x, y]): Point => [x - light[0] * reach, y - light[1] * reach]),
          );
    context.fillStyle = cssColor(look.groundShadow, look.groundShadowAlpha);
    context.fill(shadow, 'nonzero');
  }
}

/** Un rectangle tourné de `angle` autour de son centre. */
export const turnedBox = (x: number, y: number, width: number, height: number, angle: number): Point[] =>
  boxPoints(0, 0, width, height).map(([dx, dy]) => [
    x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y + dx * Math.sin(angle) + dy * Math.cos(angle),
  ]);
