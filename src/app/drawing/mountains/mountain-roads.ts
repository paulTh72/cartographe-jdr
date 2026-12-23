/**
 * mountain-roads
 * Dit si une route passe sur une montagne : la route, dessinée après elle, lui couperait les flancs ou la cime.
 */
import type { RoadPointsIn } from '../biomes/biome-landmarks.js';
import { MOUNTAIN_MODELS } from './models/mountain-models.js';
import { crestYAt } from './models/mountain-relief.js';

/** Une montagne posée ou à l'essai : son modèle, son pied (unités de carte) et son échelle. */
interface StandingMountain {
  modelIndex: number;
  x: number;
  y: number;
  scale: number;
}

/** Hauteur gardée libre au-dessus de la crête, en unités de carte : la demi-largeur d'une route. */
const CREST_CLEARANCE = 2;

/** Étendue de chaque modèle, en unités de dessin. */
const MODEL_EXTENTS = MOUNTAIN_MODELS.map(({ masses }) => {
  const points = masses.flatMap(({ crest }) => crest),
    across = points.map(([x]) => x);
  return {
    left: Math.min(...across),
    right: Math.max(...across),
    height: Math.max(...points.map(([, height]) => height)),
  };
});

/** Une route passe-t-elle sur la montagne ? Derrière ses épaules ou devant son pied, elle ne la touche pas. */
export function isMountainOnRoad(roadPointsIn: RoadPointsIn, { modelIndex, x, y, scale }: StandingMountain): boolean {
  const { left, right, height } = MODEL_EXTENTS[modelIndex],
    nearby = roadPointsIn({ left: x + left * scale, right: x + right * scale, top: y - height * scale, bottom: y });
  return nearby.some(([roadX, roadY]) =>
    MOUNTAIN_MODELS[modelIndex].masses.some(
      // la crête est écrite en [x, hauteur] : `crestYAt` rend donc ici sa hauteur
      ({ crest }) => y - roadY <= crestYAt(crest, (roadX - x) / scale) * scale + CREST_CLEARANCE,
    ),
  );
}
