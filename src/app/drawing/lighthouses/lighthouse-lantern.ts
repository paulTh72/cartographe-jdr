/**
 * lighthouse-lantern
 * Le haut des phares : galerie à garde-corps, chambre vitrée sous son toit, feu ouvert dans une vasque,
 * halo et rayons de lumière.
 */
import { drawHatches, fillEllipse, fillFace, penStroke, type Point } from '../countryside/countryside-brush.js';
import type { MaterialTones } from '../countryside/countryside-tones.js';
import {
  fillPolygonFlat,
  HATCH_WIDTH,
  inkCurve,
  OUTLINE_WIDTH,
  type LighthouseTones,
  inkBeam,
  inkBeams,
  inkOutline,
} from './lighthouse-brush.js';

/** Angles des rayons (en radians, depuis l'horizontale), de chaque côté du feu. */
const RAY_ANGLES = [-0.62, -0.3, 0, 0.28];
/** Écart entre deux barreaux du garde-corps. */
const RAILING_SPACING = 0.95;

/** Halo doux et rayons à la plume autour du feu ; `radius` est le rayon du halo. */
export function drawLight(c: CanvasRenderingContext2D, tones: LighthouseTones, x: number, y: number, radius: number) {
  const halo = c.createRadialGradient(x, y, 0.5, x, y, radius);
  halo.addColorStop(0, tones.halo);
  halo.addColorStop(1, tones.halo.replace(/,[\d.]+\)$/, ',0)'));
  c.fillStyle = halo;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fill();
  const painted = tones.mode === 'wash' || tones.mode === 'atlas';
  for (const direction of [-1, 1])
    RAY_ANGLES.forEach((angle, i) => {
      const start = radius * 0.52,
        end = radius * (i % 2 ? 0.95 : 0.78),
        cos = Math.cos(angle) * direction,
        sin = Math.sin(angle);
      const from: Point = [x + cos * start, y + sin * start],
        to: Point = [x + cos * end, y + sin * end];
      penStroke(c, from, to, painted ? 0.5 : 0.32, painted ? tones.glass : tones.hatch, 0.02);
    });
}

/** Galerie : consoles, plancher débordant et garde-corps. */
export function drawGallery(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  halfWidth: number,
  material: MaterialTones,
) {
  const floor: Point[] = [
    [x - halfWidth, y],
    [x + halfWidth, y],
    [x + halfWidth * 0.94, y + 0.9],
    [x - halfWidth * 0.94, y + 0.9],
  ];
  for (const side of [-0.72, -0.25, 0.25, 0.72])
    inkBeam(c, [x + side * halfWidth, y + 0.7], [x + side * halfWidth * 0.8, y + 1.9], 0.42, tones.ink);
  fillFace(c, tones, floor, material[1]);
  fillPolygonFlat(c, [[x + halfWidth * 0.2, y], floor[1], floor[2], [x + halfWidth * 0.2, y + 0.9]], material[2]);
  inkOutline(c, tones, floor, OUTLINE_WIDTH);
}

/** Garde-corps de la galerie, devant la chambre du feu. */
export function drawRailing(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  halfWidth: number,
) {
  const height = 1.5,
    bars: number[][] = [];
  for (let barX = -halfWidth + 0.2; barX <= halfWidth; barX += RAILING_SPACING)
    bars.push([x + barX, y + 0.1, x + barX, y - height]);
  inkBeams(c, bars, HATCH_WIDTH, tones.ink);
  inkBeam(c, [x - halfWidth, y - height], [x + halfWidth, y - height], 0.34, tones.ink);
}

/** Chambre vitrée : vitres dorées, reflet, montants et croisillons. */
export function drawGlassRoom(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  halfWidth: number,
  height: number,
) {
  const room: Point[] = [
    [x - halfWidth, y],
    [x + halfWidth, y],
    [x + halfWidth, y - height],
    [x - halfWidth, y - height],
  ];
  fillFace(c, tones, room, tones.glass);
  c.globalAlpha = 0.45;
  fillPolygonFlat(c, [[x + halfWidth * 0.45, y], room[1], room[2], [x + halfWidth * 0.45, y - height]], tones.flame[1]);
  c.globalAlpha = 1;
  fillEllipse(c, x, y - height * 0.45, halfWidth * 0.36, height * 0.3, tones.flame[1]);
  fillEllipse(c, x, y - height * 0.45, halfWidth * 0.2, height * 0.2, tones.flame[2]);
  const mullions = [-0.45, 0.45].map((side) => [x + side * halfWidth, y, x + side * halfWidth, y - height]);
  mullions.push([x - halfWidth, y - height * 0.5, x + halfWidth, y - height * 0.5]);
  inkBeams(c, mullions, HATCH_WIDTH, tones.ink);
  inkOutline(c, tones, room, OUTLINE_WIDTH);
}

/** Dôme de métal ou de tuiles, avec ses nervures et sa boule. */
export function drawDomeRoof(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  halfWidth: number,
  height: number,
  material: MaterialTones,
) {
  const rib = (side: number): Point[] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => [
      x + side * halfWidth * Math.cos((t * Math.PI) / 2),
      y - height * Math.sin((t * Math.PI) / 2),
    ]);
  const dome = [...rib(-1), ...rib(1).reverse()];
  fillFace(c, tones, dome, material[1]);
  fillPolygonFlat(c, [...rib(0.25), ...rib(1).reverse()], material[2]);
  fillPolygonFlat(c, [...rib(-0.8), ...rib(-0.5).reverse()], material[0]);
  for (const side of [-0.35, 0.25, 0.65]) inkCurve(c, rib(side), HATCH_WIDTH, tones.ink);
  inkCurve(c, rib(-1), OUTLINE_WIDTH, tones.ink);
  inkCurve(c, rib(1), OUTLINE_WIDTH * 1.3, tones.ink);
  inkBeam(c, [x - halfWidth - 0.3, y], [x + halfWidth + 0.3, y], OUTLINE_WIDTH * 1.4, tones.ink);
  inkBeam(c, [x, y - height + 0.2], [x, y - height - 1.7], OUTLINE_WIDTH, tones.ink);
  fillEllipse(c, x, y - height - 0.5, 0.42, 0.42, tones.ink);
}

/** Toit pointu à pans, couvert de tuiles : pan éclairé, pan à l'ombre, rangs de tuiles et débord. */
export function drawPointedRoof(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  halfWidth: number,
  height: number,
  material: MaterialTones,
) {
  const apex: Point = [x + 0.1, y - height],
    corner: Point = [x + halfWidth * 0.25, y + 0.55],
    left: Point[] = [[x - halfWidth, y], corner, apex],
    right: Point[] = [corner, [x + halfWidth, y - 0.1], apex];
  fillFace(c, tones, right, material[2]);
  fillFace(c, tones, left, material[1]);
  const rows: number[][] = [];
  for (let t = 0.18; t < 0.9; t += 0.17) {
    const along = (from: Point): Point => [from[0] + (apex[0] - from[0]) * t, from[1] + (apex[1] - from[1]) * t];
    rows.push([...along(left[0]), ...along(corner)], [...along(corner), ...along(right[1])]);
  }
  drawHatches(c, rows, HATCH_WIDTH, tones.hatch);
  penStroke(c, [x - halfWidth * 0.62, y - height * 0.2], [x - 0.35, y - height * 0.82], 0.4, material[0]);
  inkOutline(c, tones, left, OUTLINE_WIDTH);
  inkOutline(c, tones, right, OUTLINE_WIDTH);
  inkBeam(c, [apex[0], apex[1] + 0.3], [apex[0], apex[1] - 1.5], OUTLINE_WIDTH, tones.ink);
}

/** Feu ouvert : vasque de fer, flammes en trois couches, étincelles. (x, y) est le pied de la vasque. */
export function drawFireBowl(c: CanvasRenderingContext2D, tones: LighthouseTones, x: number, y: number, size: number) {
  drawFlame(c, x, y - 1.3 * size, size * 1.25, tones.flame[0]);
  inkCurve(c, flameEdge(x, y - 1.3 * size, size * 1.25), 0.3, tones.ink);
  drawFlame(c, x - 0.1 * size, y - 1.3 * size, size * 0.92, tones.flame[1]);
  drawFlame(c, x - 0.15 * size, y - 1.3 * size, size * 0.52, tones.flame[2]);
  const bowl: Point[] = [
    [x - 1.9 * size, y - 1.6 * size],
    [x + 1.9 * size, y - 1.6 * size],
    [x + 1.1 * size, y - 0.3 * size],
    [x - 1.1 * size, y - 0.3 * size],
  ];
  fillFace(c, tones, bowl, tones.beam);
  penStroke(c, [x - 1.5 * size, y - 1.2 * size], [x + 0.2 * size, y - 1.2 * size], 0.28, tones.stone[1]);
  inkOutline(c, tones, bowl, OUTLINE_WIDTH * 0.8);
  for (const side of [-1, 1])
    inkBeam(c, [x + side * size, y - 0.4 * size], [x + side * 1.3 * size, y + 0.2], 0.4, tones.ink);
  fillEllipse(c, x + 1.5 * size, y - 5.2 * size, 0.24, 0.24, tones.flame[0]);
  fillEllipse(c, x - 1.1 * size, y - 5.7 * size, 0.18, 0.18, tones.flame[0]);
}

/** Contour d'une flamme à trois langues, penchée par le vent vers la droite. */
function flameEdge(x: number, y: number, size: number): Point[] {
  const shape: Point[] = [
    [-1.2, 0],
    [-1.45, -1],
    [-0.95, -1.9],
    [-0.95, -2.7],
    [-0.3, -2.2],
    [0.1, -3],
    [0.6, -4.1],
    [0.75, -2.9],
    [1, -2.2],
    [1.45, -2.6],
    [1.4, -1.2],
    [1.1, 0],
  ];
  return shape.map(([dx, dy]) => [x + dx * size, y + dy * size]);
}

/** Une couche de flamme. */
function drawFlame(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  fillPolygonFlat(c, flameEdge(x, y, size), color);
}
