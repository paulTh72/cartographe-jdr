/**
 * river-drawing
 * Dessin des rivières des cartes du monde : contour noir, puis l'eau en bandes, des berges
 * claires vers le milieu du lit plus profond (voir river-water), ouverte dans la mer à
 * l'embouchure (voir river-shape).
 */
import { activeMapStyle, pathColor } from '../../core/render-style.js';
import { coastLines, tracePath } from '../../services/contour.service.js';
import { tracePolyline } from '../paths.drawing.js';
import { RIVER_OUTLINE_WIDTH, RiverShape, cachedRiverShape } from './river-shape.js';
import { WATER_BAND_COUNT, riverWaterBands } from './river-water.js';
import { MapPath } from '../../models/map.model.js';

/** Contour des rivières : un trait noir fin, comme le trait de côte. */
const RIVER_INK = '#2a2522';

/** Points du tracé lissé, avant le passage du rivage, à partir desquels l'eau est découpée par la côte. */
const MOUTH_WATER_POINTS = 12;
/** Largeur d'une rivière de largeur constante (échantillon de la légende), pour une épaisseur 1. */
const EVEN_RIVER_WIDTH = 2.2;

/** Trace le tracé lissé de `from` à `to`, segment par segment, en largeur widths[i] + extra (bouts ronds). */
function strokeRiver(context, points: number[][], widths: number[], from: number, to: number, extra: number) {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.setLineDash([]);
  if (to <= from) return;
  for (let i = from + 1; i <= to; i++) {
    // une largeur nulle serait ignorée par le canevas, qui garderait la précédente
    if (widths[i] + extra <= 0) continue;
    context.lineWidth = widths[i] + extra;
    context.beginPath();
    context.moveTo(points[i - 1][0], points[i - 1][1]);
    context.lineTo(points[i][0], points[i][1]);
    context.stroke();
  }
}

/** Passes de dessin d'une rivière : 0 le contour, 1 l'eau des berges, puis une par bande d'eau plus profonde. */
export const RIVER_PASS_COUNT = 1 + WATER_BAND_COUNT;

/**
 * Rivière bordée d'un fin contour noir, à l'eau tachetée et plus profonde au milieu du lit
 * (voir river-water). Sa largeur suit river.wd (une largeur par point, posée par le générateur
 * selon le débit) ou, à défaut, s'évase doucement de la source vers l'aval. Si elle se jette
 * dans une eau (mer, lac), ou sort d'un lac, le contour s'arrête au rivage et l'eau s'ouvre dedans.
 * pass 0 : contours seuls (dessinés sous toutes les rivières, pour des confluents propres) ;
 * pass 1 : l'eau des berges ; pass 2 et suivantes : une bande d'eau plus profonde chacune,
 * posée sur toutes les rivières avant la suivante, pour qu'un affluent ne coupe pas le milieu
 * du lit où il se jette ; sans pass : toutes.
 */
export function taperRiver(context, river: MapPath, width: number, pass?: number) {
  if (pass === undefined) {
    for (let step = 0; step < RIVER_PASS_COUNT; step++) taperRiver(context, river, width, step);
    return;
  }
  const shape = cachedRiverShape(river, width);
  if (pass === 0) return strokeRiverOutline(context, shape);
  const bands = riverWaterBands(context),
    bandIndex = pass - 1;
  context.strokeStyle = bands[bandIndex].pattern;
  if (bandIndex === 0) return strokeBankWater(context, shape);
  // vers le rivage, les bandes les plus foncées s'effacent d'abord : chacune ne se rétrécit que
  // sur celle, à peine plus claire, qui est dessous
  const steps = bands.length - 1,
    share = bands[bandIndex].widthShare,
    widths = shape.widths.map((w, i) => w * share * Math.max(0, Math.min(1, shape.depth[i] * steps - (bandIndex - 1))));
  strokeRiver(context, shape.points, widths, 0, shape.end, 0);
}

/** Eau des berges (la bande la plus large), ouverte dans la mer à l'embouchure et dans le lac d'où elle sort. */
function strokeBankWater(context, shape: RiverShape) {
  // à l'embouchure et à la sortie du lac, l'eau est posée sur la terre et sur l'épaisseur du trait
  // de côte (qu'elle efface pour ouvrir la rivière), jamais plus loin dans l'eau
  const sourceEnd = shape.source > 0 ? Math.min(shape.end, shape.source + MOUTH_WATER_POINTS) : 0,
    mouthStart = shape.mouth > 0 ? Math.max(sourceEnd, shape.mouth - MOUTH_WATER_POINTS) : shape.end;
  if (sourceEnd > 0) mouthWater(context, shape.points, shape.widths, 0, sourceEnd);
  strokeRiver(context, shape.points, shape.widths, sourceEnd, mouthStart, 0);
  if (shape.mouth > 0) mouthWater(context, shape.points, shape.widths, mouthStart, shape.end);
}

/** Contour noir de la rivière, découpé par le trait de côte là où elle entre dans l'eau ou en sort : il s'y raccroche pile. */
function strokeRiverOutline(context, shape: RiverShape) {
  const open = shape.mouth > 0 || shape.source > 0;
  if (open) {
    context.save();
    context.beginPath();
    tracePath(context, coastLines());
    context.clip('evenodd');
  }
  context.strokeStyle = pathColor(RIVER_INK);
  strokeRiver(context, shape.points, shape.widths, 0, shape.end, 2 * RIVER_OUTLINE_WIDTH);
  if (open) context.restore();
}

/** Eau de l'embouchure, de i0 à i1, gardée seulement sur la terre et sur le trait de côte. */
function mouthWater(c, s: number[][], ws: number[], i0: number, i1: number) {
  const T = c.getTransform(),
    sx = Math.hypot(T.a, T.b),
    sy = Math.hypot(T.c, T.d);
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  const band = Math.max(activeMapStyle.current.coast.line[1] + 2.5, activeMapStyle.current.coast.halo[1] + 1);
  for (let i = i0; i <= i1; i++) {
    const r = ws[i] / 2 + band;
    x0 = Math.min(x0, s[i][0] - r);
    y0 = Math.min(y0, s[i][1] - r);
    x1 = Math.max(x1, s[i][0] + r);
    y1 = Math.max(y1, s[i][1] + r);
  }
  const W = Math.ceil((x1 - x0) * sx) + 2,
    H = Math.ceil((y1 - y0) * sy) + 2;
  if (W <= 2 || H <= 2 || W * H > 4e6 || T.b || T.c) {
    // repli (transformée inattendue) : l'eau sur la terre seulement
    c.save();
    c.beginPath();
    tracePath(c, coastLines());
    c.clip('evenodd');
    strokeRiver(c, s, ws, i0, i1, 0);
    c.restore();
    return;
  }
  const mk = () => {
    const k = document.createElement('canvas');
    k.width = W;
    k.height = H;
    const g = k.getContext('2d')!;
    g.setTransform(sx, 0, 0, sy, -x0 * sx, -y0 * sy);
    return { k, g };
  };
  const A = mk(),
    M = mk();
  A.g.strokeStyle = c.strokeStyle;
  strokeRiver(A.g, s, ws, i0, i1, 0);
  // masque : la terre + l'épaisseur du trait de côte
  const lines = coastLines();
  M.g.fillStyle = M.g.strokeStyle = '#000';
  M.g.beginPath();
  tracePath(M.g, lines);
  M.g.fill('evenodd');
  M.g.lineWidth = band;
  M.g.lineJoin = 'round';
  M.g.stroke();
  A.g.setTransform(1, 0, 0, 1, 0, 0);
  A.g.globalCompositeOperation = 'destination-in';
  A.g.drawImage(M.k, 0, 0);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(A.k, T.a * x0 + T.e, T.d * y0 + T.f);
  c.restore();
}

/** Rivière de largeur constante (échantillon de la légende) : contour en passe 0, toute l'eau en passe 1. */
export function drawEvenRiver(context, points: number[][], width: number, pass?: number) {
  context.setLineDash([]);
  if (pass !== 1) {
    context.strokeStyle = pathColor(RIVER_INK);
    context.lineWidth = EVEN_RIVER_WIDTH * width + 2 * RIVER_OUTLINE_WIDTH;
    tracePolyline(context, points);
    context.stroke();
  }
  if (pass === 0) return;
  for (const band of riverWaterBands(context)) {
    context.strokeStyle = band.pattern;
    context.lineWidth = EVEN_RIVER_WIDTH * width * band.widthShare;
    tracePolyline(context, points);
    context.stroke();
  }
}
