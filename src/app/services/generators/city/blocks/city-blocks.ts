/**
 * city-blocks
 * Génération d'une ville : les îlots serrés, à la place des maisons séparées (city-houses).
 * Étapes : trouver le sol libre entre les rues (block-ground), le couper en îlots par des ruelles (block-cutting),
 * tracer leur contour (block-outline), puis les poser. Une ville peu peuplée laisse des îlots vides.
 */
import { round1 } from '../../../../core/utils/math.util.js';
import { orientedBoxOf, polygonCenter } from '../../../../core/utils/polygon.util.js';
import { CITY_BLOCK_TYPE, type CityBlockKind } from '../../../../models/city-block.model.js';
import { CITY_MARKS } from '../../../../models/city-automation.model.js';
import { buildingRectanglesOf } from '../city-building-footprints.js';
import type { CityGen } from '../city-context.js';
import { cutIntoBlocks } from './block-cutting.js';
import { findBlockGround } from './block-ground.js';
import { traceBlockOutline } from './block-outline.js';

/** Surface d'un îlot de chaque sorte, en unités de dessin au carré : une cour demande de la place. */
const BLOCK_AREA: Record<CityBlockKind, number> = { toits: 675, grave: 500, cour: 1950 };

/** Couvre la ville d'îlots de cette sorte. */
export function placeCityBlocks(c: CityGen, blockKind: CityBlockKind) {
  const ground = findBlockGround(c),
    // une ville très peuplée a des maisons, donc des îlots, plus petits
    blockArea = BLOCK_AREA[blockKind] * c.population.fillHouseScale ** 2;
  for (const piece of cutIntoBlocks(ground, blockArea, c.rand)) {
    const isEmpty = c.rand() < c.population.emptyBlockShare,
      outline = traceBlockOutline(ground, piece);
    if (outline && !isEmpty) addBlock(c, outline, blockKind);
  }
}

/** Pose un îlot, et note sa place pour ce qui sera posé ensuite. */
function addBlock(c: CityGen, outline: number[][], blockKind: CityBlockKind) {
  const [centerX, centerY] = polygonCenter(outline).map(round1),
    footprint = orientedBoxOf(outline).length / 2,
    block = c.addItem(CITY_BLOCK_TYPE, centerX, centerY, 0, 1, footprint);
  Object.assign(block, {
    outline: outline.map(([x, y]) => [round1(x - centerX), round1(y - centerY)]),
    blockKind,
    auto: CITY_MARKS.house,
  });
  c.footprintRectangles[c.footprintRectangles.length - 1] = buildingRectanglesOf(block);
}
