/**
 * covered-ground
 * Le sol que les habitants ont aménagé (places, pavés, champs, jardins) : les courbes de niveau passent dessous.
 * Elles sont tracées pixel par pixel sur le terrain déjà peint ; ce masque dit donc où ne pas les tracer.
 */
import { appState } from '../../core/state.js';
import { CROPS, isSquarePaving } from '../../models/terrain.model.js';
import { pavingOutlines } from '../city-ground/city-pavings.js';

/** Pavés (lettre enregistrée dans les cartes). */
const COBBLES = 'c';
/** Les parcelles débordent un peu de leurs cases : le masque aussi, en unités de plan. */
const CROPS_OVERFLOW = 4;

/** Le rectangle de pixels du canevas du terrain que l'on ombre. */
export interface PixelBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Part couverte de chaque pixel de `box` (0 à 255), lue dans le quatrième nombre de chaque pixel ;
 * null si la carte n'a aucun sol aménagé.
 */
export function coveredGroundPixels({ left, top, width, height }: PixelBox): Uint8ClampedArray | null {
  const { cells, w: columns } = appState.currentMap,
    { cellSize, terrainScale } = appState,
    isCrop = (terrain: string) => CROPS.includes(terrain),
    isCovered = (terrain: string) => terrain === COBBLES || isCrop(terrain) || isSquarePaving(terrain);
  if (!cells.some(isCovered)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.setTransform(terrainScale, 0, 0, terrainScale, -left, -top);
  for (const outline of pavingOutlines()) context.fill(outline, 'evenodd');
  cells.forEach((terrain: string, cell: number) => {
    if (!isCovered(terrain)) return;
    const margin = isCrop(terrain) ? CROPS_OVERFLOW : 0,
      side = cellSize + 2 * margin;
    context.fillRect((cell % columns) * cellSize - margin, Math.floor(cell / columns) * cellSize - margin, side, side);
  });
  return context.getImageData(0, 0, width, height).data;
}
