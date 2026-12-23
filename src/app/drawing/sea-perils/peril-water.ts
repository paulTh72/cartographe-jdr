/**
 * peril-water
 * L'eau autour des dangers de la mer : collerette d'écume au pied de ce qui émerge, éclaboussures et objets flottants.
 */
import { TAU } from '../../core/constants.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';

/** Au-dessus de l'eau : tout ce qui passe sous y = 0 est caché. */
const SKY = { left: -200, top: -200, width: 400 };
/** Aplatissement d'une collerette d'écume. */
const COLLAR_FLATNESS = 0.24;
/** Avancée de l'écume vers nous, au plus : une grande collerette reste un liseré, pas une flaque. */
const LARGEST_COLLAR_DEPTH = 3;
/** Un point de bord tous les `COLLAR_STEP`. */
const COLLAR_STEP = 1.5;
const FLOATING_WOOD = '#a27b52';
const LID_WOOD = '#c2a077';

/** Écume du style, avec son opacité. */
export function foamColor(pen: SettlementPen, alpha = 0.95): string {
  return cssColor(rgbOf(pen.style.foam), alpha);
}

/** Dessine en cachant ce qui passe sous la ligne d'eau `waterY`. */
export function drawAboveWater(pen: SettlementPen, waterY: number, draw: () => void) {
  const { context } = pen;
  context.save();
  context.beginPath();
  context.rect(SKY.left, SKY.top, SKY.width, waterY - SKY.top);
  context.clip();
  draw();
  context.restore();
}

/** Collerette d'écume devant le pied d'un corps qui sort de l'eau, avec deux rides autour. */
export function drawFoamCollar(pen: SettlementPen, x: number, y: number, half: number) {
  const front: Point[] = [],
    back: Point[] = [],
    depth = Math.min(half * COLLAR_FLATNESS, LARGEST_COLLAR_DEPTH),
    count = Math.max(12, Math.round((half * 2) / COLLAR_STEP));
  for (let i = 0; i <= count; i++) {
    const angle = (Math.PI * i) / count,
      reach = half * pen.random(1.06, 1.18);
    front.push([x + Math.cos(angle) * reach, y + Math.sin(angle) * depth * pen.random(0.55, 1.35) + 0.4]);
    back.unshift([
      x + Math.cos(angle) * half * 1.02,
      y + Math.sin(angle) * depth * 0.4 - pen.random(0.3, 1.7) * Math.min(1, half / 5),
    ]);
  }
  pen.fill(smoothCurve([...front, ...back, front[0]], 4), foamColor(pen));
  pen.line(back, 0.6, 0.7, 4);
  pen.line(front.slice(2, Math.round(count * 0.4)), 0.5, 0.5, 4);
  pen.line(front.slice(Math.round(count * 0.55), Math.round(count * 0.85)), 0.45, 0.4, 4);
  for (const [spread, start, end] of [
    [3.5, 0.2, 1.4],
    [4.6, 1.8, 2.8],
  ].map(([reach, start, end]) => [Math.min(reach, half * reach * 0.2), start, end])) {
    const ring = [0, 0.33, 0.66, 1].map((t): Point => {
      const angle = start + (end - start) * t;
      return [x + Math.cos(angle) * (half + spread), y + 0.8 + Math.sin(angle) * (depth + spread * 0.45)];
    });
    pen.taperedLine(ring, 0.75, foamColor(pen, 0.85), 0.05);
    pen.line(
      ring.map(([ringX, ringY]): Point => [ringX, ringY + 0.7]),
      0.4,
      0.4,
    );
  }
}

/** Gerbes d'eau qui jaillissent du pied : langues d'écume courbées vers l'extérieur. */
export function drawSpray(pen: SettlementPen, x: number, y: number, half: number, height: number, count = 6) {
  for (let i = 0; i < count; i++) {
    const side = (i / (count - 1)) * 2 - 1,
      reach = height * pen.random(0.35, 1) * (1 - 0.35 * Math.abs(side)),
      curl = side * pen.random(2, 6),
      foot: Point = [x + side * half, y + 1],
      tongue = pointsAround(foot, [
        [-1.8, 0.4],
        [curl * 0.3 - 1, -reach * 0.6],
        [curl * 1.4, -reach],
        [curl * 1.6, -reach * 0.8],
        [curl * 0.6 + 1, -reach * 0.45],
        [1.9, 0.5],
      ]);
    pen.fill(smoothCurve([...tongue, tongue[0]], 5), foamColor(pen));
    pen.line(tongue.slice(1, 4), 0.5, 0.65, 5);
  }
}

/** Planche brisée qui flotte. */
export function drawFloatingPlank(pen: SettlementPen, x: number, y: number, length: number, slope: number) {
  const place = (points: string) =>
    pointsAround([x, y], points).map(([pointX, pointY]): Point => {
      const along = (pointX - x) * length;
      return [x + along, pointY + along * slope];
    });
  pen.outlinedFace(place('-1,-0.8 -0.4,-1 0.9,-0.9 1.05,-0.2 0.85,0.1 1,0.8 -0.9,0.9 -0.75,0'), FLOATING_WOOD, 0.8);
  pen.line(place('-0.8,0 0,-0.15 0.7,0.05'), 0.4, 0.6, 3);
  pen.taperedLine(place('-1.2,1.5 0,1.8 1.2,1.4'), 0.8, foamColor(pen), 0.1);
}

/** Tonneau à demi immergé, cerclé de fer. */
export function drawFloatingBarrel(pen: SettlementPen, x: number, y: number, size: number) {
  const at = (points: string) => pointsAround([x, y], points, size);
  pen.shape(at('-2,0.5 -2.1,-0.5 -1.7,-1.2 -0.4,-1.6 0.9,-1.6 1.5,-1.3 1.6,0.5'), FLOATING_WOOD, { outline: 1 });
  for (const stave of ['-1.9,-0.7 -0.4,-1 1.2,-0.9', '-1.9,-0.1 -0.4,-0.3 1.2,-0.3']) pen.line(at(stave), 0.4, 0.65, 4);
  for (const hoop of ['-1.4,-1.3 -1.65,-0.4 -1.5,0.5', '-0.1,-1.6 -0.3,-0.5 -0.1,0.5']) pen.line(at(hoop), 1, 0.95, 4);
  pen.shape(at('1.4,-1.35 2,-1 2.2,-0.3 1.9,0.5 1.2,0.5 0.9,-0.4'), LID_WOOD, { outline: 0.9 });
  pen.line(at('1.4,-0.9 1.7,-0.3 1.5,0.4'), 0.4, 0.6, 4);
  drawFoamCollar(pen, x, y + size * 0.3, size * 1.5);
}

/** Nappe d'eau plus sombre sous une créature, fondue sur ses bords. */
export function drawDeepShadow(pen: SettlementPen, x: number, y: number, half: number, color: string) {
  const { context } = pen,
    shadow = context.createRadialGradient(0, 0, half * 0.2, 0, 0, half);
  shadow.addColorStop(0, color);
  shadow.addColorStop(1, color.replace(/[^,]+\)$/, '0)'));
  context.save();
  context.translate(x, y);
  context.scale(1, COLLAR_FLATNESS);
  context.fillStyle = shadow;
  context.beginPath();
  context.arc(0, 0, half, 0, TAU);
  context.fill();
  context.restore();
}
