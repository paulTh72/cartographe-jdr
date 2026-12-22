/**
 * castle-scene
 * La scène où se construit un château : on y ajoute d'abord ce qui est à plat au sol, puis ce qui est debout. Elle se
 * dessine ensuite dans l'ordre : le sol, l'ombre portée d'un seul tenant, puis ce qui est debout.
 */
import type { HouseLook } from '../city-houses/house-looks.js';
import { boxPoints, HousePen, type Point, shiftTone } from '../city-houses/house-pen.js';
import { cssColor } from '../ships/ship-tones.js';
import { boundsOf, clockwise } from './castle-geometry.js';
import type { CastleLook, CastleRoof } from './castle-looks.js';

/** Un château est grand : son contour est un peu plus fin que celui des maisons. */
const OUTLINE_SHARE = 0.92;
/** Nombre de copies décalées qui dessinent l'ombre au sol. */
const SHADOW_COPIES = 24;
/** Plus grand que tout château : bord de la zone que couvre l'ombre d'un rebord. */
const BEYOND_CASTLE = 160;

/** Ce qui est debout : son emprise et sa hauteur donnent son ombre au sol (`null` : pas d'ombre). */
interface StandingPart {
  outline: Point[] | null;
  height: number;
  draw: () => void;
}

/** Aspect d'un dallage : hauteur d'un rang, longueur d'une pierre, et force des joints. */
export interface StoneLaying {
  rowHeight: number;
  stoneLength: number;
  jointAlpha: number;
}

/** Un ton plus foncé ou plus clair, en hexadécimal : on peut le décaler encore. */
export function shiftHex(hexColor: string, amount: number): string {
  const channels = shiftTone(hexColor, amount)
    .match(/[\d.]+/g)
    .slice(0, 3);
  return '#' + channels.map((channel) => Math.round(+channel).toString(16).padStart(2, '0')).join('');
}

export class CastleScene {
  /** Une plume par toit ; toutes partagent la même suite de nombres. */
  readonly pens: Record<CastleRoof, HousePen>;
  /** La plume des murs, du sol et des détails. */
  readonly pen: HousePen;
  readonly houseLook: HouseLook;
  private readonly groundDrawings: (() => void)[] = [];
  private readonly standingParts: StandingPart[] = [];

  constructor(
    context: CanvasRenderingContext2D,
    readonly look: CastleLook,
    houseLook: HouseLook,
    nextRandom: () => number,
    light: Point,
  ) {
    this.houseLook = { ...houseLook, outlineWidth: houseLook.outlineWidth * OUTLINE_SHARE };
    const penFor = (roof: CastleRoof) => new HousePen(context, this.houseLook, look.roofs[roof], nextRandom, light);
    this.pens = {
      noble: penFor('noble'),
      common: penFor('common'),
      accent: penFor('accent'),
      thatch: penFor('thatch'),
    };
    this.pen = this.pens.noble;
  }

  /** Ajoute un dessin à plat au sol. */
  onGround(draw: () => void) {
    this.groundDrawings.push(draw);
  }

  /** Ajoute un dessin debout, avec l'emprise et la hauteur qui donnent son ombre. */
  standing(outline: Point[] | null, height: number, draw: () => void) {
    this.standingParts.push({ outline: outline && clockwise(outline), height, draw });
  }

  /** Ajoute un petit objet, qui dessine lui-même son ombre. */
  detail(draw: () => void) {
    this.standing(null, 0, draw);
  }

  /** Dessine tout le château. */
  draw() {
    for (const draw of this.groundDrawings) draw();
    this.drawGroundShadow();
    for (const { draw } of this.standingParts) draw();
  }

  /** Contour plus fin que celui d'une forme principale. */
  thinOutline(outline: Point[], share: number) {
    this.pen.outline(outline, this.houseLook.outlineWidth * share);
  }

  /** Remplit un contour de pierres en rangs, chacune avec son ton. */
  layStones(outline: Point[], tone: string, { rowHeight, stoneLength, jointAlpha }: StoneLaying) {
    const { pen } = this,
      { left, top, right, bottom } = boundsOf(outline);
    pen.fill(outline, tone);
    pen.inside(outline, () => {
      for (let y = top; y < bottom; y += rowHeight)
        for (let x = left - pen.random(0, stoneLength); x < right; ) {
          const length = stoneLength * pen.random(0.65, 1.3),
            stone = boxPoints(x + length / 2, y + rowHeight / 2, length - 0.14, rowHeight - 0.14);
          pen.fill(stone, shiftHex(tone, pen.random(-0.1, 0.16)));
          pen.detail([x, y + rowHeight], [x + length, y + rowHeight], 0.9, jointAlpha);
          pen.detail([x + length, y], [x + length, y + rowHeight], 0.9, jointAlpha);
          x += length;
        }
    });
  }

  /** Ombre que le rebord d'une forme creuse jette à l'intérieur. */
  shadeInsideRim(outline: Point[], reach: number, color: string) {
    const { pen } = this,
      { context } = pen;
    pen.inside(outline, () => {
      context.translate(-pen.light[0] * reach, -pen.light[1] * reach);
      context.beginPath();
      for (const [x, y] of outline) context.lineTo(x, y);
      context.closePath();
      context.rect(-BEYOND_CASTLE / 2, -BEYOND_CASTLE / 2, BEYOND_CASTLE, BEYOND_CASTLE);
      context.fillStyle = color;
      context.fill('evenodd');
    });
  }

  /** Couleur de l'ombre portée au sol. */
  get groundShadowColor(): string {
    return cssColor(this.houseLook.groundShadow, this.houseLook.groundShadowAlpha);
  }

  /** L'ombre au sol : les emprises étirées à l'opposé de la lumière et remplies d'un coup, sans superposition. */
  private drawGroundShadow() {
    const { context, light } = this.pen;
    context.beginPath();
    for (const { outline, height } of this.standingParts)
      for (let copy = 1; outline && copy <= SHADOW_COPIES; copy++) {
        const reach = (height * copy) / SHADOW_COPIES;
        outline.forEach(([x, y], i) => context[i ? 'lineTo' : 'moveTo'](x - light[0] * reach, y - light[1] * reach));
        context.closePath();
      }
    context.fillStyle = this.groundShadowColor;
    context.fill('nonzero');
  }
}
