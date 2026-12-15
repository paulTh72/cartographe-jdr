/**
 * compass-washed
 * Roses des vents de l'aquarelle (lavis sépia et bleu passé, comme le rouleau du cartouche)
 * et de la brigandine (gris net, couronne en damier comme son échelle).
 * Chaque style a trois roses fixes ; toutes sont dessinées dans un rayon `COMPASS_RADIUS`.
 */
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import { hatchCurrentPath } from '../cartouche/cartouche-ornaments.js';
import {
  COMPASS_RADIUS,
  drawEastCross,
  drawFleurDeLys,
  drawNorthLetter,
  drawStar,
  drawTicks,
  drawWashDisc,
  fillCircle,
  strokeCircle,
  type BranchLook,
} from './compass-brush.js';
import type { CompassRoseDesign } from './compass-design.js';

const R = COMPASS_RADIUS;
/** Lavis bleu passé des branches secondaires de l'aquarelle. */
const WASH_BLUE = '#7f9aab';
/** Lavis rouge brique des petites branches de l'aquarelle. */
const WASH_RED = '#b65a44';
/** Nombre de cases de la couronne en damier de la brigandine. */
const CHECKER_CELLS = 24;

/** Branche lavée de l'aquarelle, face à l'ombre dans `dark`. */
const washedBranch = (look: CartoucheLook, dark: string, outline: number): BranchLook => ({
  light: look.paperLight,
  dark,
  ink: look.ink,
  outline,
  wash: true,
  highlight: 'rgba(255,252,240,.7)',
});

/** Aquarelle 1 : huit vents lavés, sépia et bleu, dans une double couronne. */
function drawWatercolorEightWinds(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawWashDisc(c, R * 0.7, look.paper, 0.55);
  strokeCircle(c, R * 0.7, 0.7, look.ink);
  strokeCircle(c, R * 0.62, 0.45, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.15, look: washedBranch(look, look.barInk, 0.9) },
      { length: R * 0.6, halfWidth: R * 0.11, look: washedBranch(look, WASH_BLUE, 0.7) },
    ],
    1,
  );
  fillCircle(c, 0, 0, R * 0.05, look.ink);
  drawNorthLetter(c, -R - 3, R * 0.32, look.ink);
}

/** Aquarelle 2 : seize vents sur une couronne lavée de bleu et graduée. */
function drawWatercolorSixteenWinds(c: CanvasRenderingContext2D, look: CartoucheLook) {
  c.save();
  c.globalAlpha = 0.35;
  strokeCircle(c, R * 0.78, R * 0.08, WASH_BLUE);
  c.restore();
  strokeCircle(c, R * 0.82, 0.6, look.ink);
  strokeCircle(c, R * 0.74, 0.5, look.ink);
  drawTicks(c, R * 0.75, R * 0.81, 32, 4, 0.45, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.13, look: washedBranch(look, look.barInk, 0.85) },
      { length: R * 0.68, halfWidth: R * 0.1, look: washedBranch(look, WASH_BLUE, 0.65) },
      { length: R * 0.46, halfWidth: R * 0.07, look: washedBranch(look, WASH_RED, 0.5) },
    ],
    2,
  );
  fillCircle(c, 0, 0, R * 0.08, look.paperLight);
  strokeCircle(c, R * 0.08, 0.6, look.ink);
  drawNorthLetter(c, -R - 3, R * 0.3, look.ink);
}

/** Aquarelle 3 : étoile à quatre vents, fleur de lys au nord et croix à l'est, sur un lavis bleu. */
function drawWatercolorLilyStar(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawWashDisc(c, R * 0.52, WASH_BLUE, 0.3);
  strokeCircle(c, R * 0.52, 0.5, look.ink);
  drawStar(
    c,
    [
      { length: R * 0.86, halfWidth: R * 0.19, look: washedBranch(look, look.barInk, 1) },
      { length: R * 0.5, halfWidth: R * 0.1, look: washedBranch(look, WASH_RED, 0.6) },
    ],
    3,
  );
  drawFleurDeLys(c, 0, -R * 0.88, R * 0.3, WASH_RED, look.ink);
  drawEastCross(c, R * 0.86, 0, R * 0.2, look.ink);
}

/** Branche nette de la brigandine : blanche et gris foncé, contour noir. */
const greyBranch = (look: CartoucheLook, dark: string, outline: number): BranchLook => ({
  light: look.paperLight,
  dark,
  ink: look.ink,
  outline,
});

/** Couronne en damier, comme l'échelle de la brigandine. */
function drawCheckerRing(c: CanvasRenderingContext2D, look: CartoucheLook, inner: number, outer: number) {
  for (let i = 0; i < CHECKER_CELLS; i++) {
    const start = -Math.PI / 2 + (i * Math.PI * 2) / CHECKER_CELLS,
      end = start + (Math.PI * 2) / CHECKER_CELLS;
    c.beginPath();
    c.arc(0, 0, outer, start, end);
    c.arc(0, 0, inner, end, start, true);
    c.closePath();
    c.fillStyle = i % 2 ? look.paper : look.ink;
    c.fill();
  }
  strokeCircle(c, outer, 0.7, look.ink);
  strokeCircle(c, inner, 0.7, look.ink);
}

/** Brigandine 1 : huit branches grises dans une couronne en damier. */
function drawBrigandineCheckerRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawCheckerRing(c, look, R * 0.6, R * 0.68);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.14, look: greyBranch(look, '#3a3a38', 0.8) },
      { length: R * 0.58, halfWidth: R * 0.11, look: greyBranch(look, look.paperShade, 0.65) },
    ],
    4,
  );
  fillCircle(c, 0, 0, R * 0.1, look.paperShade);
  strokeCircle(c, R * 0.1, 0.7, look.ink);
  drawNorthLetter(c, -R - 3, R * 0.3, look.ink);
}

/** Brigandine 2 : quatre longues branches fines sur un cercle gradué tous les cinq degrés. */
function drawBrigandineGraduatedRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  strokeCircle(c, R * 0.8, 0.7, look.ink);
  drawTicks(c, R * 0.74, R * 0.8, 72, 9, 0.4, look.ink);
  strokeCircle(c, R * 0.3, 0.5, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.1, look: greyBranch(look, '#3a3a38', 0.75) },
      { length: R * 0.5, halfWidth: R * 0.08, look: greyBranch(look, look.paperShade, 0.55) },
    ],
    5,
  );
  drawNorthLetter(c, -R - 3, R * 0.3, look.ink);
}

/** Brigandine 3 : huit branches sur un disque dont la moitié droite est hachurée, à l'ombre. */
function drawBrigandineShadedDisc(c: CanvasRenderingContext2D, look: CartoucheLook) {
  fillCircle(c, 0, 0, R * 0.56, look.paperLight);
  c.beginPath();
  c.arc(0, 0, R * 0.56, -Math.PI / 2, Math.PI / 2);
  c.closePath();
  hatchCurrentPath(c, 0, -R, R, R, look.paperShade);
  strokeCircle(c, R * 0.56, 0.9, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.15, look: greyBranch(look, '#3a3a38', 0.8) },
      { length: R * 0.72, halfWidth: R * 0.1, look: greyBranch(look, '#6c6c68', 0.6) },
    ],
    6,
  );
  fillCircle(c, 0, 0, R * 0.05, look.ink);
  drawNorthLetter(c, -R - 3, R * 0.3, look.ink);
}

/** Les trois roses de l'aquarelle ; la première est celle par défaut. */
export const WATERCOLOR_ROSES: CompassRoseDesign[] = [
  { name: 'Huit vents lavés', draw: drawWatercolorEightWinds },
  { name: 'Seize vents', draw: drawWatercolorSixteenWinds },
  { name: 'Fleur de lys', draw: drawWatercolorLilyStar },
];
/** Les trois roses de la brigandine ; la première est celle par défaut. */
export const BRIGANDINE_ROSES: CompassRoseDesign[] = [
  { name: 'Damier', draw: drawBrigandineCheckerRose },
  { name: 'Cercle gradué', draw: drawBrigandineGraduatedRose },
  { name: 'Disque ombré', draw: drawBrigandineShadedDisc },
];
