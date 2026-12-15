/**
 * cartouche-scrolls
 * Cartouches en rouleau de papier : le rouleau lavé à l'aquarelle, et le parchemin déchiré
 * et roussi de la carte de pirate. Le papier est tendu entre deux rouleaux, un à chaque bout.
 * Ordre du dessin : ombre, papier, lavis, contour à la plume, rouleaux, rehauts.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { spiralPoints, taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import type { CartoucheLook } from './cartouche-looks.js';
import { hatchCurrentPath, penWidth, scorchCurrentPathEdges, tornEdge } from './cartouche-ornaments.js';

/** Rayon des rouleaux aux deux bouts. */
const ROLL_RADIUS = 7;
/** Le rouleau dépasse du papier en haut et en bas. */
const ROLL_OVERHANG = 4;
/** Creux de l'ondulation des bords haut et bas du papier. */
const EDGE_SAG = 2.2;
/** Taches de lavis sur le papier aquarelle. */
const WASH_BLOTCH_COUNT = 7;
/** Graine des taches et du bord déchiré : toujours le même papier. */
const PAPER_SEED = 57;
/** Pas et profondeur des dents du parchemin déchiré. */
const TORN_STEP = 7;
const TORN_DEPTH = 1.8;
/** Décalage de l'ombre portée. */
const SHADOW_OFFSET = 4;

/** Bord haut ou bas du papier, légèrement ondulé, de gauche à droite. */
function wavyEdge(width: number, y: number, sag: number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= 8; i++) points.push([(width * i) / 8, y + Math.sin((i / 8) * Math.PI * 2) * sag]);
  return points;
}

/** Les deux bords du papier : déchirés pour le pirate, ondulés sinon. */
function paperEdges(width: number, height: number, torn: boolean): { top: Point[]; bottom: Point[] } {
  if (!torn) return { top: wavyEdge(width, 0, -EDGE_SAG), bottom: wavyEdge(width, height, EDGE_SAG) };
  return {
    top: tornEdge([0, 0], [width, 0], TORN_STEP, TORN_DEPTH, PAPER_SEED),
    bottom: tornEdge([0, height], [width, height], TORN_STEP, TORN_DEPTH, PAPER_SEED + 1),
  };
}

function tracePaper(c: CanvasRenderingContext2D, edges: { top: Point[]; bottom: Point[] }) {
  c.beginPath();
  for (const [x, y] of [...edges.top, ...edges.bottom.slice().reverse()]) c.lineTo(x, y);
  c.closePath();
}

/** Lavis du papier aquarelle : plus clair en haut, plus sombre en bas, quelques taches fondues. */
function washPaper(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const gradient = c.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, look.paperLight);
  gradient.addColorStop(0.55, look.paper);
  gradient.addColorStop(1, look.paperShade);
  c.globalAlpha = 0.55;
  c.fillStyle = gradient;
  c.fillRect(0, -EDGE_SAG * 2, width, height + EDGE_SAG * 4);
  c.globalAlpha = 1;
  for (let i = 0; i < WASH_BLOTCH_COUNT; i++) {
    const x = randomAt(i, 1, PAPER_SEED) * width,
      y = randomAt(i, 2, PAPER_SEED) * height,
      radius = height * (0.3 + randomAt(i, 3, PAPER_SEED) * 0.5),
      blotch = c.createRadialGradient(x, y, 0, x, y, radius);
    blotch.addColorStop(0, 'rgba(150,110,60,.10)');
    blotch.addColorStop(1, 'rgba(150,110,60,0)');
    c.fillStyle = blotch;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

/** Ombre sous le papier : lavis flou pour l'aquarelle, hachures pour le pirate. */
function drawPaperShadow(
  c: CanvasRenderingContext2D,
  look: CartoucheLook,
  edges: { top: Point[]; bottom: Point[] },
  width: number,
  height: number,
  torn: boolean,
) {
  c.save();
  c.translate(SHADOW_OFFSET, SHADOW_OFFSET);
  tracePaper(c, edges);
  if (torn) hatchCurrentPath(c, 0, -EDGE_SAG, width, height + EDGE_SAG * 2, look.ink);
  else {
    c.shadowColor = 'rgba(40,25,10,.35)';
    c.shadowBlur = 7;
    c.fillStyle = 'rgba(40,25,10,.18)';
    c.fill();
  }
  c.restore();
}

/** Papier du rouleau, entre les deux rouleaux, avec son lavis et son contour. */
function drawPaper(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number, torn: boolean) {
  const edges = paperEdges(width, height, torn);
  drawPaperShadow(c, look, edges, width, height, torn);
  tracePaper(c, edges);
  c.fillStyle = look.paper;
  c.fill();
  c.save();
  c.clip();
  washPaper(c, look, width, height);
  c.restore();
  if (torn) {
    tracePaper(c, edges);
    scorchCurrentPathEdges(c, 5);
  }
  taperedStroke(c, edges.top, penWidth(1.5), look.ink, 6);
  taperedStroke(c, edges.bottom, penWidth(1.7), look.ink, 6);
  c.strokeStyle = look.ink;
  c.globalAlpha = 0.55;
  c.lineWidth = 0.6;
  c.strokeRect(ROLL_RADIUS + 4, 5, width - 2 * ROLL_RADIUS - 8, height - 10);
  c.globalAlpha = 1;
}

/** Corps d'un rouleau : un cylindre debout, éclairé à gauche, ombré à droite. */
function traceRollBody(c: CanvasRenderingContext2D, centerX: number, top: number, bottom: number) {
  const capHeight = ROLL_RADIUS * 0.45;
  c.beginPath();
  c.moveTo(centerX - ROLL_RADIUS, top);
  c.lineTo(centerX - ROLL_RADIUS, bottom);
  c.ellipse(centerX, bottom, ROLL_RADIUS, capHeight, 0, Math.PI, 0, true);
  c.lineTo(centerX + ROLL_RADIUS, top);
  c.closePath();
}

/** Bout du rouleau vu d'en haut : le papier enroulé en spirale. */
function drawRollCap(c: CanvasRenderingContext2D, look: CartoucheLook, centerX: number, top: number) {
  const capHeight = ROLL_RADIUS * 0.45;
  c.beginPath();
  c.ellipse(centerX, top, ROLL_RADIUS, capHeight, 0, 0, Math.PI * 2);
  c.fillStyle = look.paperShade;
  c.fill();
  c.strokeStyle = look.ink;
  c.lineWidth = 0.8;
  c.stroke();
  const curl = spiralPoints(0, 0, ROLL_RADIUS * 0.85, -Math.PI / 2, 1.6, 1, 0.8, 24).map(
    ([x, y]) => [centerX + x, top + y * 0.45] as Point,
  );
  taperedStroke(c, curl, (t) => 0.9 * (1 - t) + 0.2, look.ink);
}

/** Contour à la plume du rouleau (plus épais du côté de l'ombre) et rehaut clair du côté éclairé. */
function drawRollOutline(
  c: CanvasRenderingContext2D,
  look: CartoucheLook,
  centerX: number,
  top: number,
  bottom: number,
) {
  const side = (x: number, width: number) =>
    taperedStroke(
      c,
      [
        [x, top],
        [x + 0.3, (top + bottom) / 2],
        [x, bottom],
      ],
      penWidth(width),
      look.ink,
      4,
    );
  side(centerX - ROLL_RADIUS, 1.1);
  side(centerX + ROLL_RADIUS, 1.7);
  c.beginPath();
  c.ellipse(centerX, bottom, ROLL_RADIUS, ROLL_RADIUS * 0.45, 0, 0, Math.PI);
  c.strokeStyle = look.ink;
  c.lineWidth = 1.3;
  c.stroke();
  c.strokeStyle = look.paperLight;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(centerX - ROLL_RADIUS * 0.45, top + 3);
  c.lineTo(centerX - ROLL_RADIUS * 0.45, bottom - 2);
  c.stroke();
}

/** Un rouleau à un bout du papier ; `hatched` : ombre en hachures (pirate) plutôt qu'en lavis. */
function drawRoll(c: CanvasRenderingContext2D, look: CartoucheLook, centerX: number, height: number, hatched: boolean) {
  const top = -ROLL_OVERHANG,
    bottom = height + ROLL_OVERHANG,
    light = c.createLinearGradient(centerX - ROLL_RADIUS, 0, centerX + ROLL_RADIUS, 0);
  light.addColorStop(0, look.paperLight);
  light.addColorStop(0.35, look.paper);
  light.addColorStop(1, hatched ? look.paper : look.paperShade);
  traceRollBody(c, centerX, top, bottom);
  c.fillStyle = light;
  c.fill();
  if (hatched) {
    traceRollBody(c, centerX, top, bottom);
    hatchCurrentPath(c, centerX + ROLL_RADIUS * 0.15, top, centerX + ROLL_RADIUS, bottom + ROLL_RADIUS, look.ink);
  }
  drawRollOutline(c, look, centerX, top, bottom);
  drawRollCap(c, look, centerX, top);
}

/**
 * Cartouche en rouleau, dans un repère dont l'origine est le coin haut gauche du papier.
 * `torn` : parchemin déchiré et roussi, ombré de hachures (carte de pirate).
 */
export function drawScrollFrame(
  c: CanvasRenderingContext2D,
  look: CartoucheLook,
  width: number,
  height: number,
  torn: boolean,
) {
  drawPaper(c, look, width, height, torn);
  drawRoll(c, look, 0, height, torn);
  drawRoll(c, look, width, height, torn);
}

/** Place laissée de chaque côté du titre par les rouleaux. */
export const SCROLL_SIDE_ROOM = ROLL_RADIUS + 4;
