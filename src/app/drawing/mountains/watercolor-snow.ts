/**
 * watercolor-snow
 * Neige dessinée sur les montagnes du style aquarelle, choisie par Paul (proposition A de la planche) :
 * un manteau qui suit la crête autour du sommet, au bord inférieur en doigts qui descendent les ravines.
 *
 * Étapes : lavis du manteau (blanc au soleil, bleuté à l'ombre de l'arête), bord mouillé plus foncé,
 * plis bleutés le long de la pente et rehauts blancs sous la crête.
 */
import { smoothCurve, taperedStroke } from '../sea-waves/wave-brush.js';
import { MountainOutline, Point, traceMassif, traceShadowSide } from './mountain-silhouettes.js';

const SNOW_LIT_TOP = '#fdfdfe';
const SNOW_LIT_FOOT = '#eef2f6';
const SNOW_SHADE_TOP = '#9fb1c4';
const SNOW_SHADE_FOOT = '#bccad8';
/** Bord mouillé du manteau : plus marqué à l'ombre qu'au soleil. */
const SNOW_EDGE_SHADED = 'rgba(92,114,140,.6)';
const SNOW_EDGE_LIT = 'rgba(120,140,164,.45)';
const SNOW_FOLD = 'rgba(112,134,160,.55)';
const SNOW_HIGHLIGHT = 'rgba(255,255,255,.95)';

/** Profondeur de chaque doigt de neige sous la limite, en part de la hauteur restante jusqu'au pied. */
const FINGER_DEPTHS = [0.34, 0.16, 0.42, 0.22, 0.3, 0.12, 0.38];
/** Largeur de chaque doigt, en part de l'écart entre deux doigts. */
const FINGER_WIDTHS = [0.55, 0.38, 0.62, 0.45, 0.5];
/** Crans de roche entre deux doigts : hauteur au-dessus de la limite, en part de la hauteur restante. */
const NOTCH_HEIGHTS = [0.1, 0.18, 0.08, 0.15, 0.12, 0.2];
/** Écart entre deux doigts, en part de la demi-largeur : plus petit, plus de doigts. */
const FINGER_GAP = 0.26;
/** Penchant des doigts vers l'extérieur, comme la pente, en part de leur écart au sommet. */
const FINGER_SLANT = 0.14;
/** Longueur des plis de la neige, en part de la hauteur du manteau. */
const FOLD_LENGTH = 0.75;
/** Nombre de rehauts sous la crête, à gauche du sommet. */
const HIGHLIGHT_COUNT = 3;

/** Le manteau posé sur une montagne : la crête qu'il couvre et son bord inférieur, de droite à gauche. */
interface SnowMantle {
  crest: Point[];
  edge: Point[];
}

/**
 * Peint le manteau de neige de `outline`. `depth` : part de la hauteur, sous le sommet, où passe la limite
 * de la neige (les doigts descendent plus bas).
 */
export function paintSnowMantle(c: CanvasRenderingContext2D, outline: MountainOutline, depth: number) {
  const mantle = buildMantle(outline, depth);
  c.save();
  c.beginPath();
  traceMassif(c, outline, 1.4);
  c.clip();
  washMantle(c, outline, mantle);
  inkMantleEdge(c, outline, mantle.edge);
  drawSnowFolds(c, outline, depth);
  c.restore();
}

/** Point où la crête passe la hauteur `lineY`, en partant du sommet vers `step` (-1 : gauche, 1 : droite). */
function crestCrossing(outline: MountainOutline, lineY: number, step: number) {
  const { points, peakIndex } = outline;
  for (let i = peakIndex; i + step >= 0 && i + step < points.length; i += step) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + step];
    if (y1 < lineY) continue;
    const t = (lineY - y0) / (y1 - y0 || 1);
    return { point: [x0 + (x1 - x0) * t, lineY] as Point, index: i };
  }
  const end = step < 0 ? 0 : points.length - 1;
  return { point: points[end], index: end - step };
}

/** Manteau : la crête au-dessus de la limite, puis le bord en doigts, de la droite vers la gauche. */
function buildMantle(outline: MountainOutline, depth: number): SnowMantle {
  const { points, peakIndex, base } = outline,
    peakY = points[peakIndex][1],
    lineY = peakY + (base - peakY) * depth,
    left = crestCrossing(outline, lineY, -1),
    right = crestCrossing(outline, lineY, 1);
  const crest: Point[] = [left.point, ...points.slice(left.index, right.index + 1), right.point];
  const edge = [right.point, ...fingerPoints(outline, left.point[0], right.point[0], lineY), left.point];
  return { crest, edge: smoothCurve(edge, 3) };
}

/** Points du bord en doigts entre `leftX` et `rightX`, de droite à gauche. Ils ne dépendent que de la silhouette. */
function fingerPoints(outline: MountainOutline, leftX: number, rightX: number, lineY: number): Point[] {
  const { points, peakIndex, base, halfWidth } = outline,
    peakX = points[peakIndex][0],
    below = base - lineY,
    span = rightX - leftX,
    count = Math.max(2, Math.round(span / (halfWidth * FINGER_GAP))),
    gap = span / count,
    edge: Point[] = [];
  for (let k = count - 1; k >= 0; k--) {
    const x = leftX + gap * (k + 0.5),
      slant = (x - peakX) * FINGER_SLANT,
      tipDepth = below * FINGER_DEPTHS[(k + peakIndex) % FINGER_DEPTHS.length],
      width = gap * FINGER_WIDTHS[(k + peakIndex) % FINGER_WIDTHS.length];
    edge.push(
      [x + gap / 2, lineY - below * NOTCH_HEIGHTS[k % NOTCH_HEIGHTS.length]],
      [x + width / 2, lineY + tipDepth * 0.3],
      [x + slant + 0.15, lineY + tipDepth * 0.85],
      [x + slant, lineY + tipDepth],
      [x + slant - 0.2, lineY + tipDepth * 0.8],
      [x - width / 2, lineY + tipDepth * 0.15],
    );
  }
  return edge;
}

/** Trace le manteau (sans beginPath), un peu au-dessus de la crête : l'encre de la crête en recouvre le bord. */
function traceMantle(c: CanvasRenderingContext2D, mantle: SnowMantle) {
  for (const [x, y] of mantle.crest) c.lineTo(x, y - 0.3);
  for (const [x, y] of mantle.edge) c.lineTo(x, y);
  c.closePath();
}

/** Lavis du manteau : blanc au soleil, puis bleuté sur le versant à l'ombre. */
function washMantle(c: CanvasRenderingContext2D, outline: MountainOutline, mantle: SnowMantle) {
  const { points, peakIndex, base, centerX, halfWidth, spine } = outline;
  let gradient = c.createLinearGradient(0, points[peakIndex][1], 0, base);
  gradient.addColorStop(0, SNOW_LIT_TOP);
  gradient.addColorStop(1, SNOW_LIT_FOOT);
  c.fillStyle = gradient;
  c.beginPath();
  traceMantle(c, mantle);
  c.fill();
  c.save();
  c.beginPath();
  traceShadowSide(c, outline);
  c.clip();
  gradient = c.createLinearGradient(spine[0][0], 0, centerX + halfWidth, 0);
  gradient.addColorStop(0, SNOW_SHADE_TOP);
  gradient.addColorStop(1, SNOW_SHADE_FOOT);
  c.fillStyle = gradient;
  c.beginPath();
  traceMantle(c, mantle);
  c.fill();
  c.restore();
}

/** Bord mouillé du manteau, effilé au bout des doigts : plus marqué à l'ombre, fin et clair au soleil. */
function inkMantleEdge(c: CanvasRenderingContext2D, outline: MountainOutline, edge: Point[]) {
  const peakX = outline.points[outline.peakIndex][0],
    shaded = edge.filter(([x]) => x >= peakX - 0.5),
    lit = edge.filter(([x]) => x <= peakX + 0.5);
  if (shaded.length > 2) taperedStroke(c, shaded, (t) => 0.55 * Math.sin(Math.PI * t) ** 0.5, SNOW_EDGE_SHADED, 1);
  if (lit.length > 2) taperedStroke(c, lit, (t) => 0.38 * Math.sin(Math.PI * t) ** 0.5, SNOW_EDGE_LIT, 1);
}

/** Plis bleutés sous le sommet et les sommets de gauche, puis rehauts blancs sous la crête éclairée. */
function drawSnowFolds(c: CanvasRenderingContext2D, outline: MountainOutline, depth: number) {
  const { points, peakIndex, base, halfWidth } = outline,
    peakY = points[peakIndex][1],
    reach = (base - peakY) * depth;
  for (const index of [...outline.summitIndices.filter((i) => i < peakIndex), peakIndex]) {
    const [x, y] = points[index],
      length = Math.min(reach * FOLD_LENGTH, peakY + reach - y);
    if (length < 1.5) continue;
    const fold: Point[] = [
      [x - 0.2, y + 0.8],
      [x - halfWidth * 0.06, y + length * 0.55],
      [x - halfWidth * 0.1, y + length],
    ];
    taperedStroke(c, fold, (t) => 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08)), SNOW_FOLD, 5);
  }
  for (let i = Math.max(1, peakIndex - HIGHLIGHT_COUNT); i < peakIndex; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    if (y0 > peakY + reach) continue;
    const highlight: Point[] = [
      [x0 + 0.6, y0 + 1],
      [(x0 + x1) / 2 + 0.7, (y0 + y1) / 2 + 1.1],
      [x1 + 0.4, y1 + 1.3],
    ];
    taperedStroke(c, highlight, (t) => 0.8 * Math.sin(Math.PI * t), SNOW_HIGHLIGHT, 4);
  }
}
