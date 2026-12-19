/**
 * river-edges
 * Bords tremblés des rivières, découpés comme la côte des lacs et de la mer (voir contour.service).
 *
 * Le tracé est recoupé en petits pas ; un point sur deux est poussé vers l'extérieur ou vers
 * l'intérieur d'un bruit accroché à la position sur la carte. Le contour et l'eau des berges
 * suivent les mêmes bords, si bien que le trait reste d'égale épaisseur, et une carte se
 * dessine toujours pareil (aucun tirage au hasard).
 */
import { randomAt } from '../../core/utils/math.util.js';

/** Longueur d'un petit pas le long du tracé, en unités de carte : un peu moins que les découpes de la côte. */
const EDGE_STEP = 2.4;
/** Écart le plus grand d'un bord, en unités de carte. Plus haut, la rivière paraît plus déchiquetée. */
const EDGE_ROUGHNESS = 1;
/** Sous cette demi-largeur (unités de carte), les découpes rapetissent : un ruisseau reste un filet d'eau. */
const NARROW_HALF_WIDTH = 1.5;
/** Finesse du bruit fin des découpes : plus haut, des dents plus serrées. */
const FINE_JITTER_SCALE = 1.5;
/** Taille du bruit large des découpes, en unités de carte. */
const BROAD_JITTER_SIZE = 3;
/** Graines du bruit des deux bords : fixes, pour que le bord soit le même à chaque rendu. */
const LEFT_EDGE_SEED = 911;
const RIGHT_EDGE_SEED = 912;
/** Épaisseur du trait passé sur chaque morceau d'eau, pour cacher les fines coutures entre morceaux. */
const SEAM_COVER_WIDTH = 0.5;

/** Un point du bord : à gauche, à droite, sa demi-largeur, et le segment du tracé auquel il appartient. */
interface EdgePoint {
  left: number[];
  right: number[];
  halfWidth: number;
  segment: number;
}

/** Écart du bord (-1,5 à 1,5) au point (x, y) : bruit fin + bruit large, comme les découpes de la côte. */
function edgeJitter(x: number, y: number, seed: number): number {
  const fine = randomAt(Math.round(x * FINE_JITTER_SCALE), Math.round(y * FINE_JITTER_SCALE), seed);
  const broad = randomAt(Math.round(x / BROAD_JITTER_SIZE), Math.round(y / BROAD_JITTER_SIZE), seed + 1);
  return (fine - 0.5) * 2 + (broad - 0.5);
}

/** Direction perpendiculaire au tracé en chaque point (moyenne des deux segments voisins). */
function pointNormals(points: number[][]): number[][] {
  return points.map((_, i) => {
    const before = points[Math.max(0, i - 1)],
      after = points[Math.min(points.length - 1, i + 1)],
      dx = after[0] - before[0],
      dy = after[1] - before[1],
      length = Math.hypot(dx, dy) || 1;
    return [-dy / length, dx / length];
  });
}

/** Point du bord à la part `t` du segment `i` ; `shifted` : ce point est poussé par le bruit. */
function edgePointAt(points, normals, widths: number[], i: number, t: number, extra: number, shifted: boolean) {
  const start = points[i - 1],
    end = points[i],
    x = start[0] + (end[0] - start[0]) * t,
    y = start[1] + (end[1] - start[1]) * t;
  let nx = normals[i - 1][0] + (normals[i][0] - normals[i - 1][0]) * t,
    ny = normals[i - 1][1] + (normals[i][1] - normals[i - 1][1]) * t;
  const normalLength = Math.hypot(nx, ny) || 1;
  nx /= normalLength;
  ny /= normalLength;
  const halfWidth = Math.max(0, (widths[i - 1] + (widths[i] - widths[i - 1]) * t + extra) / 2),
    strength = shifted ? EDGE_ROUGHNESS * Math.min(1, halfWidth / NARROW_HALF_WIDTH) : 0,
    left = halfWidth + edgeJitter(x, y, LEFT_EDGE_SEED) * strength,
    right = halfWidth + edgeJitter(x, y, RIGHT_EDGE_SEED) * strength;
  return { left: [x + nx * left, y + ny * left], right: [x - nx * right, y - ny * right], halfWidth, segment: i };
}

/**
 * Points des deux bords de `from` à `to`, élargis de `extra`. Chaque segment est recoupé en un nombre
 * pair de pas : ses deux bouts ne bougent pas, et le bord est le même quel que soit `from`.
 */
function riverEdges(points: number[][], widths: number[], from: number, to: number, extra: number): EdgePoint[] {
  const normals = pointNormals(points),
    edges: EdgePoint[] = [];
  for (let i = from + 1; i <= to; i++) {
    const length = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
      steps = 2 * Math.max(1, Math.round(length / EDGE_STEP / 2));
    for (let k = i === from + 1 ? 0 : 1; k <= steps; k++)
      edges.push(edgePointAt(points, normals, widths, i, k / steps, extra, k % 2 === 1));
  }
  return edges;
}

/** Bout rond au début du tracé, comme celui d'un trait de pinceau. */
function fillRoundStart(context: CanvasRenderingContext2D, point: number[], halfWidth: number) {
  context.beginPath();
  context.arc(point[0], point[1], halfWidth, 0, Math.PI * 2);
  context.fill();
}

/** Remplit la rivière d'une seule couleur entre ses bords tremblés (contour, liseré). */
export function fillRiverOutline(
  context,
  points: number[][],
  widths: number[],
  from: number,
  to: number,
  extra: number,
) {
  const edges = riverEdges(points, widths, from, to, extra);
  if (edges.length < 2) return;
  context.fillStyle = context.strokeStyle;
  context.beginPath();
  context.moveTo(edges[0].left[0], edges[0].left[1]);
  for (const edge of edges) context.lineTo(edge.left[0], edge.left[1]);
  for (let k = edges.length - 1; k >= 0; k--) context.lineTo(edges[k].right[0], edges[k].right[1]);
  context.closePath();
  context.fill();
  if (from === 0) fillRoundStart(context, points[0], edges[0].halfWidth);
}

/**
 * Remplit l'eau entre les bords tremblés, morceau par morceau : `styleOfSegment` donne la peinture
 * de chaque segment du tracé (elle change au bout de la rivière, où l'eau se fond dans le lac ou la mer).
 */
export function fillRiverWater(
  context,
  points: number[][],
  widths: number[],
  from: number,
  to: number,
  styleOfSegment: (segment: number) => CanvasPattern | string,
) {
  const edges = riverEdges(points, widths, from, to, 0);
  context.lineWidth = SEAM_COVER_WIDTH;
  context.lineJoin = 'round';
  for (let k = 1; k < edges.length; k++) {
    const start = edges[k - 1],
      end = edges[k];
    context.fillStyle = context.strokeStyle = styleOfSegment(end.segment);
    context.beginPath();
    context.moveTo(start.left[0], start.left[1]);
    context.lineTo(end.left[0], end.left[1]);
    context.lineTo(end.right[0], end.right[1]);
    context.lineTo(start.right[0], start.right[1]);
    context.closePath();
    context.fill();
    context.stroke();
  }
  if (from === 0 && edges.length) fillRoundStart(context, points[0], edges[0].halfWidth);
}
