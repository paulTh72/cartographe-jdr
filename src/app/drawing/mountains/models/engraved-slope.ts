/**
 * engraved-slope
 * La forme d'un pic gravé. Un point du versant se repère par son côté (-1 au bord gauche, 1 au bord droit) et par sa
 * descente (0 au sommet, 1 au pied) : un trait qui garde son côté suit la pente tout seul.
 */
import type { Point } from '../../sea-waves/wave-brush.js';
import type { EngravedPeak } from './engraved-models.js';

/** Part droite de la pente ; le reste s'évase vers le pied. */
const STRAIGHT_SHARE = 0.62;
/** Bosses de la roche, en part de la hauteur : plus grand, plus déchiqueté. */
const BUMP_SIZE = 0.024;
/** De combien le pied avance vers le bas en son milieu. */
const FOOT_BULGE = 4;
/** Longueur du tour complet des bosses, pour que deux pics ne se ressemblent pas. */
const PHASE_RANGE = 9;

export class EngravedSlope {
  private readonly phase: number;

  constructor(
    readonly peak: EngravedPeak,
    random: () => number,
  ) {
    this.phase = random() * PHASE_RANGE;
  }

  /** Point du versant, sur le papier. */
  pointAt(side: number, descent: number): Point {
    const { x, height, leftWidth, rightWidth, lean } = this.peak,
      width = (side < 0 ? leftWidth : rightWidth) * (STRAIGHT_SHARE * descent + (1 - STRAIGHT_SHARE) * descent ** 2),
      bump = this.bumpAt(side, descent);
    return [
      x + lean * (1 - descent) ** 1.4 + side * width + bump,
      -height * (1 - descent) + (1 - side * side) * descent * FOOT_BULGE,
    ];
  }

  /** Ligne qui suit la pente de `from` à `to`, en gardant son côté. */
  lineDown(side: number, from: number, to: number, steps: number): Point[] {
    return Array.from({ length: steps + 1 }, (_, i) => this.pointAt(side, from + ((to - from) * i) / steps));
  }

  /** Côté où passe l'arête centrale, qui sépare la lumière de l'ombre : elle serpente et dérive vers la droite. */
  ridgeSideAt(descent: number): number {
    return 0.06 + Math.sin(descent * 9 + this.phase) * 0.13 * Math.min(1, descent * 4) + descent * 0.08;
  }

  /** Décalage de la roche : nul au sommet, plus fort sous lui, plus calme au pied. */
  private bumpAt(side: number, descent: number): number {
    const { height } = this.peak,
      wave =
        Math.sin(descent * 13 + this.phase + side * 4) * 0.6 + Math.sin(descent * 29 + this.phase * 2 + side * 7) * 0.4;
    return wave * height * BUMP_SIZE * Math.min(1, descent * 9) * (1 - descent * 0.5);
  }
}
