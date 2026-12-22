/**
 * graveyard-plants
 * Les arbres et les buissons d'un cimetière : ceux des plans de ville (city-plants), en plus petit.
 */
import {
  BUSHES_BY_STYLE,
  type PlantDesign,
  TREES_BY_STYLE,
  type TreeSpecies,
} from '../../city-plants/plant-designs.js';
import { paintPlantDesign } from '../../city-plants/plant-image.js';
import { PLANT_PALETTES } from '../../city-plants/plant-palettes.js';
import { type BarkTones, drawBareTree } from '../../city-plants/species/bare-tree.js';
import type { TradeHouseScene } from '../../trade-houses/trade-house-scene.js';

/** D'où vient la lumière dans le dessin d'une plante : d'en haut à gauche. */
const PLANT_LIGHT_ANGLE = Math.atan2(-1, -1);
/** Graine de l'arbre mort : celle de l'arbre nu de Brigandine. */
const DEAD_TREE_SEED = 308;

/** Ajoute une plante, tournée pour que sa lumière soit celle du plan. */
function addPlant(scene: TradeHouseScene, x: number, y: number, size: number, design: PlantDesign) {
  const { pen, look } = scene;
  scene.addDetail(() => {
    const { context, light } = pen;
    context.save();
    context.translate(x, y);
    context.rotate(Math.atan2(light[1], light[0]) - PLANT_LIGHT_ANGLE);
    context.scale(size, size);
    paintPlantDesign(context, look.graveyard.plantStyle, design);
    context.restore();
  });
}

/** Ajoute un arbre du style ; `size` est en part de la taille d'un arbre de plan de ville. */
export function addGraveyardTree(
  scene: TradeHouseScene,
  x: number,
  y: number,
  size: number,
  species: TreeSpecies,
  model: number,
) {
  const designs = TREES_BY_STYLE[scene.look.graveyard.plantStyle][species];
  addPlant(scene, x, y, size, designs[model % designs.length]);
}

/** Ajoute un buisson du style. */
export function addGraveyardBush(scene: TradeHouseScene, x: number, y: number, size: number, model: number) {
  addPlant(scene, x, y, size, BUSHES_BY_STYLE[scene.look.graveyard.plantStyle][model]);
}

/** Ajoute un arbre mort, du bois des arbres du style. */
export function addDeadTree(scene: TradeHouseScene, x: number, y: number, size: number) {
  const { light, mid } = PLANT_PALETTES[scene.look.graveyard.plantStyle].wood,
    bark: BarkTones = { branch: mid, highlight: light, trunk: light };
  addPlant(scene, x, y, size, { draw: (pen) => drawBareTree(pen, 0, bark), seed: DEAD_TREE_SEED });
}
