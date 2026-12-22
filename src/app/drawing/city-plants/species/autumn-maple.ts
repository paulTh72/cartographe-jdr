/**
 * autumn-maple
 * L'érable d'automne de DnD peint, orange, rouge ou jaune, avec des feuilles en étoile sur le dessus.
 */
import { TAU } from '../../../core/constants.js';
import { leafTone } from '../../forest/trees/tree-pen.js';
import { BROADLEAF_LAYOUTS, lightAt, OPEN_LAYOUT } from '../foliage/clump-layouts.js';
import { drawCrown } from '../foliage/crown.js';
import { scatterOnClumps } from '../foliage/fruits-and-flowers.js';
import { tones } from '../plant-palettes.js';
import type { PlantPen } from '../plant-pen.js';

/** Couleurs de chaque modèle, et sa couronne. */
const MAPLES = [
  { leafTones: tones('#ffb648', '#e0702c', '#97362a'), layout: 1 },
  { leafTones: tones('#f7805a', '#c63c33', '#7c1f33'), layout: OPEN_LAYOUT },
  { leafTones: tones('#ffdb5c', '#eba32c', '#a85f24'), layout: 0 },
];
/** Feuilles en étoile posées sur la couronne, et leur écart. */
const STAR_LEAVES = 16;
const STAR_LEAF_GAP = 2.2;
/** Les cinq lobes d'une feuille d'érable : direction et longueur. */
const LEAF_LOBES = [
  [0, 1.35],
  [0.95, 1.05],
  [-0.95, 1.05],
  [1.9, 0.7],
  [-1.9, 0.7],
];

/** Dessine un érable. */
export function drawAutumnMaple(pen: PlantPen, variant: number) {
  const { leafTones, layout } = MAPLES[variant],
    clumps = BROADLEAF_LAYOUTS[layout],
    isOpen = layout === OPEN_LAYOUT;
  drawCrown(pen, { style: 'dnd_atlas', clumps, leafTones, reach: 9.5, shadowDistance: 1.5, isOpen });
  for (const spot of scatterOnClumps(pen, clumps, STAR_LEAVES, STAR_LEAF_GAP)) {
    const angle = pen.random() * TAU,
      color = leafTone(leafTones, lightAt(spot[0], spot[1], 9) + 0.32);
    for (const [turn, length] of LEAF_LOBES) pen.leaf(spot, angle + turn, { length, widthShare: 0.34, color });
  }
}
