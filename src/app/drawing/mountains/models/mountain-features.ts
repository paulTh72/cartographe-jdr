/**
 * mountain-features
 * Ce qui rend certaines montagnes uniques : bancs de roche, glacier, cascade et trou dans la roche (la grotte et le lac
 * sont dans mountain-springs).
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { fadeColor } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import type { MountainFeature } from './mountain-model.js';
import type { MountainLook } from './mountain-looks.js';
import { type MountainRelief, roughen } from './mountain-relief.js';
import { drawCave, drawLake } from './mountain-springs.js';

/** Écart entre deux crevasses, en points du tracé du glacier. */
const CREVASSE_GAP = 2;
/** Longueur d'un morceau de banc de roche entre deux cassures. */
const STRATUM_PIECE = 15;

type FeatureOf<Kind> = Extract<MountainFeature, { kind: Kind }>;

/** Dessine une particularité d'un massif, par-dessus ses versants et ses traits. */
export function drawFeature(pen: TreePen, look: MountainLook, relief: MountainRelief, feature: MountainFeature) {
  pen.context.save();
  pen.traceOutline(relief.outline);
  pen.context.clip();
  if (feature.kind === 'strata') drawStrata(pen, look, relief, feature);
  else if (feature.kind === 'glacier') drawGlacier(pen, look, feature);
  else if (feature.kind === 'window') carveWindow(pen, look, feature);
  else if (feature.kind === 'cave') drawCave(pen, look, feature);
  else if (feature.kind === 'lake') drawLake(pen, look, feature);
  pen.context.restore();
  // l'écume du pied déborde du massif : la cascade n'est pas découpée à son contour
  if (feature.kind === 'waterfall') drawWaterfall(pen, look, feature);
}

/** Bancs de roche : lignes cassées, interrompues, avec un liseré clair dessous. */
function drawStrata(pen: TreePen, look: MountainLook, relief: MountainRelief, feature: FeatureOf<'strata'>) {
  const left = relief.crest[0][0],
    right = relief.crest[relief.crest.length - 1][0],
    middle = (left + right) / 2;
  for (const height of feature.heights)
    for (let x = left; x < right; x += STRATUM_PIECE * (0.7 + pen.random() * 0.5)) {
      if (pen.random() < 0.14) continue;
      const yAt = (place: number) => -height - (place - middle) * feature.slope,
        end = x + STRATUM_PIECE * (0.6 + pen.random() * 0.5),
        step = (pen.random() - 0.5) * 2,
        ledge = roughen(
          [
            [x, yAt(x) + step],
            [end, yAt(end) + step],
          ],
          0.16,
          pen.random,
        );
      pen.stroke(
        ledge.map(([px, py]): Point => [px, py + 1.3]),
        1.5,
        fadeColor(look.rock.highlight, 0.6),
        0.1,
      );
      pen.stroke(ledge, look.ridgeWidth * 0.95, look.ink, 0.15);
    }
}

/** Glacier : langue de glace ombrée à droite, moraines sur les bords et crevasses en travers. */
function drawGlacier(pen: TreePen, look: MountainLook, { course }: FeatureOf<'glacier'>) {
  const center = smoothCurve(
      course.map(([x, height]): Point => [x, -height]),
      6,
    ),
    halfWidths = smoothCurve(
      course.map(([, , halfWidth], i): Point => [i, halfWidth]),
      6,
    ).map(([, width]) => width),
    leftSide = center.map(([x, y], i): Point => [x - halfWidths[i], y]),
    rightSide = center.map(([x, y], i): Point => [x + halfWidths[i], y]);
  pen.traceOutline([...leftSide, ...[...rightSide].reverse()]);
  pen.fillGradient(
    [-14, 0],
    [16, 4],
    [
      [0, look.snow.litTop],
      [0.55, look.snow.litFoot],
      [1, look.snow.shadeNear],
    ],
  );
  drawCrevasses(pen, look, center, halfWidths);
  // la moraine du milieu : un filet de pierres qui suit la glace
  pen.stroke(
    center.map(([x, y], i): Point => [x + halfWidths[i] * 0.3, y]),
    look.hatchWidth * 1.5,
    fadeColor(look.rock.shadeNear, 0.7),
  );
  pen.stroke(leftSide, look.ridgeWidth, look.ink);
  pen.stroke(rightSide, look.ridgeWidth * 1.2, look.ink);
}

/** Crevasses : petits arcs en travers de la glace, de longueurs inégales. */
function drawCrevasses(pen: TreePen, look: MountainLook, center: Point[], halfWidths: number[]) {
  for (let i = 3; i < center.length - 1; i += CREVASSE_GAP) {
    const [x, y] = center[i],
      reach = halfWidths[i] * (0.4 + pen.random() * 0.45),
      shift = (pen.random() - 0.5) * halfWidths[i] * 0.7;
    pen.stroke(
      [
        [x + shift - reach, y - 0.6],
        [x + shift, y + 1.7],
        [x + shift + reach, y - 0.4],
      ],
      look.hatchWidth * 1.3,
      look.snowEdge,
      0.1,
    );
  }
}

/** Cascade : ruban d'eau clair, filets plus foncés et éclaboussures en petits arcs au pied. */
function drawWaterfall(pen: TreePen, look: MountainLook, { course }: FeatureOf<'waterfall'>) {
  const fall = course.map(([x, height]): Point => [x, -height]),
    shifted = (dx: number) => fall.map(([x, y]): Point => [x + dx, y]);
  pen.ribbon(fall, (t) => 5.4 + t * 3, look.ink);
  pen.ribbon(fall, (t) => 4 + t * 3, look.water);
  pen.ribbon(shifted(-0.9), (t) => 1.6 + t * 1.2, look.waterLight);
  pen.stroke(shifted(1.3), 0.9, look.waterLight, 0.3);
  const [x, y] = fall[fall.length - 1];
  pen.dab(x, y + 0.5, 9, 2.8, 0, look.water);
  for (const [dx, radius] of [
    [-5, 2.6],
    [0, 3.2],
    [5, 2.4],
  ]) {
    const splash: Point[] = [
      [x + dx - radius, y + 0.6],
      [x + dx, y - radius * 0.8],
      [x + dx + radius, y + 0.6],
    ];
    pen.stroke(splash, 1.3, look.waterLight, 0.3);
  }
  pen.stroke(
    [
      [x - 9, y + 1],
      [x, y + 3.7],
      [x + 9, y + 1],
    ],
    look.hatchWidth,
    look.ink,
  );
}

/** Trou : on voit le fond de la carte à travers, et l'épaisseur de la roche sur son bord gauche et en haut. */
function carveWindow(pen: TreePen, look: MountainLook, { outline }: FeatureOf<'window'>) {
  const { context } = pen,
    corners = outline.map(([x, height]): Point => [x, -height]),
    hole = roughen([...corners, corners[0]], 0.2, pen.random);
  pen.traceOutline(hole);
  pen.outlinePath(look.ink, look.ridgeWidth * 1.4);
  context.fillStyle = look.rock.shadeNear;
  context.fill();
  context.save();
  context.clip();
  pen.traceOutline(hole.map(([x, y]): Point => [x + 3.4, y + 2.6]));
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = '#000';
  context.fill();
  context.globalCompositeOperation = 'source-over';
  pen.outlinePath(look.ink, look.hatchWidth);
  context.restore();
}
