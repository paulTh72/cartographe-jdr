/**
 * worn-paper
 * « Papier qui a vécu » : deux options de la mise en page qui vieillissent la feuille par-dessus la carte finie,
 * l'état de la feuille et ses taches (voir worn-paper-recipes).
 * Ordre des étapes : papier jauni (voir paper-aging), nappes du papier, fibres, taches, piqûres de rouille, marques posées sur la carte
 * (vin, encre, cire…, voir paper-marks), plis et leurs croisées, plis fendus,
 * bord roussi, bord rongé (ce qui dépasse devient transparent), puis le coin corné.
 * Rien n'est tiré avec Math.random : tout vient de l'identifiant de la carte, qui se dessine donc toujours pareil.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { drawPaperFibers, drawPaperMottle } from './paper-grain.js';
import { drawCrease, drawCrossingWear, drawFoldSplit } from './paper-folds.js';
import { drawDogEar } from './paper-corners.js';
import { agePaper } from './paper-aging.js';
import { drawPaperMarks } from './paper-marks/paper-mark-assets.js';
import type { MapItem } from '../../models/map.model.js';
import { drawFoxingCluster, drawStain, STAIN_VARIANT_COUNT } from './paper-stains.js';
import { cutAlongWornEdge, scorchWornEdge, wornEdgeOutline } from './worn-edges.js';
import { wornPaperTonesFor, type WornPaperTones } from './worn-paper-tones.js';
import {
  SHEET_CORNERS,
  wornPaperSettingsFor,
  type SheetRecipe,
  type StainRecipe,
  type WornPaperLayout,
} from './worn-paper-recipes.js';

/** Un pli posé à la main n'est jamais pile au milieu : écart le plus grand, en part de la feuille. */
const FOLD_POSITION_JITTER = 0.015;
/** Les taches restent à cette distance des bords, en part de la feuille. */
const STAIN_MARGIN = 0.08;
/** Longueur d'un pli fendu : la plus petite et l'écart jusqu'à la plus grande, en part du côté de la feuille. */
const FOLD_SPLIT_LENGTH: [number, number] = [0.05, 0.07];
/** Demi-largeur la plus grande d'un pli fendu, en unités de carte. */
const FOLD_SPLIT_HALF_WIDTH = 4.5;

/** Nombre tiré de l'identifiant de la carte, pour que chaque carte ait ses propres taches. */
export function seedFromMapId(mapId: string): number {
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
  recipe: StainRecipe,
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

/** Plis verticaux et horizontaux de la feuille : leurs positions en x (colonnes) et en y (rangées). */
interface FoldLines {
  columns: number[];
  rows: number[];
}

/** Trace les plis verticaux et horizontaux, puis use le papier à leurs croisées. */
function drawFolds(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  recipe: SheetRecipe,
  tones: WornPaperTones,
  seed: number,
): FoldLines {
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
  return { columns, rows };
}

/** Fend quelques plis sur un bout de leur longueur, en alternant plis verticaux et horizontaux. */
function drawFoldSplits(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  splitCount: number,
  folds: FoldLines,
  tones: WornPaperTones,
  seed: number,
) {
  for (let i = 0; i < splitCount; i++) {
    const vertical = (i % 2 === 0 && folds.columns.length > 0) || !folds.rows.length,
      lines = vertical ? folds.columns : folds.rows;
    if (!lines.length) return;
    const line = lines[i % lines.length],
      side = vertical ? height : width,
      // un pli sur trois se fend depuis le bord de la feuille, là où il s'use le plus
      start = side * (i % 3 === 0 ? 0 : 0.2 + randomAt(i, 13, seed) * 0.4),
      end = start + side * (FOLD_SPLIT_LENGTH[0] + randomAt(i, 14, seed) * FOLD_SPLIT_LENGTH[1]);
    // le pli penche un peu (voir drawFolds) : la fente le suit
    const along = (at: number): [number, number] =>
      vertical ? [line + (scale * 3 * at) / height, at] : [at, line - (scale * 2 * at) / width];
    drawFoldSplit(context, along(start), along(end), FOLD_SPLIT_HALF_WIDTH * scale, tones, seed + i);
  }
}

/** Grain du papier usé : nappes, puis fibres. */
function drawSheetGrain(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  recipe: SheetRecipe,
  tones: WornPaperTones,
  seed: number,
) {
  drawPaperMottle(context, width, height, tones.shadow, tones.light, recipe.mottleStrength, seed);
  drawPaperFibers(context, width, height, tones.shadow, tones.light, recipe.fiberStrength);
}

/** Plis, plis fendus, bord roussi et rongé, coin arraché et coin corné aux coins choisis. */
function drawSheetWear(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  recipe: SheetRecipe,
  corners: { dogEar: number; torn: number },
  tones: WornPaperTones,
  seed: number,
) {
  const scale = sheetScale(width, height);
  const folds = drawFolds(context, width, height, scale, recipe, tones, seed);
  drawFoldSplits(context, width, height, scale, recipe.foldSplitCount, folds, tones, seed);
  const outline = wornEdgeOutline(width, height, recipe.edge, corners.torn, scale, seed);
  scorchWornEdge(context, outline, scale, tones.edge);
  cutAlongWornEdge(context, outline, width, height);
  // un coin corné et un coin arraché au même endroit : il ne reste rien à corner
  if (recipe.dogEarSize && corners.dogEar >= 0 && (corners.dogEar !== corners.torn || !recipe.edge.tornCornerSize))
    drawDogEar(context, width, height, corners.dogEar, recipe.dogEarSize * scale, tones);
}

/** Agrandissement des éléments du papier : ils gardent la même taille relative sur une grande carte. */
function sheetScale(width: number, height: number): number {
  return Math.max(1, Math.min(width, height) / 900);
}

/**
 * Vieillit la carte de `width` × `height` unités déjà dessinée, selon sa mise en page `layout` et le style
 * `styleId`, avec les marques du papier qui sont parmi ses éléments `items`.
 */
export function drawWornPaper(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  layout: WornPaperLayout,
  styleId: string,
  mapId: string,
  items: MapItem[],
) {
  const settings = wornPaperSettingsFor(layout);
  const tones = wornPaperTonesFor(styleId),
    seed = seedFromMapId(mapId);
  // le jaunissement passe en premier : les taches posées ensuite gardent leurs couleurs
  if (settings.aging) agePaper(context, width, height, settings.aging);
  if (settings.sheet) drawSheetGrain(context, width, height, settings.sheet, tones, seed);
  if (settings.stains) drawStains(context, width, height, sheetScale(width, height), settings.stains, tones, seed);
  drawPaperMarks(context, items);
  const corners = {
    dogEar: SHEET_CORNERS.indexOf(settings.dogEarCorner),
    torn: SHEET_CORNERS.indexOf(settings.tornCorner),
  };
  if (settings.sheet) drawSheetWear(context, width, height, settings.sheet, corners, tones, seed);
}
