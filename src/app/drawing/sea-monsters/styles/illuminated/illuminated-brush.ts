/**
 * illuminated-brush
 * Outils du style « bestiaire enluminé », comme dans les marges d'un manuscrit médiéval : aplats de couleurs
 * adoucies par la mer, contours à l'encre, or bordé de brun et semé de points, rehauts blancs en petits traits
 * parallèles, eau en bandes ondulées et queues qui finissent en feuille d'acanthe.
 */
import { Point, fillClosedCurve, spiralPoints, thinLine } from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import {
  WATERLINE,
  WidthAt,
  drawInside,
  fillDisc,
  fillPolygon,
  fixedSequence,
  mixColors,
  offsetPoint,
  rgbaColor,
} from '../style-brush.js';

/** Les couleurs du manuscrit : azur, vert, rouge, or, blanc de plomb, et l'encre des contours. */
export interface IlluminatedTones {
  line: string;
  azure: string;
  azureDark: string;
  azureLight: string;
  green: string;
  greenDark: string;
  greenLight: string;
  red: string;
  redDark: string;
  rose: string;
  gold: string;
  goldDark: string;
  white: string;
  /** L'eau des manuscrits, bleue même quand la couleur du monstre est choisie. */
  water: string;
  waterDark: string;
  waterLight: string;
}

/** Couleurs de l'enluminure que la couleur choisie peut remplacer sur le corps d'une bête. */
type BodyPigment = 'azure' | 'green' | 'red' | 'gold';

/** Éclaircissement et assombrissement de la couleur choisie pour les nuances du corps. */
const BODY_LIGHT_SHARE = 0.38;
const BODY_DARK_SHARE = 0.42;

/** Les nuances qui remplacent celles de `pigment` par la couleur choisie. */
function chosenPigment(pigment: BodyPigment, body: number[]): Partial<IlluminatedTones> {
  const plain = rgbaColor(body, 0.97),
    dark = rgbaColor(mixColors(body, [22, 16, 14], BODY_DARK_SHARE), 0.97),
    light = rgbaColor(mixColors(body, [252, 248, 238], BODY_LIGHT_SHARE), 0.97);
  return {
    azure: { azure: plain, azureDark: dark, azureLight: light },
    green: { green: plain, greenDark: dark, greenLight: light },
    red: { red: plain, redDark: dark, rose: light },
    gold: { gold: plain, goldDark: dark },
  }[pigment];
}

/**
 * Les couleurs de l'enluminure, adoucies par celle de la mer pour aller avec le style de la carte.
 * Si la couleur du monstre est choisie, elle prend la place des pigments de son corps (`bodyPigments`).
 */
export function illuminatedTones(monsterTones: WaveTones, bodyPigments: BodyPigment[]): IlluminatedTones {
  const { chosen } = monsterTones,
    pigments = manuscriptTones(chosen?.sea ?? monsterTones);
  return chosen
    ? Object.assign({}, pigments, ...bodyPigments.map((pigment) => chosenPigment(pigment, chosen.body)))
    : pigments;
}

/** Les pigments du manuscrit, sans couleur choisie. */
function manuscriptTones(tones: WaveTones): IlluminatedTones {
  const soften = (channels: number[], amount = 0.28) => rgbaColor(mixColors(channels, tones.wash, amount), 0.97);
  return {
    line: rgbaColor(mixColors(tones.ink, [22, 16, 14], 0.5), 0.95),
    azure: soften([52, 88, 160]),
    azureDark: soften([30, 50, 108]),
    azureLight: soften([120, 150, 200]),
    water: soften([52, 88, 160]),
    waterDark: soften([30, 50, 108]),
    waterLight: soften([120, 150, 200]),
    green: soften([66, 120, 82]),
    greenDark: soften([36, 74, 50]),
    greenLight: soften([130, 170, 110]),
    red: soften([182, 54, 40], 0.18),
    redDark: soften([120, 30, 24], 0.18),
    rose: soften([204, 120, 110], 0.22),
    gold: soften([214, 172, 72], 0.12),
    goldDark: soften([140, 98, 30], 0.12),
    white: rgbaColor(mixColors(tones.engravedPaper, [252, 248, 238], 0.6), 0.97),
  };
}

/** Contour fermé à l'encre, d'épaisseur douce. */
export function outlineShape(c: CanvasRenderingContext2D, tones: IlluminatedTones, shape: Point[], width = 0.7) {
  thinLine(c, [...shape, shape[0], shape[1]], width, tones.line, 6);
}

/** Points de brun semés sur l'or, qui donnent le relief de la feuille d'or. */
const GOLD_SPECKS = 40;

/** Une forme dorée : or, petits points en relief, bord brun. */
export function drawGilded(c: CanvasRenderingContext2D, tones: IlluminatedTones, shape: Point[], seed: number) {
  fillClosedCurve(c, shape, tones.gold);
  drawInside(c, shape, () => {
    const random = fixedSequence(seed);
    for (let speck = 0; speck < GOLD_SPECKS; speck++)
      fillDisc(c, -50 + random() * 100, -40 + random() * 60, 0.22, tones.goldDark);
  });
  outlineShape(c, tones, shape, 0.55);
}

/** Où et comment poser les rehauts blancs le long d'un corps. */
export interface WhiteHatching {
  /** Décalage du bord où commencent les traits (-1 le dos, 1 le ventre). */
  edge: number;
  /** Un trait toutes les tant de positions. */
  step: number;
  /** Longueur du trait, en fraction de la demi-largeur. */
  length: number;
  from?: number;
  to?: number;
}

/** Rehauts blancs en petits traits parallèles le long d'un bord, comme le blanc de plomb des enlumineurs. */
export function drawWhiteHatching(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  curve: Point[],
  widthAt: WidthAt,
  { edge, step, length, from = 0, to = 1 }: WhiteHatching,
) {
  const count = curve.length;
  for (let i = Math.floor(count * from) + 2; i < count * to - 2; i += step) {
    const start = offsetPoint(curve, widthAt, i, edge),
      end = offsetPoint(curve, widthAt, i + 1, edge + length);
    thinLine(c, [start, end], 0.28, tones.white, 2);
  }
}

/** Nombre de bandes de l'eau, et écart entre deux boucles d'écume. */
const WAVE_BANDS = 4;
const FOAM_CURL_SPACING = 6.5;

/** L'eau des manuscrits : bandes ondulées bleu sombre et bleu clair, filets blancs, bouts qui s'effilent. */
export function drawIlluminatedWaves(c: CanvasRenderingContext2D, tones: IlluminatedTones, halfWidth: number) {
  for (let band = 0; band < WAVE_BANDS; band++) {
    const y = WATERLINE - 0.5 + band * 1.9,
      reach = halfWidth * (1 - band * 0.16),
      top: Point[] = [],
      bottom: Point[] = [];
    for (let x = -reach; x <= reach; x += 1) {
      const fade = Math.sin(Math.PI * ((x + reach) / (2 * reach))) ** 0.5,
        ripple = Math.sin(x * 0.55 + band) * 0.6;
      top.push([x, y + ripple - fade * 0.9]);
      bottom.push([x, y + ripple + fade * 0.9]);
    }
    fillPolygon(c, [...top, ...bottom.reverse()], band % 2 ? tones.waterLight : tones.water);
    thinLine(
      c,
      top.filter((_, i) => i % 2 === 0),
      0.3,
      band % 2 ? tones.waterDark : tones.white,
      2,
    );
  }
  for (let x = -halfWidth + 4; x < halfWidth - 2; x += FOAM_CURL_SPACING)
    thinLine(c, spiralPoints(x, WATERLINE - 2, 1.2, Math.PI, 0.9, 1, 0.65, 12), 0.38, tones.white);
}

const ACANTHUS_LEAF: Point[] = [
  [0, -0.6],
  [2, -2.6],
  [4.5, -3.4],
  [6.5, -2.2],
  [5.4, -1.5],
  [7, -0.2],
  [5, 0.2],
  [6.2, 1.8],
  [4, 1.4],
  [2, 1.2],
  [0, 0.6],
];
const ACANTHUS_SHADE: Point[] = [
  [0, 0.2],
  [3, 0.4],
  [6, 1.6],
  [6.5, 3],
  [0, 3],
];

/** Queue en feuillage, comme les bêtes des marges : une feuille d'acanthe finie par une vrille. */
export function drawAcanthusTail(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  [x, y]: Point,
  heading: number,
  size: number,
) {
  c.save();
  c.translate(x, y);
  c.rotate(heading);
  c.scale(size, size);
  fillClosedCurve(c, ACANTHUS_LEAF, tones.green);
  drawInside(c, ACANTHUS_LEAF, () => fillClosedCurve(c, ACANTHUS_SHADE, tones.greenDark));
  // Les traits sont divisés par la taille pour garder leur épaisseur malgré l'agrandissement.
  outlineShape(c, tones, ACANTHUS_LEAF, 0.45 / size);
  thinLine(
    c,
    [
      [0.2, 0],
      [2.5, -1],
      [4.8, -1.6],
    ],
    0.3 / size,
    tones.greenLight,
  );
  thinLine(c, [[6.5, -2.2], ...spiralPoints(8, -3.4, 1.4, Math.PI * 0.8, 1, 1, 0.6, 12)], 0.45 / size, tones.line);
  c.restore();
}

/** Œil en amande des bêtes enluminées : blanc, iris d'or, pupille d'encre. */
export function drawAlmondEye(
  c: CanvasRenderingContext2D,
  tones: IlluminatedTones,
  eye: Point[],
  [x, y]: Point,
  [iris, pupil]: [number, number],
) {
  fillClosedCurve(c, eye, tones.white);
  outlineShape(c, tones, eye, 0.4);
  fillDisc(c, x, y, iris, tones.gold);
  // La pupille glisse un peu vers l'avant : la bête regarde où elle va.
  fillDisc(c, x + 0.1, y, pupil, tones.line);
}
