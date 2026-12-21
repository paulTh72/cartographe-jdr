/**
 * worn-paper-recipes
 * Les deux réglages du papier qui a vécu, enregistrés dans la mise en page de la carte :
 * l'état de la feuille (`lay.paperCondition` : grain, plis, bords, coins), ses taches (`lay.paperStains`)
 * et son jaunissement (`lay.paperAging`).
 * Une carte enregistrée avant ces deux réglages n'a que `lay.paperWear` (`legere` ou `forte`) :
 * on en déduit les deux niveaux qui la dessinent comme avant.
 */
import type { PaperAgingRecipe } from './paper-aging.js';
import type { WornEdgeSettings } from './worn-edges.js';

/** Niveaux de l'état de la feuille (`lay.paperCondition`). Ces valeurs ne se renomment jamais. */
export const SHEET_INTACT = 'aucune';
export const SHEET_FOLDED = 'pliee';
export const SHEET_WORN = 'usee';
export const SHEET_DAMAGED = 'abimee';
export const SHEET_IN_TATTERS = 'lambeaux';

/** Niveaux des taches (`lay.paperStains`). Ces valeurs ne se renomment jamais. */
export const NO_STAINS = 'aucune';
export const FEW_STAINS = 'quelques';
export const STAINED = 'tachee';
export const HEAVILY_STAINED = 'souillee';

/** Niveaux du papier jauni (`lay.paperAging`). Ces valeurs ne se renomment jamais. */
export const NOT_AGED = 'aucun';
export const SLIGHTLY_AGED = 'leger';
export const HEAVILY_AGED = 'fort';

/** Coins de la feuille, pour le coin corné (`lay.dogEarCorner`) et le coin arraché (`lay.tornCorner`). */
export const NO_CORNER = 'aucun';
export const TOP_LEFT = 'haut-gauche';
export const TOP_RIGHT = 'haut-droite';
export const BOTTOM_RIGHT = 'bas-droite';
export const BOTTOM_LEFT = 'bas-gauche';
/** Les quatre coins dans le sens des aiguilles d'une montre, comme on fait le tour de la feuille. */
export const SHEET_CORNERS = [TOP_LEFT, TOP_RIGHT, BOTTOM_RIGHT, BOTTOM_LEFT];

/** Ancienne usure unique (`lay.paperWear`), d'avant les deux réglages. Ces valeurs ne se renomment jamais. */
const LEGACY_LIGHT_WEAR = 'legere';
const LEGACY_HEAVY_WEAR = 'forte';

/** Ce que contient un état de la feuille. */
export interface SheetRecipe {
  mottleStrength: number;
  fiberStrength: number;
  /** Plis verticaux et horizontaux (la feuille pliée en colonnes et en rangées). */
  foldColumns: number;
  foldRows: number;
  /** Plis qui se sont fendus sur un bout de leur longueur. */
  foldSplitCount: number;
  /** Taille du coin corné, en unités de carte (0 : aucun). */
  dogEarSize: number;
  edge: WornEdgeSettings;
}

/** Ce que contient un niveau de taches. */
export interface StainRecipe {
  stainCount: number;
  /** Rayon des taches, le plus petit et l'écart jusqu'au plus grand, en unités de carte. */
  stainRadius: [number, number];
  foxingClusterCount: number;
}

/** « Usée » et « Abîmée » reprennent l'ancienne usure légère et l'ancienne forte, pour les cartes déjà faites. */
export const SHEET_RECIPES: Record<string, SheetRecipe> = {
  [SHEET_FOLDED]: {
    mottleStrength: 0.4,
    fiberStrength: 0.45,
    foldColumns: 2,
    foldRows: 2,
    foldSplitCount: 0,
    dogEarSize: 0,
    edge: { depth: 4, tearCount: 0, tornCornerSize: 0 },
  },
  [SHEET_WORN]: {
    mottleStrength: 0.55,
    fiberStrength: 0.55,
    foldColumns: 2,
    foldRows: 2,
    foldSplitCount: 0,
    dogEarSize: 60,
    edge: { depth: 7, tearCount: 2, tornCornerSize: 0 },
  },
  [SHEET_DAMAGED]: {
    mottleStrength: 0.9,
    fiberStrength: 0.8,
    foldColumns: 3,
    foldRows: 2,
    foldSplitCount: 0,
    dogEarSize: 85,
    edge: { depth: 13, tearCount: 5, tornCornerSize: 70 },
  },
  [SHEET_IN_TATTERS]: {
    mottleStrength: 0.95,
    fiberStrength: 0.9,
    foldColumns: 4,
    foldRows: 3,
    foldSplitCount: 3,
    dogEarSize: 110,
    edge: { depth: 18, tearCount: 8, tornCornerSize: 110 },
  },
};

/** « Quelques taches » et « Tachée » reprennent les taches de l'ancienne usure légère et de l'ancienne forte. */
export const STAIN_RECIPES: Record<string, StainRecipe> = {
  [FEW_STAINS]: { stainCount: 2, stainRadius: [45, 50], foxingClusterCount: 3 },
  [STAINED]: { stainCount: 5, stainRadius: [55, 90], foxingClusterCount: 8 },
  [HEAVILY_STAINED]: { stainCount: 8, stainRadius: [55, 100], foxingClusterCount: 13 },
};

/** Les niveaux du papier jauni validés sur la planche. */
const AGING_RECIPES: Record<string, PaperAgingRecipe> = {
  [SLIGHTLY_AGED]: { colorLoss: 0.3, washAlpha: 0.12, tintAlpha: 0.18, edgeTintAlpha: 0.32 },
  [HEAVILY_AGED]: { colorLoss: 0.5, washAlpha: 0.22, tintAlpha: 0.34, edgeTintAlpha: 0.55 },
};

/** Les réglages du papier d'une carte, une fois lus dans sa mise en page. */
export interface WornPaperSettings {
  sheet: SheetRecipe | undefined;
  stains: StainRecipe | undefined;
  aging: PaperAgingRecipe | undefined;
  dogEarCorner: string;
  tornCorner: string;
}

/** Ce que la mise en page enregistre pour le papier (les champs manquent sur une carte ancienne). */
export interface WornPaperLayout {
  paperWear?: string;
  paperCondition?: string;
  paperStains?: string;
  paperAging?: string;
  dogEarCorner?: string;
  tornCorner?: string;
  /** Vraie quand les taches sont des éléments posés sur la carte, qu'on déplace (voir paper-marks.service). */
  paperStainMarks?: boolean;
}

/** État de la feuille et taches que donnait l'ancienne usure unique. */
function legacyLevels(paperWear: string | undefined): [string, string] {
  if (paperWear === LEGACY_LIGHT_WEAR) return [SHEET_WORN, FEW_STAINS];
  if (paperWear === LEGACY_HEAVY_WEAR) return [SHEET_DAMAGED, STAINED];
  return [SHEET_INTACT, NO_STAINS];
}

/** Lit les réglages du papier de la mise en page `layout`, en traduisant l'ancienne usure unique. */
export function wornPaperSettingsFor(layout: WornPaperLayout): WornPaperSettings {
  const [legacySheet, legacyStains] = legacyLevels(layout.paperWear);
  // une carte d'avant les deux réglages n'avait pas de coin corné : on ne lui en ajoute pas
  const defaultDogEar = layout.paperCondition === undefined ? NO_CORNER : BOTTOM_LEFT;
  return {
    sheet: SHEET_RECIPES[layout.paperCondition ?? legacySheet],
    // les taches posées en éléments remplacent celles qu'on dessinait d'office
    stains: layout.paperStainMarks ? undefined : STAIN_RECIPES[layout.paperStains ?? legacyStains],
    aging: AGING_RECIPES[layout.paperAging ?? NOT_AGED],
    dogEarCorner: layout.dogEarCorner ?? defaultDogEar,
    tornCorner: layout.tornCorner ?? TOP_RIGHT,
  };
}

/** Niveau de l'état de la feuille affiché dans la fenêtre, ancienne usure comprise. */
export function sheetLevelOf(layout: WornPaperLayout): string {
  return layout.paperCondition ?? legacyLevels(layout.paperWear)[0];
}

/** Niveau des taches affiché dans la fenêtre, ancienne usure comprise. */
export function stainLevelOf(layout: WornPaperLayout): string {
  return layout.paperStains ?? legacyLevels(layout.paperWear)[1];
}
