/**
 * river-drawing
 * Dessin des rivières, bordées comme les lacs : contour tremblé du trait
 * de côte du style (voir river-edges), puis l'eau en bandes, de la couleur du bord de la mer
 * vers le milieu du lit un peu plus sombre (voir river-water). L'eau s'ouvre dans la mer à
 * l'embouchure (voir river-shape) et s'y fond peu à peu (voir river-mouth-fade).
 * Les rivières des plans de ville se dessinent de la même façon, avec leur propre forme (voir city-river).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { coastLines, tracePath } from '../../services/contour.service.js';
import { mountainStreamHalfWidth } from '../mountains/mountain-placement.js';
import { tracePolyline } from '../paths.drawing.js';
import { RiverShape, cachedRiverShape } from './river-shape.js';
import { WATER_BAND_COUNT, riverWaterBands } from './river-water.js';
import { fillRiverOutline, fillRiverWater } from './river-edges.js';
import { keptMouthWater } from './mouth-water-cache.js';
import { fadedWaterStyle } from './river-mouth-fade.js';
import { MapPath } from '../../models/map.model.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Peinture de l'eau de chaque segment du tracé (elle change là où la rivière se fond dans l'eau). */
type SegmentStyle = (segment: number) => CanvasPattern | string;

/** Contour des rivières : le trait de côte du style, couleur et épaisseur, comme autour des lacs. */
const riverInk = () => activeMapStyle.current.coast.line;

/** Plus loin que tous les bords d'une carte, en pixels de carte. */
const FAR_AWAY = 1e5;
/** Place que prennent le contour et l'ondulation des berges autour de l'eau, en unités de carte (large). */
const OUTLINE_REACH = 10;
/** Points du tracé lissé, avant le passage du rivage, à partir desquels l'eau est découpée par la côte. */
const MOUTH_WATER_POINTS = 12;
/** Au-delà de ce nombre de pixels, l'eau d'une embouchure est peinte sans image à part, pour ménager la mémoire. */
const MAX_MOUTH_LAYER_PIXELS = 4e6;

/**
 * Trace le tracé lissé de `from` à `to`, segment par segment, en largeur widths[i] + extra (bouts ronds),
 * chaque segment peint de `styleOfSegment` s'il est donné.
 */
function strokeRiver(
  context,
  points: number[][],
  widths: number[],
  from: number,
  to: number,
  extra: number,
  styleOfSegment?: SegmentStyle,
) {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.setLineDash([]);
  if (to <= from) return;
  for (let i = from + 1; i <= to; i++) {
    // une largeur nulle serait ignorée par le canevas, qui garderait la précédente
    if (widths[i] + extra <= 0) continue;
    context.lineWidth = widths[i] + extra;
    if (styleOfSegment) context.strokeStyle = styleOfSegment(i);
    context.beginPath();
    context.moveTo(points[i - 1][0], points[i - 1][1]);
    context.lineTo(points[i][0], points[i][1]);
    context.stroke();
  }
}

/** Passes de dessin d'une rivière : 0 le contour, 1 l'eau des berges, puis une par bande d'eau plus profonde. */
export const RIVER_PASS_COUNT = 1 + WATER_BAND_COUNT;

/**
 * Rivière bordée d'un contour tremblé, à l'eau tachetée et un peu plus sombre au milieu du lit
 * (voir river-water). Sa largeur suit river.wd (une largeur par point, posée par le générateur
 * selon le débit) ou, à défaut, s'évase doucement de la source vers l'aval. Si elle se jette
 * dans une eau (mer, lac), ou sort d'un lac, le contour s'arrête au rivage et l'eau s'ouvre dedans.
 */
export function taperRiver(context, river: MapPath, width: number, pass?: number) {
  const shape = cachedRiverShape(river, width),
    streamHalfWidth = mountainStreamHalfWidth(river);
  if (streamHalfWidth === undefined || pass > 0) return drawRiverShape(context, shape, pass);
  context.save();
  clipOutStream(context, shape, streamHalfWidth);
  drawRiverShape(context, shape, 0);
  context.restore();
  if (pass === undefined) for (let step = 1; step < RIVER_PASS_COUNT; step++) drawRiverShape(context, shape, step);
}

/** Ouvre le contour au-dessus de la source, là où arrive un ruisseau de montagne : sans ça, la berge le barre. */
function clipOutStream(context, { points, widths }: RiverShape, streamHalfWidth: number) {
  const [x, y] = points[0],
    reach = widths[0] + 2 * riverInk()[1];
  context.beginPath();
  context.rect(-FAR_AWAY, -FAR_AWAY, 2 * FAR_AWAY, 2 * FAR_AWAY);
  context.rect(x - streamHalfWidth, y - reach, 2 * streamHalfWidth, reach);
  context.clip('evenodd');
}

/**
 * Dessine une rivière d'après sa forme, passe par passe.
 * pass 0 : contours seuls (dessinés sous toutes les rivières, pour des confluents propres) ;
 * pass 1 : l'eau des berges ; pass 2 et suivantes : une bande d'eau plus profonde chacune,
 * posée sur toutes les rivières avant la suivante, pour qu'un affluent ne coupe pas le milieu
 * du lit où il se jette ; sans pass : toutes.
 */
export function drawRiverShape(context, shape: RiverShape, pass?: number) {
  if (pass === undefined) {
    for (let step = 0; step < RIVER_PASS_COUNT; step++) drawRiverShape(context, shape, step);
    return;
  }
  if (isOffCanvas(context, waterBox(shape.points, shape.widths, 0, shape.end, OUTLINE_REACH))) return;
  if (pass === 0) return strokeRiverOutline(context, shape);
  const bands = riverWaterBands(context),
    bandIndex = pass - 1,
    styleOfSegment = fadedWaterStyle(context, shape, bands[bandIndex].color);
  if (bandIndex === 0) return strokeBankWater(context, shape, styleOfSegment);
  // vers le rivage, les bandes les plus foncées s'effacent d'abord : chacune ne se rétrécit que
  // sur celle, à peine plus claire, qui est dessous
  const steps = bands.length - 1,
    share = bands[bandIndex].widthShare,
    widths = shape.widths.map((w, i) => w * share * Math.max(0, Math.min(1, shape.depth[i] * steps - (bandIndex - 1))));
  strokeRiver(context, shape.points, widths, 0, shape.end, 0, styleOfSegment);
}

/** Eau des berges (la bande la plus large), ouverte dans la mer à l'embouchure et dans le lac d'où elle sort. */
function strokeBankWater(context, shape: RiverShape, styleOfSegment: SegmentStyle) {
  // à l'embouchure et à la sortie du lac, l'eau est posée sur la terre et sur l'épaisseur du trait
  // de côte (qu'elle efface pour ouvrir la rivière), jamais plus loin dans l'eau
  const sourceEnd = shape.source > 0 ? Math.min(shape.end, shape.source + MOUTH_WATER_POINTS) : 0,
    mouthStart = shape.mouth > 0 ? Math.max(sourceEnd, shape.mouth - MOUTH_WATER_POINTS) : shape.end,
    paintWater = (target, from: number, to: number) => fillRiverWater(target, shape, from, to, styleOfSegment);
  if (sourceEnd > 0) mouthWater(context, shape, 0, sourceEnd, paintWater);
  paintWater(context, sourceEnd, mouthStart);
  if (shape.mouth > 0) mouthWater(context, shape, mouthStart, shape.end, paintWater);
}

/** Contour tremblé de la rivière, découpé par le trait de côte là où elle entre dans l'eau ou en sort : il s'y raccroche pile. */
function strokeRiverOutline(context, shape: RiverShape) {
  const open = shape.mouth > 0 || shape.source > 0;
  if (open) {
    context.save();
    context.beginPath();
    tracePath(context, coastLines());
    context.clip('evenodd');
  }
  const [inkColor, inkWidth] = riverInk();
  context.strokeStyle = inkColor;
  fillRiverOutline(context, shape, 0, shape.end, 2 * inkWidth);
  if (open) context.restore();
}

/** Rectangle (unités de carte) qui contient l'eau de `from` à `to` et l'épaisseur `margin` autour. */
function waterBox(points: number[][], widths: number[], from: number, to: number, margin: number) {
  const box = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 };
  for (let i = from; i <= to; i++) {
    const reach = widths[i] / 2 + margin;
    box.left = Math.min(box.left, points[i][0] - reach);
    box.top = Math.min(box.top, points[i][1] - reach);
    box.right = Math.max(box.right, points[i][0] + reach);
    box.bottom = Math.max(box.bottom, points[i][1] + reach);
  }
  return box;
}

/** Rectangle de la carte, en unités de carte. */
type MapBox = ReturnType<typeof waterBox>;

/** Le rectangle `box` de la carte tombe entièrement hors du canevas : rien à y dessiner. */
function isOffCanvas(context: CanvasRenderingContext2D, box: MapBox): boolean {
  const { a, b, c, d, e, f } = context.getTransform();
  // canevas tourné : on dessine tout, sans chercher
  if (b || c) return false;
  return (
    a * box.right + e < 0 ||
    a * box.left + e > context.canvas.width ||
    d * box.bottom + f < 0 ||
    d * box.top + f > context.canvas.height
  );
}

/** Peint l'eau de `from` à `to` sur le canevas donné. */
type WaterPainter = (target: CanvasRenderingContext2D, from: number, to: number) => void;

/** Repli (transformée inattendue) : l'eau peinte sur la terre seulement. */
function paintWaterOnLand(context, from: number, to: number, paintWater: WaterPainter) {
  context.save();
  context.beginPath();
  tracePath(context, coastLines());
  context.clip('evenodd');
  paintWater(context, from, to);
  context.restore();
}

/** Masque noir de la terre et de l'épaisseur `coastBand` du trait de côte, sur le canevas donné. */
function paintLandMask(mask: CanvasRenderingContext2D, coastBand: number) {
  mask.fillStyle = mask.strokeStyle = '#000';
  mask.beginPath();
  tracePath(mask, coastLines());
  mask.fill('evenodd');
  mask.lineWidth = coastBand;
  mask.lineJoin = 'round';
  mask.stroke();
}

/** Image de l'eau peinte par `paintWater` dans le rectangle `box`, gardée seulement sur la terre et le trait de côte. */
function paintMouthLayer(box: MapBox, scaleX: number, scaleY: number, coastBand: number, paintWater: (target) => void) {
  const makeLayer = () => {
    const canvas = createMemoryCanvas();
    canvas.width = Math.ceil((box.right - box.left) * scaleX) + 2;
    canvas.height = Math.ceil((box.bottom - box.top) * scaleY) + 2;
    const layer = canvas.getContext('2d')!;
    layer.setTransform(scaleX, 0, 0, scaleY, -box.left * scaleX, -box.top * scaleY);
    return { canvas, layer };
  };
  const water = makeLayer(),
    mask = makeLayer();
  paintWater(water.layer);
  paintLandMask(mask.layer, coastBand);
  water.layer.setTransform(1, 0, 0, 1, 0, 0);
  water.layer.globalCompositeOperation = 'destination-in';
  water.layer.drawImage(mask.canvas, 0, 0);
  return water.canvas;
}

/** Eau de l'embouchure, de `from` à `to`, peinte par `paintWater`, gardée seulement sur la terre et sur le trait de côte. */
function mouthWater(context, shape: RiverShape, from: number, to: number, paintWater: WaterPainter) {
  const transform = context.getTransform(),
    scaleX = Math.hypot(transform.a, transform.b),
    scaleY = Math.hypot(transform.c, transform.d),
    coast = activeMapStyle.current.coast,
    coastBand = Math.max(coast.line[1] + 2.5, coast.halo[1] + 1),
    box = waterBox(shape.points, shape.widths, from, to, coastBand),
    width = (box.right - box.left) * scaleX,
    height = (box.bottom - box.top) * scaleY;
  if (width <= 0 || height <= 0 || width * height > MAX_MOUTH_LAYER_PIXELS || transform.b || transform.c)
    return paintWaterOnLand(context, from, to, paintWater);
  const image = keptMouthWater(shape, from, [scaleX, scaleY, to, coastBand].join('|'), () =>
    paintMouthLayer(box, scaleX, scaleY, coastBand, (target) => paintWater(target, from, to)),
  );
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(image, transform.a * box.left + transform.e, transform.d * box.top + transform.f);
  context.restore();
}

/** Rivière de largeur constante `waterWidth` (échantillon de la légende) : contour en passe 0, toute l'eau en passe 1. */
export function drawEvenRiver(context, points: number[][], waterWidth: number, pass?: number) {
  context.setLineDash([]);
  if (pass !== 1) {
    const [inkColor, inkWidth] = riverInk();
    context.strokeStyle = inkColor;
    context.lineWidth = waterWidth + 2 * inkWidth;
    tracePolyline(context, points);
    context.stroke();
  }
  if (pass === 0) return;
  for (const band of riverWaterBands(context)) {
    context.strokeStyle = band.pattern;
    context.lineWidth = waterWidth * band.widthShare;
    tracePolyline(context, points);
    context.stroke();
  }
}
