/**
 * role-glyph
 * Petit signe de la vocation, à côté du blason, pour les cartes qui n'illustrent pas les villes.
 */
import { TAU } from '../../core/constants.js';
import type { CityRole } from './role-choices.js';

/** Ajoute au chemin courant la forme d'un signe, centrée en (0, 0) ; `s` : la moitié de sa taille. */
type GlyphTracer = (c: CanvasRenderingContext2D, s: number) => void;

/** Le contour de la tour, moitié gauche, du pied au créneau du milieu, en part de la taille : la droite est symétrique. */
const TOWER_LEFT_OUTLINE = [
  [-0.6, 0.85],
  [-0.6, -0.45],
  [-0.8, -0.45],
  [-0.8, -0.9],
  [-0.4, -0.9],
  [-0.4, -0.65],
  [-0.15, -0.65],
  [-0.15, -0.9],
];
/** Rayon du disque du soleil, en part de la taille. */
const SUN_RADIUS = 0.38;
const SUN_RAY_COUNT = 8;

const GLYPH_TRACERS: Record<CityRole, GlyphTracer> = {
  port: traceAnchor,
  fort: traceTower,
  sainte: traceSun,
  mine: traceCrossedPicks,
};

/** Ancre d'une ville portuaire. */
function traceAnchor(c: CanvasRenderingContext2D, s: number) {
  c.moveTo(0, -s * 0.55);
  c.lineTo(0, s * 0.85);
  c.moveTo(-s * 0.45, -s * 0.25);
  c.lineTo(s * 0.45, -s * 0.25);
  c.moveTo(-s * 0.8, s * 0.25);
  c.quadraticCurveTo(-s * 0.7, s * 0.9, 0, s * 0.85);
  c.quadraticCurveTo(s * 0.7, s * 0.9, s * 0.8, s * 0.25);
  c.moveTo(s * 0.2, -s * 0.78);
  c.arc(0, -s * 0.78, s * 0.2, 0, TAU);
}

/** Tour crénelée d'une place forte. */
function traceTower(c: CanvasRenderingContext2D, s: number) {
  const rightOutline = TOWER_LEFT_OUTLINE.map(([x, y]) => [-x, y]).reverse(),
    [[startX, startY], ...corners] = [...TOWER_LEFT_OUTLINE, ...rightOutline];
  c.moveTo(startX * s, startY * s);
  for (const [x, y] of corners) c.lineTo(x * s, y * s);
  c.closePath();
}

/** Soleil rayonnant d'une cité sainte. */
function traceSun(c: CanvasRenderingContext2D, s: number) {
  c.moveTo(s * SUN_RADIUS, 0);
  c.arc(0, 0, s * SUN_RADIUS, 0, TAU);
  for (let i = 0; i < SUN_RAY_COUNT; i++) {
    const angle = (i * TAU) / SUN_RAY_COUNT;
    c.moveTo(Math.cos(angle) * s * 0.58, Math.sin(angle) * s * 0.58);
    c.lineTo(Math.cos(angle) * s * 0.95, Math.sin(angle) * s * 0.95);
  }
}

/** Pics croisés d'une cité minière. */
function traceCrossedPicks(c: CanvasRenderingContext2D, s: number) {
  for (const side of [-1, 1]) {
    c.moveTo(-side * s * 0.7, s * 0.8);
    c.lineTo(side * s * 0.45, -s * 0.5);
    c.moveTo(side * s * 0.05, -s * 0.85);
    c.quadraticCurveTo(side * s * 0.6, -s * 0.75, side * s * 0.9, -s * 0.15);
  }
}

/** Signe de vocation centré en (0, 0), d'environ 2 × s de côté : un trait `ink`, cerné de `halo` pour se lire partout. */
export function roleGlyph(c: CanvasRenderingContext2D, role: CityRole, s: number, ink: string, halo: string) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  drawGlyphLayer(c, role, s, halo, 0.55);
  drawGlyphLayer(c, role, s, ink, 0.22);
  if (role === 'sainte') {
    c.beginPath();
    c.arc(0, 0, s * SUN_RADIUS, 0, TAU);
    c.fillStyle = ink;
    c.fill();
  }
  c.restore();
}

/** Une couche du signe : son trait, d'épaisseur `lineShare` (en part de la taille), et le plein de la tour. */
function drawGlyphLayer(c: CanvasRenderingContext2D, role: CityRole, s: number, color: string, lineShare: number) {
  c.beginPath();
  GLYPH_TRACERS[role](c, s);
  c.strokeStyle = color;
  c.lineWidth = s * lineShare;
  c.stroke();
  if (role !== 'fort') return;
  c.fillStyle = color;
  c.fill();
}
