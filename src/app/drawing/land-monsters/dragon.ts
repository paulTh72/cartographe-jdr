/**
 * dragon
 * Le dragon des légendes : quatre pattes, ailes de chauve-souris, écailles et longues cornes.
 * Ordre du dessin : aile et pattes du fond, queue, corps, tête, puis l'aile de devant.
 */
import { BeastPoint, pointBetween, readPoints, smoothPoints } from './engraving/beast-points.js';
import { drawClaw, drawEye, drawHorn, drawSkullScales, drawTeeth, repeatLine } from './engraving/beast-details.js';
import { drawBeastGround, GROUND_Y } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody, paintBellyPlates } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, tubePoint, tubeSection } from './engraving/volumes.js';

/** Une aile : où elle s'attache, son poignet, le bout de ses doigts et son point d'attache à l'arrière. */
interface WingPose {
  root: BeastPoint;
  wrist: BeastPoint;
  /** Bouts des doigts, puis point où la peau rejoint le corps. */
  tips: BeastPoint[];
  isBehind: boolean;
}

const FRONT_WING: WingPose = {
  root: [2, -8],
  wrist: [-6, -44],
  tips: readPoints('-46,-42 -49,-22 -37,-7 -12,-4'),
  isBehind: false,
};
const BACK_WING: WingPose = {
  root: [6, -10],
  wrist: [20, -41],
  tips: readPoints('47,-33 43,-17 30,-9 14,-4'),
  isBehind: true,
};
/** Assombrissement de l'aile et des pattes du fond. */
const BACK_WING_DARKENING = 0.28;
const BACK_LEG_DARKENING = 0.3;
/** Abscisse des griffes, à partir du talon. */
const CLAW_OFFSETS = [0.8, 2.7, 4.6];

/** Dessine le dragon. */
export function drawDragon(pen: BeastPen) {
  drawBeastGround(pen, -36, 32);
  drawWing(pen, BACK_WING);
  drawBackLegs(pen);
  drawTailTip(pen);
  drawBody(pen);
  drawHead(pen);
  drawWing(pen, FRONT_WING);
}

/** Aile de peau tendue entre des doigts. */
function drawWing(pen: BeastPen, wing: WingPose) {
  const { root, wrist, tips } = wing,
    darkening = wing.isBehind ? BACK_WING_DARKENING : 0,
    elbowX = Math.max(root[0], wrist[0]),
    middleY = (root[1] + wrist[1]) / 2,
    edge: BeastPoint[] = [
      [root[0], root[1], true],
      [elbowX + 2.4, middleY + 2],
      [wrist[0], wrist[1], true],
    ],
    membrane = closedShape([...edge, ...scallopedEdge(wing)], { bulge: 0.35, darkening });
  engraveBody(pen, [membrane], {
    tone: wing.isBehind ? 'wingBehind' : 'wing',
    hatchAngle: 1.15,
    hatchSpacing: 0.7,
    smoothing: 3,
  });
  pen.inside([membrane], () => drawWingFolds(pen, wing));
  for (const tip of tips.slice(0, -1))
    engraveBody(pen, [tube([wrist, knuckle(wrist, tip), tip], [2, 1.3, 0.3], { darkening })], {
      outline: 0.35,
      smoothing: 1,
    });
  const arm: BeastPoint[] = [[root[0] - 2, root[1] + 3], root, [elbowX + 3, middleY + 2], wrist];
  engraveBody(pen, [tube(arm, [5, 7.5, 4.6, 2.8], { darkening, scales: { size: 1.5, from: -1, to: 1 } })], {
    outline: 0.45,
  });
  drawClaw(pen, wrist, -1.2, 3.6, 1.6);
}

/** Bord de l'aile : la peau rentre entre deux doigts. */
function scallopedEdge({ wrist, tips }: WingPose): BeastPoint[] {
  return tips.flatMap((tip, i): BeastPoint[] => {
    const corner: BeastPoint = [tip[0], tip[1], true];
    return i ? [pointBetween(pointBetween(tips[i - 1], tip, 0.5), wrist, 0.2), corner] : [corner];
  });
}

/** Articulation au milieu d'un doigt de l'aile. */
function knuckle(wrist: BeastPoint, tip: BeastPoint): BeastPoint {
  return [(wrist[0] + tip[0]) / 2 + 1.5, (wrist[1] + tip[1]) / 2 - 2];
}

/** Plis de la peau : courts le long des doigts, longs depuis le bord. */
function drawWingFolds(pen: BeastPen, { wrist, tips }: WingPose) {
  tips.forEach((tip, i) => {
    const finger = smoothPoints([wrist, knuckle(wrist, tip), tip]);
    for (let fold = 1; fold < 9; fold++) {
      const [x, y] = finger[fold * 2],
        spread = fold * 0.3;
      pen.flick(
        [
          [x, y],
          [x + 1.6 + spread / 3, y + 1.9],
          [x + 2 + spread, y + 4.2 + spread],
        ],
        0.32,
        pen.tones.hatch,
      );
      pen.flick(
        [
          [x, y],
          [x - 1.6, y + 1.7],
          [x - 2.8, y + 3.6],
        ],
        0.26,
        pen.tones.hatch,
      );
    }
    if (!i) return;
    for (let fold = 0; fold < 6; fold++) {
      const start = pointBetween(tips[i - 1], tip, (fold + 0.7) / 6.4),
        middle = pointBetween(start, wrist, 0.3),
        line: BeastPoint[] = [
          pointBetween(start, wrist, 0.1),
          [middle[0], middle[1] - 0.5],
          pointBetween(start, wrist, 0.55),
        ];
      pen.flick(line, 0.34, pen.tones.hatch);
    }
  });
}

function footAt(x: number, darkening = 0): Tube {
  const y = GROUND_Y;
  return tube(
    [
      [x - 2, y - 2.2],
      [x + 1.5, y - 1.4],
      [x + 4, y - 1],
    ],
    [4.4, 4.6, 3],
    { darkening },
  );
}

function drawFootClaws(pen: BeastPen, x: number) {
  for (const offset of CLAW_OFFSETS) drawClaw(pen, [x + offset, GROUND_Y - 1.1], 0.42, 3, 1.5);
}

function drawBackLegs(pen: BeastPen) {
  const darkening = BACK_LEG_DARKENING;
  engraveBody(
    pen,
    [
      tube('-10,4 -3,13 -9,20 -5,27', [14, 9, 5.4, 4.4], { darkening }),
      footAt(-5, darkening),
      tube('13,0 20,10 17,19 21,27', [11, 7.4, 5.2, 4.2], { darkening }),
      footAt(21, darkening),
    ],
    { tone: 'baseBehind' },
  );
  drawFootClaws(pen, -5);
  drawFootClaws(pen, 21);
}

/** Dard au bout de la queue. */
function drawTailTip(pen: BeastPen) {
  pen.fillShape('-46,7! -49,3.5 -44,-2.5! -40.5,3 -41,7! -44,5.4', pen.tones.ink);
  pen.fillShape('-46,6! -47.6,3.6 -44.2,-0.6! -41.8,3.2 -42.4,5.4! -44,4.6', pen.tones.wing);
}

/** Queue, torse, cou et pattes de devant, fondus ensemble. */
function drawBody(pen: BeastPen) {
  const growsBackward = true,
    tail = tube('-46,5 -53,11 -50,21 -39,20 -27,9 -15,3', [1.4, 3.2, 5, 7.4, 11, 15], {
      growsBackward,
      scales: { size: 1.75, from: -0.95, to: 0.45 },
      roundness: 5,
    }),
    torso = tube('-17,2 -7,-1 5,0 14,-4', [18, 19, 21, 19], {
      growsBackward,
      scales: { size: 1.9, from: -0.95, to: 0.5 },
    }),
    neck = tube('10,-4 20,-9 25,-18 24,-28 30,-34', [19, 14.5, 10.5, 8.8, 9], {
      growsBackward,
      scales: { size: 1.6, from: -0.95, to: 0.25 },
      height: 1,
    });
  drawSpikes(pen, tail, { spacing: 5, height: 4, start: 0.1, end: 0.97 });
  drawSpikes(pen, torso, { spacing: 6, height: 5, start: 0, end: 1 });
  drawSpikes(pen, neck, { spacing: 5, height: 5, start: 0.1, end: 0.95 });
  engraveBody(pen, [tail, torso, neck, ...frontLegs(), footAt(-20), footAt(11)], {
    hatchAngle: 0.7,
    paintMarkings: () => {
      paintBellyPlates(pen, tubeSection(tail, 0, -9), { from: 0.5, spacing: 2 });
      paintBellyPlates(pen, torso, { from: 0.55, spacing: 2.2 });
      paintBellyPlates(pen, tubeSection(neck, 7), { from: 0.3, spacing: 2.1, fadeLength: 12 });
    },
  });
  drawFootClaws(pen, -20);
  drawFootClaws(pen, 11);
}

function frontLegs(): Tube[] {
  return [
    tube('-17,4 -14,12 -23,19 -20,27', [18, 13.5, 6.4, 5], {
      creaseReach: 9,
      coversBelly: true,
      height: 3,
      growsBackward: true,
      scales: { size: 1.7, from: -0.8, to: 0.8 },
    }),
    tube('10,2 8,11 13,18 11,27', [13, 9, 6, 4.8], {
      creaseReach: 7,
      coversBelly: true,
      height: 4,
      growsBackward: true,
      scales: { size: 1.6, from: -0.8, to: 0.8 },
    }),
  ];
}

/** Épines du dos : écart et taille, entre deux parts de la longueur du tube. */
interface SpikeRow {
  spacing: number;
  height: number;
  start: number;
  end: number;
}

/** Rangée d'épines le long du dos, plus petites là où le corps est mince. */
function drawSpikes(pen: BeastPen, body: Tube, row: SpikeRow) {
  const count = body.centerline.length;
  for (let i = Math.round(row.start * count) + 2; i < row.end * count - 2; i += row.spacing) {
    const [x, y] = tubePoint(body, i, -1),
      [outX, outY] = [-body.normals[i][0], -body.normals[i][1]],
      height = row.height * (0.75 + 0.25 * Math.sin(i)) * Math.min(1, body.widths[i] / 6),
      // Un point de l'épine : le long du dos, puis vers le dehors.
      place = (along: number, outward: number, isCorner = false): BeastPoint => [
        x + outY * along + outX * outward,
        y - outX * along + outY * outward,
        isCorner,
      ],
      back: BeastPoint[] = [
        place(1.5, -1, true),
        place(1, height * 0.5),
        place(2.6, height, true),
        place(-0.6, height * 0.4),
        place(-1.5, -1, true),
      ];
    pen.fillShape(back, pen.tones.ink);
    pen.fillShape([place(0.7, 0, true), place(1.8, height * 0.7, true), place(-0.4, 0, true)], pen.tones.horn);
  }
}

function drawHead(pen: BeastPen) {
  const { tones } = pen;
  drawHorn(pen, '28,-40 22,-45 14,-46 8,-51', [3, 2.8, 1.9, 0.2]);
  pen.fillShape('33,-35 50,-39 49,-27 35,-27', tones.mouth);
  pen.line('36,-30 42,-31 47,-33.5 51,-32.5', 1.7, tones.tongue);
  engraveBody(pen, [closedShape('28,-31 35,-28.4 42,-28 48.5,-29.4 49.4,-27.6 44,-24.6 35,-23.6 27,-26')], {
    tone: 'belly',
  });
  drawTeeth(pen, [37, -28.4], [48.4, -29.4], 8, 2.5, -1);
  drawClaw(pen, [31, -24.6], 2.2, 4, 1.6, 'horn');
  drawClaw(pen, [35, -23.6], 2.2, 5, 1.6, 'horn');
  drawClaw(pen, [39, -24], 2.2, 3.4, 1.6, 'horn');
  drawClaw(pen, [27, -32], 2.7, 6, 2, 'horn');
  drawClaw(pen, [26.5, -35], 2.95, 7, 2, 'horn');
  drawClaw(pen, [27, -28.4], 2.4, 4.6, 2, 'horn');
  drawHorn(pen, '31,-41 25,-48 17,-50 10,-55', [3.6, 3.2, 2.2, 0.2]);
  const skull =
    '23,-36 26,-42 32,-44.4 37,-42.4 41,-40 46,-40.8 50.6,-39.6 52.4,-36.8! 50,-35.2 43,-35.6 37,-33.6 32,-29.4 26,-28.6';
  engraveBody(pen, [closedShape(skull)], { hatchAngle: 0.2 });
  drawTeeth(pen, [51.6, -36.4], [38, -34], 10, 2.7, -1);
  drawEye(pen, 37.4, -39.4, 1.35, { hasSlit: true, angle: 0.3 });
  pen.fillShape('47.4,-39.6 49.2,-39.8 49.6,-38.6 48,-38.3', tones.ink);
  pen.line('46.4,-39.4 48.4,-41 50.6,-39.8', 0.45);
  repeatLine(pen, '41,-39.6 42,-38 41.4,-36.4', 4, [1.5, 0], 0.32);
  drawSkullScales(pen, [27.1, -38.9], 3, 2.2, 2.5);
}
