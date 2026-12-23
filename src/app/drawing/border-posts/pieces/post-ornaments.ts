/**
 * post-ornaments
 * Ce qui coiffe les poteaux de la frontière et dit à qui elle appartient : pique, dragon sculpté, lanterne ou crâne ;
 * et la grande bannière qui pend d'une traverse.
 */
import { smoothCurve } from '../../sea-waves/wave-brush.js';
import { type Point, pointsAround, readPoints } from '../../ships/ship-surfaces.js';
import { SETTLEMENT_COLORS } from '../../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../../settlements/tools/settlement-pen.js';

/** Coiffe d'un poteau, propre à chaque style. */
export type PostOrnament = 'ball' | 'spike' | 'dragon' | 'lantern' | 'skull';

const LAMP_LIGHT = '#ffd773';
/** Tête de dragon tournée vers la droite, posée sur le haut du poteau. */
const DRAGON_HEAD =
  '-2,1 -2.6,-3 -1.6,-6.6 -3,-9.4 0.2,-8.4 2.6,-8.6 5.4,-6.8 8.6,-6.4 8.8,-4.9 5.6,-4.6 7.8,-3 5,-2.8 2.4,-3.2 1.9,1';

/** Coiffe un poteau dont le haut est en (x, y) ; `facing` vaut 1 vers la droite, -1 vers la gauche. */
export function drawPostOrnament(pen: SettlementPen, ornament: PostOrnament, x: number, y: number, facing: 1 | -1 = 1) {
  if (ornament === 'spike') drawSpike(pen, x, y);
  else if (ornament === 'dragon') drawDragonHead(pen, x, y, facing);
  else if (ornament === 'lantern') drawLantern(pen, x, y);
  else if (ornament === 'skull') drawSkull(pen, x, y - 2.6, 1);
  else drawBall(pen, x, y);
}

/** Boule dorée. */
function drawBall(pen: SettlementPen, x: number, y: number) {
  pen.dot([x, y - 1.6], 2.3, pen.style.ink);
  pen.dot([x, y - 1.6], 1.6, pen.color(SETTLEMENT_COLORS.gold));
  pen.dot([x - 0.5, y - 2.1], 0.5, pen.light(0.6));
}

/** Pique de fer à collerette. */
function drawSpike(pen: SettlementPen, x: number, y: number) {
  pen.outlinedFace(pointsAround([x, y], '-1.9,-0.8 -0.9,-4 0.1,-9 1,-4 2,-0.8'), SETTLEMENT_COLORS.darkSlate, 0.8);
  pen.segment([x - 2.5, y - 0.6], [x + 2.5, y - 0.6], 1.7);
}

/** Tête de dragon sculptée, gueule ouverte. */
function drawDragonHead(pen: SettlementPen, x: number, y: number, facing: 1 | -1) {
  const turned = (list: string): Point[] => pointsAround([0, 0], list).map(([dx, dy]) => [x + dx * facing, y + dy]),
    head = turned(DRAGON_HEAD);
  pen.face(head, SETTLEMENT_COLORS.wood, { shade: 0.6 });
  pen.outline(head, 0.95);
  pen.dot(turned('2,-6.6')[0], 0.75, pen.style.ink);
  for (const scale of ['-1.6,-1 -0.4,-0.2 0.9,-1', '-1.8,-3 -0.6,-2.2 0.8,-3', '-1.2,-5 -0.2,-4.4 0.8,-5'])
    pen.line(turned(scale), 0.45, 0.8, 3);
}

/** Lanterne vitrée, allumée. */
function drawLantern(pen: SettlementPen, x: number, y: number) {
  const { context } = pen,
    halo = context.createRadialGradient(x, y - 3, 1, x, y - 3, 9);
  halo.addColorStop(0, pen.light(0.55));
  halo.addColorStop(1, pen.light(0));
  context.fillStyle = halo;
  context.fillRect(x - 9, y - 12, 18, 18);
  const glass = pointsAround([x, y], '-1.6,-0.4 -2.2,-5 2.2,-5 1.6,-0.4');
  pen.fill(glass, pen.color(LAMP_LIGHT));
  pen.outline(glass, 0.8);
  pen.segment([x, y - 0.4], [x, y - 5], 0.45);
  pen.outlinedFace(pointsAround([x, y], '-3,-4.8 0,-8.2 3,-4.8'), SETTLEMENT_COLORS.gold, 0.8);
  pen.segment([x - 2.2, y - 0.2], [x + 2.2, y - 0.2], 1.3);
}

/** Crâne de face, centré en (x, y). */
export function drawSkull(pen: SettlementPen, x: number, y: number, scale: number) {
  const skull = smoothCurve(
    pointsAround(
      [x, y],
      '-1.5,3 -1.6,1.6 -2.9,0.6 -3,-1.6 -1.6,-3.5 0,-3.9 1.6,-3.5 3,-1.6 2.9,0.6 1.6,1.6 1.5,3 0,3.3 -1.5,3',
      scale,
    ),
    3,
  );
  pen.face(skull, SETTLEMENT_COLORS.parchment, { shade: 0.35 });
  pen.line(skull, 0.8, 1, 1);
  for (const side of [-1, 1]) pen.dot([x + side * 1.25 * scale, y - 0.5 * scale], 0.85 * scale, pen.style.ink);
  pen.segment([x, y + 0.6 * scale], [x + 0.1, y + 1.3 * scale], 0.5);
  for (const dx of [-0.6, 0.5]) pen.segment([x + dx * scale, y + 1.9 * scale], [x + dx * scale, y + 3 * scale], 0.4);
}

/** Bannière qui pend d'une traverse, son haut centré en (x, y), avec deux galons clairs et un emblème. */
export function drawHangingBanner(
  pen: SettlementPen,
  [x, y]: Point,
  [width, height]: [number, number],
  hexColor: string,
  hasSkull = false,
) {
  const half = width / 2,
    // toile à la taille 1, pointue en bas : x en part de la largeur, y en part de la hauteur
    at = (list: string) => readPoints(list).map(([u, v]): Point => [x + u * width, y + v * height]);
  pen.outlinedFace(at('-0.5,0 0.5,0 0.54,0.55 0.47,1 0,0.8 -0.46,1 -0.54,0.5'), hexColor, 0.95, {
    shade: 0.55,
    drawTexture: () => {
      const braid = pen.color(SETTLEMENT_COLORS.parchment);
      for (const side of [-1, 1]) {
        const braidX = x + side * (half - 1);
        pen.taperedLine(
          [
            [braidX, y],
            [braidX + 0.1, y + height],
          ],
          0.8,
          braid,
          0.9,
          2,
        );
      }
      pen.line(at('0.2,0.08 0.27,0.4 0.18,0.8'), 0.45, 0.5);
    },
  });
  drawBannerEmblem(pen, [x, y + height * 0.42], width, hasSkull);
  pen.post([x - half - 1.2, y], [x + half + 1.2, y], 2, 1, SETTLEMENT_COLORS.wood);
}

/** Emblème d'une bannière : un losange clair, ou le crâne des pirates. */
function drawBannerEmblem(pen: SettlementPen, center: Point, width: number, hasSkull: boolean) {
  if (hasSkull) return drawSkull(pen, ...center, width * 0.09);
  const lozenge = pointsAround(center, '0,-0.36 0.22,0 0,0.36 -0.22,0', width);
  pen.fill(lozenge, pen.color(SETTLEMENT_COLORS.parchment));
  pen.outline(lozenge, 0.45);
}
