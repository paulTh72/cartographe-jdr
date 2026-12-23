/**
 * marsh-swatch
 * La vignette d'un marais (boutons du panneau, légende) : un petit bout de grand marais, choisi pour montrer
 * à la fois son eau et ses plantes.
 */
import { CYPRESS_SWAMP, MANGROVE, type MarshLetter, PEAT_BOG, REED_MARSH } from '../../models/terrain.model.js';
import { paintMarshGround } from './marsh-ground.js';
import { BLOCK_UNITS, plantMarsh } from './marsh-planting.js';
import { drawMarshPlant } from './marsh-plants.js';
import { shapeMarsh } from './marsh-shape.js';
import { marshPlantTones, marshTonesFor } from './marsh-tones.js';

/** Coin du bout de marais montré par chaque vignette, en blocs. */
const SWATCH_CORNERS: Record<MarshLetter, [number, number]> = {
  [REED_MARSH]: [26, 16],
  [PEAT_BOG]: [16, 33],
  [CYPRESS_SWAMP]: [25, 6],
  [MANGROVE]: [16, 7],
};
/** Blocs calculés autour de la vignette, pour les plantes qui y débordent. */
const MARGIN_BLOCKS = 1;

/** Dessine une vignette de `columns` × `rows` blocs du marais `letter`, le coin en (0, 0). */
export function drawMarshSwatch(c: CanvasRenderingContext2D, letter: MarshLetter, columns: number, rows: number) {
  const [cornerX, cornerY] = SWATCH_CORNERS[letter],
    firstColumn = cornerX - MARGIN_BLOCKS,
    firstRow = cornerY - MARGIN_BLOCKS,
    size = { columns: columns + 2 * MARGIN_BLOCKS, rows: rows + 2 * MARGIN_BLOCKS },
    shape = shapeMarsh({ letter, firstColumn, firstRow, ...size, cellUnits: BLOCK_UNITS, contains: () => true }),
    blocks: [number, number][] = [];
  for (let y = 0; y < size.rows; y++)
    for (let x = 0; x < size.columns; x++) blocks.push([firstColumn + x, firstRow + y]);
  const plantTones = marshPlantTones(),
    box = {
      left: cornerX * BLOCK_UNITS,
      top: cornerY * BLOCK_UNITS,
      right: (cornerX + columns) * BLOCK_UNITS,
      bottom: (cornerY + rows) * BLOCK_UNITS,
    };
  c.save();
  c.translate(-box.left, -box.top);
  paintMarshGround(c, { letter, shape, tones: marshTonesFor(letter), plantTones }, box);
  const plants = plantMarsh(letter, shape, blocks).sort((first, second) => first.y - second.y);
  for (const plant of plants) drawMarshPlant(c, plant, plantTones);
  c.restore();
}
