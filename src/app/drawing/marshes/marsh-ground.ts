/**
 * marsh-ground
 * Peint la terre et l'eau d'un marais, sous ses plantes.
 * Étapes : terre détrempée et vase autour de l'eau, herbe rase et traits de vase, eau et ses creux, ombre de la berge,
 * reflets, puis rive à la plume.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { MANGROVE, type MarshLetter, PEAT_BOG } from '../../models/terrain.model.js';
import { drawGrassTick, foldLine } from '../biomes/biome-brush.js';
import { createVariantRandom } from '../grass/grass-brush.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { BLOCK_UNITS } from './marsh-planting.js';
import type { MarshShape } from './marsh-shape.js';
import type { MarshPlantTones, MarshTones } from './marsh-tones.js';
import { smoothNoise } from './marsh-water.js';

/** Rectangle à peindre, en unités de décor. */
export interface UnitBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Force de chaque couche de terre détrempée et d'eau profonde ; les couches s'ajoutent. */
const SOAKED_LAYER_OPACITY = 0.14;
const DEEP_LAYER_OPACITY = 0.45;
/** Force de la vase au bord de l'eau. */
const MUD_OPACITY = 0.6;
/** Brins ou traits de vase proposés par bloc, et bruit sous lequel la terre reste nue. */
const GROUND_MARKS_PER_BLOCK = 5;
const BARE_GROUND_THRESHOLD = 0.48;
/** Niveau d'eau et distance au bord où l'herbe rase s'arrête. */
const DRY_GROUND_LEVEL = -1.3;
const GROUND_EDGE_DISTANCE = 3;
/** Niveau du réglage « Herbes des plaines » à partir duquel les marais ont toute leur herbe rase (à 0, aucune). */
const FULL_GRASS_AMOUNT = 3;
const RIPPLES_PER_BLOCK = 7;
/** Une ride ne se pose qu'au-dessus de ce niveau, avec ses deux bouts dans l'eau. */
const RIPPLE_LEVEL = 0.85;
const RIPPLE_END_LEVEL = 0.3;
/** La berge du haut porte son ombre sur l'eau : décalage et force. */
const BANK_SHADOW: Point = [0.25, 0.95];
const BANK_SHADOW_STRENGTH = 0.32;
/** Largeur du trait de rive : épais sous la berge du haut, fin en bas. */
const SHORE_WIDTH = 0.62;
const MIN_SHORE_WIDTH = 0.1;
/** Sous ce bruit, la rive du bas s'interrompt. */
const SHORE_GAP_THRESHOLD = 0.3;
/** Débord ajouté autour du rectangle pour l'ombre de la berge. */
const FAR_AWAY = 40;
const SEEDS = { ground: 451, ripple: 471, shore: 77, grass: 90 };

/** Ce qu'il faut pour peindre le sol d'un marais. */
export interface MarshGround {
  letter: MarshLetter;
  shape: MarshShape;
  tones: MarshTones;
  plantTones: MarshPlantTones;
}

/** Peint la terre et l'eau du marais dans le rectangle `box`. */
export function paintMarshGround(c: CanvasRenderingContext2D, ground: MarshGround, box: UnitBox) {
  const { shape, tones } = ground;
  fillLayers(c, shape.soaked, tones.mud, SOAKED_LAYER_OPACITY);
  c.globalAlpha = MUD_OPACITY;
  traceContours(c, shape.mud);
  c.fillStyle = tones.mud;
  c.fill('evenodd');
  c.globalAlpha = 1;
  forEachBlock(box, (blockX, blockY) => drawGroundMarks(c, ground, blockX, blockY));
  traceContours(c, shape.water);
  c.fillStyle = tones.water;
  c.fill('evenodd');
  c.save();
  c.clip('evenodd');
  fillLayers(c, shape.deep, tones.deepWater, DEEP_LAYER_OPACITY);
  shadeUnderBank(c, shape.water, tones.ripple, box);
  forEachBlock(box, (blockX, blockY) => drawRipples(c, ground, blockX, blockY));
  c.restore();
  for (const contour of shape.water) inkShore(c, contour, tones.shore, box);
}

/** Commence un chemin avec tous les contours. */
function traceContours(c: CanvasRenderingContext2D, contours: Point[][]) {
  c.beginPath();
  for (const contour of contours) {
    contour.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }
}

/** Remplit une couche par niveau, l'une sur l'autre : elles s'ajoutent vers le milieu, et le bord est fondu. */
function fillLayers(c: CanvasRenderingContext2D, layers: Point[][][], color: string, opacity: number) {
  c.save();
  c.globalAlpha = opacity;
  c.fillStyle = color;
  for (const contours of layers) {
    traceContours(c, contours);
    c.fill('evenodd');
  }
  c.restore();
}

function forEachBlock(box: UnitBox, work: (blockX: number, blockY: number) => void) {
  for (let blockY = Math.floor(box.top / BLOCK_UNITS); blockY <= Math.floor(box.bottom / BLOCK_UNITS); blockY++)
    for (let blockX = Math.floor(box.left / BLOCK_UNITS); blockX <= Math.floor(box.right / BLOCK_UNITS); blockX++)
      work(blockX, blockY);
}

/** Place tirée au hasard dans un bloc. */
const spotInBlock = (blockX: number, blockY: number, seed: number): Point => [
  (blockX + randomAt(blockX, blockY, seed)) * BLOCK_UNITS,
  (blockY + randomAt(blockX, blockY, seed + 100)) * BLOCK_UNITS,
];

/** Herbe rase et traits de vase d'un bloc, par plaques. */
function drawGroundMarks(c: CanvasRenderingContext2D, ground: MarshGround, blockX: number, blockY: number) {
  const { letter, plantTones, shape, tones } = ground,
    grassShare = currentMapLayout().grassAmount / FULL_GRASS_AMOUNT,
    grass = letter === PEAT_BOG ? plantTones.heath : letter === MANGROVE ? plantTones.sprout : plantTones.sedge;
  for (let mark = 0; mark < GROUND_MARKS_PER_BLOCK; mark++) {
    const [x, y] = spotInBlock(blockX, blockY, SEEDS.ground + mark);
    if (shape.depthAt(x, y) < GROUND_EDGE_DISTANCE || shape.waterAt(x, y) > DRY_GROUND_LEVEL) continue;
    if (smoothNoise(x / 11, y / 11, SEEDS.grass) < BARE_GROUND_THRESHOLD) continue;
    // la vase de la mangrove est presque nue
    if (mark % 3 === 0 || (letter === MANGROVE && mark % 3 === 1)) {
      foldLine(c, [x - 1.6, y, x, y + 0.35, x + 1.8, y - 0.05], 0.16, tones.mud, 0.8);
      continue;
    }
    if (randomAt(blockX, blockY, SEEDS.ground + 80 + mark) >= grassShare) continue;
    const random = createVariantRandom(1 + Math.floor(randomAt(blockX, blockY, SEEDS.ground + 50 + mark) * 1e6)),
      size = 1.5 + random() * 0.8;
    drawGrassTick(c, random, [x, y], size, grass.ink);
    drawGrassTick(c, random, [x + 0.25, y], size * 0.75, mark % 2 ? grass.light : grass.mid);
  }
}

/** Ombre de la berge du haut sur l'eau : tout ce qui n'est pas l'eau, un peu décalé (le dessin est limité à l'eau). */
function shadeUnderBank(c: CanvasRenderingContext2D, water: Point[][], ink: string, box: UnitBox) {
  c.save();
  c.translate(...BANK_SHADOW);
  traceContours(c, water);
  c.rect(
    box.left - FAR_AWAY,
    box.top - FAR_AWAY,
    box.right - box.left + 2 * FAR_AWAY,
    box.bottom - box.top + 2 * FAR_AWAY,
  );
  c.globalAlpha = BANK_SHADOW_STRENGTH;
  c.fillStyle = ink;
  c.fill('evenodd');
  c.restore();
}

/** Rides et reflets d'un bloc : surtout clairs sur l'eau foncée, à l'encre sur l'eau claire. */
function drawRipples(c: CanvasRenderingContext2D, ground: MarshGround, blockX: number, blockY: number) {
  const { shape, tones } = ground;
  for (let ripple = 0; ripple < RIPPLES_PER_BLOCK; ripple++) {
    const [x, y] = spotInBlock(blockX, blockY, SEEDS.ripple + ripple),
      reach = 0.9 + randomAt(blockX, blockY, SEEDS.ripple + 50 + ripple) * 1.7,
      isAfloat =
        shape.waterAt(x, y) > RIPPLE_LEVEL &&
        shape.waterAt(x - reach, y) > RIPPLE_END_LEVEL &&
        shape.waterAt(x + reach, y) > RIPPLE_END_LEVEL,
      isShine = ripple % 4 > 0 && !tones.hasPaleWater;
    if (!isAfloat) continue;
    foldLine(
      c,
      [x - reach, y, x, y - 0.35, x + reach, y],
      0.17,
      isShine ? tones.shine : tones.ripple,
      isShine ? 0.8 : 0.5,
    );
  }
}

/** Rive à la plume : épaisse sous la berge du haut, fine en bas et interrompue par endroits. */
function inkShore(c: CanvasRenderingContext2D, contour: Point[], color: string, box: UnitBox) {
  c.strokeStyle = color;
  c.lineCap = 'round';
  contour.forEach(([x, y], i) => {
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
    const [nextX, nextY] = contour[(i + 1) % contour.length],
      // de -1 (l'eau est au-dessus du trait) à 1 (l'eau est au-dessous)
      facing = (nextX - x) / (Math.hypot(nextX - x, nextY - y) || 1),
      noise = smoothNoise(x / 3.2, y / 3.2, SEEDS.shore);
    if (noise < SHORE_GAP_THRESHOLD && facing < 0) return;
    c.lineWidth = Math.max(MIN_SHORE_WIDTH, SHORE_WIDTH * (0.55 + 0.45 * facing) * (0.45 + noise * 1.1));
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(nextX, nextY);
    c.stroke();
  });
}
