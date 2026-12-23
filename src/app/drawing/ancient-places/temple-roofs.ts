/**
 * temple-roofs
 * Les toits des temples : fronton et ses deux pans, coupole à côtes, cône de bardeaux et toit relevé de pagode.
 */
import { drawPostOrnament } from '../border-posts/pieces/post-ornaments.js';
import { drawCone, drawFinial } from '../settlements/buildings/round-towers.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { drawRoofing, surfaceBetween } from '../settlements/tools/textures.js';
import { interpolate, type Point, pointsAround } from '../ships/ship-surfaces.js';
import type { AncientPlaceLook } from './ancient-place-looks.js';
import { DISC_TILT, drawDisc } from './masonry.js';

/** Débord d'un fronton de chaque côté. */
const PEDIMENT_OVERHANG = 2.6;
const PEDIMENT_HEIGHT = 15;
/** Hauteur de toit visible derrière le fronton, et resserrement de son bord arrière. */
const ROOF_RISE = 7;
const ROOF_TAPER = 2.4;
/** Points d'une côte de coupole, et hauteur de la coupole en part de son rayon. */
const RIB_STEPS = 8;
const DOME_HEIGHT = 0.86;

/** Fronton vu de face, ses deux pans de toit derrière lui ; (x, y) est le milieu de sa base. */
export function drawPediment(pen: SettlementPen, [x, y]: Point, halfWidth: number, look: AncientPlaceLook) {
  const at = (points: Point[]) => pointsAround([x, y], points),
    half = halfWidth + PEDIMENT_OVERHANG;
  for (const side of [-1, 1]) {
    const slope = at([
      [0, -PEDIMENT_HEIGHT - ROOF_RISE],
      [side * (half - ROOF_TAPER), -ROOF_RISE],
      [side * half, 0],
      [0, -PEDIMENT_HEIGHT],
    ]);
    pen.outlinedFace(slope, look.roof, 1.2, {
      dark: side > 0 ? 0.3 : 0,
      shade: 0.4,
      drawTexture: () =>
        drawRoofing(pen, look.roofing, surfaceBetween(slope[0], slope[1], slope[2], slope[3]), half, ROOF_RISE * 1.2),
    });
  }
  const gable = (share: number, base: number) =>
    at([
      [-half * share, base],
      [0, base - PEDIMENT_HEIGHT * share],
      [half * share, base],
    ]);
  pen.outlinedFace(gable(1, 0), look.roof, 1.25, { shade: 0.4 });
  pen.outlinedFace(gable(0.76, -1.5), look.stone, 0.85, { shade: 0.6 });
  drawSunCarving(pen, [x, y - 1.7], PEDIMENT_HEIGHT * 0.36, look.accent);
  const corners: [Point, 1 | -1][] = [
    [[-half, 0], -1],
    [[half, 0], 1],
    [[0, -PEDIMENT_HEIGHT - ROOF_RISE], 1],
  ];
  for (const [[cornerX, cornerY], facing] of corners)
    pen.drawAt(x + cornerX, y + cornerY + 0.8, 0.62, () => drawPostOrnament(pen, look.ornament, 0, 0, facing));
}

/** Demi-soleil sculpté, posé sur sa base. */
function drawSunCarving(pen: SettlementPen, center: Point, radius: number, color: string) {
  for (const [tipX, tipY] of ellipseArc(center, [radius * 2.1, radius * 1.5], Math.PI * 1.06, Math.PI * 1.94, 7))
    pen.segment([interpolate(center[0], tipX, 0.62), interpolate(center[1], tipY, 0.62)], [tipX, tipY], 0.6, 0.85);
  const disc = ellipseArc(center, [radius, radius], Math.PI, Math.PI * 2, 10);
  pen.fill(disc, pen.color(color));
  pen.line([...disc, disc[0]], 0.75, 1, 1);
}

/** Coupole ronde à côtes, coiffée d'un lanternon. */
export function drawRibbedDome(pen: SettlementPen, [x, y]: Point, radius: number, color: string, accent: string) {
  const onDome = (longitude: number, latitude: number): Point => [
      x + radius * Math.sin(longitude) * Math.cos(latitude),
      y + radius * DISC_TILT * Math.cos(longitude) * Math.cos(latitude) - radius * DOME_HEIGHT * Math.sin(latitude),
    ],
    meridian = (longitude: number) =>
      Array.from({ length: RIB_STEPS + 1 }, (_, i) => onDome(longitude, (Math.PI / 2) * (i / RIB_STEPS))),
    parallel = (latitude: number) =>
      Array.from({ length: 13 }, (_, i) => onDome(((i / 12) * 2 - 1) * (Math.PI / 2), latitude)),
    outline = [...meridian(-Math.PI / 2), ...meridian(Math.PI / 2).reverse(), ...parallel(0).reverse()];
  pen.face(outline, color, {
    shadeStart: 0.4,
    shade: 1.1,
    drawTexture: () => {
      for (const latitude of [0.3, 0.62, 0.92])
        for (let i = 0; i < 9; i++) {
          if (pen.random() < 0.35) continue;
          const start = ((i / 9) * 2 - 1) * (Math.PI / 2);
          pen.line(
            [onDome(start, latitude), onDome(start + 0.16, latitude), onDome(start + 0.32, latitude)],
            0.45,
            0.55,
            2,
          );
        }
      pen.taperedLine([onDome(-0.85, 0.35), onDome(-0.8, 0.7), onDome(-0.7, 1)], 2.2, pen.light(0.3), 0.3, 5);
    },
  });
  for (const share of [-0.72, -0.4, -0.06, 0.3, 0.64]) pen.line(meridian((share * Math.PI) / 2), 0.7, 0.8, 1);
  pen.line(outline, 1.3, 1, 1);
  const top = y - radius * DOME_HEIGHT;
  drawDisc(pen, x, top + 0.8, 3.4, 4.4, accent);
  drawCone(pen, x, top - 3.4, 4, 4.6, color);
  drawFinial(pen, x, top - 8);
}

/** Haut cône de bardeaux ou de chaume, à deux étages. */
export function drawShingledCone(pen: SettlementPen, [x, y]: Point, radius: number, color: string) {
  drawCone(pen, x, y, radius * 1.12, radius * 0.95, color);
  drawCone(pen, x, y - radius * 0.62, radius * 0.6, radius * 0.9, color);
  for (const lean of [-1, 1])
    pen.post([x - lean * 1, y - radius * 1.42], [x + lean * 3, y - radius * 1.78], 2, 1, color);
}

/** Taille d'un toit relevé : demi-largeur au bord et au sommet, hauteur. */
interface UpturnedRoofSize {
  halfWidth: number;
  topHalfWidth: number;
  height: number;
}

/** Contour d'un toit relevé, et son bord du bas de droite à gauche. */
function upturnedOutline([x, y]: Point, { halfWidth, topHalfWidth, height }: UpturnedRoofSize) {
  const side = (sign: number) =>
      smoothCurve(
        pointsAround(
          [x, y],
          [
            [sign * topHalfWidth, -height],
            [sign * interpolate(topHalfWidth, halfWidth, 0.36), -height * 0.46],
            [sign * interpolate(topHalfWidth, halfWidth, 0.74), -height * 0.16],
            [sign * halfWidth, -height * 0.36],
          ],
        ),
        5,
      ),
    eave = smoothCurve(
      pointsAround(
        [x, y],
        [
          [halfWidth, -height * 0.36],
          [halfWidth * 0.7, height * 0.06],
          [0, height * 0.2],
          [-halfWidth * 0.7, height * 0.06],
          [-halfWidth, -height * 0.36],
        ],
      ),
      5,
    );
  return { eave, outline: [...side(-1).reverse(), ...side(1), ...eave] };
}

/** Toit relevé d'un étage de pagode, vu de face ; (x, y) est le milieu de son bord. */
export function drawUpturnedRoof(
  pen: SettlementPen,
  [x, y]: Point,
  { halfWidth, topHalfWidth, height }: UpturnedRoofSize,
  look: AncientPlaceLook,
) {
  const { eave, outline } = upturnedOutline([x, y], { halfWidth, topHalfWidth, height });
  pen.face(outline, look.roof, {
    shadeStart: 0.4,
    shade: 0.9,
    drawTexture: () =>
      drawRoofing(
        pen,
        look.roofing,
        surfaceBetween(
          [x - topHalfWidth, y - height],
          [x + topHalfWidth, y - height],
          [x + halfWidth, y + height * 0.12],
          [x - halfWidth, y + height * 0.12],
        ),
        halfWidth * 2,
        height * 1.2,
      ),
  });
  pen.line(outline, 1.25, 1, 1);
  // dessous du bord, un second trait qui donne son épaisseur au toit
  pen.line(
    eave.slice(4, -4).map(([pointX, pointY]): Point => [x + (pointX - x) * 0.97, pointY - 1.3]),
    0.6,
    0.8,
    1,
  );
}
