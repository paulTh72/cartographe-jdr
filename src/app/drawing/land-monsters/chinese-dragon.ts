/**
 * chinese-dragon
 * Le long dragon chinois : corps de serpent qui ondule, crinière et flammes au vent, bois de cerf et barbillons.
 * Ordre du dessin : pattes du fond, queue, corps, pattes de devant, crinière, puis la tête (voir chinese-dragon-head).
 */
import { BeastPoint, interpolate, pointBetween } from './engraving/beast-points.js';
import { drawClaw, drawManeStrand } from './engraving/beast-details.js';
import { drawBeastGround } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { drawChineseDragonHead } from './chinese-dragon-head.js';
import { engraveBody, paintBellyPlates } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, tubeSide } from './engraving/volumes.js';

/** Assombrissement des pattes du fond. */
const BACK_LEG_DARKENING = 0.25;
/** Nombre de flammes au bout de la queue. */
const TAIL_FLAME_COUNT = 9;
/** Nombre de mèches de la crinière. */
const MANE_STRAND_COUNT = 17;
/** Nombre de mèches à chaque coude. */
const ELBOW_STRAND_COUNT = 5;
/** Points du corps, à partir de la tête, laissés sans flamme : la crinière les couvre. */
const NECK_WITHOUT_FLAMES = 16;

/** Doigts d'une patte : milieu, bout, et direction de la griffe. */
const TOES: { middle: BeastPoint; tip: BeastPoint; clawAngle: number }[] = [
  { middle: [5.4, -4], tip: [8.4, -1.4], clawAngle: 0.9 },
  { middle: [6, -0.6], tip: [8, 2.4], clawAngle: 1.1 },
  { middle: [3.6, 2], tip: [4.6, 5], clawAngle: 1.4 },
  { middle: [-3.4, 1], tip: [-5, 3.4], clawAngle: 2.1 },
];

/** Dessine le dragon chinois. */
export function drawChineseDragon(pen: BeastPen) {
  drawBeastGround(pen, -46, 38);
  drawBackLegs(pen);
  drawTailFlames(pen);
  drawBody(pen);
  drawFrontLegs(pen);
  drawMane(pen);
  drawChineseDragonHead(pen);
}

function drawBackLegs(pen: BeastPen) {
  drawElbowHair(pen, 1, 14, 2.6);
  drawLeg(pen, '2,-2 -3,8 3,14 0,23', [9, 6.6, 4.6, 3.8], true);
  drawFoot(pen, 0.4, 25, 0.1, true);
  drawElbowHair(pen, 36, 8, 0.6);
  drawLeg(pen, '27,0 36,5 41,-2 42,-8', [9, 6.8, 4.6, 3.8], true);
  drawFoot(pen, 42.6, -9.6, -1.1, true);
}

function drawFrontLegs(pen: BeastPen) {
  drawElbowHair(pen, -30, 11, 2.7);
  drawLeg(pen, '-25,-1 -29,9 -21,15 -23,23', [11, 8, 5.4, 4.4], false);
  drawFoot(pen, -22.6, 26, 0.05, false);
  drawElbowHair(pen, 13, 21, 2.9);
  drawLeg(pen, '21,9 15,17 24,22 25,25', [10, 7.6, 5.2, 4.4], false);
  drawFoot(pen, 27, 26.6, -0.1, false);
}

function drawLeg(pen: BeastPen, points: string, widths: number[], isBehind: boolean) {
  const leg = tube(points, widths, {
    darkening: isBehind ? BACK_LEG_DARKENING : 0,
    growsBackward: true,
    scales: { size: 1.4, from: -0.85, to: 0.85 },
  });
  engraveBody(pen, [leg], { tone: isBehind ? 'baseBehind' : 'base' });
}

function drawFoot(pen: BeastPen, x: number, y: number, angle: number, isBehind: boolean) {
  const darkening = isBehind ? BACK_LEG_DARKENING : 0;
  pen.placed(x, y, angle, 1, () => {
    for (const { tip, clawAngle } of TOES) drawClaw(pen, tip, clawAngle, 4, 1.8);
    engraveBody(
      pen,
      [
        closedShape('-2.6,-3 2,-4 4,-1.6 2.6,1.6 -2,1.8', { roundness: 2.4, darkening }),
        ...TOES.map(({ middle, tip }) => tube([[0, -1], middle, tip], [3.4, 2.7, 2.2], { darkening })),
      ],
      { tone: isBehind ? 'baseBehind' : 'base', smoothing: 1, hatchSpacing: 0.5, outline: 0.42 },
    );
  });
}

/** Mèches qui partent du coude d'une patte. */
function drawElbowHair(pen: BeastPen, x: number, y: number, angle: number) {
  for (let i = 0; i < ELBOW_STRAND_COUNT; i++) {
    const strandAngle = angle + (i - (ELBOW_STRAND_COUNT - 1) / 2) * 0.22,
      length = 6 + (i % 2) * 2.4,
      middle: BeastPoint = [x + Math.cos(strandAngle) * length * 0.5, y + Math.sin(strandAngle) * length * 0.5 + 0.6],
      tip: BeastPoint = [x + Math.cos(strandAngle - 0.25) * length, y + Math.sin(strandAngle - 0.25) * length];
    drawManeStrand(pen, [[x, y], middle, tip], 1);
  }
}

/** Toupet de flammes au bout de la queue. */
function drawTailFlames(pen: BeastPen) {
  for (let i = 0; i < TAIL_FLAME_COUNT; i++) {
    const across = i / (TAIL_FLAME_COUNT - 1) - 0.5,
      flicker = i % 3;
    drawManeStrand(
      pen,
      [
        [-47 + across, -23],
        [-48 + across * 9, -31],
        [-45 + across * 15, -38 - flicker * 2],
        [-49 + across * 17, -46 - flicker * 3 + Math.abs(across) * 9],
      ],
      1.7,
    );
  }
}

function drawBody(pen: BeastPen) {
  const path =
      '-47,-23 -51,-12 -49,2 -39,11.5 -29,6 -23,-7 -11,-15 0,-8 4,6 12,18.6 24,18 30.6,7 28,-6 20,-16 18.6,-26 23,-33',
    body = tube(path, [3, 4.8, 7, 9, 10.6, 12, 13, 13.6, 14, 14.4, 14.4, 14, 13.4, 12, 10.6, 10], {
      growsBackward: true,
      roundness: 6,
      scales: { size: 1.9, from: -0.95, to: 0.3 },
    });
  drawBackFlames(pen, body);
  engraveBody(pen, [body], {
    hatchAngle: 0.6,
    paintMarkings: () => paintBellyPlates(pen, body, { from: 0.32, spacing: 2.6 }),
  });
}

/** Flammes sur le dos, une grande puis une petite. */
function drawBackFlames(pen: BeastPen, body: Tube) {
  const back = tubeSide(body, -1),
    spacing = 4;
  for (let i = 6; i < back.length - NECK_WITHOUT_FLAMES; i += spacing) {
    const isTall = (i / spacing) % 2,
      height = (3.6 + isTall * 1.8) * Math.min(1, body.widths[i] / 9),
      base: [BeastPoint, BeastPoint] = [back[i - 2], back[i + 3]];
    pen.fillShape(flameShape(base, body.normals[i], height * 1.12, 1.15, 2), pen.tones.ink);
    pen.fillShape(flameShape(base, body.normals[i], height * 0.8, 0.72, 1.7), pen.tones.mane);
  }
}

/** Une flamme posée sur le dos, couchée vers la queue ; `lean` règle combien elle se couche. */
function flameShape(
  [start, end]: [BeastPoint, BeastPoint],
  [normalX, normalY]: BeastPoint,
  height: number,
  widthScale: number,
  lean: number,
): BeastPoint[] {
  const middle = pointBetween(start, end, 0.5),
    place = (along: number, outward: number, isCorner = false): BeastPoint => [
      middle[0] - normalY * along - normalX * outward,
      middle[1] + normalX * along - normalY * outward,
      isCorner,
    ],
    foot = (side: BeastPoint): BeastPoint => [
      interpolate(middle[0], side[0], widthScale) + normalX * 1.2,
      interpolate(middle[1], side[1], widthScale) + normalY * 1.2,
      true,
    ];
  return [
    foot(start),
    place(lean * 0.7, height * 0.5),
    place(lean * 1.6, height, true),
    place(-0.4, height * 0.35),
    foot(end),
  ];
}

/** Crinière au vent, de la nuque à l'épaule. */
function drawMane(pen: BeastPen) {
  for (let i = 0; i < MANE_STRAND_COUNT; i++) {
    const down = i / (MANE_STRAND_COUNT - 1),
      x = 21 - down * 5,
      y = -43 + down * 21,
      length = 24 + 9 * Math.sin(i * 2.3) - down * 7;
    drawManeStrand(
      pen,
      [
        [x + 5, y + 1],
        [x - length * 0.3, y - 4 + down * 3 + Math.sin(i) * 1.6],
        [x - length * 0.65, y - 1 + down * 4 + Math.cos(i * 1.7) * 2],
        [x - length, y - 6 + down * 7 + Math.sin(i * 1.3) * 2.6],
      ],
      1.9 - down * 0.5,
    );
  }
}
