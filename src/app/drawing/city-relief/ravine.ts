/**
 * ravine
 * Ravin au bord d'un plan de ville (planche validée par Paul pour #125) : largeur qui varie, rebords irréguliers,
 * deux parois en pans de roche face à face, fond sombre, filet d'eau et blocs tombés.
 * Le ravin part du bord de la carte et se referme en pointe à son autre bout.
 * Étapes : fond sombre, puis dans le ravin la bande du milieu, les deux parois, le ruisseau et les blocs ;
 * enfin les rebords et leurs rehauts.
 */
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { drawCliffFace, sampleAlongLine, type LineSample } from './cliff-face.js';
import { fixedSequence, type ReliefPalette } from './relief-palette.js';
import { drawRock, fillPolygon } from './relief-rocks.js';

/** Écart entre deux points le long du ravin. */
const SAMPLE_SPACING = 2;
/** Le ravin se referme sur cette dernière part de sa longueur. */
const CLOSING_SHARE = 0.22;
/** Les parois descendent sur cette part de la demi-largeur. */
const WALL_DEPTH_SHARE = 0.62;
/** Bande plus sombre au milieu du fond : part de la demi-largeur, et sa couleur. */
const FLOOR_BAND_SHARE = 0.9;
const FLOOR_BAND_COLOR = 'rgba(20,20,15,.25)';
/** Un bloc au fond du ravin tous les ce nombre de points. */
const FLOOR_ROCK_SPACING = 9;
/** Les rebords et les parois ne gardent qu'un point sur ce nombre, pour un trait souple. */
const EDGE_THINNING = 5;

/** Demi-largeur du ravin à la part `t` de sa longueur : elle varie un peu, puis se referme au bout. */
const halfWidthAt = (half: number, t: number) =>
  half *
  (0.85 + 0.2 * Math.sin(t * 17) + 0.1 * Math.sin(t * 41)) *
  Math.min(1, Math.pow(Math.max(0, (1 - t) / CLOSING_SHARE), 0.7));

/** Rebord irrégulier : petit écart qui ondule le long du ravin (`phase` diffère d'un rebord à l'autre). */
const edgeWobble = (index: number, phase: number) =>
  2.2 * Math.sin(index * 0.31 + phase) + 1.2 * Math.sin(index * 0.83 + 2 * phase);

/** Garde un point sur `EDGE_THINNING`, et le dernier. */
const thinOut = (points: Point[]) => points.filter((_, i) => i % EDGE_THINNING === 0 || i === points.length - 1);

/** Dessine le ravin de ligne du milieu `middle` et de largeur `width`. */
export function drawRavine(
  c: CanvasRenderingContext2D,
  middle: Point[],
  width: number,
  seed: number,
  palette: ReliefPalette,
) {
  const samples = sampleAlongLine(middle, SAMPLE_SPACING),
    half = width / 2;
  if (samples.length < 2) return;
  const edgeAt = (sample: LineSample, index: number, side: number, phase: number): Point => {
    const distance = halfWidthAt(half, index / (samples.length - 1)) + edgeWobble(index, phase);
    return [sample.x + sample.normalX * side * distance, sample.y + sample.normalY * side * distance];
  };
  const left = samples.map((sample, i) => edgeAt(sample, i, -1, 1)),
    right = samples.map((sample, i) => edgeAt(sample, i, 1, 4)),
    outline = [...left, ...[...right].reverse()];
  fillPolygon(c, outline, palette.deepShadow);
  c.save();
  c.beginPath();
  outline.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  drawRavineFloor(c, samples, half, seed, palette, [left, right]);
  c.restore();
  for (const edge of [left, right]) {
    taperedStroke(c, thinOut(edge), (t) => 0.9 + 0.7 * Math.sin(t * 31), palette.line, 6);
    taperedStroke(
      c,
      thinOut(edge).map(([x, y]): Point => [x - 1, y - 1]),
      () => 0.8,
      palette.light,
      4,
    );
  }
}

/** Le dedans du ravin : bande sombre du milieu, les deux parois, le ruisseau et les blocs tombés. */
function drawRavineFloor(
  c: CanvasRenderingContext2D,
  samples: LineSample[],
  half: number,
  seed: number,
  palette: ReliefPalette,
  [left, right]: Point[][],
) {
  const random = fixedSequence(seed),
    wallDepth = halfWidthAt(half, 0.5) * WALL_DEPTH_SHARE;
  taperedStroke(
    c,
    samples.filter((_, i) => i % 3 === 0).map((sample): Point => [sample.x, sample.y]),
    () => halfWidthAt(half, 0.5) * FLOOR_BAND_SHARE,
    FLOOR_BAND_COLOR,
    3,
  );
  // La paroi descend du côté de sa normale : le rebord gauche se lit dans le sens du ravin, le droit à l'envers.
  drawCliffFace(c, thinOut(left), wallDepth, seed, palette, 1);
  drawCliffFace(c, thinOut(right).reverse(), wallDepth, seed + 9, palette, 1);
  const stream = samples
    .filter((_, i) => i % 4 === 0)
    .map((sample, i): Point => {
      const offset = Math.sin(i * 0.7) * 3;
      return [sample.x + sample.normalX * offset, sample.y + sample.normalY * offset];
    });
  taperedStroke(c, stream, (t) => 1.3 + 0.5 * Math.sin(t * 23), palette.water, 3);
  for (let i = 0; i < samples.length; i += FLOOR_ROCK_SPACING) {
    const sample = samples[i],
      offset = (random() - 0.5) * 7;
    drawRock(
      c,
      sample.x + sample.normalX * offset,
      sample.y + sample.normalY * offset,
      1.4 + random() * 1.3,
      i % 3,
      palette,
    );
  }
}
