/**
 * marsh-tree-hands
 * La « main » de chaque style pour les arbres des marais : couleurs du bois et du feuillage, encre, ombre au sol et
 * façon de peindre une couronne, les mêmes que pour les arbres des forêts. Contient aussi le bois et l'eau à leur pied.
 */
import { BRIGANDINE_INK, drawGreyTuft, paintBrigandineShadow } from '../../forest/trees/brigandine-trees.js';
import { DND_INK, drawInkGround, drawInkTuft } from '../../forest/trees/ink-trees.js';
import { paintCrown, PAINTED_INK, paintPaintedShadow } from '../../forest/trees/painted-trees.js';
import { drawCushion, drawPirateGround, PIRATE_INK } from '../../forest/trees/pirate-trees.js';
import type { LeafTones, TreePen } from '../../forest/trees/tree-pen.js';
import type { TuftSpot } from '../../forest/trees/tree-tufts.js';
import { paintWatercolorShadow, washCrown } from '../../forest/trees/watercolor-trees.js';
import type { Point } from '../../sea-waves/wave-brush.js';

/** Ce qui change d'un style à l'autre. */
export interface MarshTreeHand {
  bark: string;
  barkLight: string;
  barkDark: string;
  /** Bois des racines en échasses. */
  stilt: string;
  /** Encre du contour : aucun contour en aquarelle. */
  outline: string | null;
  /** Trait des fentes et des rides. */
  line: string;
  moss: string;
  mossDark: string;
  ripple: string;
  cypressLeaves: LeafTones;
  mangroveLeaves: LeafTones;
  paintShadow: (pen: TreePen, width: number) => void;
  paintLeaves: (pen: TreePen, spots: TuftSpot[], tones: LeafTones) => void;
}

const WATERCOLOR_HAND: MarshTreeHand = {
  bark: '#84715a',
  barkLight: '#a8957a',
  barkDark: '#5b4a38',
  stilt: '#7c5a42',
  outline: null,
  line: '#4a3b2c',
  moss: '#9aab86',
  mossDark: '#6f8464',
  ripple: '#cfe0da',
  cypressLeaves: { light: '#b0c078', mid: '#74934f', dark: '#39573f' },
  mangroveLeaves: { light: '#8dbb5e', mid: '#4a8a4a', dark: '#265a3c' },
  paintShadow: paintWatercolorShadow,
  paintLeaves: (pen, spots, tones) => washCrown(pen, spots, tones, { scallops: 12, dabs: 26, gaps: 6 }),
};

const HANDS_BY_STYLE: Record<string, MarshTreeHand> = {
  aquarelle: WATERCOLOR_HAND,
  brigandine: {
    bark: '#8a8a86',
    barkLight: '#b4b4b0',
    barkDark: '#4a4a48',
    stilt: '#7c7c79',
    outline: BRIGANDINE_INK,
    line: BRIGANDINE_INK,
    moss: '#b9b9b4',
    mossDark: '#4c4c4a',
    ripple: '#d8d8d4',
    cypressLeaves: { light: '#b2b2ae', mid: '#7c7c78', dark: '#4e4e4b' },
    mangroveLeaves: { light: '#a0a09c', mid: '#666663', dark: '#3e3e3c' },
    paintShadow: paintBrigandineShadow,
    paintLeaves: (pen, spots, tones) => spots.forEach((spot) => drawGreyTuft(pen, spot, tones)),
  },
  dnd_encre: {
    bark: '#d2c39c',
    barkLight: '#efe5ca',
    barkDark: '#8a7856',
    stilt: '#c4b288',
    outline: DND_INK,
    line: DND_INK,
    moss: '#d9cba6',
    mossDark: DND_INK,
    ripple: '#f4ead0',
    cypressLeaves: { light: '#f1e7cc', mid: '#ddd0ac', dark: '#b5a47c' },
    mangroveLeaves: { light: '#e6d9b7', mid: '#c9b88f', dark: '#97845c' },
    paintShadow: drawInkGround,
    paintLeaves: (pen, spots, tones) =>
      spots.forEach((spot) => drawInkTuft(pen, spot, tones, { scallops: 13, curls: 8 })),
  },
  dnd_atlas: {
    bark: '#8a6a4a',
    barkLight: '#b8946a',
    barkDark: '#4e3826',
    stilt: '#8f5f3c',
    outline: PAINTED_INK,
    line: PAINTED_INK,
    moss: '#a3ad6a',
    mossDark: '#5b6a3c',
    ripple: '#bcd6c8',
    cypressLeaves: { light: '#94a848', mid: '#587a3c', dark: '#2c4a32' },
    mangroveLeaves: { light: '#86bc3e', mid: '#3f8438', dark: '#1d4e34' },
    paintShadow: paintPaintedShadow,
    paintLeaves: (pen, spots, tones) => paintCrown(pen, spots, tones, { size: 5.2, dabs: 60 }),
  },
  pirate: {
    bark: '#b0905c',
    barkLight: '#d9bd86',
    barkDark: '#6e4e2c',
    stilt: '#a37e4c',
    outline: PIRATE_INK,
    line: PIRATE_INK,
    moss: '#cdb57c',
    mossDark: PIRATE_INK,
    ripple: '#f0ddae',
    cypressLeaves: { light: '#dcc890', mid: '#bb9e64', dark: '#86663a' },
    mangroveLeaves: { light: '#cdb478', mid: '#a08050', dark: '#6c4e2c' },
    paintShadow: drawPirateGround,
    paintLeaves: (pen, spots, tones) => spots.forEach((spot) => drawCushion(pen, spot, tones)),
  },
};

/** La main d'un style ; un style sans la sienne prend celle de l'aquarelle. */
export const marshTreeHandOf = (styleId: string): MarshTreeHand => HANDS_BY_STYLE[styleId] || WATERCOLOR_HAND;

/** Une pièce de bois : sa ligne, et sa largeur de 0 (départ) à 1 (bout). */
export interface WoodLimb {
  line: Point[];
  widthAt: (along: number) => number;
}

/** Largeur que l'encre ajoute autour du bois. */
const OUTLINE_WIDTH = 2.8;
/** Force du côté éclairé et du côté à l'ombre du bois. */
const BARK_SHADING = 0.55;

/** Bois cerné : tous les contours d'abord, pour que les pièces se fondent, puis un côté clair et un côté sombre. */
export function drawWood(pen: TreePen, hand: MarshTreeHand, limbs: WoodLimb[], color: string) {
  if (hand.outline)
    for (const { line, widthAt } of limbs) pen.ribbon(line, (along) => widthAt(along) + OUTLINE_WIDTH, hand.outline);
  for (const { line, widthAt } of limbs) pen.ribbon(line, widthAt, color);
  pen.context.globalAlpha = BARK_SHADING;
  for (const { line, widthAt } of limbs) {
    const shiftedLine = (share: number) => line.map(([x, y]): Point => [x + widthAt(0.5) * share, y]),
      sideWidth = (along: number) => widthAt(along) * 0.29 * Math.sin(Math.PI * Math.min(1, along + 0.08));
    pen.ribbon(shiftedLine(-0.2), sideWidth, hand.barkLight);
    pen.ribbon(shiftedLine(0.27), sideWidth, hand.barkDark);
  }
  pen.context.globalAlpha = 1;
}

/** Pied de l'arbre : rides dans l'eau, ou trois petits traits de vase sur la terre. */
export function drawTreeFoot(pen: TreePen, hand: MarshTreeHand, reach: number, isInWater: boolean) {
  const arc = (x: number, y: number, halfWidth: number, dip: number): Point[] => [
    [x - halfWidth, y],
    [x, y + dip],
    [x + halfWidth, y],
  ];
  if (!isInWater) {
    pen.stroke(arc(reach * 0.6, 3.6, reach * 0.35, 0.9), 1.2, hand.line);
    pen.stroke(arc(-reach * 0.5, 4.6, reach * 0.28, 0.9), 1.2, hand.line);
    pen.stroke(arc(reach * 0.05, 5.8, reach * 0.3, 0.9), 1.2, hand.line);
    return;
  }
  for (const [across, y, share] of [
    [-0.75, 3.4, 0.5],
    [0.55, 4.4, 0.62],
    [-0.1, 6.6, 0.5],
    [1.02, 1.4, 0.3],
  ]) {
    pen.stroke(arc(across * reach, y, reach * share, 1.7), 1.5, hand.line);
    pen.context.globalAlpha = 0.8;
    pen.stroke(arc(across * reach, y + 2, reach * share * 0.65, 1.3), 1.3, hand.ripple);
    pen.context.globalAlpha = 1;
  }
}

/** Mousse espagnole : sept mèches qui pendent sous une branche, au plus longues de `length`. */
export function drawHangingMoss(pen: TreePen, hand: MarshTreeHand, [x, y]: Point, length: number) {
  for (let strand = -3; strand <= 3; strand++) {
    const offset = strand * 1.35,
      strandLength = length * (1 - Math.abs(strand) * 0.2) * (0.8 + pen.random() * 0.4),
      sway = (pen.random() - 0.4) * 3;
    const lineTo = (share: number, shift: number): Point[] => [
      [x + offset + shift, y],
      [x + offset + sway * 0.4 + shift, y + strandLength * 0.5],
      [x + offset * 0.7 + sway + shift, y + strandLength * share],
    ];
    pen.stroke(lineTo(1, 0), hand.outline ? 2.6 : 2, hand.mossDark, 0.35);
    pen.stroke(lineTo(0.92, -0.4), 1.4, hand.moss, 0.35);
  }
}
