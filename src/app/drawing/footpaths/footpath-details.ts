/**
 * footpath-details
 * Les détails d'une sente : les cailloux dans la terre et les touffes d'herbe qui mordent sur ses bords.
 */
import { TAU } from '../../core/constants.js';
import { activeMapStyle, pathColor } from '../../core/render-style.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { type FootpathPen, pointBeside } from './footpath-line.js';

const PEBBLE_SHADE = '#8f7650';
const PEBBLE_LIGHT = '#e6d7b8';
/** Distance d'une touffe au milieu de la sente : juste sur le bord. */
const TUFT_DISTANCE = 2.6;
const BLADES_PER_TUFT = 6;
/** Couleurs des brins d'herbe (foncé, clair) : gris, à l'encre, peints, ou à l'aquarelle. */
const GREY_BLADES = ['#6f6f6c', '#94948f'];
const INK_BLADES = ['#5b4a33', '#8d7a55'];
const PAINTED_BLADES = ['#5c6f3a', '#8a9a55'];
const WATERCOLOR_BLADES = ['#6d8250', '#93a669'];

/** Quelques cailloux dans la terre, chacun avec son ombre. */
export function scatterPebbles({ c, random, samples, width }: FootpathPen) {
  const fillPebble = (x: number, y: number, radiusX: number, radiusY: number, color: string) => {
    c.fillStyle = pathColor(color);
    c.beginPath();
    c.ellipse(x, y, radiusX * width, radiusY * width, random() * 3, 0, TAU);
    c.fill();
  };
  for (let i = 3; i < samples.length - 2; i += 3 + Math.floor(random() * 6)) {
    const [x, y] = pointBeside(samples[i], (random() - 0.5) * 3 * width);
    fillPebble(x + 0.12 * width, y + 0.14 * width, 0.42, 0.3, PEBBLE_SHADE);
    fillPebble(x, y, 0.32, 0.22, PEBBLE_LIGHT);
  }
}

/** Des touffes d'herbe sur les bords, d'un côté ou de l'autre. */
export function drawEdgeTufts(pen: FootpathPen) {
  const { random, samples, width } = pen;
  for (let i = 4; i < samples.length - 3; i += 5 + Math.floor(random() * 9)) {
    const side = random() < 0.5 ? -1 : 1,
      [x, y] = pointBeside(samples[i], side * (TUFT_DISTANCE + random() * 0.7) * width);
    drawTuft(pen, x, y + 0.8 * width, (1.9 + random() * 0.7) * width);
  }
}

/** Une touffe d'herbe : des brins courbés en éventail, dont le pied est en (x, y). */
export function drawTuft({ c, random }: Pick<FootpathPen, 'c' | 'random'>, x: number, y: number, size: number) {
  const [dark, light] = bladeColors();
  for (let blade = 0; blade < BLADES_PER_TUFT; blade++) {
    const fromMiddle = blade - (BLADES_PER_TUFT - 1) / 2,
      lean = fromMiddle * 0.34 + (random() - 0.5) * 0.3,
      height = size * (0.65 + random() * 0.5),
      points: Point[] = [
        [x + fromMiddle * size * 0.1, y],
        [x + fromMiddle * size * 0.14 + lean * height * 0.3, y - height * 0.6],
        [x + lean * height, y - height],
      ];
    taperedStroke(c, points, (t) => size * 0.17 * (1 - t * 0.85), blade % 3 === 1 ? light : dark, 4);
  }
}

/** Les deux verts (ou gris, ou bruns) de l'herbe dans le style de la carte. */
function bladeColors(): string[] {
  const { icon, mono } = activeMapStyle.current;
  if (mono) return GREY_BLADES;
  if (icon === 'ink') return INK_BLADES;
  return icon === 'wash' ? WATERCOLOR_BLADES : PAINTED_BLADES;
}
