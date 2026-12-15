/**
 * farms
 * Les trois fermes de la carte du monde, dessinées une fois pour toutes :
 *  - la longère : longue maison au toit de chaume, une botte de foin et un chêne ;
 *  - la cour : grange en planches derrière, maison à colombages devant, clôture et foin ;
 *  - la ferme aux champs : petite maison devant trois champs en losange et un peuplier.
 */
import { createVariantRandom } from '../grass/grass-brush.js';
import type { CountrysideTones } from './countryside-tones.js';
import { drawBuilding, drawFarmTree, drawFence, drawField, drawHaystack } from './farm-buildings.js';

/** Graine figée de chaque ferme : ses brins de chaume et de foin sont toujours les mêmes. */
const LONGHOUSE_SEED = 7101;
const COURTYARD_SEED = 7202;
const FIELDS_SEED = 7303;

/** La longère. */
function drawLonghouse(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(LONGHOUSE_SEED);
  drawField(
    c,
    tones,
    [
      [1, 0.5],
      [11, 0.5],
      [13, -3],
      [3.5, -3],
    ],
    tones.wheat,
    6,
  );
  drawFarmTree(c, 'oak', -10.5, 3.5, 3);
  drawBuilding(c, tones, random, {
    x: -7,
    y: 5,
    length: 10.5,
    wallHeight: 3.2,
    roofHeight: 3.8,
    depth: 3.2,
    walls: tones.wall,
    roof: tones.thatch,
    roofKind: 'thatch',
    door: 'cottage',
    windows: 2,
    chimney: true,
  });
  drawHaystack(c, tones, random, 8.5, 5.5, 2);
}

/** La cour : grange et maison. */
function drawCourtyard(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(COURTYARD_SEED);
  drawBuilding(c, tones, random, {
    x: -3.5,
    y: 0.5,
    length: 9,
    wallHeight: 4,
    roofHeight: 3.6,
    depth: 3.6,
    walls: tones.wood,
    roof: tones.thatch,
    roofKind: 'thatch',
    door: 'barn',
    windows: 0,
    facing: 'planks',
  });
  drawHaystack(c, tones, random, 9, 2.5, 1.7);
  drawBuilding(c, tones, random, {
    x: -10,
    y: 5.5,
    length: 6.5,
    wallHeight: 3.4,
    roofHeight: 3.2,
    depth: 3,
    walls: tones.wall,
    roof: tones.tile,
    roofKind: 'tile',
    door: 'cottage',
    windows: 1,
    facing: 'timber',
    chimney: true,
  });
  drawFence(c, tones, [-1.5, 6.5], [10, 5], 6);
}

/** La ferme aux champs. */
function drawFieldFarm(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(FIELDS_SEED);
  drawField(
    c,
    tones,
    [
      [-13, -1],
      [-5, -1],
      [-3, -5],
      [-10.5, -5],
    ],
    tones.meadow,
    5,
  );
  drawField(
    c,
    tones,
    [
      [-4.5, -1],
      [4, -1],
      [6, -5],
      [-2.5, -5],
    ],
    tones.wheat,
    6,
  );
  drawField(
    c,
    tones,
    [
      [4.5, -1],
      [12, -1],
      [13.5, -5],
      [6.5, -5],
    ],
    tones.wood,
    7,
  );
  drawBuilding(c, tones, random, {
    x: -4,
    y: 5,
    length: 7,
    wallHeight: 3.4,
    roofHeight: 3.4,
    depth: 3,
    walls: tones.wall,
    roof: tones.tile,
    roofKind: 'tile',
    door: 'cottage',
    windows: 1,
    chimney: true,
  });
  drawFarmTree(c, 'poplar', 7.5, 5, 2.6);
  drawFence(c, tones, [-11, 4], [-5.5, 5], 4);
}

/** Les trois fermes, dans l'ordre de la planche. */
export const FARM_VARIANTS = [drawLonghouse, drawCourtyard, drawFieldFarm];
