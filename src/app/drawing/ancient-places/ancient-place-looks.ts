/**
 * ancient-place-looks
 * Ce que chaque style de carte met dans ses temples et ses ruines : pierre, colonnes, toits, coiffes, visage des
 * statues et arbres. La plume se charge du reste (encre, ombre, façon de peindre).
 */
import { drawGoldenDome } from '../border-posts/pieces/gates.js';
import type { PostOrnament } from '../border-posts/pieces/post-ornaments.js';
import { drawCypress, drawLeafyTree, drawPalm } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import type { Roofing } from '../settlements/tools/textures.js';
import {
  drawGoldenMaskHead,
  drawHornedHead,
  drawKnightHead,
  drawOctopusHead,
  drawSunGoddessHead,
  type IdolHeadDrawing,
} from './idol-heads.js';
import type { ColumnKind } from './masonry.js';
import { drawRibbedDome, drawShingledCone } from './temple-roofs.js';

/** Les choix d'un style. */
export interface AncientPlaceLook {
  /** Pierre des temples et pierre usée des ruines. */
  stone: string;
  wornStone: string;
  column: ColumnKind;
  columnWidth: number;
  roof: string;
  roofing: Roofing;
  /** Or ou métal des ornements. */
  accent: string;
  ornament: PostOrnament;
  /** Terre qui recouvre les ruines, de la couleur du sol. */
  ground: string;
  banner: string;
  hasSkullBanner?: boolean;
  /** Toit de la rotonde ; (x, y) est le milieu de sa base. */
  drawRotundaRoof: (pen: SettlementPen, x: number, y: number, radius: number) => void;
  drawIdolHead: IdolHeadDrawing;
  /** Tête tombée du colosse : agrandissement, et hauteur de son milieu, selon ce qui pend sous le visage. */
  fallenHead: { scale: number; y: number };
  drawTree: (pen: SettlementPen, x: number, y: number, height: number) => void;
}

const { white, stone, darkStone, sand, slate, darkSlate, red, darkRed, blue, teal, copper, gold, brown, thatch, wood } =
  SETTLEMENT_COLORS;
const { blackFlag, parchment, rock } = SETTLEMENT_COLORS;
/** Herbe sèche des plaines du DnD peint. */
const PAINTED_GROUND = '#c0a955';
/** Rayon d'un feuillu, en part de sa hauteur. */
const TREE_RADIUS = 0.38;

const drawRoundTree: AncientPlaceLook['drawTree'] = (pen, x, y, height) =>
  drawLeafyTree(pen, x, y, height * TREE_RADIUS);

const WATERCOLOR: AncientPlaceLook = {
  stone: white,
  wornStone: stone,
  column: 'fluted',
  columnWidth: 4,
  roof: red,
  roofing: 'tile',
  accent: gold,
  ornament: 'ball',
  ground: SETTLEMENT_COLORS.grass,
  banner: blue,
  drawRotundaRoof: (pen, x, y, radius) => drawRibbedDome(pen, [x, y], radius, copper, gold),
  drawIdolHead: drawSunGoddessHead,
  fallenHead: { scale: 2.35, y: -20 },
  drawTree: drawCypress,
};

const LOOKS: Record<string, AncientPlaceLook> = {
  aquarelle: WATERCOLOR,
  brigandine: {
    ...WATERCOLOR,
    stone,
    wornStone: darkStone,
    column: 'square',
    columnWidth: 4.4,
    roof: darkSlate,
    accent: slate,
    ornament: 'spike',
    banner: darkRed,
    drawRotundaRoof: (pen, x, y, radius) => drawRibbedDome(pen, [x, y], radius, darkSlate, slate),
    drawIdolHead: drawKnightHead,
    drawTree: drawRoundTree,
  },
  dnd_encre: {
    ...WATERCOLOR,
    stone: parchment,
    column: 'carved',
    columnWidth: 4.4,
    roof: brown,
    accent: rock,
    ornament: 'dragon',
    banner: darkRed,
    drawRotundaRoof: (pen, x, y, radius) => drawShingledCone(pen, [x, y], radius, brown),
    drawIdolHead: drawHornedHead,
    fallenHead: { scale: 2.05, y: -25 },
    drawTree: drawRoundTree,
  },
  dnd_atlas: {
    ...WATERCOLOR,
    column: 'slender',
    columnWidth: 3.2,
    roof: teal,
    ornament: 'lantern',
    ground: PAINTED_GROUND,
    drawRotundaRoof: (pen, x, y, radius) => drawGoldenDome(pen, x, y, radius * 0.92),
    drawIdolHead: drawGoldenMaskHead,
    drawTree: drawRoundTree,
  },
  pirate: {
    ...WATERCOLOR,
    stone: sand,
    wornStone: sand,
    column: 'totem',
    columnWidth: 4.6,
    roof: thatch,
    roofing: 'thatch',
    accent: wood,
    ornament: 'skull',
    banner: blackFlag,
    hasSkullBanner: true,
    drawRotundaRoof: (pen, x, y, radius) => drawShingledCone(pen, [x, y], radius, thatch),
    drawIdolHead: drawOctopusHead,
    fallenHead: { scale: 1.85, y: -25 },
    drawTree: drawPalm,
  },
};

/** Les choix du style `styleId` ; un style inconnu prend ceux de l'aquarelle. */
export function ancientPlaceLookOf(styleId: string): AncientPlaceLook {
  return LOOKS[styleId] ?? WATERCOLOR;
}
