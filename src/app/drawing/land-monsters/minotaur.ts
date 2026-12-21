/**
 * minotaur
 * Le minotaure : torse d'homme en V, tête de taureau, pattes de bouc, une hache levée derrière la tête.
 * Ordre du dessin : patte du fond, hache et bras du fond, queue, patte de devant, pagne, torse, ceinture, tête
 * (voir minotaur-head), puis bras de devant sur le manche.
 */
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import type { BeastPoint } from './engraving/beast-points.js';
import { drawLines } from './engraving/beast-details.js';
import { drawBeastGround } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { closedShape, tube, withShaggyEdge } from './engraving/volumes.js';
import { drawMinotaurAxe, drawAxeHand } from './minotaur-axe.js';
import { drawMinotaurHead } from './minotaur-head.js';

/** Assombrissement de la patte, du bras et du poing du fond. */
const BACK_LEG_DARKENING = 0.28;
const BACK_ARM_DARKENING = 0.22;
const BACK_FIST_DARKENING = 0.12;
/** Le haut du corps est un peu réduit et remonté, pour bien poser sur les pattes. */
const UPPER_BODY = { shiftY: -4.4, scale: 0.93 };
/** Nombre de poils sur le torse. */
const CHEST_HAIR_COUNT = 40;

/** Dessine le minotaure. */
export function drawMinotaur(pen: BeastPen) {
  const nextRandom = fixedSequence(21),
    upperBody = (draw: () => void) => pen.placed(0, UPPER_BODY.shiftY, 0, UPPER_BODY.scale, draw);
  drawBeastGround(pen, -26, 32);
  drawBackLeg(pen);
  upperBody(() => {
    drawMinotaurAxe(pen);
    drawBackArm(pen);
    drawTail(pen);
  });
  drawFrontLeg(pen);
  upperBody(() => {
    drawLoincloth(pen);
    drawTorso(pen);
    drawTorsoLines(pen);
    drawChestHair(pen, nextRandom);
    drawBelt(pen);
    drawMinotaurHead(pen, nextRandom);
    drawFrontArm(pen);
    drawAxeHand(pen);
  });
}

/** Patte de bouc velue : le poil s'allonge au-dessus du sabot. */
function drawHaunch(pen: BeastPen, outline: string, darkening: number) {
  const haunch = closedShape(outline, { furAngle: 1.5, roundness: 6, darkening }),
    amountAt = (_x: number, y: number) => (y > 24 ? 1.5 : y > 6 ? 1 : 0);
  engraveBody(pen, [withShaggyEdge(haunch, { length: 1.8, spacing: 1.2, amountAt, seed: 4 })], {
    tone: darkening ? 'baseBehind' : 'base',
    furLength: 2,
  });
}

function drawHoof(pen: BeastPen, x: number, y: number, darkening = 0) {
  pen.placed(x, y, 0, 1, () => {
    engraveBody(pen, [closedShape('-3.6,-5.4! 2.6,-6! 6.6,-0.4! 1,0 -4,-0.2!', { roundness: 3, darkening })], {
      tone: 'claw',
      outline: 0.5,
      hatchAngle: 1.2,
    });
    pen.line('1.8,-4.6 2.4,-2.2 3,-0.2', 0.55);
  });
}

function drawBackLeg(pen: BeastPen) {
  const haunch = '2,2 4,10 10.6,15.4 7.6,19.8 10.6,23 14.4,27 20.6,26.6 17.4,20.6 22.6,14.4 21.4,7.4 12,0';
  drawHoof(pen, 18.4, 30.4, BACK_LEG_DARKENING);
  drawHaunch(pen, haunch, BACK_LEG_DARKENING);
}

function drawFrontLeg(pen: BeastPen) {
  const haunch = '-9,-2 -15.6,4 -16,10.6 -8.4,15.6 -14,20.4 -11.6,23.6 -10.4,27.6 -4,27.6 -4.6,21.6 3,15.4 5.4,9 3,1';
  drawHoof(pen, -6.4, 31);
  drawHaunch(pen, haunch, 0);
  drawLines(pen, ['-3,14.6 0.6,15.4 3.4,13', '-9,7 -5.6,10 -5,13.6'], 0.5);
}

/** Bras du fond tendu, poing serré, bracelet de cuir clouté. */
function drawBackArm(pen: BeastPen) {
  const arm = '8,-22 16,-18 22,-11.4 26,-8.6 32,-10.6 37,-10.8 38,-5 32,0 25,1.6 18,-1 11,-7',
    darkening = BACK_ARM_DARKENING;
  engraveBody(
    pen,
    [
      closedShape(arm, { roundness: 5, darkening }),
      closedShape('21,-8 28,-8 33,-5 28,-1 21,-1', { height: 3, roundness: 3.4, darkening }),
    ],
    { tone: 'baseBehind' },
  );
  engraveBody(pen, [tube('27.6,-4.6 34,-6.4', [10, 8.4], { darkening }, false)], { tone: 'wood', hatchAngle: 1.6 });
  for (const i of [0, 1, 2]) pen.dot(29.4 + i * 1.7, -5.6 - i * 0.4, 0.55, pen.tones.metal);
  const fingers = [0, 1, 2, 3].map((finger) =>
    tube(
      [
        [41 + finger * 0.5, -12 + finger * 2.4],
        [45.6 + finger * 0.1, -11.6 + finger * 2.4],
        [44.4, -10 + finger * 2.4],
      ],
      [2.8, 3, 2.2],
      { height: 2, creaseReach: 2, darkening: BACK_FIST_DARKENING },
    ),
  );
  const palm = closedShape('34,-10 40,-13 45,-10 45,-5 39,-2.6 35,-4', {
    roundness: 4,
    darkening: BACK_FIST_DARKENING,
  });
  engraveBody(pen, [palm, ...fingers], { tone: 'baseBehind', outline: 0.48, smoothing: 1 });
  pen.line('38,-9 41.6,-7.6 42.6,-5', 0.6);
}

function drawTail(pen: BeastPen) {
  const tuft = closedShape('-35,7 -39,9 -42,15 -41,22! -36,16 -34,10', { furAngle: 1.9 });
  engraveBody(pen, [tube('-13,7 -23,10 -31,4 -36,9', [3.6, 3, 2.5, 2])], { furLength: 0.9 });
  engraveBody(pen, [withShaggyEdge(tuft, { length: 1.8, spacing: 1 })], { tone: 'hair', furLength: 2.2 });
}

function drawLoincloth(pen: BeastPen) {
  const cloth = '-10.6,5! 0,9 9.6,5.6! 11.6,11 10,17! 7.6,14 5,22.6! 1.6,16.6 -2,23.6! -5.4,15.4 -10,19! -13,12';
  engraveBody(pen, [closedShape(cloth, { roundness: 5 })], { tone: 'cloth', hatchAngle: 1.4, hatchSpacing: 0.75 });
  for (let fold = 0; fold < 7; fold++) {
    const x = -9 + fold * 2.8;
    pen.flick(
      [
        [x + 0.4 - fold * 0.1, 8.6],
        [x - 0.2, 12],
        [x, 16],
      ],
      0.55,
    );
  }
}

/** Torse en V : dos large, poitrine carrée, taille fine. */
function drawTorso(pen: BeastPen) {
  const torso = '-9.6,7 -10,1 -13.6,-6 -19.4,-15 -20,-24 -12,-31 0,-34 11,-29 17.6,-20 17,-12 12.4,-5 9.4,1 9.4,7 0,9';
  engraveBody(pen, [
    closedShape(torso, { roundness: 12 }),
    closedShape('-2,-19 5,-22 10,-18 9.4,-11 4,-9 -2,-12', { height: 4, roundness: 5 }),
    closedShape('10,-19 15,-20 18,-15.6 15.6,-10 10.6,-10.6', { height: 4, roundness: 4 }),
    closedShape('-18,-15 -11,-16 -7.6,-7 -8.6,2 -12.6,-4', { height: 3, roundness: 5 }),
  ]);
}

/** Muscles suggérés par des traits courbes : pectoraux, abdominaux, côtes. */
function drawTorsoLines(pen: BeastPen) {
  drawLines(pen, ['-2.6,-13 2,-8.8 7,-8.8 9.8,-11.4', '9.8,-11.4 12.6,-9 16.6,-11.6'], 0.7);
  drawLines(pen, ['9.8,-18 10.2,-14 9.8,-11', '7,-7 6.8,-1 5.2,5.6', '4.2,3.6 4.8,4.6 5.4,3.6'], 0.5);
  for (let row = 0; row < 3; row++) {
    const y = -4.6 + row * 3.7;
    pen.line(
      [
        [0.4 - row * 0.1, y - 0.6],
        [2.8, y + 0.5],
        [5.6 - row * 0.3, y - 0.1],
      ],
      0.42,
    );
    pen.line(
      [
        [7.8 - row * 0.3, y - 0.2],
        [9.4 - row * 0.4, y + 0.3],
        [11 - row * 0.7, y - 0.9],
      ],
      0.38,
    );
  }
  for (let rib = 0; rib < 4; rib++) {
    const y = rib * 2.9;
    pen.line(
      [
        [-7.6 + rib * 0.5, y - 9.4],
        [-4.4 + rib * 0.4, y - 7.6],
        [-2.4 + rib * 0.1, y - 8.4],
      ],
      0.42,
    );
  }
  drawLines(pen, ['-1.4,-7 -1.8,-1 -0.4,5', '-9,2 -6,4.4 -3,6.8', '-13,-12 -10,-6 -9.4,0'], 0.44);
}

/** Toison du torse, large en haut et étroite vers le nombril. */
function drawChestHair(pen: BeastPen, nextRandom: () => number) {
  for (let i = 0; i < CHEST_HAIR_COUNT; i++) {
    const down = nextRandom(),
      x = 5.8 + (nextRandom() - 0.5) * (13 * (1 - down) + 1.4),
      y = -17 + down * 21;
    pen.flick(
      [
        [x, y],
        [x + 0.3, y + 1.3],
        [x - 0.1, y + 2.8],
      ],
      0.36,
      i % 3 ? pen.tones.hair : pen.tones.ink,
    );
  }
}

/** Ceinture cloutée et sa boucle ronde. */
function drawBelt(pen: BeastPen) {
  const { metal } = pen.tones;
  engraveBody(pen, [tube('-10.4,4 0,7.8 9.8,4.6', [3.6, 4, 3.6])], { tone: 'wood', smoothing: 1, outline: 0.48 });
  for (const x of [-7.8, -5, -2]) pen.dot(x, 5.4 + (x + 7.8) * 0.3, 0.55, metal);
  pen.dot(3, 7.4, 3.1);
  pen.dot(3, 7.4, 2.6, metal);
  pen.line('1.3,5.9 1.8,7.6 3,8.4 4.2,7.6 4.7,5.9', 0.5);
}

/** Bras de devant levé vers le manche, bracelet de cuir clouté. */
function drawFrontArm(pen: BeastPen) {
  const arm =
      '0,-25 -6,-31 -13,-31.6 -18.6,-28.6 -21.6,-28 -21.4,-32 -22,-38 -28.4,-38 -32.6,-33 -33,-27 -30,-20.6 -25,-16.6 -18,-13.4 -10,-11.4 -3,-13 1.4,-19',
    folds = [
      '-21.4,-28 -22.6,-25.6 -21.6,-23',
      '-20,-21.4 -15.6,-20 -13,-21.6',
      '-29.4,-33 -28.4,-28 -30,-23.6',
      '-25,-34 -25,-29.6 -26.4,-26',
      '-24,-18.6 -18,-17 -13,-17',
    ],
    wrist: BeastPoint = [-28.6, -33];
  engraveBody(
    pen,
    [
      closedShape(arm, { roundness: 6.5 }),
      closedShape('-13,-27 -6,-29 0,-23 -2,-15 -9,-13 -14,-18', { height: 3, roundness: 6 }),
      closedShape('-20.6,-26.6 -15,-29.4 -11.6,-25 -15,-21 -21,-22', { height: 4, roundness: 3.4 }),
      closedShape('-32,-31 -27,-34 -23,-30 -24.4,-24.6 -30,-23.6', { height: 3, roundness: 4 }),
    ],
    { hatchAngle: 0.9 },
  );
  pen.line('-12.6,-30 -15,-23 -11,-15.6 -5,-13.4', 0.65);
  drawLines(pen, folds, 0.42);
  engraveBody(pen, [tube('-26.8,-30 -25.4,-36.6', [10.4, 8.4], {}, false)], { tone: 'wood', hatchAngle: 0 });
  for (const i of [0, 1, 2]) pen.dot(wrist[0] + i * 2.4, wrist[1] - i * 0.2, 0.6, pen.tones.metal);
}
