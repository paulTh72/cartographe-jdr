/**
 * plank-quays
 * Les quais de planches : chêne, bois grisé par la mer, pin goudronné ferré.
 */
import type { QuayDesign } from './quay-design.js';
import { drawIronBollard, drawLadder, drawMooringPost, mooringSpots } from './quay-fittings.js';
import type { QuayStrip, StripArea } from './quay-strip.js';
import { drawMooringPosts, drawPlank, layBeam, layEndBeam, nailPlank } from './wood-pieces.js';

const OAK_BEAM = '#93663e';
const TARRED_BEAM = '#4b3a2e';
const WEATHERED_COLORS = ['#aaa598', '#98948a', '#b4aea0', '#8f8c86'];
/** Bois grisé : une planche sur onze est neuve (réparée), une sur treize est cassée. */
const REPAIRED_PLANK = { every: 11, first: 6 };
const BROKEN_PLANK = { every: 13, first: 9 };
/** Ce qu'il reste d'une planche cassée, en part de la largeur du quai. */
const BROKEN_PLANK_SHARE = 0.36;
/** Pin goudronné : largeur d'une planche, écart et largeur des cerclages de fer, écart entre leurs rivets. */
const TARRED_PLANK_WIDTH = 2.05;
const IRON_BAND_SPACING = 13;
const IRON_BAND_WIDTH = 1.3;
const RIVET_SPACING = 2.4;

/** Appelle `lay` pour chaque planche posée en travers, large de `narrowest` au moins et de `extra` en plus au hasard. */
function forEachCrossPlank(
  strip: QuayStrip,
  narrowest: number,
  extra: number,
  lay: (start: number, end: number, index: number) => void,
) {
  let along = 0;
  for (let index = 0; along < strip.length; index++) {
    const end = along + narrowest + strip.pen.random() * extra;
    lay(along, Math.min(strip.length, end), index);
    along = end;
  }
}

/** Planches de chêne en travers, clouées sur des poutres de rive. */
export const OAK_QUAY: QuayDesign = {
  color: '#b98a58',
  isStone: false,
  drawSurface(strip) {
    strip.fillGround('#4b3420');
    forEachCrossPlank(strip, 1.9, 0.5, (start, end) => {
      const plank: StripArea = [start + 0.08, 0.2, end - 0.08, strip.width - 0.2];
      drawPlank(strip, plank, strip.pickTone(['#bd8f5d', '#b08150', '#c79b69', '#a97a4c']));
      nailPlank(strip, plank);
    });
    if (strip.isPier) layBeam(strip, 0, 1.3, OAK_BEAM);
    layBeam(strip, strip.width - 1.5, strip.width, OAK_BEAM);
    layEndBeam(strip, OAK_BEAM);
  },
  drawFittings(strip) {
    drawLadder(strip, OAK_BEAM);
    if (!strip.isPier) return drawMooringPosts(strip, '#80573a', 1.2);
    for (const along of mooringSpots(strip))
      for (const across of [1.4, strip.width - 1.4])
        drawMooringPost(strip, strip.pointAt(along, across), '#80573a', false);
  },
};

/** Une planche cassée : son moignon, et les traverses qu'on voit au-dessus de l'eau. */
function drawBrokenPlank(strip: QuayStrip, start: number, end: number) {
  drawPlank(strip, [start + 0.16, -0.1, end - 0.16, strip.width * BROKEN_PLANK_SHARE], strip.tone('#98948a'));
  for (const share of [0.62, 0.82]) strip.longLine(strip.width * share, 0.7, strip.tone('#6d665b'), start, end);
}

/** Vieilles planches grises, inégales, certaines cassées ou remplacées. */
export const WEATHERED_QUAY: QuayDesign = {
  color: '#a39d92',
  isStone: false,
  hasLooseEdges: true,
  drawSurface(strip) {
    const { pen, width } = strip;
    strip.fillGround('#3f4a4c');
    forEachCrossPlank(strip, 1.7, 0.8, (start, end, index) => {
      if (index % BROKEN_PLANK.every === BROKEN_PLANK.first) return drawBrokenPlank(strip, start, end);
      const isRepaired = index % REPAIRED_PLANK.every === REPAIRED_PLANK.first,
        overhang = strip.isPier ? pen.random() * 0.7 : 0,
        plank: StripArea = [start + 0.16, -overhang, end - 0.16, width + pen.jitter(1.5)];
      drawPlank(strip, plank, isRepaired ? strip.tone('#b98a58') : strip.pickTone(WEATHERED_COLORS));
      nailPlank(strip, plank);
    });
  },
  drawFittings: (strip) => drawMooringPosts(strip, '#7f796d', 1.6, 1),
};

/** Longues planches sombres, posées dans la longueur du quai. */
function layTarredPlanks(strip: QuayStrip) {
  const { pen, length, width, isPier } = strip,
    top = isPier ? 1.2 : 0,
    rows = Math.max(1, Math.round((width - top - 1.4) / TARRED_PLANK_WIDTH)),
    height = (width - top - 1.4) / rows;
  for (let row = 0; row < rows; row++)
    for (let along = -pen.random() * 14; along < length; ) {
      const end = along + 12 + pen.random() * 7,
        start = Math.max(0, along) + 0.08,
        across = top + row * height;
      along = end;
      const plank: StripArea = [start, across + 0.08, Math.min(length, end) - 0.08, across + height - 0.08];
      if (plank[2] - start > 0.6)
        drawPlank(strip, plank, strip.pickTone(['#6a5443', '#5c4839', '#75604d', '#614d40']), true);
    }
}

/** Cerclages de fer rivetés, en travers du quai. */
function layIronBands(strip: QuayStrip) {
  const { pen, width } = strip,
    iron = { ink: '#b99c6c', mono: '#b9b9b4', wash: '#8b8f90', atlas: '#8b8f90' }[pen.tones.mode];
  for (let along = 6; along < strip.length - 2; along += IRON_BAND_SPACING) {
    const band = strip.outlineOf([along, 0.1, along + IRON_BAND_WIDTH, width - 0.1], 0.04);
    strip.piece(band, iron, { outline: 0.32, variation: 0.04 });
    for (let across = 1.2; across < width; across += RIVET_SPACING)
      pen.fillDisc(...strip.pointAt(along + IRON_BAND_WIDTH / 2, across), 0.26, pen.tones.ink);
  }
}

/** Pin noir de goudron, cerclé de fer. */
export const TARRED_QUAY: QuayDesign = {
  color: '#5b4839',
  isStone: false,
  drawSurface(strip) {
    strip.fillGround('#2c221b');
    layTarredPlanks(strip);
    layIronBands(strip);
    if (strip.isPier) layBeam(strip, 0, 1.2, TARRED_BEAM);
    layBeam(strip, strip.width - 1.4, strip.width, TARRED_BEAM);
    layEndBeam(strip, TARRED_BEAM);
  },
  drawFittings(strip) {
    drawLadder(strip, TARRED_BEAM);
    for (const along of mooringSpots(strip))
      drawIronBollard(strip, strip.pointAt(along, strip.isPier ? strip.width / 2 : strip.width - 1.8));
  },
};
