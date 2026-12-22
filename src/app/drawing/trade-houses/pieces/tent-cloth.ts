/**
 * tent-cloth
 * La toile des tentes : un pan tendu entre un sommet et un ourlet, avec ses rayures, ses plis et son ombre.
 */
import { boxPoints, type Point, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { pointBetween } from '../hand-shapes.js';

/** Une pièce cousue : sa place en travers du pan, puis du sommet vers l'ourlet (0 à 1), et son angle. */
export type ClothPatch = [across: number, down: number, angle: number];

export interface ClothPanel {
  /** Haut du pan : un seul point pour une tente pointue, deux pour un faîte. */
  top: Point[];
  /** Bas du pan, dans le même sens que le haut. */
  hem: Point[];
  color: string;
  folds: number;
  stripes?: { count: number; color: string };
  patches?: ClothPatch[];
}

/** Pan de toile, ramené à ce qu'il faut pour y placer un point. */
interface PanelFrame {
  topStart: Point;
  topEnd: Point;
  topMiddle: Point;
  hem: Point[];
  hemMiddle: Point;
}

/** Couture de l'ourlet : distance au bord, écart entre deux points, et longueur d'un point. */
const HEM_INSET = 0.55;
const STITCH_STEP = 0.75;
const STITCH_LENGTH = 0.42;
const PATCH_SIZE = { width: 1.9, height: 1.6 };
/** Moitié du côté d'un carré qui couvre n'importe quelle tente. */
const COVER_REACH = 20;

/** Un bord de toile entre deux points, creusé vers `center` (`depth` positif) ou bombé vers le dehors (négatif). */
export function curvedHem(from: Point, to: Point, center: Point, depth: number, steps = 6): Point[] {
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const share = i / steps,
      [x, y] = pointBetween(from, to, share),
      distance = Math.hypot(center[0] - x, center[1] - y) || 1,
      pull = (4 * share * (1 - share) * depth) / distance;
    return [x + (center[0] - x) * pull, y + (center[1] - y) * pull];
  });
}

/** Le point à cette part d'une ligne brisée. */
function pointAlong(line: Point[], share: number): Point {
  const last = line.length - 1,
    segment = Math.min(last - 1, Math.max(0, Math.floor(share * last)));
  return pointBetween(line[segment], line[segment + 1], share * last - segment);
}

/** Dessine un pan de toile et son ourlet. */
export function drawClothPanel(pen: SacredPen, panel: ClothPanel) {
  const { top, hem, color, folds, stripes, patches = [] } = panel,
    topStart = top[0],
    topEnd = top[top.length - 1],
    topMiddle = pointBetween(topStart, topEnd, 0.5),
    hemMiddle = hem.reduce(([x, y], point): Point => [x + point[0] / hem.length, y + point[1] / hem.length], [0, 0]),
    frame: PanelFrame = { topStart, topEnd, topMiddle, hem, hemMiddle },
    outline = [...top, ...hem.slice().reverse()],
    shadow = pen.shadowOf(hemMiddle[0] - topMiddle[0], hemMiddle[1] - topMiddle[1]);
  pen.fill(outline, color);
  pen.inside(outline, () => {
    if (stripes) drawStripes(pen, frame, stripes);
    for (const patch of patches) drawPatch(pen, frame, patch, color);
    shadePanel(pen, frame, shadow);
    for (let i = 0; i < folds; i++) drawFold(pen, frame, i, folds);
    drawHemStitches(pen, frame);
  });
  strokeHem(pen, hem, pen.look.outlineWidth * (0.52 + 0.35 * shadow));
}

function drawStripes(pen: SacredPen, { topStart, topEnd, hem }: PanelFrame, stripes: { count: number; color: string }) {
  for (let i = 0; i < stripes.count; i += 2) {
    const from = i / stripes.count,
      to = (i + 1) / stripes.count;
    pen.fill(
      [
        pointBetween(topStart, topEnd, from),
        pointBetween(topStart, topEnd, to),
        pointAlong(hem, to),
        pointAlong(hem, from),
      ],
      stripes.color,
    );
  }
}

/** Une pièce plus foncée, cousue à gros points. */
function drawPatch(pen: SacredPen, frame: PanelFrame, [across, down, angle]: ClothPatch, color: string) {
  const { topStart, topEnd, hem } = frame,
    [x, y] = pointBetween(pointBetween(topStart, topEnd, across), pointAlong(hem, across), down),
    { width, height } = PATCH_SIZE,
    patch = boxPoints(0, 0, width, height);
  pen.placed(x, y, angle, () => {
    pen.fill(patch, shiftTone(color, -0.17));
    pen.outline(patch, 0.17);
    for (let stitchX = -0.7; stitchX < 0.9; stitchX += 0.45)
      for (const edgeY of [-height / 2, height / 2])
        pen.stroke([stitchX, edgeY - 0.2], [stitchX + 0.05, edgeY + 0.2], 0.13, pen.ink(0.8), 0);
  });
}

/** L'ombre du pan, plus forte vers l'ourlet, et un reflet doux s'il regarde la lumière. */
function shadePanel(pen: SacredPen, frame: PanelFrame, shadow: number) {
  const { topStart, topEnd, topMiddle, hem, hemMiddle } = frame,
    { shadeAlpha, lightAlpha } = pen.look,
    gradient = pen.context.createLinearGradient(...topMiddle, ...hemMiddle);
  gradient.addColorStop(0, pen.shade(shadeAlpha * shadow * 0.45));
  gradient.addColorStop(0.55, pen.shade(shadeAlpha * shadow * 0.95));
  gradient.addColorStop(1, pen.shade(shadeAlpha * (0.18 + shadow * 1.15)));
  pen.context.fillStyle = gradient;
  pen.context.fillRect(-COVER_REACH, -COVER_REACH, 2 * COVER_REACH, 2 * COVER_REACH);
  if (shadow < 0.5)
    pen.fill(
      [
        pointBetween(topStart, topEnd, 0.1),
        pointBetween(topStart, topEnd, 0.9),
        pointBetween(topMiddle, pointAlong(hem, 0.8), 0.75),
        pointBetween(topMiddle, pointAlong(hem, 0.25), 0.7),
      ],
      `rgba(255,248,226,${lightAlpha * (0.7 - shadow)})`,
    );
}

/** Un pli : un sur deux est un creux ombré, les autres partent de l'ourlet. */
function drawFold(pen: SacredPen, { topStart, topEnd, hem }: PanelFrame, rank: number, count: number) {
  const across = (rank + 0.5 + pen.random(-0.3, 0.3)) / count,
    from = pointBetween(topStart, topEnd, across),
    to = pointAlong(hem, across),
    start = pen.random(0.05, 0.5),
    end = pen.random(0.72, 0.98),
    isHollow = rank % 2 === 1;
  if (isHollow) pen.stroke(pointBetween(from, to, start), pointBetween(from, to, end), 0.55, pen.shade(0.17), 0.05);
  pen.stroke(
    pointBetween(from, to, isHollow ? start : 0.62),
    pointBetween(from, to, isHollow ? end : 1),
    0.17,
    pen.ink(0.55),
    0.05,
  );
}

function drawHemStitches(pen: SacredPen, { topMiddle, hem }: PanelFrame) {
  const line = hem.map((point) =>
    pointBetween(
      point,
      topMiddle,
      HEM_INSET / Math.max(1, Math.hypot(point[0] - topMiddle[0], point[1] - topMiddle[1])),
    ),
  );
  for (let i = 1; i < line.length; i++) {
    const [from, to] = [line[i - 1], line[i]],
      length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let reach = 0.15; reach < length; reach += STITCH_STEP)
      pen.stroke(
        pointBetween(from, to, reach / length),
        pointBetween(from, to, Math.min(1, (reach + STITCH_LENGTH) / length)),
        0.12,
        pen.ink(0.55),
        0,
      );
  }
}

/** Le bord de la toile, d'un seul geste. */
function strokeHem(pen: SacredPen, hem: Point[], width: number) {
  const { context } = pen;
  context.lineCap = context.lineJoin = 'round';
  context.lineWidth = width;
  context.strokeStyle = pen.ink();
  context.beginPath();
  for (const point of hem) context.lineTo(...point);
  context.stroke();
}

/** La couture entre deux pans ; `width` est en part du contour du style. */
export function drawSeam(pen: SacredPen, from: Point, to: Point, width: number) {
  pen.stroke(from, to, pen.look.outlineWidth * width, pen.ink(), 0.004, 0.8);
}

/** Un pan d'entrée rabattu, plus clair que la tente. */
export function drawOpenFlap(pen: SacredPen, flap: Point[], color: string, fold: [Point, Point], outlineShare: number) {
  pen.castShadow(flap, 0.6);
  pen.fill(flap, color);
  pen.stroke(fold[0], fold[1], 0.16, pen.ink(0.6), 0.05);
  pen.outline(flap, pen.look.outlineWidth * outlineShare);
}
