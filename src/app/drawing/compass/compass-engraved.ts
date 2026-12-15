/**
 * compass-engraved
 * Roses des vents gravées : DnD encre (encre noire, faces à l'ombre hachurées, comme son cadre gravé)
 * et pirate (encre brune et rouge sur parchemin, rose de portulan, comme son parchemin roussi).
 * Chaque style a trois roses fixes ; toutes sont dessinées dans un rayon `COMPASS_RADIUS`.
 */
import { TAU } from '../../core/constants.js';
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import { penWidth } from '../cartouche/cartouche-ornaments.js';
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import {
  COMPASS_RADIUS,
  drawEastCross,
  drawFleurDeLys,
  drawNorthLetter,
  drawStar,
  drawTicks,
  fillCircle,
  strokeCircle,
  type BranchLook,
} from './compass-brush.js';
import type { CompassRoseDesign } from './compass-design.js';

const R = COMPASS_RADIUS;
/** Nombre de rayons du petit soleil au cœur de la rose à 32 pointes. */
const SUN_RAYS = 16;
/** Nombre de lignes de rhumb qui partent de la rose de pirate. */
const RHUMB_LINES = 16;
/** Longueur des lignes de rhumb, en part du rayon : au-delà, elles chargent la mer. */
const RHUMB_REACH = 1.2;
/** Couches du roussi autour de la rose de pirate. */
const SCORCH_LAYERS = 5;

/** Branche gravée : face claire couleur papier, face à l'ombre hachurée (ou pleine avec `solid`). */
const engravedBranch = (paper: string, ink: string, outline: number, solid = false): BranchLook => ({
  light: paper,
  dark: ink,
  ink,
  outline,
  hatch: !solid,
});

/** Encre 1 : seize pointes gravées dans une double couronne graduée. */
function drawInkSixteenPoints(c: CanvasRenderingContext2D, look: CartoucheLook) {
  fillCircle(c, 0, 0, R * 0.78, look.paperLight);
  strokeCircle(c, R * 0.78, 0.9, look.ink);
  strokeCircle(c, R * 0.7, 0.5, look.ink);
  drawTicks(c, R * 0.71, R * 0.77, 64, 8, 0.4, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.13, look: engravedBranch(look.paperLight, look.ink, 0.9) },
      { length: R * 0.66, halfWidth: R * 0.1, look: engravedBranch(look.paperLight, look.ink, 0.7) },
      { length: R * 0.48, halfWidth: R * 0.07, look: engravedBranch(look.paperLight, look.ink, 0.5) },
    ],
    7,
  );
  drawNorthLetter(c, -R - 3, R * 0.32, look.ink);
}

/** Petit soleil gravé : rayons effilés autour d'un disque cerclé. */
function drawEngravedSun(c: CanvasRenderingContext2D, radius: number, paper: string, ink: string) {
  for (let i = 0; i < SUN_RAYS; i++) {
    const angle = (i * TAU) / SUN_RAYS,
      reach = radius * (i % 2 ? 1.5 : 1.9);
    taperedStroke(
      c,
      [
        [Math.cos(angle) * radius, Math.sin(angle) * radius],
        [Math.cos(angle) * reach, Math.sin(angle) * reach],
      ],
      (t) => radius * 0.22 * (1 - t),
      ink,
      4,
    );
  }
  fillCircle(c, 0, 0, radius, paper);
  strokeCircle(c, radius, 0.7, ink);
}

/** Encre 2 : rose à trente-deux pointes, anneau de points et soleil au cœur. */
function drawInkThirtyTwoPoints(c: CanvasRenderingContext2D, look: CartoucheLook) {
  for (let i = 0; i < 32; i++) {
    const angle = -Math.PI / 2 + (i * TAU) / 32;
    fillCircle(c, Math.cos(angle) * R * 0.84, Math.sin(angle) * R * 0.84, i % 4 ? 0.6 : 1.1, look.ink);
  }
  strokeCircle(c, R * 0.78, 0.6, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.12, look: engravedBranch(look.paperLight, look.ink, 0.85) },
      { length: R * 0.72, halfWidth: R * 0.09, look: engravedBranch(look.paperLight, look.ink, 0.65) },
      { length: R * 0.55, halfWidth: R * 0.06, look: engravedBranch(look.paperLight, look.ink, 0.5) },
      { length: R * 0.42, halfWidth: R * 0.04, look: engravedBranch(look.paperLight, look.ink, 0.4, true) },
    ],
    8,
  );
  drawEngravedSun(c, R * 0.09, look.paperLight, look.ink);
  drawNorthLetter(c, -R - 3, R * 0.3, look.ink);
}

/** Couronne gravée de traits rayonnants serrés, entre `inner` et `outer`. */
function drawRadialHatchRing(c: CanvasRenderingContext2D, inner: number, outer: number, ink: string) {
  c.strokeStyle = ink;
  c.lineWidth = 0.45;
  c.beginPath();
  for (let i = 0; i < 96; i++) {
    const angle = (i * TAU) / 96;
    c.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    c.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
  }
  c.stroke();
  strokeCircle(c, outer, 0.8, ink);
  strokeCircle(c, inner, 0.6, ink);
}

/** Encre 3 : huit branches pleines, couronne hachurée, fleur de lys au nord et croix à l'est. */
function drawInkLilyRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  fillCircle(c, 0, 0, R * 0.7, look.paperLight);
  drawRadialHatchRing(c, R * 0.6, R * 0.7, look.ink);
  drawStar(
    c,
    [
      { length: R * 0.88, halfWidth: R * 0.15, look: engravedBranch(look.paperLight, look.ink, 0.9, true) },
      { length: R * 0.58, halfWidth: R * 0.11, look: engravedBranch(look.paperLight, look.ink, 0.7) },
    ],
    9,
  );
  fillCircle(c, 0, 0, R * 0.06, look.ink);
  drawFleurDeLys(c, 0, -R * 0.9, R * 0.3, look.ink, look.ink);
  drawEastCross(c, R * 0.88, 0, R * 0.2, look.ink);
}

/** Branche de pirate : face à l'ombre pleine en `dark`, contour brun. */
const pirateBranch = (look: CartoucheLook, dark: string, outline: number, hatch = false): BranchLook => ({
  light: look.paperLight,
  dark,
  ink: look.ink,
  outline,
  hatch,
});

/** Pirate 1 : rose de portulan à trente-deux pointes, cardinales rouges, fleur de lys rouge et croix à l'est. */
function drawPiratePortolanRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  strokeCircle(c, R * 0.66, 0.8, look.ink);
  strokeCircle(c, R * 0.6, 0.5, look.ink);
  drawStar(
    c,
    [
      { length: R * 0.9, halfWidth: R * 0.13, look: pirateBranch(look, look.titleInk, 0.85) },
      { length: R * 0.66, halfWidth: R * 0.1, look: pirateBranch(look, look.ink, 0.7) },
      { length: R * 0.5, halfWidth: R * 0.065, look: pirateBranch(look, look.ink, 0.5, true) },
      { length: R * 0.4, halfWidth: R * 0.04, look: pirateBranch(look, look.paperShade, 0.4) },
    ],
    10,
  );
  fillCircle(c, 0, 0, R * 0.06, look.titleInk);
  drawFleurDeLys(c, 0, -R * 0.92, R * 0.3, look.titleInk, look.ink);
  drawEastCross(c, R * 0.9, 0, R * 0.2, look.ink);
}

/** Lignes de rhumb : traits fins qui partent de la couronne et s'effacent vers le large. */
function drawRhumbLines(c: CanvasRenderingContext2D, from: number, ink: string) {
  for (let i = 0; i < RHUMB_LINES; i++) {
    const angle = -Math.PI / 2 + (i * TAU) / RHUMB_LINES,
      line: Point[] = [
        [Math.cos(angle) * from, Math.sin(angle) * from],
        [Math.cos(angle) * R * RHUMB_REACH, Math.sin(angle) * R * RHUMB_REACH],
      ];
    taperedStroke(c, line, (t) => (i % 2 ? 0.35 : 0.6) * (1 - t), ink, 4);
  }
}

/** Pirate 2 : huit branches et lignes de rhumb qui partent vers le large. */
function drawPirateRhumbRose(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawRhumbLines(c, R * 0.7, look.ink);
  fillCircle(c, 0, 0, R * 0.7, look.paperLight);
  strokeCircle(c, R * 0.7, 0.9, look.ink);
  drawTicks(c, R * 0.64, R * 0.7, 32, 4, 0.45, look.ink);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.14, look: pirateBranch(look, look.ink, 0.85) },
      { length: R * 0.6, halfWidth: R * 0.1, look: pirateBranch(look, look.titleInk, 0.65) },
    ],
    11,
  );
  fillCircle(c, 0, 0, R * 0.05, look.ink);
  drawNorthLetter(c, -R - 3, R * 0.32, look.titleInk);
}

/** Disque de parchemin aux bords roussis. */
function drawScorchedDisc(c: CanvasRenderingContext2D, radius: number, look: CartoucheLook) {
  fillCircle(c, 0, 0, radius, look.paperLight);
  c.save();
  c.beginPath();
  c.arc(0, 0, radius, 0, TAU);
  c.clip();
  for (let i = SCORCH_LAYERS; i > 0; i--) {
    c.globalAlpha = 0.12;
    strokeCircle(c, radius, (radius * 0.5 * i) / SCORCH_LAYERS, look.paperShade);
  }
  c.restore();
  taperedStroke(
    c,
    Array.from(
      { length: 25 },
      (_, i) => [Math.cos((i * TAU) / 24) * radius, Math.sin((i * TAU) / 24) * radius] as Point,
    ),
    penWidth(1.1),
    look.ink,
    3,
  );
}

/** Pirate 3 : grande étoile à quatre branches sur un disque de parchemin roussi, N rouge. */
function drawPirateScorchedStar(c: CanvasRenderingContext2D, look: CartoucheLook) {
  drawScorchedDisc(c, R * 0.6, look);
  drawStar(
    c,
    [
      { length: R, halfWidth: R * 0.2, look: pirateBranch(look, look.ink, 1) },
      { length: R * 0.55, halfWidth: R * 0.12, look: pirateBranch(look, look.ink, 0.7, true) },
    ],
    12,
  );
  fillCircle(c, 0, 0, R * 0.07, look.titleInk);
  drawNorthLetter(c, -R - 3, R * 0.34, look.titleInk);
}

/** Les trois roses de DnD encre ; la première est celle par défaut. */
export const INK_ROSES: CompassRoseDesign[] = [
  { name: 'Seize pointes', draw: drawInkSixteenPoints },
  { name: 'Trente-deux pointes', draw: drawInkThirtyTwoPoints },
  { name: 'Fleur de lys', draw: drawInkLilyRose },
];
/** Les trois roses du pirate ; la première est celle par défaut. */
export const PIRATE_ROSES: CompassRoseDesign[] = [
  { name: 'Portulan', draw: drawPiratePortolanRose },
  { name: 'Lignes de rhumb', draw: drawPirateRhumbRose },
  { name: 'Parchemin roussi', draw: drawPirateScorchedStar },
];
