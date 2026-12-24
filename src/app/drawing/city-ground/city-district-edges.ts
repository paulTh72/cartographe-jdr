/**
 * city-district-edges
 * Quartiers d'un plan de ville dans les styles à l'encre (DnD encre, Pirate) : chaque quartier est cerné d'un trait
 * de sa couleur, qui s'efface en liseré vers l'intérieur ; le milieu du quartier garde la couleur du papier.
 */
import type { MapData } from '../../models/map.model.js';
import { type FieldGrid, levelContours } from '../marshes/level-contours.js';
import type { Point } from '../sea-waves/wave-brush.js';
import type { DistrictGrid } from './city-district-areas.js';

/** Encre de chaque quartier selon son code (voir DISTRICTS) : la même famille de couleur que le lavis, plus foncée. */
const DISTRICT_INKS: Record<number, string> = {
  1: '#6d4a8c',
  2: '#b07a1e',
  3: '#b0522f',
  4: '#7d4f1f',
  5: '#8a8a22',
  6: '#2f6c9c',
  7: '#9c2430',
};
/** Un morceau de quartier au contour plus court, en unités de dessin, n'est pas cerné : il ferait une tache. */
const MIN_CONTOUR_LENGTH = 60;
/** Passes de lissage : le contour ne garde pas les marches de la grille. */
const CONTOUR_SMOOTHING = 8;
/** Largeur visible du trait : il dépasse d'autant du milieu de la rue ou du rempart. */
const LINE_WIDTH = 1.1;
const LINE_OPACITY = 0.9;
/** Le liseré est plein jusqu'à cette distance du bord, puis s'efface jusqu'à la seconde. */
const FULL_BAND_WIDTH = 4.5;
const FADED_BAND_WIDTH = 14;
/** Couches superposées qui font le fondu : moins, et on verrait des bandes. */
const BAND_LAYERS = 16;
/** Opacité du liseré contre le trait, une fois toutes les couches posées. */
const BAND_OPACITY = 0.5;

/** Le contour d'un quartier et son encre. */
export interface DistrictEdge {
  outline: Path2D;
  ink: string;
}

/** Le chemin fermé qui suit tous les contours, trous compris. */
function outlineOf(contours: Point[][]): Path2D {
  const outline = new Path2D();
  for (const contour of contours) {
    contour.forEach(([x, y], i) => (i ? outline.lineTo(x, y) : outline.moveTo(x, y)));
    outline.closePath();
  }
  return outline;
}

/** Les contours de tous les quartiers du plan, lissés, en unités de dessin. */
export function findDistrictEdges(districts: DistrictGrid, cityMap: MapData, cellSize: number): DistrictEdge[] {
  const step = (cityMap.w * cellSize) / districts.width,
    field: FieldGrid = { columns: districts.width, rows: districts.height, left: step / 2, top: step / 2, step },
    edges: DistrictEdge[] = [];
  for (const [code, ink] of Object.entries(DISTRICT_INKS)) {
    if (!districts.codes.includes(Number(code))) continue;
    const membership = Float32Array.from(districts.codes, (pointCode) => (pointCode === Number(code) ? 1 : -1)),
      contours = levelContours(membership, field, 0, MIN_CONTOUR_LENGTH, CONTOUR_SMOOTHING);
    if (contours.length) edges.push({ outline: outlineOf(contours), ink });
  }
  return edges;
}

/** Cerne chaque quartier ; tout est coupé à son contour, pour que deux quartiers voisins ne se mélangent pas. */
export function paintDistrictEdges(context: CanvasRenderingContext2D, edges: DistrictEdge[]) {
  // chaque couche laisse passer un peu des précédentes : à elles toutes, elles atteignent BAND_OPACITY
  const layerOpacity = 1 - (1 - BAND_OPACITY) ** (1 / BAND_LAYERS);
  for (const { outline, ink } of edges) {
    context.save();
    context.clip(outline, 'evenodd');
    context.strokeStyle = ink;
    context.lineJoin = 'round';
    context.globalAlpha = layerOpacity;
    for (let layer = 0; layer < BAND_LAYERS; layer++) {
      const reach = FULL_BAND_WIDTH + ((FADED_BAND_WIDTH - FULL_BAND_WIDTH) * layer) / (BAND_LAYERS - 1);
      // le trait est à cheval sur le contour, et sa moitié extérieure est coupée
      context.lineWidth = 2 * reach;
      context.stroke(outline);
    }
    context.globalAlpha = LINE_OPACITY;
    context.lineWidth = 2 * LINE_WIDTH;
    context.stroke(outline);
    context.restore();
  }
}
