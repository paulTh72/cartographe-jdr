/**
 * paving-pen
 * La plume des pavages de place : une pierre (aplat, joint appuyé en bas à droite, liseré clair en haut à gauche), les
 * teintes d'un sol selon le style de la carte, et l'usure (fissures, herbe dans les joints).
 *
 * Chaque pierre tire ses détails de sa position dans le plan (`randomForStone`). On peut donc redessiner un morceau de
 * place sans raccord, et le pavage ne change pas quand on agrandit la place.
 */
import { TAU } from '../../core/constants.js';
import { cityTerrainColor } from '../../core/render-style.js';
import { randomAt } from '../../core/utils/math.util.js';
import { CITY_TERRAINS } from '../../models/terrain.model.js';
import { penStroke } from '../countryside/countryside-brush.js';
import { type CountrysideTones, countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { blendColors, fadeColor, isUncolored, shadeColor } from '../plazas/plaza-colors.js';
import { pointBetween, polarPoint } from '../plazas/plaza-geometry.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';

/** Opacité des joints à l'encre, et du liseré éclairé d'une pierre. */
const JOINT_OPACITY = 0.42;
const LIT_EDGE_OPACITY = 0.55;
/** Le liseré clair est rentré de cette part vers le milieu de la pierre ; il manque sur quelques côtés. */
const LIT_EDGE_INSET = 0.14;
const LIT_EDGE_SHARE = 0.75;
/** Teintes chaudes de quelques pierres (rose, grise, blonde), et leur force. */
const WARM_STONES = ['#c9a98a', '#b7b3a6', '#d8c08f'];
const WARM_STONE_STRENGTH = 0.35;
/** L'usure se tire par carrés de ce côté, en unités de plan. */
const WEAR_BLOCK_SIZE = 30;
/** Part des traces d'usure qui sont des fissures ; les autres sont des brins d'herbe. */
const CRACK_SHARE = 0.45;
const BLADES_PER_TUFT = 4;
/** Nombre de graines différentes qu'une position peut donner. */
const SEED_RANGE = 2 ** 31;

/** Partie du plan à dessiner, en unités de plan. */
export interface PavingArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Suite de nombres propre à une pierre : toujours la même pour une même place dans le plan. */
export const randomForStone = (column: number, row: number, seed: number) =>
  fixedSequence(Math.floor(randomAt(column, row, seed) * SEED_RANGE));

export class PavingPen {
  /** Couleur des dalles dans le style courant : tous les pavages en partent. */
  readonly ground = cityTerrainColor('q', CITY_TERRAINS.q.c);
  readonly tones: CountrysideTones = countrysideTonesForCurrentStyle();
  /** Faux dans les styles à l'encre et en noir et blanc : pas de brique rouge ni d'ardoise bleue. */
  readonly isColored = !isUncolored(this.tones);
  readonly jointColor = fadeColor(this.tones.ink, JOINT_OPACITY);
  private readonly litEdgeColor = fadeColor(shadeColor(this.ground, 0.3), LIT_EDGE_OPACITY);

  constructor(readonly context: CanvasRenderingContext2D) {}

  /** Couleur de base éclaircie ou assombrie. */
  shadeGround(amount: number) {
    return shadeColor(this.ground, amount);
  }

  /** Une seconde pierre : `color` mêlée au sol dans les styles en couleurs, un ton plus foncé dans les autres. */
  accentStone(color: string, strength: number, plainShade = -0.2) {
    return this.isColored ? blendColors(this.ground, color, strength) : this.shadeGround(plainShade);
  }

  /** Teinte d'une pierre : le sol, un peu plus clair ou foncé, et parfois une pierre chaude. */
  stoneColor(random: () => number, spread: number, warmShare: number) {
    const color = this.shadeGround((random() - 0.55) * 2 * spread);
    if (!this.isColored || random() >= warmShare) return color;
    return blendColors(color, WARM_STONES[Math.floor(random() * WARM_STONES.length)], WARM_STONE_STRENGTH);
  }

  /** Remplit la partie à dessiner : ce qu'on voit entre les pierres. */
  fillBed({ left, top, right, bottom }: PavingArea, color: string) {
    this.context.fillStyle = color;
    this.context.fillRect(left, top, right - left, bottom - top);
  }

  fillPolygon(points: Point[], color: string) {
    this.context.beginPath();
    for (const [x, y] of points) this.context.lineTo(x, y);
    this.context.closePath();
    this.context.fillStyle = color;
    this.context.fill();
  }

  fillEllipse(x: number, y: number, radiusX: number, radiusY: number, angle: number, color: string) {
    this.context.beginPath();
    this.context.ellipse(x, y, radiusX, radiusY, angle, 0, TAU);
    this.context.fillStyle = color;
    this.context.fill();
  }

  /** Trait courbe effilé aux deux bouts. */
  curve(points: Point[], width: number, color: string, end = 0.25) {
    taperedStroke(this.context, points, (t) => width * (end + (1 - end) * Math.sin(Math.PI * t)), color, 4);
  }

  line(from: Point, to: Point, width: number, color = this.jointColor, bow?: number) {
    penStroke(this.context, from, to, width, color, bow);
  }

  /** Une pierre taillée : aplat, joint à l'ombre, liseré clair à la lumière. */
  stone(corners: Point[], color: string, random: () => number, jointWidth: number) {
    this.fillPolygon(corners, color);
    const center: Point = [
      corners.reduce((sum, corner) => sum + corner[0], 0) / corners.length,
      corners.reduce((sum, corner) => sum + corner[1], 0) / corners.length,
    ];
    corners.forEach((from, i) => {
      const to = corners[(i + 1) % corners.length],
        isShaded = (from[0] + to[0]) / 2 - center[0] + (from[1] + to[1]) / 2 - center[1] > 0;
      if (isShaded) this.line(from, to, jointWidth * (1 + random() * 0.5), this.jointColor, (random() - 0.5) * 0.08);
      else if (random() < LIT_EDGE_SHARE)
        this.line(
          pointBetween(from, center, LIT_EDGE_INSET),
          pointBetween(to, center, LIT_EDGE_INSET),
          jointWidth * 0.8,
          this.litEdgeColor,
        );
    });
  }

  /** Fissures et brins d'herbe : `amount` traces en moyenne par carré de WEAR_BLOCK_SIZE. */
  wear({ left, top, right, bottom }: PavingArea, amount: number, seed: number) {
    const size = WEAR_BLOCK_SIZE;
    for (let row = Math.floor(top / size) - 1; row * size < bottom + size; row++)
      for (let column = Math.floor(left / size) - 1; column * size < right + size; column++) {
        const random = randomForStone(column, row, seed),
          count = Math.floor(amount + random());
        for (let i = 0; i < count; i++) {
          const x = (column + random()) * size,
            y = (row + random()) * size;
          if (random() < CRACK_SHARE) this.crack(x, y, random() * TAU);
          else this.weed(x, y, random);
        }
      }
  }

  private crack(x: number, y: number, angle: number) {
    const [bendX, bendY] = polarPoint(angle, 1.6, x, y);
    this.curve([[x, y], [bendX, bendY + 0.4], polarPoint(angle + 0.4, 3.4, x, y)], 0.24, this.jointColor);
  }

  private weed(x: number, y: number, random: () => number) {
    const { meadow, ink } = this.tones,
      shadedBlade = blendColors(meadow[2], ink, 0.25);
    for (let blade = 0; blade < BLADES_PER_TUFT; blade++) {
      const tip: Point = [x + blade * 0.9 - 1.5 + random() * 0.4, y - 1.1 - random() * 0.9];
      this.line([x + blade * 0.5 - 0.8, y], tip, 0.34, blade % 2 ? meadow[2] : shadedBlade);
    }
  }
}
