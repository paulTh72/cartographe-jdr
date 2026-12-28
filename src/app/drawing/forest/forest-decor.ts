/**
 * forest-decor
 * Décor des cases de forêt et de jungle du monde : des arbres vus de profil, plus petits que
 * les montagnes, deux places au plus par bloc de décor ; presque toutes sont prises : la forêt paraît fournie.
 * Dans la forêt mélangée, les essences se regroupent en bosquets (un bruit lisse choisit l'essence du coin),
 * avec quelques arbres isolés d'une autre essence ; les forêts d'une seule essence (chênaie, pinède,
 * boulaie, peupleraie) n'ont que la leur, et la taïga n'a que des pins. Étapes : lavis sous le bois (aquarelle),
 * placement des arbres, choix de l'essence de chacun, dessin du fond vers l'avant. Sur la carte, les arbres que
 * toucherait une route sont décalés entre-temps (`roadside-trees`). Chaque style de carte a ses propres arbres, en forêt comme dans la jungle (`trees/`).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { randomAt } from '../../core/utils/math.util.js';
import type { UnitBox } from '../biomes/biome-landmarks.js';
import type { ForestSpecies, JungleSpecies, TreeSpecies } from './trees/tree-designs.js';
import { drawTree, type TreeLook } from './trees/tree-image.js';
import { BIRCH_GROVE, OAK_GROVE, PINE_GROVE, POPLAR_GROVE } from '../../models/terrain.model.js';

/** Forêts d'une seule essence peintes à la main : l'essence de tous leurs arbres. */
const SINGLE_SPECIES: Record<string, ForestSpecies> = {
  [OAK_GROVE]: 'oak',
  [PINE_GROVE]: 'pine',
  [BIRCH_GROVE]: 'birch',
  [POPLAR_GROVE]: 'poplar',
};

/** Lettre de la taïga dans les cartes enregistrées : une forêt de pins, comme la pinède. */
const TAIGA = 't';

/** Essences de la forêt et de la jungle, avec leur part des arbres. */
const FOREST_SPECIES: [ForestSpecies, number][] = [
  ['oak', 0.35],
  ['pine', 0.25],
  ['birch', 0.2],
  ['poplar', 0.2],
];
const JUNGLE_SPECIES: [JungleSpecies, number][] = [
  ['broadleaf', 0.55],
  ['palm', 0.3],
  ['treeFern', 0.15],
];
/** Taille d'un bosquet d'une même essence, en blocs de décor : plus grand, moins de mélange. */
const GROVE_SIZE = 4;
/** Part des arbres qui ignorent l'essence de leur bosquet. */
const STRAY_TREE_CHANCE = 0.22;
/** Part des places laissées vides : plus grand, la forêt est plus clairsemée. */
const MISSING_TREE_CHANCE = 0.12;
/** Même chose pour la taïga, un peu plus clairsemée : huit pins pour cinq blocs environ. */
const TAIGA_MISSING_TREE_CHANCE = 0.2;
/**
 * Pied des arbres dans le bloc (16 unités), du fond vers l'avant. D'un bloc à l'autre, ces places forment un
 * quinconce régulier. Celle du fond reste à droite : le bloc suivant, dessiné après, recouvre alors le voisin
 * par l'avant, jamais par l'arrière.
 */
const TREE_SPOTS: [number, number][] = [
  [12, 7.5],
  [4, 15.5],
];
/** Écart au hasard de la place de chaque arbre, en largeur et en hauteur : casse le quinconce. */
const JITTER_X = 6;
const JITTER_Y = 5;
/** Taille d'un arbre : minimum (forêt, jungle) et écart au hasard. Plus grand, il dépasse les petites montagnes. */
const FOREST_TREE_SIZE = 4.14;
const JUNGLE_TREE_SIZE = 4.32;
const TREE_SIZE_SPREAD = 1.44;
/** Demi-largeur d'un arbre de chaque essence, en part de sa taille : plus grand, les routes repoussent les arbres plus loin. */
const HALF_WIDTHS: Record<TreeSpecies, number> = {
  oak: 1.4,
  pine: 0.9,
  birch: 0.9,
  poplar: 0.55,
  broadleaf: 1.5,
  palm: 1.6,
  treeFern: 1.35,
};
/** Hauteur d'un arbre, en part de sa taille. */
const TREE_HEIGHT = 2.9;
/** Style peint au lavis, le seul qui pose un voile vert sous le bois. */
const WASH_STYLE = 'aquarelle';

interface PlacedTree {
  x: number;
  y: number;
  size: number;
  /** Numéro de la place dans le bloc : sert de graine aux tirages propres à cet arbre. */
  slot: number;
}

/** Un arbre prêt à dessiner : sa place, son essence et son dessin. */
export interface ForestTree extends PlacedTree, TreeLook {
  species: TreeSpecies;
}

/** Le terrain est-il dessiné par ce décor : forêt mélangée, forêt d'une seule essence, taïga ou jungle ? */
export function isWoodedTerrain(terrain: string) {
  return terrain === 'f' || terrain === 'j' || terrain === TAIGA || Object.hasOwn(SINGLE_SPECIES, terrain);
}

/** Dessine tout le décor du bloc (x, y) d'un bois : le sol, puis les arbres. */
export function drawForestDecor(context: CanvasRenderingContext2D, terrain: string, x: number, y: number) {
  drawForestFloor(context, terrain, x, y);
  drawForestTrees(context, forestTreesAt(terrain, x, y));
}

/** Dessine le sol du bloc (x, y) d'un bois : un voile vert, en aquarelle seulement. */
export function drawForestFloor(context: CanvasRenderingContext2D, terrain: string, x: number, y: number) {
  if (activeMapStyle.current.id === WASH_STYLE) washUnderTrees(context, x, y, terrain === 'j');
}

/** Les arbres du bloc (x, y) d'une forêt, d'une forêt d'une seule essence, de la taïga ou d'une jungle, du fond vers l'avant. */
export function forestTreesAt(terrain: string, x: number, y: number): ForestTree[] {
  const missingTreeChance = terrain === TAIGA ? TAIGA_MISSING_TREE_CHANCE : MISSING_TREE_CHANCE;
  return placeTrees(x, y, terrain === 'j', missingTreeChance).map((tree) => ({
    ...tree,
    species: speciesOf(terrain, x, y, tree.slot),
    designChoice: randomAt(x, y, 140 + tree.slot),
    mirrorChoice: randomAt(x, y, 150 + tree.slot),
  }));
}

/** Dessine ces arbres, dans leur ordre. */
export function drawForestTrees(context: CanvasRenderingContext2D, trees: ForestTree[]) {
  // Le décor suivant hérite sinon des réglages du pinceau (bouts de trait, couleurs) laissés par les arbres.
  context.save();
  for (const tree of trees) drawTree(context, tree.species, tree.x, tree.y, tree.size, tree);
  context.restore();
}

/** Le rectangle que couvre un arbre, en unités de dessin. */
export function treeBox({ species, x, y, size }: ForestTree): UnitBox {
  const halfWidth = HALF_WIDTHS[species] * size;
  return { left: x - halfWidth, right: x + halfWidth, top: y - TREE_HEIGHT * size, bottom: y };
}

/** Essence d'un arbre du bloc (x, y) selon le terrain. */
function speciesOf(terrain: string, x: number, y: number, slot: number): TreeSpecies {
  if (terrain === 'j') return pickSpecies(JUNGLE_SPECIES, x, y, slot);
  if (terrain === TAIGA) return 'pine';
  return SINGLE_SPECIES[terrain] || pickSpecies(FOREST_SPECIES, x, y, slot);
}

/** Voile vert très léger sous le bois, pour que la forêt se lise comme une masse en aquarelle. */
function washUnderTrees(context: CanvasRenderingContext2D, x: number, y: number, isJungle: boolean) {
  const centerX = x * 16 + 8,
    centerY = y * 16 + 9;
  const gradient = context.createRadialGradient(centerX, centerY, 1, centerX, centerY, 11);
  gradient.addColorStop(0, isJungle ? 'rgba(40,90,50,.22)' : 'rgba(70,110,55,.16)');
  gradient.addColorStop(1, 'rgba(70,110,55,0)');
  context.fillStyle = gradient;
  context.fillRect(centerX - 11, centerY - 11, 22, 22);
}

/** Places des arbres du bloc, triées du fond vers l'avant pour que les plus proches recouvrent les autres. */
function placeTrees(x: number, y: number, isJungle: boolean, missingTreeChance: number): PlacedTree[] {
  const trees: PlacedTree[] = [];
  TREE_SPOTS.forEach(([spotX, spotY], slot) => {
    if (randomAt(x, y, 50 + slot) < missingTreeChance) return;
    trees.push({
      x: x * 16 + spotX + (randomAt(x, y, 10 + slot) - 0.5) * JITTER_X,
      y: y * 16 + spotY + (randomAt(x, y, 20 + slot) - 0.5) * JITTER_Y,
      size: (isJungle ? JUNGLE_TREE_SIZE : FOREST_TREE_SIZE) + randomAt(x, y, 30 + slot) * TREE_SIZE_SPREAD,
      slot,
    });
  });
  return trees.sort((a, b) => a.y - b.y);
}

/** Essence d'un arbre : celle de son bosquet, sauf pour quelques arbres isolés tirés au hasard. */
function pickSpecies<Species>(speciesList: [Species, number][], x: number, y: number, slot: number): Species {
  const isStray = randomAt(x, y, 120 + slot) < STRAY_TREE_CHANCE;
  // Le bruit lisse reste surtout entre 0,2 et 0,8 : on l'étire pour que chaque essence ait sa part.
  const choice = isStray ? randomAt(x, y, 130 + slot) : Math.min(0.999, Math.max(0, (groveNoise(x, y) - 0.2) / 0.6));
  let cumulatedShare = 0;
  for (const [species, share] of speciesList) {
    cumulatedShare += share;
    if (choice < cumulatedShare) return species;
  }
  return speciesList[speciesList.length - 1][0];
}

/** Bruit lisse entre 0 et 1, qui varie lentement d'un bloc à l'autre (interpolation d'une grille grossière). */
function groveNoise(x: number, y: number) {
  const gridX = x / GROVE_SIZE,
    gridY = y / GROVE_SIZE,
    left = Math.floor(gridX),
    top = Math.floor(gridY),
    fractionX = gridX - left,
    fractionY = gridY - top;
  const corner = (cornerX: number, cornerY: number) => randomAt(cornerX, cornerY, 7);
  const upper = corner(left, top) * (1 - fractionX) + corner(left + 1, top) * fractionX,
    lower = corner(left, top + 1) * (1 - fractionX) + corner(left + 1, top + 1) * fractionX;
  return upper * (1 - fractionY) + lower * fractionY;
}
