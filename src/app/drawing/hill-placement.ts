/**
 * hill-placement
 * Où poser la colline d'une case de décor, commun à tous les styles.
 * Sur les vieilles cartes, les collines sont à peine marquées : on n'en dessine que très peu,
 * en petits groupes isolés. Chaque colline est décalée librement dans sa case, change de taille
 * et penche d'un côté, pour ne jamais former les rangées droites d'un papier quadrillé.
 * Les vignettes (outil Collines, aperçu des styles) montrent toutes leurs collines.
 */
import { fractalNoise, randomAt } from '../core/utils/math.util.js';

/** Écart maximal en largeur, en unités de décor (une case mesure 16) : casse les colonnes. */
const MAX_HORIZONTAL_SHIFT = 6;
/** Écart maximal en hauteur : casse les rangées ; la colline peut mordre un peu sur la case voisine. */
const MAX_VERTICAL_SHIFT = 6;
/** Taille des groupes de collines, en cases : plus grand, les groupes se fondent en une nappe uniforme. */
const CLUSTER_SIZE_IN_CELLS = 5;
/** Contraste des groupes : plus fort, les vides entre groupes sont plus nets. */
const CLUSTER_CONTRAST = 2.5;
/** Plus petite et plus grande taille d'une colline, par rapport à son dessin d'origine. */
const MIN_HILL_SCALE = 0.65;
const MAX_HILL_SCALE = 1.35;
/** Inclinaison maximale du sommet vers la gauche ou la droite, en part de la demi-largeur. */
const MAX_SKEW = 0.35;
/** Point d'appui d'une colline dans sa case quand elle n'est pas décalée (milieu, près du bas). */
const CELL_CENTER_X = 8;
const CELL_BASE_Y = 13;

/** Graines des tirages des collines, distinctes de celles du reste du décor. */
const SEED_CLUSTER = 208;
const SEED_PRESENCE = 205;
const SEED_SHIFT_X = 201;
const SEED_SHIFT_Y = 202;
const SEED_SCALE = 203;
const SEED_SKEW = 204;

/** Colline à dessiner dans une case : point d'appui (milieu de la base), taille et inclinaison. */
export interface HillPlacement {
  /** Milieu de la base, en unités de décor, depuis le coin de la case. */
  centerX: number;
  /** Hauteur de la base, en unités de décor, depuis le haut de la case. */
  baseY: number;
  /** Facteur de taille à appliquer au dessin de la colline. */
  scale: number;
  /** Inclinaison du sommet, de -1 (à gauche) à 1 (à droite). */
  skew: number;
}

/** Vrai pendant le dessin d'une vignette : chaque case de collines porte sa colline. */
let everyHillDrawn = false;

/**
 * Dessine `drawSwatch` avec une colline dans chaque case de collines : sur une vignette de
 * quelques cases, la rareté de la carte n'en laisserait aucune.
 */
export function drawWithEveryHill(drawSwatch: () => void) {
  everyHillDrawn = true;
  try {
    drawSwatch();
  } finally {
    everyHillDrawn = false;
  }
}

/** Valeur de groupe de la case (0 : vide entre deux groupes, 1 : cœur d'un groupe). */
function clusterStrength(x: number, y: number): number {
  const noise = fractalNoise(x / CLUSTER_SIZE_IN_CELLS, y / CLUSTER_SIZE_IN_CELLS, SEED_CLUSTER);
  return Math.min(1, Math.max(0, (noise - 0.5) * CLUSTER_CONTRAST + 0.5));
}

/** Nombre au hasard entre -1 et 1, propre à la case et à la graine. */
function signedRandomAt(x: number, y: number, seed: number): number {
  return randomAt(x, y, seed) * 2 - 1;
}

/**
 * Colline de la case de décor (x, y), ou null si la case reste vide.
 * `density` est la part des cases qui portent une colline dans le style (0 à 1) :
 * elle reste la même en moyenne, mais se concentre dans les groupes.
 */
export function placeHill(x: number, y: number, density: number): HillPlacement | null {
  const cluster = clusterStrength(x, y);
  if (!everyHillDrawn && randomAt(x, y, SEED_PRESENCE) >= density * (0.3 + 1.4 * cluster)) return null;
  // Les collines sont plus grandes au cœur des groupes, plus petites sur leurs bords.
  const sizeMix = (cluster + randomAt(x, y, SEED_SCALE)) / 2;
  return {
    centerX: CELL_CENTER_X + signedRandomAt(x, y, SEED_SHIFT_X) * MAX_HORIZONTAL_SHIFT,
    baseY: CELL_BASE_Y + signedRandomAt(x, y, SEED_SHIFT_Y) * MAX_VERTICAL_SHIFT,
    scale: MIN_HILL_SCALE + (MAX_HILL_SCALE - MIN_HILL_SCALE) * sizeMix,
    skew: signedRandomAt(x, y, SEED_SKEW) * MAX_SKEW,
  };
}
