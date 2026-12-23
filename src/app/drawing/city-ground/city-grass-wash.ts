/**
 * city-grass-wash
 * Herbe des plans de ville sans cases : chaque case d'herbe est peinte d'une teinte unie, puis un lavis
 * continu passe par-dessus, plus sombre ici, plus clair là, en grandes taches qui ignorent la grille.
 * Le lavis se calcule une fois pour toute la carte (une valeur par case, adoucie en l'agrandissant) :
 * redessiner une partie de la carte le reprend tel quel, sans raccord visible.
 */
import { appState } from '../../core/state.js';
import { cityTerrainColor, toRGB } from '../../core/render-style.js';
import { fractalNoise } from '../../core/utils/math.util.js';
import { CITY_TERRAINS, PAVING_LETTERS } from '../../models/terrain.model.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Lettres enregistrées de l'herbe, des jardins et des champs (voir CITY_TERRAINS). */
const GRASS = 'g';
const GARDEN = 'k';
const FIELDS = 'f';
const BEATEN_EARTH = 'd';
const SAND = 's';
const WATER = 'e';
/**
 * Terrains de ville qui reçoivent le lavis : l'herbe, les jardins, l'herbe sous les champs, et l'herbe peinte
 * d'abord sous la terre battue, le sable, l'eau et les pavages (city-ground), là où leur contour lisse laisse voir la case.
 */
const WASHED_TERRAINS = new Set([GRASS, GARDEN, FIELDS, BEATEN_EARTH, SAND, WATER, ...PAVING_LETTERS]);
/** Largeur des taches du lavis, en cases : plus grand, des nappes plus larges. */
const WASH_SPOT_SIZE_IN_CELLS = 9;
/** Opacité du lavis au plus fort de ses taches claires ou sombres. */
const WASH_MAX_OPACITY = 0.42;
/** Écart du bruit autour de sa moyenne qui donne l'opacité la plus forte : plus petit, des taches plus franches. */
const NOISE_SPREAD = 0.22;
/** Assombrissement des taches sombres et éclaircissement des taches claires, par rapport à l'herbe. */
const DARK_SPOT_SHADE = 0.22;
const LIGHT_SPOT_SHADE = 0.3;
/** Graine du bruit du lavis (fixe : une même carte a toujours le même lavis). */
const WASH_NOISE_SEED = 4721;

let cachedWash: { key: string; canvas: HTMLCanvasElement } | null = null;

/** Tons sombre et clair du lavis, tirés de la couleur de l'herbe du style courant. */
function washTones(): { dark: number[]; light: number[] } {
  const grass = toRGB(cityTerrainColor(GRASS, CITY_TERRAINS.g.c));
  return {
    dark: grass.map((channel) => channel * (1 - DARK_SPOT_SHADE)),
    light: grass.map((channel) => channel + (255 - channel) * LIGHT_SPOT_SHADE),
  };
}

/** Le lavis de toute la carte : un pixel par case, transparent hors de l'herbe. */
function buildGrassWash(cells: string[], width: number, height: number): HTMLCanvasElement {
  const canvas = createMemoryCanvas();
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(width, height);
  const { dark, light } = washTones();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!WASHED_TERRAINS.has(cells[y * width + x])) continue;
      const noise = fractalNoise(x / WASH_SPOT_SIZE_IN_CELLS, y / WASH_SPOT_SIZE_IN_CELLS, WASH_NOISE_SEED) - 0.5;
      const tone = noise > 0 ? dark : light;
      const opacity = Math.min(1, Math.abs(noise) / NOISE_SPREAD) * WASH_MAX_OPACITY;
      const offset = (y * width + x) * 4;
      image.data.set([tone[0], tone[1], tone[2], Math.round(opacity * 255)], offset);
    }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Peint le lavis de l'herbe sur toute la carte de ville (le dessin est déjà coupé à la partie redessinée). */
export function paintCityGrassWash(context: CanvasRenderingContext2D) {
  const cityMap = appState.currentMap;
  const key = cityMap.style + '|' + cityMap.w + '|' + cityMap.cells.join('');
  if (cachedWash?.key !== key) cachedWash = { key, canvas: buildGrassWash(cityMap.cells, cityMap.w, cityMap.h) };
  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(cachedWash.canvas, 0, 0, cityMap.w * appState.cellSize, cityMap.h * appState.cellSize);
  context.restore();
}
