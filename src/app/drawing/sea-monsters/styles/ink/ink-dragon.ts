/**
 * ink-dragon
 * Le dragon du style « encre de Chine », au trait noir franc comme une gravure ou un tatouage. Ordre du dessin :
 * quelques points qui flottent, les nageoires striées, le corps noir plein (ventre blanc à plaques, écailles en
 * réserve, épines), les petites pattes griffues, les traits de la mer, puis la tête noire aux détails blancs.
 * Tourné vers la droite, ligne d'eau en y = 8. Il remplace le serpent de mer dans ce style.
 */
import {
  Point,
  fillClosedCurve,
  smoothCurve,
  spiralPoints,
  taperedStroke,
  thinLine,
} from '../../../sea-waves/wave-brush.js';
import type { WaveTones } from '../../../sea-waves/wave-tones.js';
import { flickLine } from '../../engraving-brush.js';
import {
  WATERLINE,
  WidthAt,
  bodyBand,
  bodyOutline,
  drawAboveWater,
  drawInside,
  fillDisc,
  fillPolygon,
  fixedSequence,
  offsetPoint,
  strokeCircle,
  tangentAt,
} from '../style-brush.js';
import { InkTones, inkTones } from './ink-brush.js';
import { drawDragonHead } from './ink-dragon-head.js';

/** La queue s'enroule en crosse, plonge, ressort et monte en S jusqu'à la tête. */
const TAIL_CURL = spiralPoints(-36, -8, 3.2, Math.PI * 0.2, 0.85, -1, 0.7, 10).reverse();
const PATH: Point[] = [
  ...TAIL_CURL,
  [-34, -3],
  [-30, 3],
  [-27, 12],
  [-16, 13],
  [-12, 4],
  [-8, -3],
  [-1, -5],
  [5, -1],
  [8, 5],
  [13, 3],
  [14, -5],
  [10, -12],
  [10, -19],
  [15, -23],
];
/** Le dragon est plus haut que les autres bêtes : on le réduit d'autant autour de la ligne d'eau. */
const DRAGON_SCALE = 0.85;
/** Une plaque du ventre, une rangée d'écailles et une épine tous les tant de points du corps. */
const BELLY_PLATE_EVERY = 2;
const SCALE_ROW_EVERY = 3;
const SPINE_EVERY = 4;

/** Largeur du corps : fin au bout de la queue, épais au milieu. */
function dragonWidth(t: number) {
  return 0.6 + 7.4 * Math.min(1, t * 1.8) ** 1.1 * (1 - 0.2 * t);
}

/** Dragon à l'encre noire. */
export function drawInkDragon(c: CanvasRenderingContext2D, tones: WaveTones) {
  const ink = inkTones(tones);
  c.save();
  c.translate(0, WATERLINE);
  c.scale(DRAGON_SCALE, DRAGON_SCALE);
  c.translate(0, -WATERLINE);
  const curve = smoothCurve(PATH, 10);
  drawFloatingSpecks(c, ink);
  drawAboveWater(c, () => {
    drawFins(c, ink, curve);
    drawBody(c, ink, curve, dragonWidth);
    drawClaws(c, ink, curve);
  });
  drawSeaLines(c, ink);
  drawDragonHead(c, ink);
  c.restore();
}

/** Nageoires de poisson, blanches et striées : celle du bout de la queue et deux sous le corps. */
function drawFins(c: CanvasRenderingContext2D, ink: InkTones, curve: Point[]) {
  const count = curve.length,
    belly = curve[Math.floor(count * 0.55)],
    chest = curve[Math.floor(count * 0.82)];
  drawStripedFin(
    c,
    ink,
    [-36.5, -10.6],
    [
      [-39, -18],
      [-35, -20],
      [-31, -16.5],
    ],
    9,
  );
  drawStripedFin(
    c,
    ink,
    belly,
    [
      [-3, 4],
      [1, 7],
      [5, 6.5],
    ],
    7,
  );
  drawStripedFin(
    c,
    ink,
    chest,
    [
      [2, -10],
      [-1, -6],
      [1, -3],
    ],
    7,
  );
}

/** Une nageoire : fond clair, rayons fins qui partent de la base, contour noir. */
function drawStripedFin(c: CanvasRenderingContext2D, ink: InkTones, base: Point, tips: Point[], rays: number) {
  const shape = smoothCurve([base, ...tips, base], 6);
  fillClosedCurve(c, shape, ink.paper);
  for (let ray = 0; ray <= rays; ray++) {
    const along = (ray / rays) * (tips.length - 1),
      index = Math.min(tips.length - 2, Math.floor(along)),
      part = along - index,
      [startX, startY] = tips[index],
      [endX, endY] = tips[index + 1],
      end: Point = [startX + (endX - startX) * part, startY + (endY - startY) * part];
    flickLine(c, [base, [(base[0] * 2 + end[0]) / 3 + 0.3, (base[1] * 2 + end[1]) / 3], end], 0.28, ink.black);
  }
  thinLine(c, shape, 0.4, ink.black, 1);
}

/** Le corps : noir plein, ventre blanc à plaques, écailles en petits croissants blancs, épines noires. */
function drawBody(c: CanvasRenderingContext2D, ink: InkTones, curve: Point[], widthAt: WidthAt) {
  taperedStroke(c, PATH, widthAt, ink.black, 10);
  drawInside(
    c,
    bodyOutline(curve, (t) => widthAt(t) * 0.98),
    () => {
      fillClosedCurve(c, bodyBand(curve, widthAt, 0.25, 0.88), ink.paper);
      for (let i = 10; i < curve.length - 1; i += BELLY_PLATE_EVERY)
        thinLine(
          c,
          [
            offsetPoint(curve, widthAt, i, 0.25),
            offsetPoint(curve, widthAt, i + 1, 0.6),
            offsetPoint(curve, widthAt, i, 0.9),
          ],
          0.22,
          ink.black,
          3,
        );
      drawReservedScales(c, ink, curve, widthAt);
    },
  );
  for (let i = 14; i < curve.length - 5; i += SPINE_EVERY) {
    const [x, y] = offsetPoint(curve, widthAt, i, -0.95),
      [dx, dy] = tangentAt(curve, i),
      height = widthAt(i / (curve.length - 1)) * 0.45;
    fillPolygon(
      c,
      [
        [x - dx * 0.6, y - dy * 0.6],
        [x - dx * 1.8 + dy * height, y - dy * 1.8 - dx * height],
        [x + dx * 0.6, y + dy * 0.6],
      ],
      ink.black,
    );
  }
}

/** Écailles du dos : petits croissants blancs laissés en réserve dans le noir, deux rangées décalées. */
function drawReservedScales(c: CanvasRenderingContext2D, ink: InkTones, curve: Point[], widthAt: WidthAt) {
  c.strokeStyle = ink.paper;
  c.lineWidth = 0.22;
  for (let i = 12; i < curve.length - 2; i += SCALE_ROW_EVERY) {
    const [dx, dy] = tangentAt(curve, i),
      radius = widthAt(i / (curve.length - 1)) * 0.12;
    for (const fraction of [-0.65, -0.25]) {
      const [x, y] = offsetPoint(curve, widthAt, i + (fraction < -0.4 ? 0 : 1), fraction);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dy, dx));
      c.beginPath();
      c.arc(0, 0, radius, Math.PI * 0.55, Math.PI * 1.45);
      c.stroke();
      c.restore();
    }
  }
}

/** Deux petites pattes : une jambe effilée et trois griffes recourbées. */
function drawClaws(c: CanvasRenderingContext2D, ink: InkTones, curve: Point[]) {
  const legs: [number, number, number][] = [
    [0.62, 3, 4],
    [0.86, 4.5, 2.5],
  ];
  for (const [along, dx, dy] of legs) {
    const [x, y] = curve[Math.floor(curve.length * along)],
      foot: Point = [x + dx, y + dy];
    taperedStroke(c, [[x, y], [x + dx * 0.5, y + dy * 0.8], foot], (t) => 1.6 * (1 - t * 0.5), ink.black, 6);
    for (let claw = 0; claw < 3; claw++)
      flickLine(
        c,
        [foot, [foot[0] + 1.2 + claw * 0.2, foot[1] - 0.6 + claw * 0.9], [foot[0] + 1.8, foot[1] + claw * 1.1]],
        0.4,
        ink.black,
      );
  }
}

/** La mer : quelques longs traits fins couchés sous la bête, de plus en plus courts. */
function drawSeaLines(c: CanvasRenderingContext2D, ink: InkTones) {
  const halfWidth = 42,
    lines = 4;
  for (let line = 0; line < lines; line++) {
    const reach = halfWidth * (0.9 - line * 0.15),
      y = WATERLINE + 1 + line * 1.3;
    flickLine(
      c,
      [
        [-reach, y],
        [0, y - 0.4],
        [reach, y + 0.2],
      ],
      0.4 - line * 0.06,
      ink.black,
    );
  }
}

/** Points et petits ronds qui flottent autour de la bête, hors de sa tête. */
function drawFloatingSpecks(c: CanvasRenderingContext2D, ink: InkTones) {
  const next = fixedSequence(5),
    specks = 14;
  for (let speck = 0; speck < specks; speck++) {
    const x = -40 + next() * 85,
      y = -34 + next() * 30;
    if (x > -12 && x < 34 && y > -30) continue;
    if (next() < 0.6) fillDisc(c, x, y, 0.25 + next() * 0.35, ink.black);
    else strokeCircle(c, x, y, 0.5 + next() * 0.3, 0.25, ink.black);
  }
}
