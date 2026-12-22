/**
 * plant-image
 * Un arbre ou un buisson posé sur un plan de ville. Son modèle suit la variante enregistrée de l'élément, et son dessin
 * est gardé en mémoire comme celui des maisons (building-images). Il reste droit même si l'élément est tourné ou
 * retourné : vu du dessus, seule la lumière dit où est le haut.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { MapItem } from '../../models/map.model.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import {
  BUSHES_BY_STYLE,
  type PlantDesign,
  type StyleTrees,
  TREES_BY_STYLE,
  type TreeSpecies,
} from './plant-designs.js';
import { PLANT_PALETTES, type PlantStyle } from './plant-palettes.js';
import { PlantPen } from './plant-pen.js';

/** Demi-côtés des images, ombre comprise. */
const TREE_BOX: ImageBox = { halfWidth: 13, halfHeight: 13 };
const BUSH_BOX: ImageBox = { halfWidth: 8.5, halfHeight: 8.5 };
/** Chances de chaque essence, sur huit : surtout des feuillus, et peu d'arbres propres au style. */
const SPECIES_CHANCES: [TreeSpecies, number][] = [
  ['broadleaf', 3],
  ['conifer', 2],
  ['fruitTree', 2],
  ['signature', 1],
];
const TOTAL_CHANCES = SPECIES_CHANCES.reduce((total, [, chances]) => total + chances, 0);
/** Variante d'un élément enregistré sans la sienne. */
const DEFAULT_VARIANT = 0;

/** L'arbre d'un plan de ville. */
export const treeAsset = {
  n: 'Arbre',
  r: 10,
  d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => {
    const style = plantStyle(),
      { species, share } = pickSpecies(item?.v || DEFAULT_VARIANT);
    drawPlant(context, style, species, TREES_BY_STYLE[style][species], share, TREE_BOX);
  },
};

/** Le buisson d'un plan de ville. */
export const bushAsset = {
  n: 'Buisson',
  r: 6,
  d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => {
    const style = plantStyle();
    drawPlant(context, style, 'bush', BUSHES_BY_STYLE[style], item?.v || DEFAULT_VARIANT, BUSH_BOX);
  },
};

/** Le style de la carte ouverte, ou l'aquarelle s'il n'a pas de plantes à lui. */
const plantStyle = (): PlantStyle =>
  activeMapStyle.current.id in PLANT_PALETTES ? (activeMapStyle.current.id as PlantStyle) : 'aquarelle';

/** L'essence désignée par une variante (de 0 à 1), et ce qui reste de la variante pour choisir le modèle. */
function pickSpecies(variant: number): { species: keyof StyleTrees; share: number } {
  let rest = (variant % 1) * TOTAL_CHANCES;
  for (const [species, chances] of SPECIES_CHANCES) {
    if (rest < chances) return { species, share: rest / chances };
    rest -= chances;
  }
  return { species: 'broadleaf', share: 0 };
}

/** Dessine au centre du repère le modèle désigné par `share` (de 0 à 1). */
function drawPlant(
  context: CanvasRenderingContext2D,
  style: PlantStyle,
  plantKey: string,
  designs: PlantDesign[],
  share: number,
  box: ImageBox,
) {
  const model = Math.floor(share * designs.length) % designs.length,
    { a, b, e, f } = context.getTransform(),
    scale = Math.hypot(a, b);
  context.save();
  context.setTransform(scale, 0, 0, scale, e, f);
  drawBuildingImage(context, `${plantKey}/${model}`, box, (imageContext) => {
    paintPlantDesign(imageContext, style, designs[model]);
  });
  context.restore();
}

/** Peint un modèle de plante autour de l'origine, sans passer par l'image gardée en mémoire. */
export function paintPlantDesign(
  context: CanvasRenderingContext2D,
  style: PlantStyle,
  { draw, seed, skippedNumbers = 0 }: PlantDesign,
) {
  const random = plantSequence(seed);
  for (let i = 0; i < skippedNumbers; i++) random();
  draw(new PlantPen(context, random, PLANT_PALETTES[style]));
}

/** Suite fixe de nombres entre 0 et 1 : c'est celle des planches validées, un modèle garde donc ses détails. */
function plantSequence(seed: number): () => number {
  let current = (seed * 7919 + 13) % 2147483647;
  const next = () => (current = (current * 16807) % 2147483647) / 2147483647;
  // les premiers nombres de deux graines voisines se ressemblent : on les saute
  for (let i = 0; i < 4; i++) next();
  return next;
}
