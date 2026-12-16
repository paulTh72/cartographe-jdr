/**
 * cliff-face
 * Paroi d'une falaise vue d'en haut (planche validée par Paul pour #125) : pans de roche de largeurs variées,
 * clairs du côté de la lumière, assombris vers le pied, quelques fissures, crête à la plume avec son rehaut,
 * et éboulis au pied. Sert aussi aux deux parois d'un ravin.
 * Étapes : ombre au pied, pans de roche un à un, ligne du pied, crête et rehaut, éboulis.
 */
import { smoothCurve, taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { fixedSequence, type ReliefPalette } from './relief-palette.js';
import { drawPebble, drawRock, fillPolygon } from './relief-rocks.js';

/** Un point le long d'une ligne, avec la normale (unité) du segment. */
export interface LineSample {
  x: number;
  y: number;
  normalX: number;
  normalY: number;
}

/** Largeur d'un pan de roche : au moins, et en plus au hasard. */
const BLOCK_LENGTH = [5, 9];
/** Le pied de la paroi s'avance plus ou moins : part de la largeur de la paroi, au moins et en plus. */
const FOOT_REACH = [0.75, 0.45];
/** Part des pans éclairés (les autres restent dans le ton moyen). */
const LIT_BLOCK_SHARE = 0.75;
/** L'ombre portée au pied dépasse la paroi de cette part. */
const FOOT_SHADOW_REACH = 1.25;
/** Un éboulis tous les ce nombre de points, et part des éboulis qui sont un rocher (les autres, un caillou). */
const SCREE_SPACING = 7;
const SCREE_ROCK_SHARE = 0.25;
/** Assombrissement de la paroi vers son pied. */
const FOOT_DARKENING = 'rgba(40,35,25,.15)';

/** Points espacés de `spacing` le long de la ligne lissée, avec leur normale. */
export function sampleAlongLine(points: Point[], spacing: number): LineSample[] {
  const curve = smoothCurve(points, 10),
    samples: LineSample[] = [];
  let carry = 0;
  for (let i = 0; i < curve.length - 1; i++) {
    const [startX, startY] = curve[i],
      length = Math.hypot(curve[i + 1][0] - startX, curve[i + 1][1] - startY) || 1,
      tangentX = (curve[i + 1][0] - startX) / length,
      tangentY = (curve[i + 1][1] - startY) / length;
    for (let distance = carry; distance < length; distance += spacing)
      samples.push({
        x: startX + tangentX * distance,
        y: startY + tangentY * distance,
        normalX: -tangentY,
        normalY: tangentX,
      });
    carry = (((carry - length) % spacing) + spacing) % spacing;
  }
  return samples;
}

/** Ce que partagent les étapes du dessin d'une paroi. */
interface Face {
  samples: LineSample[];
  width: number;
  side: number;
  random: () => number;
  palette: ReliefPalette;
}

/** Point de la paroi : à `share` de sa largeur vers le bas, depuis l'échantillon `sample`. */
const footPoint = (face: Face, sample: LineSample, share: number): Point => [
  sample.x + sample.normalX * face.side * face.width * share,
  sample.y + sample.normalY * face.side * face.width * share,
];

/**
 * Dessine la paroi qui descend depuis la crête `crest`, sur une largeur `width`, du côté `side`
 * (+1 : du côté de la normale de la ligne, -1 : de l'autre).
 */
export function drawCliffFace(
  c: CanvasRenderingContext2D,
  crest: Point[],
  width: number,
  seed: number,
  palette: ReliefPalette,
  side: number,
) {
  const face: Face = { samples: sampleAlongLine(crest, 1), width, side, random: fixedSequence(seed), palette };
  if (face.samples.length < 2) return;
  fillPolygon(
    c,
    [
      ...face.samples.map((sample) => footPoint(face, sample, FOOT_SHADOW_REACH)),
      ...[...face.samples].reverse().map((sample): Point => [sample.x, sample.y]),
    ],
    palette.shadow,
  );
  drawRockBlocks(c, face);
  const everyThird = face.samples.filter((_, i) => i % 3 === 0);
  taperedStroke(
    c,
    everyThird.map((sample) => footPoint(face, sample, 1.02 + 0.08 * Math.sin(sample.x * 0.21))),
    () => 0.5,
    palette.hatch,
    2,
  );
  taperedStroke(c, crest, (t) => 1.1 + 0.6 * Math.sin(t * 29), palette.line, 10);
  taperedStroke(
    c,
    everyThird.map((sample) => footPoint(face, sample, -1.3 / width)),
    () => 0.9,
    palette.light,
    2,
  );
  drawScree(c, face);
}

/** Pans de roche, de la première à la dernière extrémité de la crête. */
function drawRockBlocks(c: CanvasRenderingContext2D, face: Face) {
  const { samples, random } = face,
    at = (index: number) => samples[Math.min(samples.length - 1, Math.max(0, Math.round(index)))];
  let index = 0,
    previousReach = FOOT_REACH[0] + FOOT_REACH[1] / 3;
  while (index < samples.length - 1) {
    const length = BLOCK_LENGTH[0] + random() * BLOCK_LENGTH[1],
      split = 0.3 + random() * 0.4,
      nextReach = FOOT_REACH[0] + random() * FOOT_REACH[1];
    drawRockBlock(
      c,
      face,
      [at(index), at(index + length * split), at(index + length)],
      [previousReach, nextReach],
      length,
    );
    index += length;
    previousReach = nextReach;
  }
}

/** Un pan de roche entre trois points de la crête (début, arête, fin) : face éclairée, face moyenne, fissures. */
function drawRockBlock(
  c: CanvasRenderingContext2D,
  face: Face,
  [start, ridge, end]: LineSample[],
  [startReach, endReach]: number[],
  length: number,
) {
  const { palette, random } = face,
    ridgeReach = (startReach + endReach) / 2 + (random() - 0.5) * 0.15,
    ridgeTop = footPoint(face, ridge, 0.8 / face.width),
    ridgeFoot = footPoint(face, ridge, ridgeReach),
    startFoot = footPoint(face, start, startReach),
    endFoot = footPoint(face, end, endReach);
  fillPolygon(
    c,
    [[start.x, start.y], ridgeTop, ridgeFoot, startFoot],
    random() < LIT_BLOCK_SHARE ? palette.rockLight : palette.rockMid,
  );
  fillPolygon(c, [ridgeTop, [end.x, end.y], endFoot, ridgeFoot], palette.rockMid);
  fillPolygon(
    c,
    [
      footPoint(face, start, startReach * 0.55),
      footPoint(face, ridge, ridgeReach * 0.55),
      footPoint(face, end, endReach * 0.55),
      endFoot,
      ridgeFoot,
      startFoot,
    ],
    FOOT_DARKENING,
  );
  fillPolygon(
    c,
    [footPoint(face, start, startReach * 0.8), footPoint(face, end, endReach * 0.8), endFoot, startFoot],
    FOOT_DARKENING,
  );
  const middle: Point = [(ridgeTop[0] + ridgeFoot[0]) / 2 + (random() - 0.5), (ridgeTop[1] + ridgeFoot[1]) / 2];
  taperedStroke(c, [ridgeTop, middle, ridgeFoot], (t) => 0.75 * (1 - t) + 0.12, palette.line, 3);
  drawBlockCracks(c, face, [start, ridge, end], length);
}

/** Fissures d'un pan de roche : quelques-unes entre l'arête et la fin du pan, parfois une près de son début. */
function drawBlockCracks(c: CanvasRenderingContext2D, face: Face, [start, ridge, end]: LineSample[], length: number) {
  const { palette, random } = face,
    cracks = 1 + Math.floor(random() * 3);
  for (let k = 1; k <= cracks; k++) {
    const share = k / (cracks + 1),
      crackStart = {
        x: ridge.x + (end.x - ridge.x) * share,
        y: ridge.y + (end.y - ridge.y) * share,
        normalX: ridge.normalX,
        normalY: ridge.normalY,
      };
    taperedStroke(
      c,
      [[crackStart.x, crackStart.y], footPoint(face, crackStart, 0.35 + random() * 0.5)],
      (t) => 0.45 * (1 - t) + 0.05,
      palette.hatch,
      2,
    );
  }
  if (length > 0 && random() < 0.35)
    taperedStroke(
      c,
      [[start.x, start.y], footPoint(face, start, 0.25 + random() * 0.3)],
      (t) => 0.35 * (1 - t),
      palette.hatch,
      2,
    );
}

/** Rochers et cailloux tombés au pied de la paroi. */
function drawScree(c: CanvasRenderingContext2D, face: Face) {
  const { random, palette } = face;
  for (let i = 0; i < face.samples.length; i += SCREE_SPACING) {
    if (random() < 0.5) continue;
    const [x, y] = footPoint(face, face.samples[i], 1.15 + random() * 0.5);
    if (random() < SCREE_ROCK_SHARE) drawRock(c, x, y, 1.6 + random() * 1.4, i % 3, palette);
    else drawPebble(c, x, y, 0.6 + random() * 0.8, random, palette);
  }
}
