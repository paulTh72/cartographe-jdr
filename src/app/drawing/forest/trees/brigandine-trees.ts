/**
 * brigandine-trees
 * Arbres du style Brigandine, en noir et blanc : contour net, dégradés de gris, feuillage pointu.
 * Chêne trapu, épicéa étroit et sombre, bouleau sans feuilles, peuplier en flamme.
 */
import { blendColors } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import { drawConiferTip } from './conifer-boughs.js';
import { bentLine, leafTone, type LeafTones, type TreePen } from './tree-pen.js';
import { drawBirchMarks, drawFork, drawTrunk, type Branch } from './tree-trunks.js';
import { createTuft, fillTuft, scatterDabs, tracePointedTuft, type TuftSpot } from './tree-tufts.js';

export const BRIGANDINE_INK = '#222222';
const TRUNK_COLOR = '#555552';
const BIRCH_BARK = '#e2e2df';
const OAK_TONES: LeafTones = { light: '#c4c4c0', mid: '#94948f', dark: '#676764' };
const SPRUCE_TONES: LeafTones = { light: '#a4a4a0', mid: '#62625f', dark: '#3b3b39' };
const POPLAR_TONES: LeafTones = { light: '#b8b8b4', mid: '#848480', dark: '#5a5a57' };
const SHADOW_COLOR = '#1c1c1c';
/** Force de l'ombre au sol. */
const SHADOW_STRENGTH = 0.13;
/** Étages de branches de l'épicéa. */
const SPRUCE_TIERS = 11;
/** Profondeur des ramifications du bouleau nu : plus grand, il a plus de brindilles. */
const TWIG_DEPTH = 4;
/** Le bouleau nu est resserré en largeur. */
const BIRCH_WIDTH_SCALE = 0.82;
/** Pointes de feuillage de chaque côté du peuplier, et mèches dessinées dedans. */
const POPLAR_SPIKES = 13;
const POPLAR_WISPS = 26;

/** Ombre au sol des arbres de Brigandine. */
export function paintBrigandineShadow(pen: TreePen, width: number) {
  pen.groundShadow(width, SHADOW_COLOR, SHADOW_STRENGTH);
}

/** Touffe à feuilles pointues : contour, dégradé de gris, feuilles claires à gauche et plis d'encre. */
export function drawGreyTuft(pen: TreePen, spot: TuftSpot, tones: LeafTones) {
  const [centerX, centerY, radiusX, radiusY] = spot,
    context = pen.context;
  tracePointedTuft(context, createTuft(pen, spot, 21, 0.5));
  pen.outlinePath(BRIGANDINE_INK, 2.7);
  const lightCorner: Point = [centerX - radiusX * 0.6, centerY - radiusY],
    darkCorner: Point = [centerX + radiusX * 0.5, centerY + radiusY];
  fillTuft(pen, lightCorner, darkCorner, tones, 0.5);
  context.save();
  context.clip();
  const contrasted: LeafTones = {
      light: blendColors(tones.light, '#ffffff', 0.25),
      mid: tones.mid,
      dark: blendColors(tones.dark, BRIGANDINE_INK, 0.25),
    },
    leaves = scatterDabs(pen, 34, { across: 0.4, down: 0.6, spread: 0.25 });
  for (const { across, down, light, size } of leaves) {
    const x = centerX + across * radiusX * 0.95,
      y = centerY + down * radiusY * 0.95,
      angle = Math.atan2(down + 0.35, across),
      length = 4.6 + size * 2,
      tip: Point = [x + Math.cos(angle) * length, y + Math.sin(angle) * length];
    const widthAt = (t: number) => 3.8 * Math.sin(Math.PI * (0.12 + t * 0.88));
    pen.ribbon(bentLine([x, y], tip, 0), widthAt, leafTone(contrasted, light));
  }
  for (const { across, down } of leaves.slice(0, 7)) {
    const x = centerX + across * radiusX * 0.85,
      y = centerY + down * radiusY * 0.85;
    pen.stroke(bentLine([x, y], [x + 4, y + 3.5], 0.25), 1.2, BRIGANDINE_INK, 0.2);
  }
  context.restore();
}

/** Chêne trapu, au gros tronc tordu. */
export function drawBrigandineOak(pen: TreePen, variant: number) {
  const side = variant ? -1 : 1,
    trunk: Point[] = [
      [0, 1],
      [3 * side, -14],
      [-3 * side, -32],
    ],
    branchEnds: Point[] = [
      [-34, -50],
      [32, -54],
      [4 * side, -66],
    ];
  paintBrigandineShadow(pen, 38);
  const branches = branchEnds.map((end): Branch => [[[-side, -22], [end[0] * 0.45, -35], end], 7, 2]);
  drawFork(pen, [[trunk, 14, 10], ...branches], TRUNK_COLOR, BRIGANDINE_INK);
  drawTrunk(pen, trunk, { startWidth: 13, endWidth: 9, color: TRUNK_COLOR, barkLines: 9, barkColor: '#93938f' });
  const spots: TuftSpot[] = variant
    ? [
        [8, -84, 22, 14],
        [-20, -74, 20, 13],
        [34, -66, 19, 13],
        [-36, -54, 17, 11],
        [6, -62, 21, 12],
      ]
    : [
        [-6, -86, 22, 14],
        [22, -76, 21, 13],
        [-32, -68, 19, 13],
        [38, -56, 16, 11],
        [-4, -62, 22, 12],
      ];
  for (const spot of spots) drawGreyTuft(pen, spot, OAK_TONES);
}

/** Épicéa en flèche, étroit et sombre, aux branches courtes qui tombent. */
export function drawBrigandineSpruce(pen: TreePen, variant: number) {
  paintBrigandineShadow(pen, 17);
  const look = { startWidth: 5.5, endWidth: 4.5, color: TRUNK_COLOR, ink: BRIGANDINE_INK, barkLines: 0 };
  drawTrunk(
    pen,
    [
      [0, 1],
      [0, -16],
    ],
    look,
  );
  for (let tier = 0; tier < SPRUCE_TIERS; tier++)
    for (const side of (tier + variant) % 2 ? [1, -1] : [-1, 1]) drawSpruceBough(pen, tier / (SPRUCE_TIERS - 1), side);
  drawConiferTip(pen, SPRUCE_TONES.light, SPRUCE_TONES.dark, BRIGANDINE_INK);
}

/** Une branche tombante de l'épicéa ; `share` va de 0 en bas à 1 en haut. */
function drawSpruceBough(pen: TreePen, share: number, side: number) {
  const y = -13 - share * 82,
    height = 14 - share * 4,
    reach = side * (17.5 * Math.pow(1 - share, 0.8) + 3.5) * (0.85 + pen.random() * 0.32),
    { light, mid, dark } = SPRUCE_TONES;
  const outline: Point[] = [
    [-side * 3, y - height * 0.8],
    [reach * 0.5, y - height * 0.45],
    [reach, y + 3],
    [reach * 0.72, y + 1.5],
    [reach * 0.52, y + 6.5 - share * 2],
    [reach * 0.3, y + 2],
    [side * 0.5, y + 6 - share * 2],
    [-side * 3, y - 2],
  ];
  pen.traceOutline(smoothCurve(outline, 4));
  pen.outlinePath(BRIGANDINE_INK, 2);
  pen.fillGradient(
    [0, y - height * 0.8],
    [side * 3, y + 6],
    [
      [0, side < 0 ? light : blendColors(mid, light, 0.45)],
      [0.6, mid],
      [1, dark],
    ],
  );
  for (const place of [0.3, 0.62]) {
    const x = reach * place,
      crease: Point[] = [
        [x * 0.7, y - height * 0.35],
        [x, y - 1],
        [x * 1.12, y + 3],
      ];
    pen.stroke(crease, 1.1, side < 0 ? '#c6c6c2' : BRIGANDINE_INK);
  }
}

/** Une branche du bouleau nu ; `depth` compte les fourches depuis le tronc. */
interface BareTwig {
  points: Point[];
  width: number;
  depth: number;
}

/** Bouleau sans feuilles : tronc clair et ramure d'encre. */
export function drawBrigandineBirch(pen: TreePen, variant: number) {
  const side = variant ? -1 : 1,
    twigs: BareTwig[] = [];
  paintBrigandineShadow(pen, 24);
  growTwigs(pen, twigs, { start: [0, 0], angle: -Math.PI / 2 + 0.05 * side, length: 36, width: 7, depth: 0 });
  pen.context.save();
  pen.context.scale(BIRCH_WIDTH_SCALE, 1);
  for (const { points, width, depth } of twigs) {
    const inkMargin = depth < 2 ? 2.5 : depth < 3 ? 1.3 : 0.25;
    pen.ribbon(points, (t) => width * (1.05 - t * 0.35) + inkMargin, BRIGANDINE_INK);
  }
  for (const { points, width, depth } of twigs)
    if (depth < 3) pen.ribbon(points, (t) => width * (1 - t * 0.35), depth < 2 ? BIRCH_BARK : '#c9c9c5');
  drawBirchMarks(
    pen,
    [
      [0, 0],
      [0.5 * side, -16],
      [1.5 * side, -36],
    ],
    7,
    BRIGANDINE_INK,
    7,
  );
  pen.context.restore();
}

/** Fait pousser une branche, puis celles qui partent de son bout et de son milieu. */
function growTwigs(
  pen: TreePen,
  twigs: BareTwig[],
  branch: { start: Point; angle: number; length: number; width: number; depth: number },
) {
  const { start, angle, length, width, depth } = branch,
    end: Point = [start[0] + Math.cos(angle) * length, start[1] + Math.sin(angle) * length];
  twigs.push({ points: bentLine(start, end, (pen.random() - 0.5) * 0.25), width, depth });
  if (depth >= TWIG_DEPTH) return;
  const count = depth < 1 ? 3 : pen.random() > 0.55 ? 3 : 2,
    outward = depth > 2 ? Math.cos(angle) * 0.12 : 0;
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * (0.5 - depth * 0.02) + (pen.random() - 0.5) * 0.25 + outward;
    const childLength = length * (0.66 + pen.random() * 0.16);
    growTwigs(pen, twigs, {
      start: end,
      angle: angle + spread,
      length: childLength,
      width: width * 0.58,
      depth: depth + 1,
    });
  }
  if (!depth) return;
  const middle: Point = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2],
    sideAngle = angle + (pen.random() < 0.5 ? 0.55 : -0.55);
  growTwigs(pen, twigs, {
    start: middle,
    angle: sideAngle,
    length: length * 0.55,
    width: width * 0.45,
    depth: depth + 2,
  });
}

/** Peuplier en flamme, bordé de pointes. */
export function drawBrigandinePoplar(pen: TreePen, variant: number) {
  const height = variant ? 104 : 112,
    halfWidth = variant ? 14 : 12,
    { light, mid, dark } = POPLAR_TONES;
  paintBrigandineShadow(pen, 17);
  drawTrunk(
    pen,
    [
      [0, 1],
      [0, -14],
    ],
    { startWidth: 6, endWidth: 5, color: TRUNK_COLOR, ink: BRIGANDINE_INK, barkLines: 0 },
  );
  pen.traceOutline(poplarOutline(height, halfWidth));
  pen.context.miterLimit = 3;
  pen.outlinePath(BRIGANDINE_INK, 3, 'miter');
  pen.fillGradient(
    [-halfWidth, 0],
    [halfWidth, 0],
    [
      [0, light],
      [0.45, mid],
      [1, dark],
    ],
  );
  pen.context.save();
  pen.context.clip();
  drawPoplarWisps(pen, height, halfWidth);
  pen.context.restore();
}

/** Mèches de feuillage du peuplier, claires à gauche et sombres à droite. */
function drawPoplarWisps(pen: TreePen, height: number, halfWidth: number) {
  const litWisp = blendColors(POPLAR_TONES.light, '#ffffff', 0.3),
    shadedWisp = blendColors(POPLAR_TONES.dark, BRIGANDINE_INK, 0.5);
  for (let i = 0; i < POPLAR_WISPS; i++) {
    const share = pen.random() * 0.86,
      y = -10 - share * (height - 10),
      x = (pen.random() - 0.5) * 1.6 * halfWidth * (1 - share * 0.6);
    pen.stroke(
      [
        [x, y],
        [x * 1.12, y - 7],
        [x * 0.85, y - 15],
      ],
      1.4,
      x < 0 ? litWisp : shadedWisp,
      0.1,
    );
  }
}

/** Contour du peuplier : il monte par la droite, pointe après pointe, et redescend par la gauche. */
function poplarOutline(height: number, halfWidth: number): Point[] {
  const rightSide: Point[] = [],
    leftSide: Point[] = [];
  for (let i = 1; i < POPLAR_SPIKES; i++) {
    const share = i / POPLAR_SPIKES,
      width = halfWidth * Math.pow(Math.sin(Math.PI * Math.pow(share, 0.62)), 0.8) * (1 - share * 0.25),
      y = -9 - share * (height - 9);
    rightSide.push([width + 2.6 * (1 - share), y - 2], [width * 0.9, y - 0.5]);
    leftSide.unshift([-width * 0.9, y - 0.5], [-width - 2.2 * share, y - 4]);
  }
  return [[0, -7], ...rightSide, [0.5, -height - 9], ...leftSide];
}
