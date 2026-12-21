/**
 * hydra
 * L'hydre à cinq têtes, dont deux au second plan.
 * Ordre du dessin : pattes, cous et têtes du fond, puis queue, corps et cous de devant, et leurs têtes.
 */
import type { BeastPoint } from './engraving/beast-points.js';
import { drawClaw, drawEye, drawSkullScales, drawTeeth } from './engraving/beast-details.js';
import { drawBeastGround, GROUND_Y } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody, paintBellyPlates } from './engraving/engrave-body.js';
import { closedShape, Tube, tube, tubePoint, tubeSection, VolumeSettings } from './engraving/volumes.js';

/** Assombrissement des pattes, des cous et des têtes du fond. */
const BACK_LEG_DARKENING = 0.3;
const BACK_NECK_DARKENING = 0.22;
const BACK_HEAD_DARKENING = 0.15;
/** Abscisse des griffes, à partir du talon. */
const CLAW_OFFSETS = [0.8, 2.8, 4.8];

/** Place d'une tête au bout de son cou ; `opening` : 0 pour une gueule fermée, environ 1 grande ouverte. */
interface HeadPose {
  x: number;
  y: number;
  angle: number;
  scale: number;
  opening: number;
  darkening?: number;
}

/** Dessine l'hydre. */
export function drawHydra(pen: BeastPen) {
  drawBeastGround(pen, -38, 34);
  drawBackLegs(pen);
  const behind = { darkening: BACK_NECK_DARKENING };
  drawBackNeck(pen, neckTube('2,2 -14,-10 -27,-19 -29,-33 -22,-41', [12, 8.5, 7, 6.4, 6.6], behind));
  drawHead(pen, { x: -20, y: -41.8, angle: -0.12, scale: 0.86, opening: 0, darkening: BACK_HEAD_DARKENING });
  drawBackNeck(pen, neckTube('10,0 8,-16 14,-28 10,-40 16,-47', [12, 9, 7.4, 6.6, 7], behind));
  drawHead(pen, { x: 18, y: -48, angle: -0.1, scale: 0.92, opening: 1, darkening: BACK_HEAD_DARKENING });
  drawBody(pen);
  drawHead(pen, { x: 1, y: -30, angle: 0.06, scale: 0.95, opening: 0.8 });
  drawHead(pen, { x: 33, y: -33, angle: -0.16, scale: 1, opening: 1.1 });
  drawHead(pen, { x: 43, y: -18.6, angle: 0.25, scale: 0.82, opening: 0 });
}

function neckTube(points: string, widths: number[], settings: VolumeSettings): Tube {
  return tube(points, widths, { growsBackward: true, scales: { size: 1.55, from: -0.95, to: 0.3 }, ...settings });
}

function footAt(x: number, darkening = 0): Tube {
  const y = GROUND_Y;
  return tube(
    [
      [x - 2, y - 2.2],
      [x + 1.5, y - 1.4],
      [x + 4, y - 1],
    ],
    [5, 5.2, 3.4],
    { darkening },
  );
}

function drawFootClaws(pen: BeastPen, x: number) {
  for (const offset of CLAW_OFFSETS) drawClaw(pen, [x + offset, GROUND_Y - 1.1], 0.42, 3, 1.6);
}

function drawBackLegs(pen: BeastPen) {
  const darkening = BACK_LEG_DARKENING;
  engraveBody(
    pen,
    [
      tube('-12,8 -4,16 -7,27', [14, 9, 6], { darkening }),
      footAt(-6, darkening),
      tube('14,8 24,15 22,27', [13, 9, 6], { darkening }),
      footAt(23, darkening),
    ],
    { tone: 'baseBehind' },
  );
  drawFootClaws(pen, -6);
  drawFootClaws(pen, 23);
}

function drawBackNeck(pen: BeastPen, neck: Tube) {
  drawSpikes(pen, neck, 5, 3, 4);
  engraveBody(pen, [neck], {
    tone: 'baseBehind',
    hatchAngle: 0.8,
    paintMarkings: () => paintBellyPlates(pen, neck, { from: 0.3, spacing: 1.8 }),
  });
}

/** Rangée d'épines le long du dos, à partir du point `start` du tube. */
function drawSpikes(pen: BeastPen, body: Tube, start: number, height: number, spacing = 5) {
  for (let i = start; i < body.centerline.length - 3; i += spacing) {
    const [normalX, normalY] = body.normals[i],
      root = (index: number): BeastPoint => {
        const [x, y] = tubePoint(body, index, -1);
        return [x + normalX, y + normalY, true];
      },
      [tipX, tipY] = tubePoint(body, i, -1);
    pen.fillShape([root(i - 2), [tipX - normalX * height, tipY - normalY * height, true], root(i + 2)], pen.tones.ink);
  }
}

/** Queue, torse, trois cous et pattes de devant, fondus ensemble. */
function drawBody(pen: BeastPen) {
  const growsBackward = true,
    tail = tube('-56,6 -54,14 -46,22 -34,19 -22,9 -14,6', [0.8, 3, 5.4, 8.6, 14, 18], {
      growsBackward,
      roundness: 6,
      scales: { size: 1.75, from: -0.95, to: 0.5 },
    }),
    torso = tube('-20,8 -8,5 5,5 15,4', [20, 23, 25, 23], {
      growsBackward,
      scales: { size: 2, from: -0.95, to: 0.5 },
    }),
    inFront = { height: 1, creaseReach: 6 },
    leftNeck = neckTube('4,4 -5,-8 -10,-17 -7,-26 0,-29.6', [17, 10, 8, 7, 7], inFront),
    middleNeck = neckTube('10,5 21,-8 22,-17 26,-26 31,-31', [18, 10.6, 8.2, 7.2, 7.2], inFront),
    rightNeck = neckTube('10,6 28,3 38,-5 37,-14 42,-19', [16, 9.4, 7.6, 6.8, 7], inFront);
  drawSpikes(pen, tail, 10, 4);
  drawSpikes(pen, torso, 3, 4.6);
  drawSpikes(pen, leftNeck, 12, 3);
  drawSpikes(pen, middleNeck, 12, 3);
  drawSpikes(pen, rightNeck, 14, 3);
  engraveBody(pen, [tail, torso, leftNeck, middleNeck, rightNeck, ...frontLegs(), footAt(-22), footAt(12)], {
    hatchAngle: 0.7,
    paintMarkings: () => {
      paintBellyPlates(pen, tail, { from: 0.5, spacing: 2 });
      paintBellyPlates(pen, torso, { from: 0.5, spacing: 2.3 });
      const neckBelly = { from: 0.3, spacing: 1.8, fadeLength: 12 };
      paintBellyPlates(pen, tubeSection(leftNeck, 9), neckBelly);
      paintBellyPlates(pen, tubeSection(middleNeck, 9), neckBelly);
      paintBellyPlates(pen, tubeSection(rightNeck, 6), neckBelly);
    },
  });
  drawFootClaws(pen, -22);
  drawFootClaws(pen, 12);
}

function frontLegs(): Tube[] {
  return [
    tube('-19,9 -17,17 -25,22 -22,28', [19, 14, 7.4, 6], {
      creaseReach: 7,
      coversBelly: true,
      height: 3,
      scales: { size: 1.8, from: -0.8, to: 0.8 },
    }),
    tube('11,8 10,17 14,22 12,28', [15, 10.5, 7.4, 6], {
      creaseReach: 6,
      coversBelly: true,
      height: 4,
      scales: { size: 1.7, from: -0.8, to: 0.8 },
    }),
  ];
}

/** Une tête de serpent à crocs. */
function drawHead(pen: BeastPen, { x, y, angle, scale, opening, darkening = 0 }: HeadPose) {
  const skull = '-4,0 -3,-6 2,-8 6,-6.4 11,-5 16,-4.6 18,-2! 16,-0.6 10,0.2 4,2.4 0,4.4 -4,4';
  pen.placed(x, y, angle, scale, () => {
    if (opening) drawOpenMouth(pen, opening);
    engraveBody(pen, [closedShape(jawPoints(opening), { darkening })], { tone: 'belly', outline: 0.5 });
    if (opening) drawTeeth(pen, [5, 2.8 + opening * 1.2], [15, 1 + 4.4 * opening], 6, 2.2, -1);
    drawClaw(pen, [-1, -5], -2.75, 7, 2.3, 'horn');
    drawClaw(pen, [-2, -2], 3, 7.5, 2.3, 'horn');
    drawClaw(pen, [-1, 1.5], 2.6, 6, 2.3, 'horn');
    engraveBody(pen, [closedShape(skull, { darkening })], { outline: 0.5, hatchAngle: 0.2 });
    if (opening) drawTeeth(pen, [17, -1.2], [5, 1.4], 8, 2.3, -1);
    else pen.line('4,2.4 10,0.8 17,-0.4', 0.5);
    drawEye(pen, 5.6, -3.6, 1.15, { hasSlit: true, angle: 0.25 });
    pen.dot(15, -3, 0.5);
    drawSkullScales(pen, [-2, -4], 2, 1.9, 2.4);
  });
}

/** Mâchoire du bas, d'autant plus basse que la gueule est ouverte. */
function jawPoints(opening: number): BeastPoint[] {
  const raised = opening ? 0 : -2;
  return [
    [-3, 2 + raised],
    [4, 2.6 + opening + raised],
    [10, 2.4 + 3 * opening + raised],
    [15, 1 + 4.4 * opening + raised],
    [15.6, 2.6 + 4.4 * opening + raised],
    [9, 5.4 + 3 * opening + raised],
    [1, 6 + opening + raised / 2],
    [-3, 5],
  ];
}

/** Fond de la gueule et langue fourchue. */
function drawOpenMouth(pen: BeastPen, opening: number) {
  const { tones } = pen;
  pen.fillShape(
    [
      [2, -1],
      [16, -4],
      [15, 6 * opening],
      [3, 4],
    ],
    tones.mouth,
  );
  pen.line(
    [
      [5, 2],
      [11, 1.4 + opening],
      [16, 0],
      [20, 2.4],
      [22, 1],
    ],
    0.9,
    tones.tongue,
  );
  pen.line('18,1.2 20.4,-0.4 22,-1.4', 0.5, tones.tongue);
}
