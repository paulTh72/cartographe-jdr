/**
 * seals
 * Les bêtes de la banquise : phoque couché, petit au pelage blanc, morse et tête qui sort de l'eau. Chacune regarde
 * vers la gauche, son ventre posé en (x, y) ; `isMirrored` la retourne sans changer le côté de la lumière.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, readPoints } from '../ships/ship-surfaces.js';

export const SEAL_GREY = '#8b8a88';
export const SEAL_BROWN = '#8f7a66';
export const PUP_WHITE = '#f3efe4';
const WALRUS_BROWN = '#a07458';
const IVORY = '#f5eeda';
/** Points ajoutés entre deux points d'un contour de bête. */
const FUR_STEPS = 6;

/** La place, la taille et le sens d'une bête. */
export interface AnimalPlace {
  x: number;
  y: number;
  size: number;
  isMirrored?: boolean;
}

/** Donne la fonction qui place dans le dessin des points écrits autour de la bête. */
function placerFor({ x, y, size, isMirrored }: AnimalPlace) {
  const side = isMirrored ? -size : size;
  return (list: string): Point[] => readPoints(list).map(([dx, dy]): Point => [x + dx * side, y + dy * size]);
}

/** Ombre bleutée d'une bête sur la neige. */
function drawGroundShadow(pen: SettlementPen, { x, y, size }: AnimalPlace) {
  const { context } = pen;
  context.fillStyle = pen.shadeColor(0.9);
  context.beginPath();
  context.ellipse(x + size * 0.25, y + size * 0.12, size * 1.6, size * 0.24, 0, 0, Math.PI * 2);
  context.fill();
}

/** Phoque couché, tête relevée. */
export function drawSeal(pen: SettlementPen, place: AnimalPlace, fur = SEAL_GREY) {
  const at = placerFor(place),
    closed = (list: string) => smoothCurve(at(list), FUR_STEPS),
    body = closed(
      '-1.42,-0.78 -1.3,-1 -1.04,-1.1 -0.8,-0.98 -0.64,-0.74 -0.2,-0.68 0.35,-0.6 0.85,-0.36 1.2,-0.2 1.45,-0.36 1.62,-0.44 1.6,-0.24 1.44,-0.08 1.66,0 1.6,0.12 1.2,0.08 0.7,0.14 0,0.16 -0.55,0.12 -0.86,-0.04 -1,-0.4 -1.12,-0.56 -1.34,-0.62 -1.42,-0.78',
    ),
    flipper = closed('-0.46,-0.22 -0.66,-0.02 -0.92,0.16 -0.66,0.24 -0.34,0.16 -0.2,-0.08 -0.46,-0.22');
  drawGroundShadow(pen, place);
  pen.face(body, fur, {
    shadeStart: 0.4,
    shade: 0.8,
    drawTexture: () => {
      pen.fill(closed('-0.95,-0.4 -0.7,-0.2 0,-0.02 0.7,-0.02 0.4,0.2 -0.6,0.2 -0.95,-0.4'), pen.light(0.34));
      drawCoat(pen, at, fur);
    },
  });
  pen.line(body, 1.05, 1, 1);
  pen.face(flipper, fur, { dark: 0.45, shade: 0.5 });
  pen.line(flipper, 0.8, 1, 1);
  for (const toe of ['-0.62,0.04 -0.72,0.16', '-0.48,0.06 -0.54,0.18']) pen.line(at(toe), 0.45, 0.8, 1);
  for (const fold of ['1.18,-0.16 1.36,-0.2 1.5,-0.3', '1.2,0 1.38,-0.02 1.54,0.04']) pen.line(at(fold), 0.5, 0.8, 3);
  drawSealFace(pen, at, place.size);
}

/** Taches du pelage, plis du cou et poils du dos. */
function drawCoat(pen: SettlementPen, at: (list: string) => Point[], fur: string) {
  if (fur !== PUP_WHITE)
    for (const [i, spot] of at(
      '-0.5,-0.5 -0.2,-0.42 0.1,-0.5 0.36,-0.32 0.62,-0.36 -0.05,-0.24 0.86,-0.18 -0.74,-0.7',
    ).entries()) {
      const width = i % 3 ? 0.9 : 1.3;
      pen.taperedLine([spot, [spot[0] + width, spot[1] + 0.2]], 0.95, pen.shadeColor(1.3), 0.6, 1);
    }
  for (const fold of ['-0.72,-0.84 -0.76,-0.6 -0.9,-0.44', '-0.6,-0.7 -0.6,-0.48 -0.72,-0.3'])
    pen.line(at(fold), 0.5, 0.6, 3);
  for (const hair of [
    '-0.3,-0.6 -0.12,-0.58',
    '0.16,-0.56 0.34,-0.52',
    '0.6,-0.4 0.76,-0.32',
    '0,0.04 0.18,0.06',
    '0.4,0.02 0.6,0.03',
  ])
    pen.line(at(hair), 0.4, 0.55, 1);
}

/** Œil, museau et moustaches. */
function drawSealFace(pen: SettlementPen, at: (list: string) => Point[], size: number) {
  const [eye, nose] = at('-1.14,-0.88 -1.39,-0.82');
  pen.dot(eye, size * 0.075);
  pen.dot([eye[0] - size * 0.02, eye[1] - size * 0.025], size * 0.024, pen.light(1));
  pen.dot(nose, size * 0.055);
  pen.line(at('-1.38,-0.76 -1.28,-0.7 -1.16,-0.72'), 0.5, 0.9, 3);
  for (const whisker of ['-1.3,-0.74 -1.42,-0.62 -1.5,-0.56', '-1.26,-0.72 -1.34,-0.58 -1.4,-0.48'])
    pen.line(at(whisker), 0.35, 0.85, 3);
}

/** Morse massif, plis du cou et longues défenses. */
export function drawWalrus(pen: SettlementPen, place: AnimalPlace) {
  const at = placerFor(place),
    closed = (list: string) => smoothCurve(at(list), FUR_STEPS),
    body = closed(
      '-1.3,-0.98 -1.24,-1.24 -1.02,-1.42 -0.74,-1.38 -0.5,-1.16 -0.1,-1.12 0.4,-0.96 0.9,-0.6 1.25,-0.28 1.5,-0.4 1.72,-0.42 1.66,-0.2 1.5,-0.04 1.74,0.08 1.6,0.18 1.1,0.14 0.4,0.2 -0.4,0.2 -0.84,0.08 -0.94,-0.4 -1.06,-0.72 -1.26,-0.8 -1.3,-0.98',
    ),
    flipper = closed('-0.5,-0.34 -0.76,-0.02 -1.06,0.18 -0.74,0.28 -0.34,0.2 -0.16,-0.12 -0.5,-0.34');
  drawGroundShadow(pen, place);
  pen.face(body, WALRUS_BROWN, {
    shadeStart: 0.4,
    shade: 0.85,
    drawTexture: () => {
      pen.fill(closed('-0.9,-0.5 -0.6,-0.2 0.2,-0.02 0.9,0 0.4,0.24 -0.7,0.24 -0.9,-0.5'), pen.light(0.24));
      for (const fold of [
        '-0.56,-1.2 -0.6,-0.86 -0.84,-0.6',
        '-0.36,-1.12 -0.4,-0.74 -0.66,-0.42',
        '-0.1,-1.1 -0.1,-0.8 -0.24,-0.58',
        '0.3,-0.98 0.36,-0.74 0.26,-0.56',
        '0.66,-0.76 0.72,-0.54 0.62,-0.36',
        '-0.2,-0.06 0.1,0 0.4,-0.04',
        '0.5,0.02 0.8,0 1,-0.08',
      ])
        pen.line(at(fold), 0.65, 0.75, 4);
    },
  });
  pen.line(body, 1.15, 1, 1);
  pen.face(flipper, WALRUS_BROWN, { dark: 0.5, shade: 0.5 });
  pen.line(flipper, 0.85, 1, 1);
  drawWalrusFace(pen, at, place.size);
}

/** Moustache en coussinets, défenses d'ivoire et petit œil. */
function drawWalrusFace(pen: SettlementPen, at: (list: string) => Point[], size: number) {
  for (const points of [
    '-1.12,-0.86 -1.06,-0.5 -1.14,-0.16 -1.22,-0.5 -1.24,-0.86',
    '-1.3,-0.86 -1.34,-0.5 -1.44,-0.2 -1.46,-0.52 -1.42,-0.86',
  ]) {
    const tusk = smoothCurve(at(points), 4);
    pen.fill(tusk, pen.color(IVORY));
    pen.line([...tusk, tusk[0]], 0.75, 1, 1);
  }
  const pad = smoothCurve(
    at('-1.52,-0.92 -1.46,-1.08 -1.28,-1.12 -1.1,-1.04 -1.04,-0.86 -1.14,-0.76 -1.3,-0.8 -1.46,-0.76 -1.52,-0.92'),
    4,
  );
  pen.face(pad, '#c9a283', { shade: 0.5 });
  pen.line(pad, 0.75, 1, 1);
  for (const bristle of at('-1.42,-0.92 -1.34,-0.88 -1.22,-0.9 -1.14,-0.88 -1.28,-0.98'))
    pen.dot(bristle, size * 0.022);
  pen.dot(at('-1.38,-1.08')[0], size * 0.045);
  pen.dot(at('-1.08,-1.18')[0], size * 0.055);
}

/** Tête de phoque qui sort de l'eau, de face, en (x, y). */
export function drawSealHead(pen: SettlementPen, place: AnimalPlace, fur = SEAL_GREY) {
  const at = placerFor(place),
    head = smoothCurve(
      at('-0.62,0 -0.66,-0.5 -0.5,-0.98 -0.2,-1.2 0.2,-1.2 0.5,-0.98 0.66,-0.5 0.64,0 0,0.16 -0.62,0'),
      FUR_STEPS,
    ),
    { size } = place;
  pen.face(head, fur, {
    shade: 0.85,
    drawTexture: () => {
      for (const spot of at('-0.3,-1.02 0.12,-1.06 0.34,-0.88 -0.48,-0.4 0.48,-0.34'))
        pen.dot(spot, size * 0.06, pen.shadeColor(1.3));
    },
  });
  pen.line(head, 1, 1, 1);
  for (const side of [-1, 1]) {
    const cheek = smoothCurve(
      at('0,-0.52 0.2,-0.58 0.36,-0.44 0.3,-0.26 0.08,-0.24 0,-0.34').map(
        ([x, y]): Point => [place.x + (x - place.x) * side, y],
      ),
      4,
    );
    pen.fill(cheek, pen.light(0.5));
    pen.line(cheek, 0.45, 0.8, 1);
    const eye: Point = [place.x + side * size * 0.3, place.y - size * 0.76];
    pen.dot(eye, size * 0.115);
    pen.dot([eye[0] - size * 0.035, eye[1] - size * 0.04], size * 0.035, pen.light(1));
    for (const drop of [0.02, 0.16])
      pen.segment(
        [place.x + side * size * 0.24, place.y - size * (0.4 - drop)],
        [place.x + side * size * 0.86, place.y - size * (0.42 - drop * 2)],
        0.35,
        0.8,
      );
  }
  pen.fill(at('-0.11,-0.6 0.11,-0.6 0,-0.48'), pen.ink(1));
}
