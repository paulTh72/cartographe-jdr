/**
 * worn-paper
 * « Papier qui a vécu » : une option de la mise en page qui vieillit la feuille par-dessus la carte finie.
 * Ordre des étapes : nappes du papier, fibres, taches, piqûres de rouille, plis et leurs croisées,
 * bord roussi, puis bord rongé (ce qui dépasse devient transparent).
 * Rien n'est tiré avec Math.random : tout vient de l'identifiant de la carte, qui se dessine donc toujours pareil.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { drawPaperFibers, drawPaperMottle } from './paper-grain.js';
import { drawCrease, drawCrossingWear } from './paper-folds.js';
import { drawFoxingCluster, drawStain, STAIN_VARIANT_COUNT } from './paper-stains.js';
import { cutAlongWornEdge, scorchWornEdge, wornEdgeOutline, type WornEdgeSettings } from './worn-edges.js';
import { wornPaperTonesFor, type WornPaperTones } from './worn-paper-tones.js';

/** Usure du papier enregistrée dans la carte (`lay.paperWear`). Ces valeurs ne se renomment jamais. */
export const NO_WEAR = 'aucune';
export const LIGHT_WEAR = 'legere';
export const HEAVY_WEAR = 'forte';

/** Ce que contient une usure : combien de taches, de plis, et la forme du bord. */
interface WearRecipe {
  mottleStrength: number;
  fiberStrength: number;
  stainCount: number;
  /** Rayon des taches, le plus petit et l'écart jusqu'au plus grand, en unités de carte. */
  stainRadius: [number, number];
  foxingClusterCount: number;
  /** Plis verticaux et horizontaux (la feuille pliée en colonnes et en rangées). */
  foldColumns: number;
  foldRows: number;
  edge: WornEdgeSettings;
}

const WEAR_RECIPES: Record<string, WearRecipe> = {
  [LIGHT_WEAR]: {
    mottleStrength: 0.55,
    fiberStrength: 0.55,
    stainCount: 2,
    stainRadius: [45, 50],
    foxingClusterCount: 3,
    foldColumns: 2,
    foldRows: 2,
    edge: { depth: 7, tearCount: 2, tornCornerSize: 0 },
  },
  [HEAVY_WEAR]: {
    mottleStrength: 0.9,
    fiberStrength: 0.8,
    stainCount: 5,
    stainRadius: [55, 90],
    foxingClusterCount: 8,
    foldColumns: 3,
    foldRows: 2,
    edge: { depth: 13, tearCount: 5, tornCornerSize: 70 },
  },
};

/** Un pli posé à la main n'est jamais pile au milieu : écart le plus grand, en part de la feuille. */
const FOLD_POSITION_JITTER = 0.015;
/** Les taches restent à cette distance des bords, en part de la feuille. */
const STAIN_MARGIN = 0.08;

/** Nombre tiré de l'identifiant de la carte, pour que chaque carte ait ses propres taches. */
function seedFromMapId(mapId: string): number {
  let hash = 7;
  for (let i = 0; i < mapId.length; i++) hash = (Math.imul(hash, 31) + mapId.charCodeAt(i)) | 0;
  return hash & 0xffff;
}

/**
 * Place la tache `index` sur `count` dans sa propre bande de la largeur : tirées librement, les taches
 * pourraient toutes tomber du même côté ; les bandes sont mélangées pour que l'ordre ne se voie pas.
 */
function spreadAcross(index: number, count: number, length: number, salt: number, seed: number): number {
  const band = (index + Math.floor(randomAt(0, salt + 20, seed) * count)) % count,
    usable = 1 - STAIN_MARGIN * 2;
  return length * (STAIN_MARGIN + ((band + randomAt(index, salt, seed)) / count) * usable);
}

/** Pose les taches d'eau et les amas de piqûres. */
function drawStains(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  recipe: WearRecipe,
  tones: WornPaperTones,
  seed: number,
) {
  const placeY = (i: number, salt: number) =>
    height * (STAIN_MARGIN + randomAt(i, salt, seed) * (1 - STAIN_MARGIN * 2));
  for (let i = 0; i < recipe.stainCount; i++) {
    const radius = (recipe.stainRadius[0] + randomAt(i, 3, seed) * recipe.stainRadius[1]) * scale,
      variant = Math.floor(randomAt(i, 4, seed) * STAIN_VARIANT_COUNT);
    drawStain(
      context,
      variant,
      spreadAcross(i, recipe.stainCount, width, 1, seed),
      placeY(i, 2),
      radius,
      randomAt(i, 5, seed) * Math.PI * 2,
      randomAt(i, 6, seed) < 0.5,
      tones.stain,
    );
  }
  for (let i = 0; i < recipe.foxingClusterCount; i++)
    drawFoxingCluster(
      context,
      spreadAcross(i, recipe.foxingClusterCount, width, 7, seed),
      placeY(i, 8),
      scale * (0.6 + randomAt(i, 9, seed)),
      tones.foxing,
      seed + i,
    );
}

/** Position d'un pli entre les colonnes ou les rangées, un peu décalée. */
function foldPosition(index: number, count: number, length: number, salt: number, seed: number): number {
  return length * (index / count + (randomAt(index, salt, seed) - 0.5) * 2 * FOLD_POSITION_JITTER);
}

/** Trace les plis verticaux et horizontaux, puis use le papier à leurs croisées. */
function drawFolds(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  recipe: WearRecipe,
  tones: WornPaperTones,
  seed: number,
) {
  const columns: number[] = [],
    rows: number[] = [];
  for (let i = 1; i < recipe.foldColumns; i++) columns.push(foldPosition(i, recipe.foldColumns, width, 10, seed));
  for (let i = 1; i < recipe.foldRows; i++) rows.push(foldPosition(i, recipe.foldRows, height, 11, seed));
  columns.forEach((x, i) =>
    drawCrease(context, [x, 0], [x + scale * 3, height], scale, tones.shadow, tones.light, seed + i),
  );
  rows.forEach((y, i) =>
    drawCrease(context, [0, y], [width, y - scale * 2], scale, tones.shadow, tones.light, seed + 50 + i),
  );
  for (const x of columns)
    for (const y of rows) drawCrossingWear(context, x, y, scale, tones.shadow, tones.light, seed + Math.round(x + y));
}

/** Vieillit la carte de `width` × `height` unités déjà dessinée, selon l'usure `wear` et le style `styleId`. */
export function drawWornPaper(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  wear: string,
  styleId: string,
  mapId: string,
) {
  const recipe = WEAR_RECIPES[wear];
  if (!recipe) return;
  const tones = wornPaperTonesFor(styleId),
    seed = seedFromMapId(mapId),
    scale = Math.max(1, Math.min(width, height) / 900);
  drawPaperMottle(context, width, height, tones.shadow, tones.light, recipe.mottleStrength, seed);
  drawPaperFibers(context, width, height, tones.shadow, tones.light, recipe.fiberStrength);
  drawStains(context, width, height, scale, recipe, tones, seed);
  drawFolds(context, width, height, scale, recipe, tones, seed);
  const outline = wornEdgeOutline(width, height, recipe.edge, scale, seed);
  scorchWornEdge(context, outline, scale, tones.edge);
  cutAlongWornEdge(context, outline, width, height);
}
