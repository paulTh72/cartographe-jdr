/**
 * engraved-waves
 * Grandes vagues gravées, à la manière des cartes anciennes sur cuivre : un rouleau hachuré dont la
 * lèvre passe par-dessus et finit en boucle fine. Trois variantes : la vague seule, la vague à volutes
 * (la crête se casse en petits enroulements) et deux vagues l'une derrière l'autre.
 * Le dessin fait environ 60 unités de large, la vague tournée vers la droite.
 */
import {
  Point,
  fillClosedCurve,
  smoothCurve,
  spiralPoints,
  taperedStroke,
  thinLine,
  traceClosedCurve,
} from './wave-brush.js';
import type { WaveTones } from './wave-tones.js';

/** Dos de la vague, du pied (à gauche) jusqu'au sommet. */
const BACK: Point[] = [
  [-34, 10],
  [-24, 7],
  [-13, 2],
  [-3, -5],
  [6, -11.5],
  [13, -14.5],
  [18.5, -14],
];
/** Lèvre : elle passe par-dessus, retombe vers l'avant et finit par une petite boucle. */
const LIP: Point[] = [
  [18.5, -14],
  [22.5, -12],
  [24.2, -8.5],
  [23.2, -5.2],
  [20.6, -4.4],
  [19.2, -6.2],
  [20.4, -7.8],
  [21.8, -7],
];
/** Face creuse, sous la lèvre, jusqu'au pied avant. */
const FACE: Point[] = [
  [19.5, -9.8],
  [15.2, -5.5],
  [13, 0],
  [14.2, 6],
  [21, 10.5],
];
/** Tout le corps de la vague, qui reçoit le fond clair et limite les hachures. */
const BODY: Point[] = [...BACK, LIP[1], LIP[2], [21.5, -10], ...FACE, [21, 11], [-34, 11]];
/** Creux sous la lèvre, hachuré plus serré. */
const UNDER_LIP: Point[] = [...LIP.slice(1, 5), [21.5, -7], FACE[0], FACE[1], [18, -11]];

/** Nombre et écart des hachures parallèles au dos : plus il y en a, plus la vague est sombre. */
const HATCH_COUNT = 24;
const HATCH_SPACING = 1.2;
/** Hachures du creux sous la lèvre. */
const UNDER_LIP_HATCH_COUNT = 9;
/** Largeur du contour à la plume du dos et de la lèvre, puis de la face. */
const OUTLINE_WIDTH = 1.7;
const FACE_OUTLINE_WIDTH = 1;
/** Le trait garde au moins cette part de sa largeur à ses bouts. */
const STROKE_MINIMUM = 0.25;

/** Petits enroulements de la vague à volutes : position le long du dos (0 pied, 1 sommet) et rayon. */
const SCROLLS: [number, number][] = [
  [0.5, 2.1],
  [0.64, 2.7],
  [0.78, 3.2],
];

/** Trait à la plume : fin aux bouts, plein au milieu selon `shape`. */
function penStroke(
  c: CanvasRenderingContext2D,
  points: Point[],
  width: number,
  color: string,
  shape: (t: number) => number,
) {
  taperedStroke(c, points, (t) => width * (STROKE_MINIMUM + (1 - STROKE_MINIMUM) * shape(t)), color);
}

/** Une vague gravée seule. */
export function drawEngravedWave(c: CanvasRenderingContext2D, tones: WaveTones) {
  fillClosedCurve(c, BODY, tones.engravedPaper);
  drawHatching(c, tones);
  // Le contour s'amincit dans la boucle finale de la lèvre.
  penStroke(
    c,
    [...BACK, ...LIP],
    OUTLINE_WIDTH,
    tones.ink,
    (t) => Math.min(1, t * 4) * (t < 0.78 ? 1 : 1 - (t - 0.78) * 3.6),
  );
  penStroke(c, FACE, FACE_OUTLINE_WIDTH, tones.ink, (t) => Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.5);
}

/** Hachures parallèles au dos, puis hachures serrées du creux sous la lèvre. */
function drawHatching(c: CanvasRenderingContext2D, tones: WaveTones) {
  c.save();
  traceClosedCurve(c, BODY);
  c.clip();
  // La ligne part de plus loin que le pied pour que les hachures du bas remplissent tout le corps.
  const hatchGuide: Point[] = [[-44, 14], ...BACK, LIP[1]];
  for (let line = 1; line < HATCH_COUNT; line++) {
    const offset = line * HATCH_SPACING;
    const hatch = hatchGuide.map(([x, y], i): Point => [x + offset * 0.4, y + offset * (1 - i * 0.03)]);
    thinLine(c, hatch, 0.3 + line * 0.014, tones.hatch);
  }
  c.restore();
  c.save();
  traceClosedCurve(c, UNDER_LIP);
  c.clip();
  for (let line = 0; line < UNDER_LIP_HATCH_COUNT; line++)
    thinLine(
      c,
      [
        [15 + line * 1.1, -12],
        [17 + line * 0.9, -4],
      ],
      0.35,
      tones.hatch,
      2,
    );
  c.restore();
}

/** Une vague gravée dont la crête se casse en petits enroulements. */
export function drawScrollWave(c: CanvasRenderingContext2D, tones: WaveTones) {
  drawEngravedWave(c, tones);
  const back = smoothCurve(BACK, 8);
  for (const [alongBack, radius] of SCROLLS) {
    const [x, y] = back[Math.floor(alongBack * (back.length - 1))],
      centerX = x - radius * 0.6,
      centerY = y - radius * 0.55,
      scroll = spiralPoints(centerX, centerY, radius, 0.5, 1.1, -1, 0.85, 24);
    fillClosedCurve(c, scroll.slice(0, 14), tones.engravedPaper);
    for (let ring = 1; ring <= 2; ring++)
      thinLine(
        c,
        spiralPoints(centerX, centerY, radius * (1 - ring * 0.28), 0.9, 0.5, -1, 0.85, 10),
        0.3,
        tones.hatch,
        4,
      );
    taperedStroke(
      c,
      scroll,
      (t) => radius * 0.42 * (STROKE_MINIMUM + (1 - STROKE_MINIMUM) * Math.min(1, t * 5 + 0.35) * (1 - t * 0.7)),
      tones.ink,
    );
  }
}

/** Taille et décalage de la petite vague, derrière la grande. */
const BACK_WAVE_SCALE = 0.7;
const BACK_WAVE_OFFSET: Point = [-18, -4];
const FRONT_WAVE_OFFSET: Point = [8, 4];

/** Deux vagues gravées : une petite au loin, une grande devant. */
export function drawTwinWaves(c: CanvasRenderingContext2D, tones: WaveTones) {
  c.save();
  c.translate(...BACK_WAVE_OFFSET);
  c.scale(BACK_WAVE_SCALE, BACK_WAVE_SCALE);
  drawEngravedWave(c, tones);
  c.restore();
  c.save();
  c.translate(...FRONT_WAVE_OFFSET);
  drawEngravedWave(c, tones);
  c.restore();
}
