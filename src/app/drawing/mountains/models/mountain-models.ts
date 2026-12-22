/**
 * mountain-models
 * Vingt modèles de montagnes, dans les cinq styles de carte : six petites, neuf moyennes et cinq grandes.
 * Pour chaque massif, du fond vers l'avant : versants et neige, traits à la plume, puis ce qui le rend unique.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import { LARGE_MOUNTAINS } from './large-mountains.js';
import { MEDIUM_MOUNTAINS } from './medium-mountains.js';
import { buildSnowEdge, paintFaces } from './mountain-faces.js';
import { drawFeature } from './mountain-features.js';
import { inkMountain, scatterPebbles } from './mountain-lines.js';
import { type MountainLook, mountainLookOf } from './mountain-looks.js';
import type { MountainMass, MountainModel } from './mountain-model.js';
import { buildRelief } from './mountain-relief.js';
import { SMALL_MOUNTAINS } from './small-mountains.js';

/** Les vingt modèles, de la plus petite montagne à la plus grande. */
export const MOUNTAIN_MODELS: MountainModel[] = [...SMALL_MOUNTAINS, ...MEDIUM_MOUNTAINS, ...LARGE_MOUNTAINS];

/** Sur un pic enneigé, la neige descend jusqu'à cette part de la hauteur du massif. */
const SNOWY_LINE = 0.42;

/** Dessine le modèle numéro `modelIndex` dans le style `styleId`, le pied en (0, 0) ; `snowy` : pic enneigé. */
export function drawMountainModel(pen: TreePen, styleId: string, modelIndex: number, snowy: boolean) {
  const look = mountainLookOf(styleId),
    { masses } = MOUNTAIN_MODELS[modelIndex],
    left = Math.min(...masses.map(({ crest }) => crest[0][0])),
    right = Math.max(...masses.map(({ crest }) => crest[crest.length - 1][0]));
  pen.groundShadow((right - left) * 0.47, look.ground, look.groundStrength);
  for (const mass of masses) drawMass(pen, look, mass, snowy);
  scatterPebbles(pen, look, left, right);
}

function drawMass(pen: TreePen, look: MountainLook, mass: MountainMass, snowy: boolean) {
  const relief = buildRelief(mass, pen.random),
    snowLine = snowy ? -relief.peak[1] * SNOWY_LINE : mass.snowLine,
    snowEdge = snowLine === undefined ? null : buildSnowEdge(relief, snowLine, pen.random),
    isSnow = ([, y]: Point) => snowLine !== undefined && -y > snowLine;
  paintFaces(pen, look, relief, snowEdge);
  inkMountain(pen, look, relief, isSnow);
  for (const feature of mass.features || []) drawFeature(pen, look, relief, feature);
}
