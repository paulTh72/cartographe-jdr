/**
 * abyss-creatures
 * Les quatre créatures des abysses : forêt de tentacules, kraken qui broie un navire, tête de kraken qui émerge, et
 * baudroie géante à lanterne. L'eau est à y = 0.
 */
import { TAU } from '../../core/constants.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { drawCog } from '../ships/cog.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { deepWaterColor, drawLimb } from './limb.js';
import {
  drawAboveWater,
  drawDeepShadow,
  drawFloatingBarrel,
  drawFloatingPlank,
  drawFoamCollar,
} from './peril-water.js';
import { drawMottling, drawSoftSpot, insideShape } from './soft-skin.js';

/**
 * Un tentacule : tige de l'eau à son sommet, largeur du pied, côté des ventouses et de l'enroulement (1 à droite,
 * -1 à gauche, dans le sens de la marche), et longueur du premier pas de l'enroulement.
 */
type Tentacle = [stem: string, width: number, curlSide: 1 | -1, curlSize: number];

/** Couleurs d'une créature à tentacules : peau et dessous. */
interface TentacleColors {
  skin: string;
  belly: string;
}

const RED_KRAKEN: TentacleColors = { skin: '#a8525a', belly: '#e0a79a' };
const VIOLET_KRAKEN: TentacleColors = { skin: '#7a5a92', belly: '#cdb0cf' };
const ORANGE_KRAKEN: TentacleColors = { skin: '#b8653f', belly: '#eabd92' };
const EYE_COLOR = '#f3cf58';
/** Encre et opacité de l'ombre d'une créature sous l'eau. */
const CREATURE_SHADOW = { ink: 0.45, alpha: 0.75 };
/** Largeur d'un tentacule le long de sa ligne, en part de celle de son pied. */
const TENTACLE_TAPER = [1, 0.92, 0.82, 0.7, 0.57, 0.43, 0.29, 0.06];
/** Enroulement du bout : nombre de points, tours faits, et part du pas gardée d'un point au suivant. */
const CURL = { points: 13, turns: 1.25, shrink: 0.9 };

function drawCreatureShadow(pen: SettlementPen, half: number) {
  drawDeepShadow(pen, 0, 2, half, deepWaterColor(pen, CREATURE_SHADOW.ink, CREATURE_SHADOW.alpha));
}

/** Prolonge une tige par une crosse qui se resserre, dans la direction où la tige finit. */
function withCurl(stem: string, side: number, size: number): Point[] {
  const points = readPoints(stem).slice(),
    [last, previous] = [points[points.length - 1], points[points.length - 2]];
  let [x, y] = last,
    heading = Math.atan2(y - previous[1], x - previous[0]),
    step = size;
  for (let i = 0; i < CURL.points; i++) {
    heading += (side * CURL.turns * TAU) / CURL.points;
    x += Math.cos(heading) * step;
    y += Math.sin(heading) * step;
    step *= CURL.shrink;
    points.push([x, y]);
  }
  return points;
}

function drawTentacle(pen: SettlementPen, [stem, width, bellySide, size]: Tentacle, { skin, belly }: TentacleColors) {
  drawLimb(pen, {
    spine: withCurl(stem, bellySide, size),
    widths: TENTACLE_TAPER.map((share) => share * width),
    color: skin,
    belly,
    bellySide,
    skin: 'suckers',
  });
}

/** Tentacules et l'écume à leur pied ; ils sont donnés du fond vers l'avant. */
function drawTentacles(pen: SettlementPen, tentacles: Tentacle[], colors: TentacleColors) {
  for (const tentacle of tentacles) {
    const [x, y] = tentacle[0].split(' ')[0].split(',').map(Number),
      waterY = y - 5;
    drawAboveWater(pen, waterY + 0.5, () => drawTentacle(pen, tentacle, colors));
    drawFoamCollar(pen, x, waterY, tentacle[1] * 0.58);
  }
}

/** Forêt de tentacules, chacun avec sa courbe et sa hauteur. */
export function drawTentacleForest(pen: SettlementPen) {
  drawCreatureShadow(pen, 52);
  drawTentacles(
    pen,
    [
      ['-13,2 -16,-18 -10,-38 -14,-54', 10, -1, 6.4],
      ['15,2 20,-16 15,-38 19,-60', 11, 1, 6.8],
      ['-36,4 -41,-8 -37,-20 -41,-29', 8.5, -1, 4.4],
      ['38,5 44,-7 40,-18 44,-27', 8.5, 1, 4.4],
      ['0,7 -7,-12 2,-29 -2,-42', 13, 1, 6],
      ['-20,8 -27,1 -28,-8', 6.5, 1, 3],
      ['21,8 27,2 27,-6', 6, -1, 2.8],
    ],
    RED_KRAKEN,
  );
}

/** Place du navire broyé : penché, la poupe déjà dans l'eau. */
const CRUSHED_SHIP = { x: 2, y: 2, scale: 0.86, angle: -0.17 };

/** Kraken qui serre un navire : tentacules derrière, navire, puis tentacules qui passent par-dessus la coque. */
export function drawShipCrusher(pen: SettlementPen) {
  const { context } = pen;
  drawCreatureShadow(pen, 58);
  drawTentacles(
    pen,
    [
      ['-27,3 -36,-18 -33,-42 -25,-62', 10.5, 1, 8],
      ['36,3 45,-14 40,-34 44,-50', 9.5, 1, 5.2],
    ],
    VIOLET_KRAKEN,
  );
  drawAboveWater(pen, 2, () => {
    context.save();
    context.translate(CRUSHED_SHIP.x, CRUSHED_SHIP.y);
    context.rotate(CRUSHED_SHIP.angle);
    context.scale(CRUSHED_SHIP.scale, CRUSHED_SHIP.scale);
    drawCog(pen);
    context.restore();
  });
  drawFoamCollar(pen, 4, 2, 25);
  drawTentacles(
    pen,
    [
      ['-14,6 -21,-7 -14,-19 0,-23 10,-31 12,-41', 10, -1, 5.6],
      ['21,7 28,-4 26,-15', 9, -1, 5.4],
      ['-45,6 -51,-5 -47,-16 -49,-24', 8, -1, 3.8],
    ],
    VIOLET_KRAKEN,
  );
  drawFloatingPlank(pen, 41, 7, 6, -0.08);
  drawFloatingBarrel(pen, -28, 8, 1.8);
}

const MANTLE = '-21,4 -23,-6 -20,-15 -21,-26 -19,-40 -11,-52 1,-57 13,-51 20,-39 21,-26 20,-15 23,-6 21,4';
const MANTLE_WRINKLES = [
  '-12,-30 -5,-33.5 2,-33 9,-34 14,-30',
  '-9,-37 -2,-40 5,-39 11,-37',
  '-15,-27 -17,-34 -14,-43',
  '15,-27 17,-33 14,-42',
  '-4,-46 1,-48 6,-46',
  // plis de la peau entre les bras, au ras de l'eau
  '-3,-15 -4,-7 -9,1',
  '3,-15 4,-7 8,1',
  '0,-12 0.6,-5 -0.4,1',
  '-15,-8 -14,-3 -16,1',
  '15,-8 14,-3 16,1',
];

/** Tête de kraken qui émerge, deux yeux mauvais au ras de l'eau, entre ses tentacules. */
export function drawKrakenHead(pen: SettlementPen) {
  drawCreatureShadow(pen, 56);
  drawTentacles(
    pen,
    [
      ['-26,2 -35,-14 -30,-32 -34,-46', 10, -1, 5.2],
      ['27,2 35,-17 30,-36 35,-53', 10, 1, 5.2],
    ],
    ORANGE_KRAKEN,
  );
  drawAboveWater(pen, 1, () => {
    pen.shape(MANTLE, ORANGE_KRAKEN.skin);
    drawMottling(pen, MANTLE, 26, 9);
    insideShape(pen, MANTLE, () => drawSoftSpot(pen, [-9, -44], 15, pen.light(0.3)));
    for (const wrinkle of MANTLE_WRINKLES) pen.line(wrinkle, 0.75, 0.75);
    drawSkinSpots(pen);
    drawKrakenEye(pen, [-9.5, -17], 1);
    drawKrakenEye(pen, [9.5, -17], -1);
  });
  drawFoamCollar(pen, 0, 1, 21);
  drawTentacles(
    pen,
    [
      ['-43,7 -51,-3 -48,-13', 8, -1, 3.8],
      ['44,7 52,-4 48,-14', 8, 1, 3.8],
      ['-17,9 -26,2 -27,-6', 7.5, 1, 3.6],
      ['15,9 24,3 26,-5', 7.5, -1, 3.6],
    ],
    ORANGE_KRAKEN,
  );
}

/** Taches de la peau, plus nombreuses au sommet. */
function drawSkinSpots(pen: SettlementPen) {
  for (let i = 0; i < 44; i++) {
    const angle = pen.random(Math.PI, Math.PI * 2),
      reach = pen.random(0.35, 0.88),
      place: Point = [Math.cos(angle) * 19 * reach, -28 + Math.sin(angle) * 27 * reach];
    pen.dot(place, pen.random(0.35, 1.15), pen.shadeColor(1.1));
    if (i % 3 === 0) pen.line(pointsAround(place, '-1.2,0.2 0,-1.1 1.2,0.2'), 0.4, 0.55, 4);
  }
}

/** Œil bridé à pupille couchée ; `inward` dit de quel côté descend le sourcil. */
function drawKrakenEye(pen: SettlementPen, center: Point, inward: 1 | -1) {
  const at = (points: string) =>
    pointsAround(center, points).map(([x, y]): Point => [center[0] + (x - center[0]) * inward, y]);
  pen.fill(at('-7.4,-2 -4,-6 2,-5 7.4,0.4 6,4.6 0,5.6 -5.6,3.4'), pen.shadeColor(1.2));
  pen.shape(at('-5.6,-1.6 -1.6,-3.6 3,-2 5.8,1.4 2,3.6 -3,3'), EYE_COLOR, { steps: 5, shade: 0.5 });
  pen.shape(at('-2.4,-0.6 0.4,-1.2 3.2,0.5 0.4,1.4'), '#1d1512', { steps: 4, outline: 0.3 });
  pen.line(at('-6.6,-2.4 -2,-4.8 3.4,-3 6.8,1.4'), 1.5);
  pen.line(at('-5.6,4.4 -1,6 4,5.4'), 0.8, 0.8);
}

const ANGLER = { skin: '#5d6b78', belly: '#a9b0a6', fin: '#46525f', gullet: '#5f2429' };
const ANGLER_BODY =
  '-40,6 -39,-8 -34,-23 -24,-36 -10,-43 5,-43 18,-39 28,-36 32.6,-33 30,-30.6 21,-30 12,-25 7,-17 9,-9 14,-3 10,10';
/** Verrues et plis de la peau, posés au hasard dans son contour. */
const SKIN_MARKS = 90;
const TOOTH_COLOR = '#f7f0d8';
const LANTERN_COLOR = '#fbe48c';
/** Crocs de la baudroie : racine et pointe. */
const UPPER_FANGS = [
  '24,-33 23,-22',
  '19.5,-31.5 17,-23.5',
  '15,-29 12.6,-22',
  '28.4,-33.6 29,-25.6',
  '11,-25.4 9.6,-20.4',
];
const LOWER_FANGS = [
  '34,-7.6 32,-21',
  '28.6,-5.6 27,-15.4',
  '23,-5 21.4,-13',
  '37.4,-10.6 38.4,-19.6',
  '17.6,-6 16.4,-12',
];

/** Baudroie géante qui jaillit, gueule ouverte, sa lanterne pendue devant les crocs. */
export function drawGiantAngler(pen: SettlementPen) {
  drawCreatureShadow(pen, 56);
  drawAboveWater(pen, 0.5, () => {
    drawAnglerFins(pen);
    pen.shape('2,-14 14,-3 30,-1 40,-9 43,-14 42,-3 36,8 8,10 -8,4', ANGLER.belly);
    pen.shape('3,-16 10,-27 22,-34 31,-33 35,-20 39,-9 30,0 17,2 6,-4', ANGLER.gullet, { steps: 4, shade: 1.6 });
    pen.shape(ANGLER_BODY, ANGLER.skin);
    drawAnglerSkin(pen);
    drawFangs(pen);
    drawAnglerEye(pen);
    drawLure(pen);
  });
  drawFoamCollar(pen, 0, 0.5, 39);
  drawFoamCollar(pen, -46, 0, 6);
}

/** Nageoire du dos en épines, et nageoire de la queue. */
function drawAnglerFins(pen: SettlementPen) {
  const spines = ['-30,-30 -43,-40', '-24,-37 -34,-51', '-16,-41 -22,-57', '-7,-43 -9,-57'];
  pen.shape('-34,-22 -43,-40 -36,-39 -34,-51 -26,-46 -22,-57 -15,-50 -9,-57 -5,-49 -1,-41', ANGLER.fin, { steps: 3 });
  for (const spine of spines) pen.line(spine, 0.9, 0.9);
  pen.shape('-38,-3 -47,-14 -55,-18 -52,-10 -57,-4 -51,-1 -52,6 -38,6', ANGLER.fin, { steps: 4 });
  for (const ray of ['-39,-3 -47,-10 -53,-16', '-39,-1 -48,-4 -55,-4', '-39,1 -46,1 -51,3']) pen.line(ray, 0.6, 0.75);
}

/** Verrues, plis des ouïes, nageoire de côté et petits traits de la peau. */
function drawAnglerSkin(pen: SettlementPen) {
  drawMottling(pen, ANGLER_BODY, 34, 10);
  insideShape(pen, ANGLER_BODY, () => drawSoftSpot(pen, [-17, -31], 17, pen.light(0.3)));
  for (const fold of ['-3,-25 -6,-17 -4,-8', '0,-23 -2.4,-16 -0.6,-8', '6,-30 2,-22 4,-13', '12,-3 6,0 -2,0'])
    pen.line(fold, 0.8, 0.8);
  insideShape(pen, ANGLER_BODY, () => {
    for (let i = 0; i < SKIN_MARKS; i++) {
      const place: Point = [pen.random(-38, 22), pen.random(-42, 0)],
        size = pen.random(0.6, 1.3);
      if (i % 3) pen.line(pointsAround(place, '-1.1,0.4 0,-0.8 1.2,0.3', size), 0.45, 0.6, 4);
      else pen.dot(place, size * 0.7, pen.shadeColor(1.1));
    }
  });
  pen.shape('-8,-15 -18,-20 -29,-18 -27,-12 -30,-6 -20,-5 -9,-8', ANGLER.fin, { steps: 4 });
  for (const ray of ['-10,-13 -18,-16 -26,-16', '-10,-12 -18,-11.6 -27,-11', '-10,-10.6 -18,-8 -26,-7'])
    pen.line(ray, 0.55, 0.75);
}

function drawFangs(pen: SettlementPen) {
  for (const fang of [...UPPER_FANGS, ...LOWER_FANGS]) {
    const [[rootX, rootY], [tipX, tipY]] = pointsAround([0, 0], fang);
    pen.shape(
      [
        [rootX - 1.5, rootY],
        [rootX + 1.5, rootY],
        [(rootX + tipX) / 2 + 0.9, (rootY + tipY) / 2],
        [tipX, tipY],
        [(rootX + tipX) / 2 - 0.9, (rootY + tipY) / 2],
      ],
      TOOTH_COLOR,
      { steps: 1, outline: 0.8 },
    );
  }
  // lèvres, par-dessus la racine des crocs
  pen.shape('31.6,-33.6 30,-30.4 21,-29.6 12.4,-24.4 7.4,-16 5.6,-17 10.6,-26.6 20.4,-32.6', ANGLER.skin, {
    outline: 0.9,
  });
  pen.shape('13,-5.4 22,-3.4 31,-4.4 39,-10.6 42.4,-15.4 42.6,-11 38,-4 30,-0.4 19,0', ANGLER.belly, { outline: 0.9 });
}

/** Petit œil rond et pâle, sous une paupière lourde. */
function drawAnglerEye(pen: SettlementPen) {
  pen.dot([9, -34.4], 4.2, pen.shadeColor(1.2));
  pen.shape('6,-34.4 9,-37.4 12,-34.4 9,-31.4', LANTERN_COLOR, { steps: 6, shade: 0.5 });
  pen.dot([9.8, -34], 1.2);
  pen.line('4.6,-35.4 8.4,-38.6 13.4,-35.8', 1.5);
}

/** Lanterne au bout de sa tige, dans son halo. */
function drawLure(pen: SettlementPen) {
  const { context } = pen,
    lantern: Point = [47, -44],
    halo = context.createRadialGradient(...lantern, 1, ...lantern, 15);
  halo.addColorStop(0, pen.light(0.85));
  halo.addColorStop(0.35, pen.light(0.4));
  halo.addColorStop(1, pen.light(0));
  context.fillStyle = halo;
  context.fillRect(lantern[0] - 15, lantern[1] - 15, 30, 30);
  drawLimb(pen, {
    spine: '9,-40 14,-54 26,-63 39,-61 46,-52 47,-47',
    widths: [3.6, 2.6, 2, 1.7, 1.5, 1.6],
    color: ANGLER.skin,
  });
  pen.shape(pointsAround(lantern, '0,-4.2 3.4,-2 3.8,1.6 0,4 -3.6,1.8 -3.4,-2'), LANTERN_COLOR, { shade: 0.4 });
  for (const filament of ['-1.5,3 -3.4,6 -2.6,9', '0.4,3.6 0.8,7 -0.2,10', '2,2.8 4.2,5.4 4,8.4'])
    pen.line(pointsAround(lantern, filament), 0.7, 0.9);
}
