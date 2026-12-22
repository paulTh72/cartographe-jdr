/**
 * wild-place-looks
 * Ce que chaque style de carte change dans les grottes, les mines et les campements : la toile, les étoffes, l'arbre du
 * décor, le pavillon et les pièces cousues. La plume se charge du reste (encre, ombre, façon de peindre).
 */
import { drawLeafyTree, drawPalm } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';

/** Emblème cousu sur les bannières. */
export type BannerSign = 'chevron' | 'cross' | 'sun' | 'skull';

/** Les matières d'un style. */
export interface WildPlaceLook {
  canvas: string;
  darkCanvas: string;
  /** Étoffe principale et seconde étoffe : rayures, bannières, tapis. */
  cloth: string;
  secondCloth: string;
  bannerSign: BannerSign;
  /** Toiles rapiécées. */
  hasPatches: boolean;
  drawTree: (pen: SettlementPen, x: number, y: number, height: number) => void;
}

const drawRoundTree: WildPlaceLook['drawTree'] = (pen, x, y, height) => drawLeafyTree(pen, x, y, height * 0.38);

const WATERCOLOR_LOOK: WildPlaceLook = {
  canvas: '#efe3c6',
  darkCanvas: '#d8c49a',
  cloth: SETTLEMENT_COLORS.red,
  secondCloth: SETTLEMENT_COLORS.blue,
  bannerSign: 'chevron',
  hasPatches: false,
  drawTree: drawRoundTree,
};

const LOOKS: Record<string, WildPlaceLook> = {
  aquarelle: WATERCOLOR_LOOK,
  brigandine: {
    ...WATERCOLOR_LOOK,
    canvas: '#e9e6de',
    darkCanvas: '#bdb6a8',
    bannerSign: 'cross',
  },
  dnd_encre: { ...WATERCOLOR_LOOK, bannerSign: 'cross' },
  dnd_atlas: {
    ...WATERCOLOR_LOOK,
    canvas: '#f0dcae',
    darkCanvas: '#d9b77c',
    secondCloth: SETTLEMENT_COLORS.gold,
    bannerSign: 'sun',
  },
  pirate: {
    ...WATERCOLOR_LOOK,
    cloth: SETTLEMENT_COLORS.darkRed,
    secondCloth: SETTLEMENT_COLORS.blackFlag,
    bannerSign: 'skull',
    hasPatches: true,
    drawTree: drawPalm,
  },
};

/** Les matières du style `styleId` ; un style sans les siennes prend celles de l'aquarelle. */
export function wildPlaceLookOf(styleId: string): WildPlaceLook {
  return LOOKS[styleId] ?? WATERCOLOR_LOOK;
}
