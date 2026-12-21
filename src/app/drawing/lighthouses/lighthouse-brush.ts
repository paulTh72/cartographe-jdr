/**
 * lighthouse-brush
 * Couleurs et outils de trait des phares : les matières des petits lieux de la campagne, plus la lumière,
 * la flamme, l'écume et les bandes peintes. La lumière du jour vient d'en haut à gauche.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { drawHatches, fillFace, insidePolygon, type Point } from '../countryside/countryside-brush.js';
import {
  countrysideTonesForCurrentStyle,
  type CountrysideTones,
  type MaterialTones,
} from '../countryside/countryside-tones.js';
import { taperedStroke } from '../sea-waves/wave-brush.js';

/** Épaisseur du contour des phares, et de leurs hachures. */
export const OUTLINE_WIDTH = 0.5;
export const HATCH_WIDTH = 0.24;
/** Épaisseur gardée au bout d'un trait, en part de sa largeur : assez pour que deux traits se rejoignent. */
const STROKE_END_SHARE = 0.4;

/** Une poutre ou un barreau garde presque sa largeur jusqu'au bout, sinon il ressemble à une feuille. */
const BEAM_END_SHARE = 0.78;
/** Courbure d'un côté de mur, en part de sa longueur : à peine visible, mais jamais tracé à la règle. */
const WALL_BOW = 0.012;

/** Tout ce qu'il faut pour peindre un phare dans le style courant. */
export interface LighthouseTones extends CountrysideTones {
  /** Les bandes peintes sur la tour, et les dômes. */
  band: MaterialTones;
  /** Les rochers battus par la mer. */
  rock: MaterialTones;
  /** Vitres éclairées et halo autour du feu. */
  glass: string;
  halo: string;
  /** Flamme d'un feu ouvert, du bord vers le cœur. */
  flame: MaterialTones;
  /** Écume au pied des phares de mer, et son trait. */
  foam: string;
  foamEdge: string;
}

/** Aquarelle et atlas peint : rouge brique, roche brune, feu doré. */
const PAINTED_EXTRAS = {
  band: ['#d9735a', '#b23f30', '#742820'] as MaterialTones,
  rock: ['#b9ab97', '#8d7f6e', '#5a5047'] as MaterialTones,
  glass: '#ffdf7e',
  halo: 'rgba(255,214,102,.55)',
  flame: ['#d9481f', '#f59a2c', '#ffe68a'] as MaterialTones,
  foam: 'rgba(250,253,252,.92)',
  foamEdge: 'rgba(62,104,122,.6)',
};

/** Encres sur parchemin : la bande est un lavis d'encre, le feu reste en réserve claire. */
const INK_EXTRAS = {
  band: ['#c9a878', '#9c7a52', '#6b4c30'] as MaterialTones,
  rock: ['#e4d3a8', '#c4ac7e', '#8d734c'] as MaterialTones,
  glass: '#fbf1cf',
  halo: 'rgba(255,244,205,.6)',
  flame: ['#b98d55', '#ead09a', '#fdf6dd'] as MaterialTones,
  foam: '#f6ecd0',
  foamEdge: 'rgba(58,36,20,.7)',
};

/** Noir et blanc de la brigandine. */
const MONO_EXTRAS = {
  band: ['#8c8c88', '#5e5e5a', '#3a3a38'] as MaterialTones,
  rock: ['#c8c8c4', '#9a9a96', '#5e5e5b'] as MaterialTones,
  glass: '#ffffff',
  halo: 'rgba(255,255,255,.7)',
  flame: ['#8a8a86', '#dcdcd8', '#ffffff'] as MaterialTones,
  foam: '#fafafa',
  foamEdge: 'rgba(38,38,38,.7)',
};

/** Les tons des phares dans le style courant. */
export function lighthouseTonesForCurrentStyle(): LighthouseTones {
  const tones = countrysideTonesForCurrentStyle();
  if (activeMapStyle.current.mono) return { ...tones, ...MONO_EXTRAS };
  return { ...tones, ...(tones.mode === 'ink' ? INK_EXTRAS : PAINTED_EXTRAS) };
}

/** Trait de plume le long d'une courbe lissée : épais au milieu, plus fin aux bouts. */
export function inkCurve(c: CanvasRenderingContext2D, points: Point[], width: number, color: string) {
  const widthAt = (t: number) => width * (STROKE_END_SHARE + (1 - STROKE_END_SHARE) * Math.sin(Math.PI * t));
  taperedStroke(c, points, widthAt, color, 6);
}

/** Poutre, pieu ou barreau de `from` à `to` : presque droit, à peine aminci aux bouts. */
export function inkBeam(c: CanvasRenderingContext2D, from: Point, to: Point, width: number, color: string) {
  const middle: Point = [
    (from[0] + to[0]) / 2 - (to[1] - from[1]) * WALL_BOW,
    (from[1] + to[1]) / 2 + (to[0] - from[0]) * WALL_BOW,
  ];
  const widthAt = (t: number) => width * (BEAM_END_SHARE + (1 - BEAM_END_SHARE) * Math.sin(Math.PI * t));
  taperedStroke(c, [from, middle, to], widthAt, color, 4);
}

/** Plusieurs poutres ou barreaux, un par segment [x1, y1, x2, y2]. */
export function inkBeams(c: CanvasRenderingContext2D, segments: number[][], width: number, color: string) {
  for (const [x1, y1, x2, y2] of segments) inkBeam(c, [x1, y1], [x2, y2], width, color);
}

/** Contour d'un mur ou d'un plancher, côté par côté, plus appuyé à droite et en bas (à l'ombre). */
export function inkOutline(c: CanvasRenderingContext2D, tones: LighthouseTones, points: Point[], width: number) {
  const centerX = points.reduce((sum, [x]) => sum + x, 0) / points.length,
    centerY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  points.forEach((from, i) => {
    const to = points[(i + 1) % points.length],
      shaded = (from[0] + to[0]) / 2 > centerX + 0.1 || (from[1] + to[1]) / 2 > centerY + 0.1;
    inkBeam(c, from, to, shaded ? width * 1.2 : width * 0.9, tones.ink);
  });
}

/** Une face peinte en couches : aplat moyen, ombre à droite de `shade`, hachures, puis trait clair à gauche. */
export function paintShadedFace(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  face: Point[],
  material: MaterialTones,
  shade: Point[],
  hatches: number[][],
) {
  fillFace(c, tones, face, material[1]);
  insidePolygon(c, face, () => {
    c.globalAlpha = 0.75;
    fillPolygonFlat(c, shade, material[2]);
    c.globalAlpha = 1;
    drawHatches(c, hatches, HATCH_WIDTH, tones.hatch);
  });
}

/** Aplat simple, sans bord mouillé (ombre ou reflet posé à l'intérieur d'une face). */
export function fillPolygonFlat(c: CanvasRenderingContext2D, points: Point[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
