/**
 * heraldic-dragon
 * Le dragon des blasons : une patte levée, ailes dressées, queue en S terminée par un dard, langue en flèche.
 * Ordre du dessin : aile et pattes du fond, queue et corps, tête, puis l'aile de devant.
 */
import { BeastPoint, interpolate, pointBetween, readPoints, smoothPoints } from './engraving/beast-points.js';
import { drawClaw, drawEye, drawSkullScales, drawTeeth, repeatLine } from './engraving/beast-details.js';
import { drawBeastGround, GROUND_Y } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody, paintBellyPlates } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, TUBE_STEPS, tubePoint, tubeSection, tubeSide } from './engraving/volumes.js';

/** Os de l'aile, de l'épaule à la pointe. */
const WING_BONE = readPoints('4,-4 6,-20 2,-36 -5,-53');
/** Bouts des nervures, de la pointe de l'aile au corps. */
const WING_TIPS = readPoints('-5,-53 -13,-42 -18,-32 -21,-22 -22,-12 -15,-3');
/** Hauteur de l'épaule : l'aile du fond est réduite autour d'elle. */
const SHOULDER_Y = -4;
/** Assombrissement des parties du fond. */
const BEHIND_DARKENING = 0.26;

/** Place et taille d'une des deux ailes. */
interface WingPlace {
  shiftX: number;
  scale: number;
  isBehind: boolean;
}

/** Dessine le dragon héraldique. */
export function drawHeraldicDragon(pen: BeastPen) {
  drawBeastGround(pen, -32, 28);
  drawWing(pen, { shiftX: 9, scale: 0.92, isBehind: true });
  drawBackLegs(pen);
  drawTailTip(pen);
  drawBody(pen);
  drawMouth(pen);
  drawHead(pen);
  drawWing(pen, { shiftX: -3, scale: 1, isBehind: false });
}

/** Aile dressée : bras presque vertical, nervures couchées, bord en festons. */
function drawWing(pen: BeastPen, { shiftX, scale, isBehind }: WingPlace) {
  const place = ([x, y]: BeastPoint): BeastPoint => [x * scale + shiftX, SHOULDER_Y + (y - SHOULDER_Y) * scale],
    bone = WING_BONE.map(place),
    tips = WING_TIPS.map(place),
    darkening = isBehind ? BEHIND_DARKENING : 0,
    tone = isBehind ? 'baseBehind' : 'base',
    ribs = tips.slice(1).map((tip, i): [BeastPoint, BeastPoint] => [ribRoot(bone, i), tip]),
    membrane = closedShape([...wingFrontEdge(bone), ...scallopedEdge(tips)], { bulge: 0.3, darkening });
  engraveBody(pen, [membrane], {
    tone: isBehind ? 'wingBehind' : 'wing',
    hatchAngle: 0.25,
    hatchSpacing: 0.75,
    smoothing: 3,
  });
  pen.inside([membrane], () => ribs.forEach(([root, tip]) => drawRibFolds(pen, root, tip)));
  for (const [root, tip] of ribs) {
    const middle = pointBetween(root, tip, 0.5),
      rib = tube([root, [middle[0], middle[1] - 1.2], tip], [2, 1.4, 0.3], { darkening });
    engraveBody(pen, [rib], { outline: 0.32, smoothing: 1, tone });
  }
  const arm = tube([[bone[0][0] - 1, bone[0][1] + 3], ...bone], [5, 7.4, 5, 3, 0.5], {
    darkening,
    scales: { size: 1.4, from: -1, to: 1 },
  });
  engraveBody(pen, [arm], { outline: 0.45, tone });
}

function wingFrontEdge(bone: BeastPoint[]): BeastPoint[] {
  const [shoulder, elbow, wrist, tip] = bone;
  return [[shoulder[0], shoulder[1], true], elbow, wrist, [tip[0], tip[1], true]];
}

/** Bord arrière de l'aile : un creux entre deux nervures. */
function scallopedEdge(tips: BeastPoint[]): BeastPoint[] {
  return tips.slice(1).flatMap((tip, i): BeastPoint[] => {
    const middle = pointBetween(tips[i], tip, 0.5);
    return [
      [middle[0] + 3.4, middle[1] + 0.8],
      [tip[0], tip[1], true],
    ];
  });
}

/** Départ de la nervure sur l'os : la première part de près de la pointe, la dernière de près de l'épaule. */
function ribRoot(bone: BeastPoint[], rank: number): BeastPoint {
  const curve = smoothPoints(bone, TUBE_STEPS),
    fromShoulder = 1 - (rank + 1) / 5.6;
  return curve[Math.round(fromShoulder * (curve.length - 1))];
}

/** Petits plis qui pendent le long d'une nervure. */
function drawRibFolds(pen: BeastPen, root: BeastPoint, tip: BeastPoint) {
  for (let fold = 1; fold < 14; fold++) {
    const [x, y] = pointBetween(root, tip, fold / 14);
    pen.flick(
      [
        [x, y],
        [x - 0.3, y + 2],
        [x + 0.2, y + 4 + (fold % 3)],
      ],
      0.34,
      pen.tones.hatch,
    );
  }
}

/** Serre d'aigle, posée ou levée selon `angle`. */
function drawTalon(pen: BeastPen, x: number, y: number, angle: number, darkening = 0) {
  pen.placed(x, y, angle, 1, () => {
    drawClaw(pen, [7.6, -1], 0.5, 3.4, 1.6);
    drawClaw(pen, [6, 1.6], 0.7, 3.4, 1.6);
    drawClaw(pen, [3, 2.6], 1.1, 3.4, 1.6);
    drawClaw(pen, [-4, 0.4], 2.5, 3.4, 1.6);
    engraveBody(
      pen,
      [
        tube('-1,-2 4,-2.6 8,-0.8', [3.6, 2.4, 2], { darkening }),
        tube('-1,-1 3,-0.4 6.4,1.8', [3.6, 2.4, 2], { darkening }),
        tube('-1,0 1.4,1 3.4,2.8', [3.4, 2.4, 1.9], { darkening }),
        tube('0,-1 -2.6,-1 -4.4,0.6', [3, 2, 1.7], { darkening }),
      ],
      { tone: darkening ? 'baseBehind' : 'base', smoothing: 1, hatchSpacing: 0.5, outline: 0.42 },
    );
    repeatLine(pen, '1.6,-3.8 2.2,-2.6 1.8,-1.5', 4, [1.5, 0.25], 0.28);
  });
}

/** Patte arrière à trois doigts, posée au sol. */
function drawPaw(pen: BeastPen, x: number, darkening = 0) {
  const y = GROUND_Y,
    toes = [0, 1, 2].map((toe) =>
      tube(
        [
          [x + toe * 2.1, y - 2.2],
          [x + 1.4 + toe * 2.1, y - 1.2],
        ],
        [2.8, 2.6],
        { height: 1, darkening },
      ),
    );
  for (const offset of [1.4, 3.6, 5.8]) drawClaw(pen, [x + offset, y - 1], 0.5, 3, 1.6);
  engraveBody(
    pen,
    [
      tube(
        [
          [x - 2, y - 2.6],
          [x + 1.4, y - 2],
          [x + 3.4, y - 1.6],
        ],
        [4.6, 5, 4],
        { darkening },
      ),
      ...toes,
    ],
    { tone: darkening ? 'baseBehind' : 'base', smoothing: 1, outline: 0.45 },
  );
}

/** Pattes du fond : l'une levée, comme sur les blasons. */
function drawBackLegs(pen: BeastPen) {
  const darkening = BEHIND_DARKENING;
  engraveBody(
    pen,
    [tube('14,0 25,5 32,-1 35,-8', [12, 7.6, 4.6, 3.6], { darkening, scales: { size: 1.5, from: -0.95, to: 0.8 } })],
    { tone: 'baseBehind' },
  );
  drawTalon(pen, 35.4, -9, -1, darkening);
  engraveBody(pen, [tube('-16,6 -7,13 -11,20 -6,27', [13, 9.4, 4.8, 4], { darkening })], { tone: 'baseBehind' });
  drawPaw(pen, -6, darkening);
}

/** Dard au bout de la queue. */
function drawTailTip(pen: BeastPen) {
  const spade = '-43.4,-46! -41,-39 -35.6,-31.6! -39.6,-33 -42.4,-32 -45.6,-31 -50.4,-29.6! -46.8,-36';
  engraveBody(pen, [closedShape(spade, { roundness: 2.4 })], { tone: 'wing', outline: 0.5 });
  pen.line('-43.4,-44 -42.8,-37 -42.2,-31', 0.4);
}

/** Queue, torse, cou et pattes de devant, fondus ensemble. */
function drawBody(pen: BeastPen) {
  const growsBackward = true,
    tail = tube('-43,-34 -41,-27 -34,-21 -34,-13 -42,-8 -41,0 -31,3 -22,3', [1, 2, 2.8, 3.4, 4, 5, 7, 11], {
      growsBackward,
      scales: { size: 1.4, from: -0.95, to: 0.5 },
      roundness: 4.4,
    }),
    torso = tube('-23,4 -13,1.6 0,1.4 10,-3', [15, 13, 16, 20], {
      growsBackward,
      scales: { size: 1.7, from: -0.95, to: 0.3 },
    }),
    neck = tube('8,-3 17,-9 19.6,-19 17,-29 21,-37', [20, 17, 12.6, 9.6, 9], {
      growsBackward,
      height: 1,
      scales: { size: 1.55, from: -0.95, to: 0.1 },
    });
  drawCrest(pen, torso, 2, 4, 4);
  drawCrest(pen, neck, 14, 4, 3.4);
  drawCrest(pen, tail, 40, 5, 2.6);
  engraveBody(pen, [tail, torso, neck, ...frontLegs()], {
    hatchAngle: 0.7,
    paintMarkings: () => {
      paintBellyPlates(pen, torso, { from: 0.3, spacing: 2.7 });
      paintBellyPlates(pen, tubeSection(neck, 7), { from: 0.05, spacing: 2.6, fadeLength: 12 });
    },
  });
  drawPaw(pen, -24.6);
  drawTalon(pen, 8, 28, 0);
}

function frontLegs(): Tube[] {
  return [
    tube('-22,5 -17,13 -27,20 -24,27', [18, 14, 5.8, 4.8], {
      creaseReach: 6,
      coversBelly: true,
      height: 3,
      growsBackward: true,
      scales: { size: 1.6, from: -0.8, to: 0.8 },
    }),
    tube('9,1 12,11 7,19 7.6,25', [14, 9.6, 5, 4], {
      creaseReach: 6,
      coversBelly: true,
      height: 4,
      growsBackward: true,
      scales: { size: 1.5, from: -0.8, to: 0.8 },
    }),
  ];
}

/** Crête dentelée sur l'échine, à partir du point `start` du tube. */
function drawCrest(pen: BeastPen, body: Tube, start: number, spacing: number, height: number) {
  const back = tubeSide(body, -1);
  for (let i = start; i < back.length - spacing - 1; i += spacing) {
    const [x, y] = back[i],
      next = back[i + spacing],
      [normalX, normalY] = body.normals[i],
      [rootX, rootY] = tubePoint(body, i, -0.7),
      [endX, endY] = tubePoint(body, i + spacing, -0.7),
      center = pointBetween(back[i], next, 0.5),
      tooth: BeastPoint[] = [
        [rootX, rootY, true],
        [x - normalX * height * 0.7, y - normalY * height * 0.7],
        [x - normalX * height - normalY * 1.2, y - normalY * height + normalX * 1.2, true],
        [next[0] - normalX * height * 0.25, next[1] - normalY * height * 0.25],
        [endX, endY, true],
      ],
      inner = tooth.map(
        ([toothX, toothY, isCorner]): BeastPoint => [
          interpolate(toothX, center[0], 0.28),
          interpolate(toothY, center[1], 0.28),
          isCorner,
        ],
      );
    pen.fillShape(tooth, pen.tones.ink);
    pen.fillShape(inner, pen.tones.wing);
  }
}

/** Oreille du fond, gueule ouverte, langue en flèche et mâchoire. */
function drawMouth(pen: BeastPen) {
  const { tones } = pen,
    jaw = '19,-34 25,-32.4 31,-32 35.6,-32.8 36,-31 31,-28.8 24,-28 18,-29.6';
  engraveBody(pen, [closedShape('19,-42 17.6,-52! 22.6,-46.4 23,-42', { darkening: BEHIND_DARKENING })], {
    tone: 'baseBehind',
  });
  pen.fillShape('25,-37 36,-38 36,-32 26,-32', tones.mouth);
  pen.line('28,-34 35,-34.6 40,-33 43,-35', 1.4, tones.tongue);
  pen.fillShape('41.6,-36.6! 46.4,-36.4! 43.4,-33! 43.2,-35', tones.tongue);
  engraveBody(pen, [closedShape(jaw)], { tone: 'belly', outline: 0.5 });
  drawTeeth(pen, [27, -32.2], [35.4, -32.8], 6, 1.9, -1);
  drawClaw(pen, [22, -28.4], 2.2, 3.4, 1.5, 'horn');
  drawClaw(pen, [26, -28.4], 2, 3.4, 1.5, 'horn');
  drawClaw(pen, [30, -28.4], 1.9, 3.4, 1.5, 'horn');
}

/** Tête de loup-dragon, aux oreilles pointues. */
function drawHead(pen: BeastPen) {
  const { tones } = pen,
    skull =
      '15,-35 16,-41 20.6,-44.6 26,-43.4 29.4,-41 34,-40.6 38,-39.8 39.6,-37.6 37.8,-35.8 32,-35.6 27,-33.6 23.4,-29.8 17.6,-29.4',
    ear = '18,-41 12.6,-45 10.6,-53! 17.6,-49 21.6,-43.6 21,-40.4';
  engraveBody(pen, [closedShape(skull)], { hatchAngle: 0.2, outline: 0.5 });
  drawTeeth(pen, [37.4, -36], [28, -34.4], 7, 2.1, -1);
  drawEye(pen, 27, -40, 1.25, { hasSlit: true, angle: 0.3 });
  pen.fillShape('36,-39.4 37.8,-39 37.6,-38', tones.ink);
  repeatLine(pen, '31,-40 31.8,-38.4 31.2,-36.8', 4, [1.3, 0], 0.3);
  drawSkullScales(pen, [18, -38], 2, 2, 2.4);
  engraveBody(pen, [closedShape(ear, { roundness: 2.6 })], { outline: 0.5 });
  pen.fillShape('17.6,-42.6 14,-46 12.4,-50.4! 17,-47 19.8,-43.4', tones.mouth);
}
