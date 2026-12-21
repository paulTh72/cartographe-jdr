/**
 * griffin
 * Le griffon : tête, poitrail et serres d'aigle, corps et pattes arrière de lion, grandes ailes de plumes.
 * Ordre du dessin : aile et pattes du fond, queue, corps de lion, poitrail, tête, puis l'aile de devant.
 */
import { BeastPoint, interpolate, PointList, readPoints, smoothPoints } from './engraving/beast-points.js';
import { drawClaw, drawEye, repeatLine } from './engraving/beast-details.js';
import { drawBeastGround, GROUND_Y } from './engraving/beast-ground.js';
import type { BeastPen } from './engraving/beast-pen.js';
import { engraveBody } from './engraving/engrave-body.js';
import { ownerAt, NO_VOLUME, Relief } from './engraving/relief.js';
import { closedShape, Tube, tube, TUBE_STEPS, withShaggyEdge } from './engraving/volumes.js';

/** Le griffon est dessiné plus grand que les autres bêtes : on le réduit et on le recentre. */
const GRIFFIN_SCALE = 0.82;
const GRIFFIN_SHIFT: BeastPoint = [1, 5.6];
/** Assombrissement de l'aile et des pattes du fond. */
const BACK_WING_DARKENING = 0.22;
const BACK_LEG_DARKENING = 0.3;
/** Longueur du poil ras du corps de lion. */
const LION_FUR_LENGTH = 1.5;

/** Une aile de plumes : son bras, l'éventail de ses plumes (angles de l'épaule à la pointe) et leur longueur. */
interface WingPose {
  arm: BeastPoint[];
  firstAngle: number;
  lastAngle: number;
  featherLength: number;
  isBehind: boolean;
}

const FRONT_WING: WingPose = {
  arm: readPoints('2,-5 6,-18 -2,-32 -6,-45'),
  firstAngle: 2.55,
  lastAngle: 3.62,
  featherLength: 40,
  isBehind: false,
};
const BACK_WING: WingPose = {
  arm: readPoints('8,-4 16,-16 22,-30 30,-42'),
  firstAngle: 2.6,
  lastAngle: -0.55,
  featherLength: 34,
  isBehind: true,
};

/** Un rang de plumes : nombre, longueur (part de la plus grande), largeur, départ le long du bras et couleur. */
interface FeatherRow {
  count: number;
  lengthShare: number;
  width: number;
  start: number;
  color: string;
}

/** Dessine le griffon. */
export function drawGriffin(pen: BeastPen) {
  pen.placed(GRIFFIN_SHIFT[0], GRIFFIN_SHIFT[1], 0, GRIFFIN_SCALE, () => {
    drawBeastGround(pen, -32, 30);
    drawWing(pen, BACK_WING);
    drawBackLegs(pen);
    drawLionTail(pen);
    drawLionBody(pen);
    drawChest(pen);
    drawBeakOpening(pen);
    drawEagleHead(pen);
    drawWing(pen, FRONT_WING);
  });
}

/** Aile : grandes plumes, deux rangs de couvertures, puis le bras duveteux. */
function drawWing(pen: BeastPen, wing: WingPose) {
  const { tones } = pen,
    [long, middle, short] = wing.isBehind
      ? [tones.wingBehind, tones.baseBehind, tones.baseBehind]
      : [tones.wing, tones.base, tones.belly];
  drawFeatherRow(pen, wing, { count: 13, lengthShare: 1, width: 5.4, start: 0.04, color: long });
  drawFeatherRow(pen, wing, { count: 13, lengthShare: 0.56, width: 4.6, start: 0.06, color: middle });
  drawFeatherRow(pen, wing, { count: 14, lengthShare: 0.28, width: 3.4, start: 0.06, color: short });
  const arm = tube(wing.arm, [6, 6, 4.6, 2.6], {
    growsBackward: true,
    darkening: wing.isBehind ? BACK_WING_DARKENING : 0,
  });
  engraveBody(pen, [withShaggyEdge(arm, { length: 1, spacing: 1.2 })], {
    furLength: LION_FUR_LENGTH,
    tone: wing.isBehind ? 'baseBehind' : 'base',
  });
}

/** Un rang de plumes en éventail, un peu inégales pour ne pas paraître copiées. */
function drawFeatherRow(pen: BeastPen, wing: WingPose, row: FeatherRow) {
  const arm = smoothPoints(wing.arm, TUBE_STEPS),
    shading = wing.isBehind ? BACK_WING_DARKENING : 0;
  for (let i = 0; i < row.count; i++) {
    const rank = i / (row.count - 1),
      root = arm[Math.round(interpolate(row.start, 1, rank) * (arm.length - 1))],
      angle = interpolate(wing.firstAngle, wing.lastAngle, rank ** 0.8) + Math.sin(i * 7) * 0.03,
      spread = 0.5 + 0.5 * Math.sin(1.7 * rank),
      length = wing.featherLength * spread * row.lengthShare * (1 - 0.06 * Math.sin(i * 5));
    pen.feather(root, angle, length, row.width, row.color, shading);
  }
}

/** Serre d'aigle posée au sol. */
function drawTalon(pen: BeastPen, x: number, y: number) {
  pen.placed(x, y, 0, 1, () => {
    engraveBody(
      pen,
      [
        tube('0,-5 0.5,-2', [3.4, 3.6]),
        tube('0,-2.4 3.4,-2.6 6,-0.8', [2.4, 2, 1.6]),
        tube('0,-2 2,-1.2 3.8,0.4', [2.6, 2.2, 1.7]),
        tube('0,-2 -2.4,-1.4 -4,-0.2', [2.2, 1.8, 1.4]),
      ],
      { tone: 'horn', hatchSpacing: 0.5, outline: 0.4, smoothing: 1 },
    );
    drawClaw(pen, [6, -0.8], 0.7, 2.8, 1.5);
    drawClaw(pen, [3.8, 0.4], 0.7, 2.8, 1.5);
    drawClaw(pen, [-4, -0.2], 2.2, 2.8, 1.5);
    repeatLine(pen, '1,-3.3 1.8,-2.4 1.4,-1.4', 3, [1.2, 0], 0.26);
  });
}

/** Patte de lion et ses doigts. */
function lionPaw(x: number, darkening = 0): Tube {
  const y = GROUND_Y;
  return tube(
    [
      [x - 1.5, y - 2],
      [x + 1.5, y - 0.8],
      [x + 4.4, y - 0.7],
    ],
    [4.4, 5, 3.2],
    { darkening },
  );
}

function drawLionToes(pen: BeastPen, x: number) {
  const y = GROUND_Y;
  repeatLine(
    pen,
    [
      [x + 1.3, y - 2.4],
      [x + 1.8, y - 1.2],
      [x + 1.6, y - 0.1],
    ],
    3,
    [1.6, 0],
    0.32,
  );
}

function drawBackLegs(pen: BeastPen) {
  const darkening = BACK_LEG_DARKENING,
    lion = tube('-14,3 -8,12 -13,19 -9,27', [13, 9.5, 5, 4], { darkening }),
    eagle = tube('13,-2 22,3 29,1 31,6', [11, 7.5, 4.6, 3.4], { darkening });
  engraveBody(pen, [lion, lionPaw(-9, darkening)], { furLength: LION_FUR_LENGTH, tone: 'baseBehind' });
  drawLionToes(pen, -9);
  engraveBody(pen, [withShaggyEdge(eagle, { length: 1.3, spacing: 1.4 })], {
    furLength: LION_FUR_LENGTH,
    tone: 'baseBehind',
  });
  drawTalon(pen, 31, 11);
}

function drawLionTail(pen: BeastPen) {
  const tuft = closedShape('-47.5,-4 -51,-8 -50,-14 -46,-18! -45,-12 -45.5,-7', { furAngle: -1.4 });
  engraveBody(pen, [tube('-22,-2 -33,-3 -41,5 -47,3 -49,-6', [4.4, 3.4, 2.8, 2.6, 2.2], { growsBackward: true })], {
    furLength: 1.2,
  });
  engraveBody(pen, [withShaggyEdge(tuft, { length: 1.6, spacing: 1.1 })], { furLength: 2.2, tone: 'wing' });
}

function drawLionBody(pen: BeastPen) {
  const body = tube('-18,0 -9,-2.4 2,-1 11,-4', [17, 14.5, 18, 20], { growsBackward: true }),
    thigh = tube('-19,1 -16,10 -24,18 -21,27', [17, 13, 5.4, 4.4], { creaseReach: 6, height: 2 });
  engraveBody(pen, [body, thigh, lionPaw(-21)], { furLength: LION_FUR_LENGTH });
  drawLionToes(pen, -21);
  for (const x of [-17, -15.4, -13.8]) drawClaw(pen, [x, GROUND_Y - 0.6], 0.35, 1.8, 0.9);
}

/** Poitrail et patte d'aigle, couverts de plumes. */
function drawChest(pen: BeastPen) {
  const leg = tube('11,0 11,9 9,16 9.5,23', [13, 9, 5, 3.4], { creaseReach: 6, height: 3 }),
    chest = tube('4,-2 13,-6 21,-15 25,-25', [18, 22, 17, 12], { growsBackward: true, height: 1 }),
    relief = engraveBody(
      pen,
      [
        withShaggyEdge(chest, { length: 2.6, spacing: 1.6 }),
        withShaggyEdge(leg, { length: 1.8, spacing: 1.7, seed: 6 }),
      ],
      { tone: 'plumage', furLength: 2.4, furSpacing: 1.1 },
    );
  drawTalon(pen, 9.5, 28.6);
  drawChestFeathers(pen, relief);
}

/** Petites plumes en écailles sur le poitrail. */
function drawChestFeathers(pen: BeastPen, relief: Relief) {
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 5; i++) {
      const x = 7 + row * 2.6 + i * 1.9,
        y = 3 - row * 4.6 + i * 1.2 + (i % 2);
      if (ownerAt(relief, x, y) === NO_VOLUME) continue;
      const rim: PointList = [
        [x - 1.6, y - 1.3],
        [x - 1.3, y + 1.1],
        [x, y + 2],
        [x + 1.2, y + 0.8],
        [x + 1.3, y - 1.4],
      ];
      pen.line(rim, 0.36);
      pen.line(
        [
          [x, y - 1],
          [x - 0.1, y + 1.2],
        ],
        0.2,
        pen.tones.hatch,
      );
    }
}

/** Intérieur du bec et mandibule, sous la tête. */
function drawBeakOpening(pen: BeastPen) {
  pen.fillShape('33,-28 42,-29 41,-22 33,-24', pen.tones.mouth);
  pen.fillShape('34,-25.6 38,-26.8 41,-26 37,-24.4', pen.tones.tongue);
  engraveBody(pen, [closedShape('31,-26 36,-24.4 41.4,-24.6! 38.6,-21.6 32,-21.6')], {
    tone: 'horn',
    hatchSpacing: 0.5,
  });
}

function drawEagleHead(pen: BeastPen) {
  const { plumage } = pen.tones,
    skull = closedShape('18,-26 19,-35 25,-40.4 32,-40 36,-36.6 36.6,-31 34,-25 31,-20 25,-17', { furAngle: 2.6 }),
    beak = '33,-37.4 38,-38.4 43,-36 46,-31 45,-25! 42.6,-28.4 38,-29 33.6,-27.4 32.6,-32',
    // Le plumage se hérisse sur la nuque et la gorge, pas autour du bec.
    amountAt = (x: number, y: number) => (x < 27 || y > -24 ? 1 : 0);
  pen.feather([25, -37], -2.5, 11, 3.4, plumage);
  pen.feather([23, -34], -2.75, 12, 3.4, plumage);
  pen.feather([27, -38], -2.25, 10, 3.4, plumage);
  pen.feather([23, -30], 3, 11, 3.4, plumage);
  pen.feather([23, -26], 2.75, 10, 3.4, plumage);
  engraveBody(pen, [withShaggyEdge(skull, { length: 2.8, spacing: 1.5, amountAt, seed: 5 })], {
    tone: 'plumage',
    furLength: 2,
  });
  engraveBody(pen, [closedShape(beak)], { tone: 'horn', hatchSpacing: 0.5, hatchAngle: 1 });
  pen.line('33.4,-29.4 38,-30.4 43,-29.4', 0.4);
  pen.fillShape('36.6,-35.2 38.8,-35.4 38.6,-34.2', pen.tones.ink);
  drawEye(pen, 30, -33.6, 1.7, { angle: 0.15 });
}
