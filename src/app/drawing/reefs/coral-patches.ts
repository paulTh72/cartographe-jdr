/**
 * coral-patches
 * Le terrain « Récifs » de la carte du monde : un petit massif de coraux sous l'eau par bloc de décor. Les coraux sont
 * ceux du jardin de coraux, sur leur roche.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { randomAt } from '../../core/utils/math.util.js';
import { DesignImages } from '../design-images.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { interpolate } from '../ships/ship-surfaces.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { CORAL_VEIL } from './coral-reefs.js';
import { drawReefBed } from './reef-bed.js';
import { closedCurve } from './reef-shapes.js';
import { reefTonesOf } from './reef-tones.js';
import { drawGlints, drawUnderwater } from './reef-water.js';
import { drawCorals, type PlacedCoral } from './submerged-corals.js';

/** Un massif : contour de sa roche, ses coraux et un reflet de la surface, écrit [x, y, demi-largeur]. */
interface CoralPatch {
  bed: string;
  corals: PlacedCoral[];
  glint: number[];
}

/** Les massifs, tous différents ; ils tiennent dans un bloc de décor. */
const PATCHES: CoralPatch[] = [
  {
    bed: '-17,1 -13,-8 -4,-11 6,-9 15,-6 17,2 10,8 1,7 -7,11 -15,8',
    corals: [
      ['branching', -8, -3, 7, 'red'],
      ['brain', 6, -3, 5.6, 'yellow'],
      ['table', -4, 6, 4.4, 'violet'],
      ['brain', 12, 3, 3, 'pink'],
    ],
    glint: [2, 2, 5],
  },
  {
    bed: '-12,-9 -2,-12 6,-8 9,-1 15,3 12,10 2,11 -6,7 -14,3',
    corals: [
      ['lettuce', -3, -3, 6.8, 'violet'],
      ['branching', 7, 5, 5.4, 'orange'],
      ['brain', -9, 2, 3, 'red'],
      ['brain', 5, -6, 2.6, 'cream'],
    ],
    glint: [-5, 7, 4.8],
  },
  {
    bed: '-18,4 -12,-3 -4,-4 2,-9 12,-9 17,-3 11,2 5,8 -5,9 -13,10',
    corals: [
      ['table', 8, -3, 5.8, 'orange'],
      ['tubes', -8, 3, 4.8, 'yellow'],
      ['brain', 0, 4, 4, 'pink'],
      ['brain', 14, -5, 2.4, 'yellow'],
    ],
    glint: [6, 4, 4.4],
  },
  {
    bed: '-10,-7 0,-10 9,-7 12,1 6,8 -4,9 -11,3',
    corals: [
      ['branching', 0, -1, 7.4, 'pink'],
      ['brain', -7, 4, 3.2, 'orange'],
      ['tubes', 6, 5, 3.4, 'orange'],
    ],
    glint: [-3, -6, 4.8],
  },
  {
    bed: '-16,-6 -8,-10 0,-6 9,-5 17,-1 15,7 5,9 -3,5 -12,4',
    corals: [
      ['brain', -8, -3, 5.4, 'pink'],
      ['branching', 9, 1, 6, 'yellow'],
      ['lettuce', 0, 2, 4.6, 'red'],
      ['brain', -13, 0, 2.6, 'cream'],
    ],
    glint: [4, 6, 5],
  },
];

/** Bloc de décor, en unités de carte, et taille des massifs, la même que celle du jardin de coraux. */
const BLOCK_SIZE = 16;
const DRAWING_SCALE = 0.37;
/** Écart des massifs au milieu de leur bloc. Il reste assez petit pour qu'un massif ne monte pas sur la côte. */
const PLACE_JITTER = { x: 5, y: 9 };
/** Un rang sur deux est décalé dans l'autre sens, pour qu'on ne voie pas de colonnes. */
const ROW_SHIFT = 2.5;
/** Part des blocs laissés vides : l'eau respire. */
const EMPTY_BLOCK_SHARE = 0.3;
/** Taille d'un massif, au plus petit et au plus grand. */
const SMALLEST_PATCH = 0.72;
const LARGEST_PATCH = 1.12;
/** Suite de nombres fixe du premier massif. */
const FIRST_SEED = 340;
const FRAME = { left: 22, right: 22, above: 17, below: 17 };
const MAX_IMAGES = 20;
/** Rangs des tirages d'un bloc : place, massif, sens, bloc vide et taille. */
const DRAW_RANKS = { x: 50, y: 51, patch: 52, mirror: 53, empty: 54, size: 55 };

const patchImages = new DesignImages(FRAME, MAX_IMAGES);

/** Massif de coraux d'un bloc de décor du terrain « Récifs ». */
export function drawCoralPatch(context: CanvasRenderingContext2D, blockX: number, blockY: number) {
  const draw = (rank: number) => randomAt(blockX, blockY, rank);
  if (draw(DRAW_RANKS.empty) < EMPTY_BLOCK_SHARE) return;
  const style = activeMapStyle.current,
    index = Math.floor(draw(DRAW_RANKS.patch) * PATCHES.length),
    rowShift = blockY % 2 ? ROW_SHIFT : -ROW_SHIFT;
  const design = {
    key: [index, style.id].join('/'),
    // la plume a sa propre suite de nombres
    seed: 0,
    draw: ({ context: image }: { context: CanvasRenderingContext2D }) => {
      const pen = new SettlementPen(image, shipStyleFor(style), FIRST_SEED + index),
        tones = reefTonesOf(style),
        { bed, corals, glint } = PATCHES[index];
      drawUnderwater(pen, tones, CORAL_VEIL, () => {
        drawReefBed(pen, tones, closedCurve(bed), 30);
        drawCorals(pen, corals);
      });
      drawGlints(pen, [glint]);
    },
  };
  patchImages.draw(context, design, {
    x: (blockX + 0.5) * BLOCK_SIZE + rowShift + (draw(DRAW_RANKS.x) - 0.5) * PLACE_JITTER.x,
    y: (blockY + 0.5) * BLOCK_SIZE + (draw(DRAW_RANKS.y) - 0.5) * PLACE_JITTER.y,
    scale: DRAWING_SCALE * interpolate(SMALLEST_PATCH, LARGEST_PATCH, draw(DRAW_RANKS.size)),
    mirrored: draw(DRAW_RANKS.mirror) < 0.5,
  });
}
