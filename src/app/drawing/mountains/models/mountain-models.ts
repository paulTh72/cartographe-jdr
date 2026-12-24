/**
 * mountain-models
 * Vingt-cinq modèles de montagnes, dans les cinq styles de carte : vingt montagnes, et cinq d'où naît un fleuve.
 * Pour chaque massif, du fond vers l'avant : versants et neige, traits à la plume, puis ce qui le rend unique.
 * Le style Pirate remplace ces massifs par des pains de sucre (sugarloaf-drawing).
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { LARGE_MOUNTAINS } from './large-mountains.js';
import { MEDIUM_MOUNTAINS } from './medium-mountains.js';
import { paintFaces } from './mountain-faces.js';
import { drawFeature } from './mountain-features.js';
import { inkMountain, scatterPebbles } from './mountain-lines.js';
import { type MountainLook, mountainLookOf } from './mountain-looks.js';
import type { MountainMass, MountainModel } from './mountain-model.js';
import { buildRelief } from './mountain-relief.js';
import { buildSnowZones, isUnderSnow } from './mountain-snow.js';
import { drawRivers } from './mountain-springs.js';
import { SMALL_MOUNTAINS } from './small-mountains.js';
import { SPRING_MOUNTAINS } from './spring-mountains.js';
import { drawSugarloaves } from './sugarloaf-drawing.js';

/** Tous les modèles : vingt montagnes de la plus petite à la plus grande, puis les cinq d'où naît un fleuve. */
export const MOUNTAIN_MODELS: MountainModel[] = [
  ...SMALL_MOUNTAINS,
  ...MEDIUM_MOUNTAINS,
  ...LARGE_MOUNTAINS,
  ...SPRING_MOUNTAINS,
];

/** Ce qui change d'un exemplaire à l'autre d'un même modèle. */
export interface MountainOptions {
  /** Pic enneigé. */
  snowy: boolean;
  /** Largeur du cours d'eau d'une source, en part de sa pleine largeur (1 par défaut). */
  riverShare?: number;
}

/** Dessine le modèle numéro `modelIndex` dans le style `styleId`, le pied en (0, 0). */
export function drawMountainModel(
  pen: TreePen,
  styleId: string,
  modelIndex: number,
  { snowy, riverShare = 1 }: MountainOptions,
) {
  const look = mountainLookOf(styleId),
    { masses, rivers } = MOUNTAIN_MODELS[modelIndex];
  if (look.sugarloaves) return drawSugarloaves(pen, look, modelIndex, { snowy, rivers, riverShare });
  const left = Math.min(...masses.map(({ crest }) => crest[0][0])),
    right = Math.max(...masses.map(({ crest }) => crest[crest.length - 1][0]));
  pen.groundShadow((right - left) * 0.47, look.ground, look.groundStrength);
  for (const mass of masses) drawMass(pen, look, mass, snowy);
  scatterPebbles(pen, look, left, right);
  if (rivers) drawRivers(pen, look, rivers, riverShare);
}

function drawMass(pen: TreePen, look: MountainLook, mass: MountainMass, snowy: boolean) {
  const relief = buildRelief(mass, pen.random),
    snowZones = buildSnowZones(mass, relief, snowy, pen.random);
  paintFaces(pen, look, relief, snowZones);
  inkMountain(pen, look, relief, (point) => isUnderSnow(snowZones, point));
  for (const feature of mass.features || []) drawFeature(pen, look, relief, feature);
}
