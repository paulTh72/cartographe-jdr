/**
 * biome-ground
 * Couleur du sol des biomes (collines, volcans, canyons, savane, déserts) : la couleur du terrain, nuancée par de
 * grandes nappes d'une seconde teinte. C'est elle qui fait reconnaître le biome ; les dessins posés dessus sont rares.
 */
import { appState } from '../core/state.js';
import { toRGB } from '../core/render-style.js';
import { fractalNoise } from '../core/utils/math.util.js';
import { BiomeLetter, CANYON, DESERT, HILLS, SAVANNA, VOLCANO } from '../drawing/biomes/biome-models.js';
import { biomePaletteFor, mixColors } from '../drawing/biomes/biome-tones.js';

/** Les nappes d'un biome : leur teinte (en aquarelle), leur force au plus fort, leur largeur et leur hauteur en blocs. */
interface GroundPatches {
  tint: string;
  strength: number;
  width: number;
  height: number;
}

const GROUND_PATCHES: Record<BiomeLetter, GroundPatches> = {
  // herbe plus grasse dans les creux
  [HILLS]: { tint: '#8fa35c', strength: 0.5, width: 5, height: 3 },
  // cendre rougie par la chaleur
  [VOLCANO]: { tint: '#8a4a38', strength: 0.45, width: 4, height: 3 },
  // longues bandes de roche foncée
  [CANYON]: { tint: '#a34f30', strength: 0.5, width: 8, height: 1.4 },
  // herbe brûlée par le soleil
  [SAVANNA]: { tint: '#b98a3a', strength: 0.45, width: 6, height: 3.5 },
  // sable plus ocre, en longues nappes couchées par le vent
  [DESERT]: { tint: '#dca955', strength: 0.5, width: 9, height: 2.5 },
};
const PATCH_NOISE_SEED = 919;
/** Contraste du bruit : plus grand, plus les nappes ont un bord net. */
const PATCH_CONTRAST = 2.4;

/** Prépare la couleur du sol d'un biome dans le style courant : une fonction qui la donne pour chaque case. */
export function biomeGroundPainter(biome: BiomeLetter): (cellX: number, cellY: number) => number[] {
  const patches = GROUND_PATCHES[biome],
    { ground, tone } = biomePaletteFor(biome, patches.tint),
    base = toRGB(ground),
    patchColor = toRGB(mixColors(ground, tone(patches.tint), patches.strength)),
    cellsPerBlock = Math.max(1, 16 / appState.cellSize);
  return (cellX, cellY) => {
    const noise = fractalNoise(
        cellX / (patches.width * cellsPerBlock),
        cellY / (patches.height * cellsPerBlock),
        PATCH_NOISE_SEED,
      ),
      cover = Math.max(0, Math.min(1, 0.5 + (noise - 0.5) * PATCH_CONTRAST));
    return base.map((channel, i) => channel + (patchColor[i] - channel) * cover);
  };
}
