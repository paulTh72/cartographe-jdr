/**
 * troll
 * Le troll : voûté, ventru, une massue traînée derrière lui.
 * Ordre du dessin : jambe et bras du fond, massue, crinière du dos, jambe de devant, pagne, torse, tête
 * (voir troll-head), puis bras de devant.
 */
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { BeastPoint } from './engraving/beast-points.js';
import { drawClaw, drawLines } from './engraving/beast-details.js';
import { drawBeastGround, GROUND_Y } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, tube } from './engraving/volumes.js';
import { drawTrollHead } from './troll-head.js';

/** Assombrissement de la jambe, du bras et de la main du fond. */
const BACK_LEG_DARKENING = 0.28;
const BACK_ARM_DARKENING = 0.2;
const BACK_HAND_DARKENING = 0.13;
/** Le haut du corps est un peu réduit et remonté, pour bien poser sur les jambes. */
const UPPER_BODY = { shiftY: -4, scale: 0.96 };
/** Nombre de mèches sur l'échine. */
const BACK_HAIR_COUNT = 46;

/** Dessine le troll. */
export function drawTroll(pen: BeastPen) {
  const nextRandom = fixedSequence(12),
    upperBody = (draw: () => void) => pen.placed(0, UPPER_BODY.shiftY, 0, UPPER_BODY.scale, draw);
  pen.placed(1.5, 0, 0, 1, () => {
    drawBeastGround(pen, -36, 32);
    drawBackLeg(pen);
    upperBody(() => {
      drawClub(pen);
      drawBackArm(pen);
      drawBackHair(pen, nextRandom);
    });
    drawFrontLeg(pen);
    upperBody(() => {
      drawLoincloth(pen);
      drawTorso(pen);
      drawTorsoHair(pen, nextRandom);
      drawSkullTrophies(pen);
      drawTrollHead(pen, nextRandom);
      drawFrontArm(pen);
      drawFrontHand(pen);
      drawArmHair(pen, nextRandom);
      drawWarts(pen);
    });
  });
}

/** Pied à trois gros orteils griffus. */
function drawFoot(pen: BeastPen, x: number, darkening = 0) {
  const y = GROUND_Y,
    toes = [0, 1, 2].map((toe): BeastPoint => [x + 2 + toe * 2.2, y - 2.6 + (2 - toe) * 0.5]),
    foot = tube(
      [
        [x - 4, y - 3],
        [x + 1, y - 3.4],
        [x + 5, y - 2],
      ],
      [6, 6.4, 4.6],
      { darkening },
    );
  engraveBody(
    pen,
    [
      foot,
      ...toes.map(([toeX, toeY]) =>
        tube(
          [
            [toeX, toeY],
            [toeX + 3, toeY + 0.8],
          ],
          [3, 2.6],
          { darkening, height: 1.2 },
        ),
      ),
    ],
    { tone: darkening ? 'baseBehind' : 'base', outline: 0.5 },
  );
  for (const [toeX, toeY] of toes.reverse()) drawClaw(pen, [toeX + 3.4, toeY + 0.8], 0.4, 3.2, 1.9);
}

function drawBackLeg(pen: BeastPen) {
  const darkening = BACK_LEG_DARKENING,
    leg = '2,3 5,11 12,16.4 9.6,20 11.4,27.4 19,27.4 19.6,21.6 23,15 21.6,9 13,2',
    knee = '14,9.6 20,9.4 22.4,13.6 19.4,17 14.6,15';
  engraveBody(
    pen,
    [closedShape(leg, { roundness: 5, darkening }), closedShape(knee, { height: 3, roundness: 3, darkening })],
    { tone: 'baseBehind' },
  );
  drawFoot(pen, 17, darkening);
  drawLines(pen, ['13.4,11.4 16.8,9.6 20.6,11', '14.4,16 18,17.6 21.4,15.6', '17.6,19 18.2,22 17,25.4'], 0.4);
}

/** Jambe de devant : cuisse, genou et mollet. */
function drawFrontLeg(pen: BeastPen) {
  const leg = '-14,0 -19,6 -17.6,11.6 -9.6,16 -14,19.6 -12.4,24 -11,28 -3.6,28 -3,22.4 4.4,16.6 6.4,11 3,3 -4,-1';
  engraveBody(
    pen,
    [
      closedShape(leg, { roundness: 5 }),
      closedShape('-3.4,9.6 3,8.8 6,12.6 2.4,16.8 -3,15', { height: 4, roundness: 3 }),
      closedShape('-12,17 -7,16.6 -6.6,21 -10,25 -13,21.6', { height: 3, roundness: 3 }),
    ],
    { hatchAngle: 0.7 },
  );
  drawFoot(pen, -6.6);
  const folds = [
    '-4.4,10.8 -0.4,8.8 4.4,10',
    '-3,15.6 1.4,17 5,14.6',
    '-12,5 -8,9.6 -6.4,13',
    '-8.4,17 -6.4,20 -8.6,24.6',
    '-4.6,18.6 -4.4,22 -5.6,26',
  ];
  drawLines(pen, folds, 0.45);
}

/** Massue : un tronc arraché, avec ses nœuds et ses branches cassées. */
function drawClub(pen: BeastPen) {
  const trunk = '-24,5 -29,7 -36,11 -45,12 -53,16 -58,22 -55,28 -48,30.4 -41,27 -34,20 -27,13 -20.6,9.4';
  engraveBody(pen, [closedShape(trunk, { roundness: 6 })], { tone: 'wood', hatchAngle: 2.5, hatchSpacing: 0.7 });
  for (let i = 0; i < 6; i++) {
    const grain: BeastPoint[] = [
      [-26 - i, 8 + i * 1.1],
      [-36, 13.6 + i * 1.7],
      [-45 - i * 0.5, 15 + i * 2.3],
      [-53, 19 + i * 1.6],
    ];
    pen.line(grain, 0.34, pen.tones.hatch);
  }
  drawKnot(pen, -46, 20, 2.4);
  drawKnot(pen, -35, 15.6, 1.5);
  drawClaw(pen, [-45, 12.6], -1.9, 7, 3, 'wood');
  drawClaw(pen, [-54, 17.4], -2.5, 6, 3, 'wood');
  drawClaw(pen, [-57, 24], 2.9, 4, 3, 'wood');
  drawClaw(pen, [-37, 11], -1.3, 5, 3, 'wood');
}

/** Nœud du bois : trois anneaux aplatis. */
function drawKnot(pen: BeastPen, x: number, y: number, size: number) {
  for (const share of [1, 0.6, 0.25]) {
    const radius = size * share,
      height = radius * 0.7;
    pen.line(
      [
        [x - radius, y],
        [x, y - height],
        [x + radius, y],
        [x, y + height],
        [x - radius, y],
      ],
      0.4,
    );
  }
}

/** Bras du fond tendu en avant, main ouverte. */
function drawBackArm(pen: BeastPen) {
  const arm = '8,-22 16,-18 21,-11.6 25.6,-9.6 32,-13.4 38.6,-14 41,-9.6 35,-4.4 28,-0.6 23.4,0.8 17,-2.4 10,-8',
    darkening = BACK_ARM_DARKENING,
    fingers = [
      { path: '42,-13 44,-19 48,-22', tip: [48, -22], angle: -0.5 },
      { path: '43,-13 48,-16 52.4,-16', tip: [52.4, -16], angle: 0.2 },
      { path: '43,-11 49,-11 52.6,-8.6', tip: [52.6, -8.6], angle: 0.7 },
      { path: '41,-10 44,-6 47.6,-4', tip: [47.6, -4], angle: 0.7 },
    ];
  engraveBody(
    pen,
    [
      closedShape(arm, { roundness: 5, darkening }),
      closedShape('24,-8 31,-11.6 35,-9 30,-4 24,-3', { height: 3, roundness: 3, darkening }),
    ],
    { tone: 'baseBehind' },
  );
  drawLines(pen, ['23,-10 25,-7 24.4,-4.4', '27,-5 32,-7.6 37,-9'], 0.42);
  for (const { path, tip, angle } of fingers) {
    drawClaw(pen, [tip[0], tip[1]], angle, 4.6, 2.1);
    engraveBody(pen, [tube(path, [3.6, 3, 2.3], { darkening: BACK_HAND_DARKENING })], {
      tone: 'baseBehind',
      outline: 0.45,
      smoothing: 1,
    });
  }
  engraveBody(pen, [closedShape('37,-14 42,-16.4 45.4,-13 44,-9 39,-7.6', { darkening: BACK_HAND_DARKENING })], {
    tone: 'baseBehind',
    outline: 0.45,
  });
}

/** Crinière hirsute le long de l'échine. */
function drawBackHair(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < BACK_HAIR_COUNT; i++) {
    const along = i / (BACK_HAIR_COUNT - 1),
      x = 12 - along * 31,
      y = -31.5 - Math.sin(along * 2.6) * 6 + along * along * 20,
      angle = -2.3 - along * 0.9 + (nextRandom() - 0.5) * 0.5,
      length = 6 + nextRandom() * 5;
    pen.flick(
      [
        [x + 2, y + 4],
        [x + Math.cos(angle) * length * 0.4, y + Math.sin(angle) * length * 0.4],
        [x + Math.cos(angle - 0.3) * length, y + Math.sin(angle - 0.3) * length],
      ],
      1.7,
      i % 3 ? pen.tones.ink : pen.tones.hair,
    );
  }
}

/** Pagne de peau, porté bas sous le ventre, et sa ceinture. */
function drawLoincloth(pen: BeastPen) {
  const hide = '-18,6! -6,12 8,13 17,8! 16,14 13,19! 10.4,16 7,23.6! 3,17.6 -1.6,25! -6,17.6 -11,22! -14,15 -19,17!';
  engraveBody(pen, [closedShape(hide, { roundness: 5, furAngle: 1.6 })], { tone: 'cloth', furLength: 1.6 });
  engraveBody(pen, [tube('-18.6,5 -6,11 7,12.4 17.4,7.6', [2.8, 3, 3, 2.8])], {
    tone: 'wood',
    smoothing: 1,
    outline: 0.45,
  });
}

/** Corps voûté : bosse du dos, poitrine lourde, ventre qui déborde de la ceinture. */
function drawTorso(pen: BeastPen) {
  const { tones } = pen,
    torso = '-15,8 -19.6,-2 -21.6,-14 -17,-27 -6,-35 6,-34 13,-27 16,-18 16.6,-11 19.6,-4 20,3 16,9 7,12 -5,10.6',
    folds = ['-4.4,2 -2,7.4 5,9.8', '-6.4,-5 -3,-7.4 1,-6.6', '-8.4,5 -5.4,8.4 -1,9.6', '7.6,5.4 12,6.6 16.4,4.8'];
  engraveBody(
    pen,
    [
      closedShape(torso, { roundness: 13 }),
      closedShape('-17,-14 -10,-16 -7,-6 -9,4 -15,3 -18.6,-5', { height: 3, roundness: 6 }),
      closedShape('-3,6 -4,-3 3,-8 13,-7.6 19.4,-2 19.4,4.6 13,9.6 4,10.6', { height: 4, roundness: 8 }),
      closedShape('2,-19 9,-22 16,-18 17,-11.6 11,-7.6 3,-8.6 0,-13', { height: 5, roundness: 5 }),
    ],
    { hatchAngle: 0.55 },
  );
  pen.line('0.6,-11.6 5,-7.4 11.6,-7.2 16.8,-11.4', 0.85);
  drawLines(pen, folds, 0.5);
  pen.line('10.6,-0.6 11.6,1.2 13,0.2', 0.9);
  pen.line('9.8,-1.6 11.6,-2.4 13.6,-1.4', 0.4);
  pen.dot(12.4, -11.4, 1.15);
  pen.dot(12.4, -11.4, 0.8, tones.cloth);
  for (let i = 0; i < 4; i++) {
    const y = i * 3.4;
    pen.line(
      [
        [-12.6 + i * 0.7, y - 9],
        [-9 + i * 0.6, y - 7.6],
        [-6.6 + i * 0.3, y - 8.4 + i * 0.2],
      ],
      0.42,
    );
  }
}

/** Poils rares sur la poitrine et le ventre. */
function drawTorsoHair(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < 22; i++) {
    const x = 4 + nextRandom() * 11,
      y = -18 + nextRandom() * 8;
    pen.flick(
      [
        [x, y],
        [x + 0.3, y + 1.2],
        [x - 0.2, y + 2.6],
      ],
      0.3,
      pen.tones.hatch,
    );
  }
  for (let i = 0; i < 14; i++) {
    const x = 9.5 + nextRandom() * 4.6,
      y = 2 + nextRandom() * 6;
    pen.flick(
      [
        [x, y],
        [x + 0.2, y + 1],
        [x, y + 2],
      ],
      0.28,
      pen.tones.hatch,
    );
  }
}

/** Deux petits crânes pendus à la ceinture. */
function drawSkullTrophies(pen: BeastPen) {
  for (const { x, y, scale } of [
    { x: 4, y: 15.6, scale: 0.5 },
    { x: -9, y: 12.6, scale: 0.42 },
  ])
    pen.placed(x, y, 0, scale, () => {
      pen.fillShape('-5,-5 0,-8 5,-5 5,0 2.6,2 2.4,5 -2.4,5 -2.6,2 -5,0', pen.tones.ink);
      pen.fillShape('-4.2,-4.8 0,-7 4.2,-4.8 4.2,-0.2 1.8,1.4 1.7,4.2 -1.7,4.2 -1.8,1.4 -4.2,-0.2', pen.tones.tooth);
      pen.dot(-2, -1.8, 1.5);
      pen.dot(2, -1.8, 1.5);
    });
}

/** Bras de devant : épaule, biceps et avant-bras. */
function drawFrontArm(pen: BeastPen) {
  const arm =
      '-15,-30 -6,-30 0,-23 -2,-16 -8,-11 -13.4,-7.6 -15.4,-3 -19,2 -19.4,6.6 -26.4,6 -28.4,0 -29.6,-6 -26.6,-11 -25.6,-17 -22,-25',
    folds = [
      '-20,-14 -18,-10 -15.4,-8',
      '-25.6,-10.4 -22.4,-8.6 -18,-9',
      '-26,-5 -23,-1 -23,4',
      '-19.4,-6 -20.6,-2 -21,3',
    ];
  engraveBody(pen, [
    closedShape(arm, { roundness: 6.5 }),
    closedShape('-16,-27 -8,-28.6 -2,-23 -5,-16.6 -13,-14 -19,-19', { height: 3, roundness: 6 }),
    closedShape('-13.6,-14 -8,-13.6 -11,-8 -16.4,-6.6 -18,-10', { height: 4, roundness: 3 }),
    closedShape('-27,-8 -20,-8 -17,-3 -21,3 -27,-1', { height: 3, roundness: 3.6 }),
  ]);
  pen.line('-20.6,-18.6 -15,-13.4 -8,-14.4 -3,-18.4', 0.6);
  drawLines(pen, folds, 0.42);
}

/** Main de devant refermée sur la massue. */
function drawFrontHand(pen: BeastPen) {
  const fingers = [0, 1, 2, 3].map((finger) =>
    tube(
      [
        [-27.6 + finger * 2.1, 4 + finger * 1.3],
        [-29 + finger * 2.2, 8 + finger * 1.2],
        [-26.8 + finger * 2, 10.8 + finger * 0.9],
      ],
      [2.8, 3, 2.2],
      { height: 2, creaseReach: 2 },
    ),
  );
  engraveBody(pen, [closedShape('-27.4,4 -22,2.6 -18.6,6 -20,10.6 -25.6,11', { roundness: 3.4 }), ...fingers], {
    outline: 0.48,
    smoothing: 1,
  });
  for (let finger = 0; finger < 4; finger++) drawClaw(pen, [-26.8 + finger * 2, 10.8 + finger * 0.9], 1, 3, 1.7);
}

/** Poils de l'épaule et de l'avant-bras. */
function drawArmHair(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < 44; i++) {
    const x = -16 + nextRandom() * 15,
      y = -26 + nextRandom() * 9 + Math.abs(x + 8) * 0.5;
    pen.flick(
      [
        [x, y],
        [x - 0.8, y + 1.8],
        [x - 0.6, y + 3.8],
      ],
      0.4,
      i % 2 ? pen.tones.hatch : pen.tones.ink,
    );
  }
  for (let i = 0; i < 16; i++) {
    const x = -25 + nextRandom() * 6,
      y = -9 + nextRandom() * 10;
    pen.flick(
      [
        [x, y],
        [x - 0.4, y + 1.4],
        [x, y + 2.8],
      ],
      0.32,
      pen.tones.hatch,
    );
  }
}

/** Verrues semées sur la peau : position et rayon. */
const WARTS: [x: number, y: number, radius: number][] = [
  [-12, -22, 0.9],
  [-20, -7, 0.7],
  [36, -24, 0.75],
  [13, -25, 0.7],
  [-4, -30, 0.8],
  [20, -8, 0.6],
];

function drawWarts(pen: BeastPen) {
  for (const [x, y, radius] of WARTS) {
    pen.dot(x + 0.15, y + 0.2, radius * 1.3);
    pen.dot(x, y, radius, pen.tones.belly);
    pen.dot(x - radius * 0.3, y - radius * 0.3, radius * 0.3, pen.tones.tooth);
  }
}
