/**
 * quay-drawing
 * Dessine un quai ou une jetée dans sa matière (choisies sur la planche de #177).
 * Ordre : l'ombre, les remous et le mur ou les pieux (dessous), puis le revêtement, son contour et ce qui est posé
 * dessus. Un quai compte des milliers de traits : son dessin est gardé en image, refaite quand le tracé, le style ou
 * le zoom changent.
 */
import { activeMapStyle, cityTerrainColor } from '../../core/render-style.js';
import type { MapPath } from '../../models/map.model.js';
import type { QuayKind } from '../../models/quay.model.js';
import { CITY_TERRAINS } from '../../models/terrain.model.js';
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { PlazaPen } from '../plazas/plaza-pen.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { QuayCourse } from './quay-course.js';
import type { QuayDesign } from './quay-design.js';
import { castQuayShadow, drawPierRipples, drawPiles, drawQuayWall } from './quay-foundations.js';
import { OAK_QUAY, TARRED_QUAY, WEATHERED_QUAY } from './plank-quays.js';
import { QuayStrip } from './quay-strip.js';
import { COBBLE_QUAY, RUINED_QUAY } from './rubble-quays.js';
import { ASHLAR_QUAY, BASALT_QUAY, BRICK_QUAY, LIMESTONE_QUAY } from './stone-quays.js';
import { CRIB_QUAY, LOG_QUAY, REDWOOD_QUAY } from './timber-quays.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

const QUAY_DESIGNS: Record<QuayKind, QuayDesign> = {
  ashlar: ASHLAR_QUAY,
  limestone: LIMESTONE_QUAY,
  basalt: BASALT_QUAY,
  cobble: COBBLE_QUAY,
  brick: BRICK_QUAY,
  ruined: RUINED_QUAY,
  oak: OAK_QUAY,
  weathered: WEATHERED_QUAY,
  tarred: TARRED_QUAY,
  logs: LOG_QUAY,
  redwood: REDWOOD_QUAY,
  crib: CRIB_QUAY,
};

/** Largeur d'un quai et d'une jetée, pour une épaisseur 1 (en unités de dessin). */
const QUAY_WIDTH = 15;
const PIER_WIDTH = 9;
/** Le même quai se redessine toujours pareil. */
const DRAWING_SEED = 7;
/** Place gardée autour du tracé dans son image : ombre, remous et cordages. */
const IMAGE_MARGIN = 12;
/** Finesses possibles des images, en pixels par unité de plan : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [2, 4, 8];
/** Une image ne dépasse pas ce nombre de pixels. */
const LARGEST_IMAGE = 12_000_000;

/** Les deux couches d'un quai : ce qui touche l'eau (0), et le dessus (1). */
type QuayLayer = 0 | 1;

/** Image d'une couche, avec la place où la poser sur la carte. */
interface QuayImage {
  canvas: HTMLCanvasElement;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Images d'un tracé, et ce qu'elles montrent : si cela change, elles sont refaites. */
interface QuayImages {
  signature: string;
  layers: [QuayImage?, QuayImage?];
}

const imagesByPath = new WeakMap<MapPath, QuayImages>();

/** Dessine un quai ou une jetée. `pass` 0 : ce qui touche l'eau ; 1 : le dessus ; sans `pass` : les deux. */
export function drawQuay(c: CanvasRenderingContext2D, path: MapPath, kind: QuayKind, pass?: number) {
  const { a, b } = c.getTransform(),
    resolution = resolutionFor(path, Math.hypot(a, b)),
    signature = [kind, activeMapStyle.current.id, resolution, path.t, path.w || 1, path.pts.join(' ')].join('|');
  let images = imagesByPath.get(path);
  if (!images || images.signature !== signature) {
    images = { signature, layers: [] };
    imagesByPath.set(path, images);
  }
  for (const layer of [0, 1] as QuayLayer[]) {
    if (pass !== undefined && pass !== layer) continue;
    const image = (images.layers[layer] ??= paintLayer(path, QUAY_DESIGNS[kind], layer, resolution));
    c.drawImage(image.canvas, image.left, image.top, image.width, image.height);
  }
}

/** Largeur dessinée d'un tracé. */
const widthOf = (path: MapPath) => (path.t === 'quai' ? QUAY_WIDTH : PIER_WIDTH) * (path.w || 1);

/** Rectangle de la carte couvert par le dessin du tracé. */
function frameOf(path: MapPath) {
  const margin = widthOf(path) / 2 + IMAGE_MARGIN,
    horizontal = path.pts.map((point) => point[0]),
    vertical = path.pts.map((point) => point[1]),
    left = Math.min(...horizontal) - margin,
    top = Math.min(...vertical) - margin;
  return { left, top, width: Math.max(...horizontal) + margin - left, height: Math.max(...vertical) + margin - top };
}

/** Finesse de l'image pour ce zoom, sans dépasser la taille maximale. */
function resolutionFor(path: MapPath, zoom: number): number {
  const { width, height } = frameOf(path),
    finest = Math.sqrt(LARGEST_IMAGE / (width * height)),
    wanted = IMAGE_RESOLUTIONS.find((candidate) => candidate >= zoom) ?? IMAGE_RESOLUTIONS.at(-1);
  return Math.min(wanted, finest);
}

/** Peint une couche du quai dans une image. */
function paintLayer(path: MapPath, design: QuayDesign, layer: QuayLayer, resolution: number): QuayImage {
  const frame = frameOf(path),
    canvas = createMemoryCanvas();
  canvas.width = Math.ceil(frame.width * resolution);
  canvas.height = Math.ceil(frame.height * resolution);
  const context = canvas.getContext('2d');
  context.scale(resolution, resolution);
  context.translate(-frame.left, -frame.top);
  const pen = new PlazaPen(context, countrysideTonesForCurrentStyle(), fixedSequence(DRAWING_SEED)),
    waterColor = cityTerrainColor('e', CITY_TERRAINS.e.c),
    strip = new QuayStrip(pen, new QuayCourse(path.pts), widthOf(path), path.t !== 'quai', waterColor);
  if (layer === 0) drawFoundations(strip, design);
  else drawTop(strip, design);
  return { canvas, ...frame, width: canvas.width / resolution, height: canvas.height / resolution };
}

/** Ce qui touche l'eau : ombre, remous, mur ou pieux. */
function drawFoundations(strip: QuayStrip, design: QuayDesign) {
  castQuayShadow(strip);
  if (strip.isPier) drawPierRipples(strip);
  if (design.isStone) drawQuayWall(strip, design.color);
  else drawPiles(strip, design.color);
}

/** Le dessus : revêtement, contour, puis bittes et cordages. */
function drawTop(strip: QuayStrip, design: QuayDesign) {
  const { length, width } = strip;
  design.drawSurface(strip);
  if (!design.hasLooseEdges) {
    strip.longLine(0, 0.55);
    strip.longLine(width, 0.75);
    strip.line([length, 0, length, width], 0.7);
    if (!strip.isPier) strip.line([0, 0, 0, width], 0.55);
  }
  design.drawFittings(strip);
}
