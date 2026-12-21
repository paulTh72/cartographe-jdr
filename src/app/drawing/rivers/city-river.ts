/**
 * city-river
 * Dessin des rivières des plans de ville : la même eau et le même contour tremblé que sur la carte
 * du monde (voir river-drawing), vus de plus près. La rivière garde à peu près la même largeur d'un
 * bout à l'autre, mais chaque berge avance et recule de son côté, en petites anses et en petites pointes.
 */
import { densify, valueNoise } from '../../core/utils/math.util.js';
import type { MapPath } from '../../models/map.model.js';
import { smoothPts } from '../paths.drawing.js';
import { drawEvenRiver, drawRiverShape } from './river-drawing.js';
import { pointNormals } from './river-edges.js';
import type { RiverShape } from './river-shape.js';

/**
 * Largeur moyenne de l'eau pour une épaisseur 1, en unités de carte. Avec les anses et le contour, la
 * rivière reste à peu près dans les 31 unités que les maisons, les quais et les ponts lui laissent.
 */
const CITY_RIVER_WIDTH = 26;
/** Écart entre deux points du tracé, en unités de carte : assez court pour que les anses soient bien rondes. */
const POINT_SPACING = 5;
/** Longueur des grandes anses de la berge, en unités de carte, et leur creux pour une épaisseur 1. */
const COVE_LENGTH = 34;
const COVE_DEPTH = 7;
/** Longueur des petites pointes de la berge, en unités de carte, et leur avancée pour une épaisseur 1. */
const SPUR_LENGTH = 11;
const SPUR_DEPTH = 4;
/** Force du tremblé fin des bords, par rapport à la carte du monde. Plus haut, la berge paraît déchirée. */
const EDGE_ROUGHNESS_SHARE = 0.3;
/** Agrandissement des taches de l'eau. Plus petit, l'eau d'une rivière si large paraît granuleuse. */
const WATER_GRAIN_SCALE = 2.5;
/** Graines du bruit des deux berges : fixes, pour que la rivière soit la même à chaque rendu. */
const LEFT_BANK_SEED = 921;
const RIGHT_BANK_SEED = 923;

/** Avancée de la berge vers la terre (négative : vers l'eau) au point (x, y), pour une épaisseur 1. */
function bankOffset(x: number, y: number, seed: number): number {
  const cove = valueNoise(x / COVE_LENGTH, y / COVE_LENGTH, seed) - 0.5,
    spur = valueNoise(x / SPUR_LENGTH, y / SPUR_LENGTH, seed + 1) - 0.5;
  return cove * COVE_DEPTH + spur * SPUR_DEPTH;
}

/**
 * Forme de la rivière : son tracé lissé, décalé et élargi en chaque point selon l'avancée de ses deux
 * berges. Elle ne s'ouvre pas dans une autre eau : ni embouchure, ni source dans un lac.
 */
function cityRiverShape(river: MapPath, width: number): RiverShape {
  const course: number[][] = densify(smoothPts(river.pts), POINT_SPACING),
    normals = pointNormals(course),
    widths: number[] = [],
    points = course.map(([x, y], i) => {
      const left = bankOffset(x, y, LEFT_BANK_SEED) * width,
        right = bankOffset(x, y, RIGHT_BANK_SEED) * width,
        shift = (left - right) / 2;
      widths.push(CITY_RIVER_WIDTH * width + left + right);
      return [x + normals[i][0] * shift, y + normals[i][1] * shift];
    });
  return {
    points,
    widths,
    mouth: -1,
    source: -1,
    end: points.length - 1,
    depth: widths.map(() => 1),
    edgeRoughness: EDGE_ROUGHNESS_SHARE,
    grainScale: WATER_GRAIN_SCALE,
    hasRoundEnd: true,
  };
}

/** Dernière forme calculée de chaque rivière, et ce dont elle dépend (elle sert à chaque passe de dessin). */
const shapeCache = new WeakMap<MapPath, { signature: string; shape: RiverShape }>();

/** Forme de la rivière, recalculée seulement si son tracé ou son épaisseur ont changé. */
function cachedCityRiverShape(river: MapPath, width: number): RiverShape {
  const signature = width + '|' + river.pts.join(';'),
    cached = shapeCache.get(river);
  if (cached && cached.signature === signature) return cached.shape;
  const shape = cityRiverShape(river, width);
  shapeCache.set(river, { signature, shape });
  return shape;
}

/** Dessine une rivière de plan de ville, en une passe (voir RIVER_PASS_COUNT) ou, sans `pass`, en entier. */
export function drawCityRiver(context: CanvasRenderingContext2D, river: MapPath, width: number, pass?: number) {
  // échantillon de la légende : trop petit pour montrer les anses
  if (river.taper === false) return drawEvenRiver(context, river.pts, CITY_RIVER_WIDTH * width, pass);
  drawRiverShape(context, cachedCityRiverShape(river, width), pass);
}
