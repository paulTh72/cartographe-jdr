/**
 * decoration-looks
 * La main de chaque style de carte pour les décors posés au pinceau : ses matières (pierre, bois, os, feuillage),
 * son encre, son ombre au sol, sa façon de peindre un buisson. Les dessins, eux, sont communs aux cinq styles.
 */
import { BRIGANDINE_INK, drawGreyTuft, paintBrigandineShadow } from '../forest/trees/brigandine-trees.js';
import { DND_INK, drawInkGround, drawInkTuft } from '../forest/trees/ink-trees.js';
import { PAINTED_INK, paintCrown, paintPaintedShadow } from '../forest/trees/painted-trees.js';
import { PIRATE_INK, drawCushion, drawPirateGround } from '../forest/trees/pirate-trees.js';
import type { LeafTones, TreePen } from '../forest/trees/tree-pen.js';
import type { TuftSpot } from '../forest/trees/tree-tufts.js';
import { paintWatercolorShadow, washCrown } from '../forest/trees/watercolor-trees.js';

/** Façon de poser l'ombre et la matière sur une masse. */
export type DecorationTexture = 'wash' | 'engraving' | 'pen' | 'paint' | 'sepia';

/** Tout ce qui change d'un style à l'autre. */
export interface DecorationLook {
  texture: DecorationTexture;
  /** Encre du contour ; en aquarelle, c'est le bord plus foncé du lavis. */
  ink: string;
  /** Largeur d'un trait de contour. */
  inkWidth: number;
  stone: LeafTones;
  wood: LeafTones;
  /** Bois coupé : le dessus d'une souche, le bout d'un tronc. */
  cutWood: LeafTones;
  bone: LeafTones;
  leaf: LeafTones;
  moss: LeafTones;
  /** Baies, fleurs et chapeaux de champignon : leur couleur, puis la même éclairée. */
  accent: [string, string];
  drawGround: (pen: TreePen, width: number) => void;
  drawBush: (pen: TreePen, spots: TuftSpot[]) => void;
}

const tones = (light: string, mid: string, dark: string): LeafTones => ({ light, mid, dark });

const WATERCOLOR_LEAF = tones('#b4ca78', '#7f9f55', '#50743f');
const BRIGANDINE_LEAF = tones('#bdbdb9', '#8c8c88', '#62625f');
const INK_LEAF = tones('#f6eed8', '#ece0c0', '#cdbf9b');
const PAINTED_LEAF = tones('#b2c04a', '#74903a', '#48662c');
const PIRATE_LEAF = tones('#e6d4a0', '#cdb57a', '#a68954');

const LOOKS: Record<string, DecorationLook> = {
  aquarelle: {
    texture: 'wash',
    ink: '#5d564b',
    inkWidth: 1.3,
    stone: tones('#dcd8cc', '#b3aea1', '#89857c'),
    wood: tones('#b39470', '#8c6b4a', '#654a33'),
    cutWood: tones('#ecd6a8', '#d9bb86', '#b9935f'),
    bone: tones('#f8f2e0', '#e6dbbf', '#bfb091'),
    leaf: WATERCOLOR_LEAF,
    moss: tones('#b5c46e', '#8ea252', '#667c3e'),
    accent: ['#b8473c', '#e08a72'],
    drawGround: paintWatercolorShadow,
    drawBush: (pen, spots) => washCrown(pen, spots, WATERCOLOR_LEAF, { scallops: 11, dabs: 26, gaps: 5 }),
  },
  brigandine: {
    texture: 'engraving',
    ink: BRIGANDINE_INK,
    inkWidth: 2.3,
    stone: tones('#d6d6d2', '#a3a39f', '#747471'),
    wood: tones('#8f8f8b', '#6a6a67', '#4a4a48'),
    cutWood: tones('#dcdcd8', '#bababa', '#8e8e8b'),
    bone: tones('#f1f1ee', '#d6d6d2', '#a6a6a2'),
    leaf: BRIGANDINE_LEAF,
    moss: tones('#85857f', '#696966', '#4d4d4b'),
    accent: ['#e9e9e6', '#ffffff'],
    drawGround: paintBrigandineShadow,
    drawBush: (pen, spots) => spots.forEach((spot) => drawGreyTuft(pen, spot, BRIGANDINE_LEAF)),
  },
  dnd_encre: {
    texture: 'pen',
    ink: DND_INK,
    inkWidth: 2.3,
    stone: tones('#f8f1de', '#ebdfc1', '#cdbf9c'),
    wood: tones('#eadfc0', '#d8c9a4', '#b8a782'),
    cutWood: tones('#fbf5e5', '#f1e7cc', '#d8caa6'),
    bone: tones('#fdf9ee', '#f5ecd6', '#d9cba9'),
    leaf: INK_LEAF,
    moss: tones('#d9cba6', '#c2b28a', '#a08f69'),
    accent: [DND_INK, '#f8f1de'],
    drawGround: drawInkGround,
    drawBush: (pen, spots) => spots.forEach((spot) => drawInkTuft(pen, spot, INK_LEAF, { scallops: 9, curls: 4 })),
  },
  dnd_atlas: {
    texture: 'paint',
    ink: PAINTED_INK,
    inkWidth: 2.6,
    stone: tones('#c9c0a8', '#9d9583', '#736d62'),
    wood: tones('#a87848', '#7d5230', '#583820'),
    cutWood: tones('#ecca88', '#d3a660', '#a87a40'),
    bone: tones('#f7ecd0', '#e2d0a6', '#b89f74'),
    leaf: PAINTED_LEAF,
    moss: tones('#b0bf45', '#809a36', '#567030'),
    accent: ['#b93a28', '#ec8a5c'],
    drawGround: paintPaintedShadow,
    drawBush: (pen, spots) => paintCrown(pen, spots, PAINTED_LEAF, { size: 5, dabs: 40 }),
  },
  pirate: {
    texture: 'sepia',
    ink: PIRATE_INK,
    inkWidth: 2.3,
    stone: tones('#eedfb2', '#d3bd86', '#ab8f5c'),
    wood: tones('#c9ac74', '#a98a58', '#80633a'),
    cutWood: tones('#f3e6bf', '#e0cb95', '#bb9d66'),
    bone: tones('#f9efcf', '#ebdaaa', '#c4a873'),
    leaf: PIRATE_LEAF,
    moss: tones('#c0a263', '#9f8048', '#7a5e34'),
    accent: ['#6d3a1c', '#d9b67c'],
    drawGround: drawPirateGround,
    drawBush: (pen, spots) => spots.forEach((spot) => drawCushion(pen, spot, PIRATE_LEAF)),
  },
};

/** La main du style `styleId` ; un style sans la sienne prend celle de l'aquarelle. */
export function decorationLookOf(styleId: string): DecorationLook {
  return LOOKS[styleId] || LOOKS.aquarelle;
}
