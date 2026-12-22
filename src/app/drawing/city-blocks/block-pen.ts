/**
 * block-pen
 * La plume des îlots d'un plan de ville : celle des lieux habités, avec des traits plus fins, et ce que les trois sortes
 * d'îlots partagent (tons des toits, ombre au sol, tuiles).
 * Un îlot se dessine à une échelle où une maison est large de deux ou trois unités (voir BLOCK_DRAWING_SCALE).
 */
import type { Point } from '../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';

/** Unités de carte pour une unité du dessin d'un îlot. */
export const BLOCK_DRAWING_SCALE = 5;
/** Part de l'épaisseur des traits des lieux habités : les îlots sont petits et serrés. */
const LINE_THINNESS = 0.52;
/** Décalage et force de l'ombre d'un îlot sur le sol. */
const GROUND_SHADOW = { x: 0.5, y: 0.65, strength: 1.1 };
/** Tons des toits ; le rouge, le plus courant, y est deux fois. */
const { red, darkRed, brown } = SETTLEMENT_COLORS;
const ROOF_COLORS = [red, red, '#c9705a', darkRed, brown, '#c98f58'];
/** Ton unique des toits à l'encre et en gris : les traits font la différence entre les maisons. */
const DRAWN_ROOF = '#d8b98a';
/** Part d'une maison peinte d'un autre ton que son îlot, et opacité de ce ton. */
const OWN_COLOR_CHANCE = 0.5;
const OWN_COLOR_ALPHA = 0.7;
/** Au-delà, une maison a un toit plus clair ; en deçà de l'autre, plus sombre. */
const LIGHT_ROOF_ABOVE = 0.72;
const DARK_ROOF_BELOW = 0.2;

/** Dessine un îlot dans un contexte, avec les réglages d'un style. */
export class BlockPen extends SettlementPen {
  get inkWidth(): number {
    return super.inkWidth * LINE_THINNESS;
  }

  /** Style où le trait fait le dessin (encre, gris), sans couleur de toit. */
  get isLineDrawing(): boolean {
    return this.style.mode === 'ink' || this.style.mode === 'mono';
  }

  /** Un élément de la liste, tiré avec la suite fixe. */
  pick<Choice>(choices: Choice[]): Choice {
    return choices[Math.floor(this.random() * choices.length)];
  }

  /** Ton des toits d'un îlot. */
  pickRoofColor(): string {
    return this.isLineDrawing ? DRAWN_ROOF : this.pick(ROOF_COLORS);
  }

  /** Ombre portée de l'îlot, puis son fond. */
  fillBlock(outline: Point[], color: string) {
    const { x: shadowX, y: shadowY, strength } = GROUND_SHADOW;
    this.fill(
      outline.map(([x, y]): Point => [x + shadowX, y + shadowY]),
      this.shadeColor(strength),
    );
    this.fill(outline, this.color(color));
  }

  /** Le toit d'une maison : son ton propre, un peu plus clair ou plus sombre que ses voisines. */
  fillRoof(house: Point[], blockColor: string) {
    const tone = this.random();
    if (!this.isLineDrawing) {
      this.context.globalAlpha = OWN_COLOR_ALPHA;
      this.fill(house, this.color(tone < OWN_COLOR_CHANCE ? blockColor : this.pick(ROOF_COLORS)));
      this.context.globalAlpha = 1;
    }
    if (tone > LIGHT_ROOF_ABOVE) this.fill(house, this.light(0.22));
    else if (tone < DARK_ROOF_BELOW) this.fill(house, this.shadeColor(0.35));
  }
}
