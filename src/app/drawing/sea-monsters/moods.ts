/**
 * moods
 * L'humeur d'un monstre marin, choisie quand on le sélectionne : féroce (le dessin d'origine), joyeux
 * ou triste. Elle change l'œil (sourcil, paupières, larme) et le coin de la bouche. Tous les dessins
 * sont vus de profil, museau vers la droite : « devant » veut dire vers le museau.
 */
import { TAU } from '../../core/constants.js';
import { Point, fillClosedCurve, thinLine } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { flickLine, penLine } from './engraving-brush.js';

/** Les humeurs ; « feroce » est celle des monstres posés avant ce réglage. */
export type Mood = 'feroce' | 'joyeux' | 'triste';

/** Choix du panneau : valeur enregistrée dans la carte (champ `mood`, vide pour féroce) et libellé. */
export const MOOD_CHOICES: [string, string][] = [
  ['', 'Féroce'],
  ['joyeux', 'Joyeux'],
  ['triste', 'Triste'],
];

/** L'humeur enregistrée sur un élément ; féroce quand il n'y en a pas. */
export function moodOf(savedMood: string | undefined): Mood {
  return savedMood === 'joyeux' || savedMood === 'triste' ? savedMood : 'feroce';
}

/** Bouche de face (la pieuvre) : sourire ou moue sous les yeux ; rien pour la bête féroce. */
export function drawFrontMouth(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  x: number,
  y: number,
  halfWidth: number,
  mood: Mood,
) {
  if (mood === 'feroce') return;
  const bend = mood === 'joyeux' ? halfWidth * 0.5 : -halfWidth * 0.4;
  penLine(
    c,
    [
      [x - halfWidth, y - bend * 0.3],
      [x, y + bend * 0.7],
      [x + halfWidth, y - bend * 0.3],
    ],
    CREASE_WIDTH,
    tones.ink,
  );
}

/** Œil rond : globe clair, pupille noire, sourcil en coup de plume et paupières selon l'humeur. `facing` -1 le retourne. */
export function drawEye(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  tones: WaveTones,
  mood: Mood,
  facing: 1 | -1 = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(facing * radius, radius);
  c.fillStyle = tones.engravedPaper;
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.3;
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = tones.ink;
  c.beginPath();
  // Féroce, l'œil fixe devant lui ; triste, il regarde vers le bas.
  c.arc(mood === 'feroce' ? 0.25 : 0.1, mood === 'triste' ? 0.3 : 0, 0.5, 0, TAU);
  c.fill();
  if (mood === 'joyeux') drawHappyEyelid(c, tones);
  if (mood === 'triste') drawSadEyelid(c, tones);
  flickLine(c, BROWS[mood], 0.7, tones.ink);
  c.restore();
}

/** Sourcil de chaque humeur, pour un œil de rayon 1 : arqué et dur, haut et rond, ou relevé devant. */
const BROWS: Record<Mood, Point[]> = {
  feroce: [
    [-1.6, -1.1],
    [0, -1.9],
    [1.8, -1.3],
  ],
  joyeux: [
    [-1.5, -1.6],
    [0, -2.4],
    [1.5, -1.7],
  ],
  triste: [
    [-1.7, -0.9],
    [0, -1.6],
    [1.4, -2.4],
  ],
};

/** Œil rieur : la joue remonte et cache le bas de l'œil. */
function drawHappyEyelid(c: CanvasRenderingContext2D, tones: WaveTones) {
  c.fillStyle = tones.engravedPaper;
  c.beginPath();
  c.arc(0, 1.25, 1.05, Math.PI * 1.1, Math.PI * 1.9);
  c.lineTo(1.2, 1.3);
  c.lineTo(-1.2, 1.3);
  c.fill();
  c.strokeStyle = tones.ink;
  c.lineWidth = 0.3;
  c.beginPath();
  c.arc(0, 1.25, 1.05, Math.PI * 1.1, Math.PI * 1.9);
  c.stroke();
}

/** Paupière tombante d'un œil triste (rayon 1), son trait, et la larme en goutte sous l'œil, côté arrière. */
const SAD_EYELID: Point[] = [
  [1.1, -0.5],
  [0, -1.15],
  [-1.1, -0.1],
  [-1.2, -1.3],
  [1.2, -1.3],
];
const SAD_EYELID_EDGE: Point[] = [
  [1.05, -0.55],
  [0, -0.45],
  [-1.05, -0.05],
];
const TEAR: Point[] = [
  [-0.5, 1.2],
  [-0.95, 2.4],
  [-0.5, 2.9],
  [-0.05, 2.4],
];

/** Œil triste : la paupière du haut tombe vers l'arrière, et une larme coule. */
function drawSadEyelid(c: CanvasRenderingContext2D, tones: WaveTones) {
  fillClosedCurve(c, SAD_EYELID, tones.engravedPaper);
  thinLine(c, SAD_EYELID_EDGE, 0.3, tones.ink);
  fillClosedCurve(c, TEAR, tones.engravedPaper);
  thinLine(c, [...TEAR, TEAR[0]], 0.22, tones.ink, 6);
}

/** Épaisseur du pli au coin de la bouche. */
const CREASE_WIDTH = 0.7;
/** Plis au coin de la bouche, pour une taille 1, museau vers la droite : sourire, moue, et une ride de babine retroussée. */
const SMILE_CREASE: Point[] = [
  [0.3, 0],
  [-0.5, -0.2],
  [-1, -0.9],
  [-0.9, -1.4],
];
const SAD_CREASE: Point[] = [
  [0.3, 0],
  [-0.5, 0.25],
  [-0.9, 1],
  [-0.8, 1.5],
];
const SNARL_WRINKLE: Point[] = [
  [0.8, -0.6],
  [1.1, -1.2],
  [1.6, -1.4],
];
const SNARL_WRINKLES = 2;

/**
 * Pli au coin de la bouche, selon l'humeur : sourire qui remonte, moue qui tombe, ou babines
 * retroussées pour la bête féroce. `angle` est la direction du museau ; `size` la taille du pli.
 */
export function drawMouthCorner(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  [x, y]: Point,
  angle: number,
  size: number,
  mood: Mood,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  // Les traits gardent la même épaisseur quelle que soit la taille du pli.
  const lineWidth = CREASE_WIDTH / size;
  if (mood === 'joyeux') penLine(c, SMILE_CREASE, lineWidth, tones.ink);
  else if (mood === 'triste') penLine(c, SAD_CREASE, lineWidth, tones.ink);
  else
    for (let wrinkle = 0; wrinkle < SNARL_WRINKLES; wrinkle++)
      penLine(
        c,
        SNARL_WRINKLE.map(([pointX, pointY]): Point => [pointX + wrinkle * 0.7, pointY]),
        lineWidth * 0.7,
        tones.ink,
      );
  c.restore();
}
