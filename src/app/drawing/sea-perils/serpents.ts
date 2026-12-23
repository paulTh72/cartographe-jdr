/**
 * serpents
 * Les quatre serpents de mer : anneaux qui ondulent, cou dressé à collerette, hydre à trois têtes, et serpent enroulé
 * autour d'un rocher. L'eau est à y = 0.
 */
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';
import { drawCrag } from '../wild-places/rocks.js';
import { deepWaterColor, drawLimb } from './limb.js';
import { drawAboveWater, drawDeepShadow, drawFoamCollar } from './peril-water.js';
import { drawSerpentHead, type HeadPose, type SerpentColors } from './serpent-head.js';

const GREEN_SERPENT: SerpentColors = { skin: '#5d9674', belly: '#e6d9a4', fin: '#b9583f' };
const TEAL_SERPENT: SerpentColors = { skin: '#3f8791', belly: '#ecdcae', fin: '#d08a3c' };
const HYDRA: SerpentColors = { skin: '#8b6a9a', belly: '#e8d2b0', fin: '#5b4a86' };
const ROCK_SERPENT: SerpentColors = { skin: '#a5653f', belly: '#efdba6', fin: '#7d3b34' };
/** Encre dans l'ombre du corps sous l'eau, et son opacité. */
const BODY_SHADOW = { ink: 0.35, alpha: 0.6 };

/** Un cou : ligne centrale, largeurs, et pose de la tête au bout. */
interface Neck {
  spine: string;
  widths: number[];
  head: HeadPose;
}

function drawBodyShadow(pen: SettlementPen, x: number, half: number) {
  drawDeepShadow(pen, x, 2, half, deepWaterColor(pen, BODY_SHADOW.ink, BODY_SHADOW.alpha));
}

/** Cou dressé et sa tête ; le ventre est du côté où la tête regarde. */
function drawNeck(pen: SettlementPen, { spine, widths, head }: Neck, colors: SerpentColors) {
  drawLimb(pen, {
    spine,
    widths,
    color: colors.skin,
    belly: colors.belly,
    bellySide: head.facing,
    skin: 'scales',
    crest: colors.fin,
  });
  drawSerpentHead(pen, head, colors);
}

/** Anneau qui sort de l'eau et y replonge, de gauche à droite. */
function drawCoil(pen: SettlementPen, [left, right]: Point, height: number, width: number, colors: SerpentColors) {
  const middle = (left + right) / 2,
    arch = Array.from({ length: 7 }, (_, i): Point => {
      const angle = (Math.PI * i) / 6;
      return [middle - (Math.cos(angle) * (right - left)) / 2, -height * Math.sin(angle)];
    });
  drawLimb(pen, {
    spine: [[left, 5], ...arch, [right, 5]],
    widths: [width * 0.92, width, width * 0.95],
    color: colors.skin,
    belly: colors.belly,
    skin: 'scales',
    crest: colors.fin,
  });
}

/** Serpent aux trois anneaux, queue en nageoire et tête dressée. */
export function drawCoiledSerpent(pen: SettlementPen) {
  drawBodyShadow(pen, 2, 60);
  drawAboveWater(pen, 0.5, () => {
    pen.shape('-55,-19 -62,-24 -61,-30 -65,-35 -56,-33 -51,-36 -50,-29 -48,-24 -52,-18', GREEN_SERPENT.fin, {
      steps: 4,
    });
    for (const vein of ['-54,-20 -58,-26 -61,-32', '-53,-20 -54,-27 -55,-31', '-51,-21 -51,-27 -51,-32'])
      pen.line(vein, 0.5, 0.65);
    drawLimb(pen, {
      spine: '-45,5 -45,-6 -48,-14 -53.5,-20',
      widths: [7, 6, 4.6, 2.4],
      color: GREEN_SERPENT.skin,
      belly: GREEN_SERPENT.belly,
      skin: 'scales',
    });
    drawCoil(pen, [-36, -14], 19, 9, GREEN_SERPENT);
    drawCoil(pen, [-7, 19], 28, 11, GREEN_SERPENT);
    drawNeck(
      pen,
      {
        spine: '30,6 27,-10 28,-25 34,-37 41,-44',
        widths: [14, 13, 11.5, 10, 9],
        head: { x: 41, y: -44, scale: 0.98, angle: 0.08, facing: 1 },
      },
      GREEN_SERPENT,
    );
  });
  drawFoamCollar(pen, -45, 0, 5);
  for (const x of [-36, -14]) drawFoamCollar(pen, x, 0, 6);
  for (const x of [-7, 19]) drawFoamCollar(pen, x, 0, 7);
  drawFoamCollar(pen, 30, 0, 9);
}

/** Grand cou dressé, collerette déployée et gueule ouverte, avec un anneau et le bout de la queue derrière. */
export function drawRearingSerpent(pen: SettlementPen) {
  drawBodyShadow(pen, 0, 48);
  drawAboveWater(pen, 0.5, () => {
    drawLimb(pen, {
      spine: '34,5 36,-6 40,-14 38,-21 33,-20 34,-15',
      widths: [6.5, 5.5, 4, 2.8, 1.8, 0.4],
      color: TEAL_SERPENT.skin,
      belly: TEAL_SERPENT.belly,
      bellySide: -1,
      skin: 'scales',
    });
    drawCoil(pen, [-38, -13], 24, 11, TEAL_SERPENT);
    drawNeck(
      pen,
      {
        spine: '6,7 -3,-10 -8,-28 -4,-46 6,-59 12,-65',
        widths: [18, 17, 15.5, 13, 11, 10],
        head: { x: 11, y: -65, scale: 1.16, angle: 0.16, facing: 1 },
      },
      TEAL_SERPENT,
    );
  });
  drawFoamCollar(pen, -38, 0, 7);
  drawFoamCollar(pen, -13, 0, 6.5);
  drawFoamCollar(pen, 36, 0, 4.6);
  drawFoamCollar(pen, 6, 0.5, 12);
}

const HYDRA_NECKS: Neck[] = [
  {
    spine: '1,6 1,-16 -3,-34 0,-50 7,-59',
    widths: [12, 11, 10, 9, 8],
    head: { x: 7, y: -59, scale: 0.86, angle: -0.08, facing: 1 },
  },
  {
    spine: '-10,7 -19,-8 -21,-22 -26,-34 -32,-39',
    widths: [13, 12, 10.5, 9, 8],
    head: { x: -32, y: -39, scale: 0.86, angle: 0.1, facing: -1 },
  },
  {
    spine: '12,7 21,-5 20,-18 24,-28 31,-33',
    widths: [13, 12, 10.5, 9, 8],
    head: { x: 31, y: -32, scale: 0.86, angle: 0.22, facing: 1 },
  },
];

/** Hydre : trois cous qui sortent du même remous, chacun avec sa tête. */
export function drawHydra(pen: SettlementPen) {
  drawBodyShadow(pen, 0, 46);
  drawAboveWater(pen, 0.5, () => {
    for (const neck of HYDRA_NECKS) drawNeck(pen, neck, HYDRA);
  });
  drawFoamCollar(pen, -11, 0, 9);
  drawFoamCollar(pen, 12, 0.5, 9);
  drawFoamCollar(pen, 0, 1.5, 8);
}

/** Enroulement autour du rocher : pied, montée et rayon perdu à chaque tour, et vue de biais. */
const ROCK_COIL = { x: 0, footY: -10, rise: 21, radius: 30, narrowing: 8.5, flatness: 0.27, width: 10.8, thinning: 1 };
/** Un demi-tour déborde un peu sur le suivant, pour cacher la jointure. */
const COIL_OVERLAP = 0.03;
const COIL_POINTS = 7;

/** Point de l'enroulement après `turn` tours ; la première moitié de chaque tour passe devant le rocher. */
function coilPoint(turn: number): Point {
  const { x, footY, rise, radius, narrowing, flatness } = ROCK_COIL,
    angle = turn * Math.PI * 2,
    reach = radius - narrowing * turn;
  return [x - Math.cos(angle) * reach, footY - rise * turn + Math.sin(angle) * reach * flatness];
}

/** Demi-tour devant ou derrière le rocher ; `lead` et `tail` prolongent sa ligne. */
function drawHalfTurn(pen: SettlementPen, from: number, isFront: boolean, lead: Point[] = [], tail: Point[] = []) {
  const start = lead.length ? from + 0.07 : from - COIL_OVERLAP,
    end = from + (tail.length ? 0.3 : 0.5 + COIL_OVERLAP),
    turns = Array.from({ length: COIL_POINTS }, (_, i) => coilPoint(start + ((end - start) * i) / (COIL_POINTS - 1))),
    width = ROCK_COIL.width - ROCK_COIL.thinning * from;
  drawLimb(pen, {
    spine: [...lead, ...turns, ...tail],
    widths: [width, width - ROCK_COIL.thinning / 2],
    color: ROCK_SERPENT.skin,
    belly: isFront ? ROCK_SERPENT.belly : undefined,
    bellyFades: { start: true, end: !tail.length },
    skin: 'scales',
    crest: isFront ? ROCK_SERPENT.fin : undefined,
  });
}

/** Dernier virage, trop serré pour être tracé comme les autres : le dos rond du corps qui passe derrière le sommet. */
function drawLastBend(pen: SettlementPen) {
  const bend = coilPoint(2 - COIL_OVERLAP);
  pen.shape(pointsAround(bend, '3,-4.6 -0.6,-5 -3.8,-3 -4.6,0.6 -3,4 0.6,5 3,4.4'), ROCK_SERPENT.skin, { shade: 0.3 });
}

/** Serpent enroulé autour d'un piton rocheux, la tête par-dessus le sommet. */
export function drawRockSerpent(pen: SettlementPen) {
  drawBodyShadow(pen, 0, 52);
  drawAboveWater(pen, 0.5, () => {
    for (const turn of [1.5, 0.5]) drawHalfTurn(pen, turn, false);
    drawCrag(
      pen,
      {
        outline: '-26,2 -23,-14 -17,-30 -10,-45 -5,-60 -1,-68 3,-60 8,-44 16,-28 22,-12 26,2',
        ridges: ['-1,-68 -4,-52 1,-36 -4,-18 0,0', '-9,-45 -12,-32 -17,-16 -15,0', '8,-42 10,-26 14,-14 12,0'],
      },
      0,
    );
    drawHalfTurn(pen, 0, true, [
      [-33, 8],
      [-33, -2],
    ]);
    drawHalfTurn(pen, 1, true);
    drawLastBend(pen);
    drawHalfTurn(
      pen,
      2,
      true,
      [],
      [
        [13, -57],
        [18, -65],
        [23, -71],
      ],
    );
    drawSerpentHead(pen, { x: 23, y: -70, scale: 0.95, angle: 0.16, facing: 1 }, ROCK_SERPENT);
  });
  drawFoamCollar(pen, 3, 0.5, 25);
  drawFoamCollar(pen, -33, 0, 6.5);
}
