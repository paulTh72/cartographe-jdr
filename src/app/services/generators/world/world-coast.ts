/**
 * world-coast
 * Génération du monde, le dessin des côtes à plusieurs échelles. Le bruit du relief seul donne une côte
 * au même petit dentelé partout ; on y ajoute, près du niveau de la mer seulement :
 *  - de grandes baies et des caps, sur toute la côte ;
 *  - des criques, des pointes rocheuses et des îlots, dans les passages « déchiquetés » ;
 *  - une plage plus large dans les passages « calmes », où la côte reste lisse.
 * Les passages calmes et déchiquetés alternent le long de la côte, d'après un bruit à grande échelle.
 * Tout dépend de la graine du relief : aucun tirage au hasard en plus. Enfin, les îlots d'une seule case
 * retournent à la mer.
 */
import { fractalNoise } from '../../../core/utils/math.util.js';
import { NEIGHBORS_8, isWater } from '../../../models/terrain.model.js';
import type { WorldGen } from './world-context.js';

/** Niveau de la mer : en dessous, la case est de l'eau. */
const SEA_LEVEL = 0.5;
/** Écart d'altitude autour du niveau de la mer où la côte est remodelée : au-delà, le relief ne change pas. */
const COAST_BAND = 0.12;
/** Longueur d'un passage calme ou déchiqueté, en cases de référence : plus grand, des passages plus longs. */
const STRETCH_SCALE = 18;
/** Contraste des passages : plus grand, la côte passe plus franchement du calme au déchiqueté. */
const STRETCH_CONTRAST = 7;
/** Taille des baies et des caps, en cases de référence. */
const BAY_SCALE = 7;
/** Profondeur des baies et des caps : plus grand, des baies plus creusées. */
const BAY_DEPTH = 0.22;
/** Taille des criques et des pointes rocheuses, en cases de référence. */
const CRAG_SCALE = 2.4;
/** Profondeur des criques et des pointes rocheuses dans un passage déchiqueté. */
const CRAG_DEPTH = 0.32;
/** Largeur de la plage d'un passage calme, en altitude au-dessus du niveau de la mer. */
const CALM_BEACH_WIDTH = 0.022;
/** Lettre des eaux côtières (enregistrée dans les cartes). */
const COASTAL_WATER = 'e';
/** Graines des bruits des côtes, distinctes de celle du relief. */
const SEED_STRETCH = 501;
const SEED_BAY = 502;
const SEED_CRAG = 503;

/**
 * Part « déchiquetée » de la côte autour de la case (x, y) : 0 dans un passage calme (plage lisse),
 * 1 dans un passage rocheux.
 */
function coastRuggedness(c: WorldGen, x: number, y: number): number {
  const size = c.scale * STRETCH_SCALE;
  const noise = fractalNoise(x / size, y / size, c.seed + SEED_STRETCH);
  return Math.min(1, Math.max(0, (noise - 0.5) * STRETCH_CONTRAST + 0.5));
}

/** Bruit centré sur 0 (de -0,5 à 0,5 environ), de taille `size` en cases de référence. */
function centeredNoise(c: WorldGen, x: number, y: number, size: number, seed: number): number {
  const cells = c.scale * size;
  return fractalNoise(x / cells, y / cells, c.seed + seed) - 0.5;
}

/**
 * Altitude de la case (x, y) une fois la côte remodelée : baies et caps partout, criques et îlots dans
 * les passages déchiquetés. `elevation` est l'altitude tirée du relief seul.
 */
export function shapeCoastElevation(c: WorldGen, x: number, y: number, elevation: number): number {
  const nearCoast = 1 - Math.abs(elevation - SEA_LEVEL) / COAST_BAND;
  if (nearCoast <= 0) return elevation;
  const ruggedness = coastRuggedness(c, x, y);
  const bays = centeredNoise(c, x, y, BAY_SCALE, SEED_BAY) * BAY_DEPTH;
  const crags = centeredNoise(c, x, y, CRAG_SCALE, SEED_CRAG) * CRAG_DEPTH * ruggedness;
  return elevation + (bays + crags) * nearCoast;
}

/**
 * Altitude sous laquelle une terre de la case (x, y) est une plage :
 * large dans un passage calme, nulle dans un passage rocheux.
 */
export function beachTopAt(c: WorldGen, x: number, y: number): number {
  return SEA_LEVEL + CALM_BEACH_WIDTH * (1 - coastRuggedness(c, x, y));
}

/**
 * Une terre d'une seule case, sans aucune voisine, retourne à la mer : à l'échelle de la carte elle se
 * dessinerait comme un petit rond cerné, pas comme un rocher. Les îlots de deux cases et plus restent.
 */
export function sinkSingleCellIslets(c: WorldGen) {
  const { width, height, cells } = c;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (isWater(cells[y * width + x])) continue;
      const hasLandNeighbor = NEIGHBORS_8.some(([dx, dy]) => {
        const nx = x + dx,
          ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < width && ny < height && !isWater(cells[ny * width + nx]);
      });
      if (!hasLandNeighbor) cells[y * width + x] = COASTAL_WATER;
    }
}
