/**
 * tents
 * Les abris de toile : tente à deux pans, pavillon rond, yourte, auvent et chariot bâché.
 * La toile est coupée en pans, avec ses plis, son ourlet, ses haubans et leurs piquets.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { bandOf, cylinder, rectangle, rimAt } from '../settlements/tools/shapes.js';
import { patchOf, surfaceBetween } from '../settlements/tools/textures.js';
import { interpolate, type Point, pointBetween, pointsAround, type Surface } from '../ships/ship-surfaces.js';
import type { WildPlaceLook } from './wild-place-looks.js';

const TENT_SHADOW = '#3b2c26';
/** Pans de toile d'un pavillon. */
const PAVILION_GORES = 7;
/** Festons du lambrequin d'un pavillon. */
const VALANCE_SCALLOPS = 7;
/** Montée du fond d'une tente, en part de sa longueur. */
const TENT_RISE = 0.4;
/** Croisillons du treillis d'une yourte. */
const YURT_BAND_CROSSES = 8;
const WHEEL_SPOKES = 8;

/** Hauban et son piquet. */
function drawGuyRope(pen: SettlementPen, from: Point, peg: Point) {
  pen.rope(from, peg, 0.8, 0.5);
  pen.segment([peg[0] - 0.5, peg[1] + 1], [peg[0] + 0.7, peg[1] - 1.4], 1);
}

/** Pièce cousue sur une toile, avec ses points. */
function drawPatch(pen: SettlementPen, at: Surface, u: number, v: number, color: string) {
  const patch = patchOf(at, u, v, u + 0.2, v + 0.2);
  pen.fill(patch, pen.color(color));
  pen.outline(patch, 0.5);
  for (const share of [0.04, 0.1, 0.16]) pen.segment(at(u + share, v - 0.03), at(u + share, v + 0.03), 0.4, 0.9);
}

/** Tente à deux pans, son entrée ouverte vers nous ; (x, y) est le milieu du seuil. */
export function drawRidgeTent(
  pen: SettlementPen,
  x: number,
  y: number,
  size: number,
  look: WildPlaceLook,
  color = look.canvas,
) {
  const half = size * 0.55,
    depth = size * 0.95,
    rise = depth * TENT_RISE,
    peak: Point = [x, y - size],
    farPeak: Point = [x + depth, y - size - rise + 1],
    foot: Point = [x + half, y],
    farFoot: Point = [x + half + depth, y - rise],
    side = surfaceBetween(peak, farPeak, farFoot, foot);
  drawGuyRope(pen, farPeak, [farFoot[0] + 4, farFoot[1] + 0.5]);
  pen.face(
    [peak, pointBetween(peak, farPeak, 0.5).map((value, i) => value + i * 0.8) as Point, farPeak, farFoot, foot],
    color,
    {
      dark: 0.22,
      shade: 0.55,
      drawTexture: () => {
        for (const u of [0.25, 0.5, 0.75]) pen.line([side(u, 0), side(u - 0.02, 0.5), side(u + 0.02, 1)], 0.5, 0.55, 3);
        for (const u of [0.12, 0.38, 0.62, 0.88])
          pen.line([side(u, 1), side(u + 0.03, pen.random(0.7, 0.85))], 0.45, 0.5, 2);
        pen.line([side(0, 0.93), side(0.5, 0.95), side(1, 0.93)], 0.4, 0.6, 3);
        if (look.hasPatches) drawPatch(pen, side, 0.54, 0.4, look.cloth);
      },
    },
  );
  pen.outline([peak, farPeak, farFoot, foot], 1.1);
  drawTentFront(pen, x, y, size, half, color);
  drawGuyRope(pen, peak, [x - half - 3.5, y + 1.5]);
  drawGuyRope(pen, side(0.5, 0.5), [farFoot[0] - depth * 0.35 + 4, farFoot[1] + rise * 0.6 + 2]);
}

/** Entrée d'une tente : l'ombre du dedans et les deux rabats écartés. */
function drawTentFront(pen: SettlementPen, x: number, y: number, size: number, half: number, color: string) {
  const at = (u: number, v: number): Point => [x + u * half, y - v * size];
  pen.fill([at(-1, 0), at(0, 1), at(1, 0)], pen.color(TENT_SHADOW));
  for (const side of [-1, 1]) {
    const flap: Point[] = [at(0, 1), at(side, 0), at(side * 0.5, -0.03), at(side * 0.3, 0.2), at(side * 0.1, 0.62)];
    pen.face(flap, color, { dark: side > 0 ? 0.2 : 0, shade: 0.3 });
    pen.line([at(side * 0.12, 0.8), at(side * 0.45, 0.35), at(side * 0.74, 0.02)], 0.45, 0.6, 3);
    pen.outline(flap, 1);
  }
  pen.post(at(0, -0.02), at(0, 1.08), 1.8, 0.9, SETTLEMENT_COLORS.wood);
}

/** Pavillon rond à toit pointu, rayé, avec son lambrequin ; (x, y) est le milieu du pied. */
export function drawPavilion(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  look: WildPlaceLook,
  color = look.cloth,
) {
  const height = radius * 1.05,
    wall = cylinder(x, y, radius, height),
    eave = cylinder(x, y - height + 1, radius * 1.16, 1),
    peak: Point = [x, y - height - radius * 1.35];
  for (const side of [-1, 1])
    drawGuyRope(pen, [x + side * radius * 1.1, y - height], [x + side * radius * 1.75, y + 1]);
  pen.face(bandOf(wall), look.canvas, {
    shade: 0.8,
    drawTexture: () => {
      for (let i = 0; i < PAVILION_GORES * 2; i += 2)
        pen.fill(goreOf(wall, i / (PAVILION_GORES * 2 - 1), (i + 1) / (PAVILION_GORES * 2 - 1)), pen.color(color));
      pen.fill(bandOf(wall), pen.shadeColor(0.2));
      for (let i = 1; i < PAVILION_GORES * 2; i++)
        pen.line([wall(i / 13, 0), wall(i / 13, pen.random(0.6, 1))], 0.4, 0.45, 2);
    },
  });
  pen.outline([wall(0, 0), wall(0, 1)], 1);
  pen.line([wall(1, 0), wall(1, 1)], 1.2, 1, 1);
  pen.line(rimAt(wall, 1), 1.1, 1, 1);
  drawPavilionDoor(pen, wall, look);
  drawPavilionRoof(pen, eave, peak, look, color);
}

/** Bande verticale d'une surface courbe. */
function goreOf(at: Surface, from: number, to: number): Point[] {
  return [at(from, 0), at(to, 0), at(to, 1), at((from + to) / 2, 1), at(from, 1)];
}

/** Entrée d'un pavillon, un pan relevé. */
function drawPavilionDoor(pen: SettlementPen, wall: Surface, look: WildPlaceLook) {
  pen.fill([wall(0.5, 0.1), wall(0.36, 1), wall(0.5, 1), wall(0.62, 1)], pen.color(TENT_SHADOW));
  const flap = [wall(0.5, 0.1), wall(0.36, 1), wall(0.3, 0.98), wall(0.38, 0.5)];
  pen.fill(flap, pen.color(look.canvas));
  pen.outline(flap, 0.7);
  pen.line([wall(0.5, 0.1), wall(0.6, 0.6), wall(0.62, 1)], 0.8, 1, 3);
}

/** Toit d'un pavillon : pans creusés sous leur poids, lambrequin festonné et pommeau. */
function drawPavilionRoof(pen: SettlementPen, eave: Surface, peak: Point, look: WildPlaceLook, color: string) {
  const seam = (u: number): Point[] => {
    const edge = eave(u, 0.5),
      [x, y] = pointBetween(peak, edge, 0.5);
    return smoothCurve([peak, [interpolate(x, peak[0], 0.1), y + 1.4], edge], 6);
  };
  const outline = [...seam(0), ...rimAt(eave, 0.5), ...seam(1).reverse()];
  pen.face(outline, look.canvas, {
    shade: 0.85,
    drawTexture: () => {
      for (let i = 0; i < PAVILION_GORES; i += 2)
        pen.fill([...seam(i / PAVILION_GORES), ...seam((i + 1) / PAVILION_GORES).reverse()], pen.color(color));
      const shadow = [...seam(0.6), ...rimAt(eave, 0.5).slice(7), ...seam(1).reverse()];
      pen.fill(shadow, pen.shadeColor(0.6));
    },
  });
  for (let i = 1; i < PAVILION_GORES; i++) pen.line(seam(i / PAVILION_GORES), 0.55, 0.75, 1);
  for (let i = 0; i < VALANCE_SCALLOPS; i++) {
    const from = eave(i / VALANCE_SCALLOPS, 0.5),
      to = eave((i + 1) / VALANCE_SCALLOPS, 0.5),
      middle = eave((i + 0.5) / VALANCE_SCALLOPS, 0.5),
      scallop = smoothCurve([from, [middle[0], middle[1] + 4], to], 5);
    pen.fill(scallop, pen.color(i % 2 ? color : look.canvas));
    pen.line(scallop, 0.7, 1, 1);
  }
  pen.line(outline, 1.25, 1, 1);
  pen.dot(peak, 1.5);
  pen.dot(peak, 0.95, pen.color(SETTLEMENT_COLORS.gold));
}

/** Yourte : mur de feutre bandé d'étoffe, toit bombé et couronne de fumée ; (x, y) est le milieu du pied. */
export function drawYurt(
  pen: SettlementPen,
  x: number,
  y: number,
  radius: number,
  look: WildPlaceLook,
  color = look.cloth,
) {
  const height = radius * 0.75,
    wall = cylinder(x, y, radius, height),
    dome = smoothCurve(
      pointsAround([x, y - height], '-1.1,0.12 -0.86,-0.3 -0.42,-0.62 0,-0.74 0.42,-0.62 0.86,-0.3 1.1,0.12', radius),
      6,
    ),
    rim = rimAt(cylinder(x, y - height, radius * 1.1, 0), 1).reverse();
  pen.face(bandOf(wall), look.canvas, { shade: 0.85 });
  drawYurtBand(pen, wall, color);
  pen.line([wall(0, 0), ...rimAt(wall, 1), wall(1, 0)], 1.2, 1, 1);
  drawYurtDoor(pen, wall, color);
  pen.face([...dome, ...rim], look.canvas, { shade: 0.85 });
  for (const share of [-0.8, -0.45, -0.1, 0.3, 0.7])
    pen.line(
      pointsAround(
        [x, y - height],
        [
          [share * 0.24, -0.7],
          [share * 0.75, -0.42 + Math.abs(share) * 0.12],
          [share * 1.05, 0.3 - Math.abs(share) * 0.22],
        ],
        radius,
      ),
      0.55,
      0.65,
      4,
    );
  pen.line([...dome, ...rim], 1.2, 1, 1);
  const crown = pointsAround([x, y - height - radius * 0.68], '-0.26,0.06 -0.2,-0.14 0.2,-0.14 0.26,0.06', radius);
  pen.outlinedFace(crown, color, 0.8, { shade: 0.6 });
}

/** Bande d'étoffe brodée de croisillons, à mi-hauteur du mur. */
function drawYurtBand(pen: SettlementPen, wall: Surface, color: string) {
  pen.fill([...rimAt(wall, 0.3), ...rimAt(wall, 0.62).reverse()], pen.color(color));
  pen.line(rimAt(wall, 0.3), 0.5, 0.9, 1);
  pen.line(rimAt(wall, 0.62), 0.5, 0.9, 1);
  const thread = pen.color(SETTLEMENT_COLORS.parchment);
  for (let i = 0; i < YURT_BAND_CROSSES; i++) {
    const from = i / YURT_BAND_CROSSES,
      to = (i + 1) / YURT_BAND_CROSSES;
    pen.taperedLine([wall(from, 0.56), wall((from + to) / 2, 0.36), wall(to, 0.56)], 0.65, thread, 0.8, 1);
  }
  for (const u of [0.12, 0.3, 0.7, 0.88]) pen.line([wall(u, 0.05), wall(u, 0.95)], 0.4, 0.5, 2);
}

/** Porte de bois d'une yourte. */
function drawYurtDoor(pen: SettlementPen, wall: Surface, color: string) {
  const door = patchOf(wall, 0.4, 0.12, 0.62, 1);
  pen.fill(door, pen.color(SETTLEMENT_COLORS.darkWood));
  const curtain = [wall(0.4, 0.12), wall(0.62, 0.12), wall(0.52, 0.45), wall(0.44, 0.95), wall(0.4, 1)];
  pen.fill(curtain, pen.color(color));
  pen.outline(curtain, 0.6);
  pen.outline(door, 1);
}

/** Auvent : une toile tendue entre deux perches et le sol ; (x, y) est le coin avant gauche. */
export function drawLeanTo(pen: SettlementPen, x: number, y: number, size: number, look: WildPlaceLook) {
  const topLeft: Point = [x + size * 0.1, y - size * 0.82],
    topRight: Point = [x + size * 1.15, y - size * 0.92],
    bottomRight: Point = [x + size * 1.6, y - size * 0.22],
    bottomLeft: Point = [x + size * 0.6, y - size * 0.12],
    cloth = surfaceBetween(topLeft, topRight, bottomRight, bottomLeft);
  pen.fill([topLeft, topRight, [x + size * 1.15, y - 1], [x + size * 0.1, y]], pen.shadeColor(2));
  pen.face([topLeft, cloth(0.5, 0.04), topRight, bottomRight, cloth(0.5, 0.96), bottomLeft], look.darkCanvas, {
    dark: 0.1,
    shade: 0.6,
    drawTexture: () => {
      for (const u of [0.2, 0.45, 0.7]) pen.line([cloth(u, 0), cloth(u + 0.03, 0.5), cloth(u, 1)], 0.5, 0.6, 3);
      drawPatch(pen, cloth, 0.5, 0.35, look.canvas);
    },
  });
  pen.outline([topLeft, topRight, bottomRight, bottomLeft], 1.1);
  for (const [top, footX, footY] of [
    [topLeft, x, y],
    [topRight, x + size * 1.05, y - 1],
  ] as [Point, number, number][])
    pen.post([footX, footY], [top[0], top[1] - 1.5], 2, 1, SETTLEMENT_COLORS.wood);
  drawGuyRope(pen, topLeft, [x - size * 0.4, y + 0.5]);
}

/** Roue à rayons, vue presque de face. */
export function drawWheel(pen: SettlementPen, x: number, y: number, radius: number) {
  const rimPoint = (angle: number, share = 1): Point => [
      x + Math.cos(angle) * radius * share * 0.9,
      y + Math.sin(angle) * radius * share,
    ],
    circle = (share: number) => Array.from({ length: 21 }, (_, i) => rimPoint((i * Math.PI) / 10, share));
  pen.context.save();
  pen.taperedLine(circle(0.9), radius * 0.3 + 1, pen.ink(), 1, 1);
  pen.taperedLine(circle(0.9), radius * 0.3 - 0.4, pen.color(SETTLEMENT_COLORS.hutWall), 1, 1);
  for (let i = 0; i < WHEEL_SPOKES; i++) pen.segment([x, y], rimPoint((i * Math.PI * 2) / WHEEL_SPOKES + 0.2, 0.8), 1);
  pen.dot([x, y], radius * 0.26);
  pen.dot([x, y], radius * 0.15, pen.color(SETTLEMENT_COLORS.hutWall));
  pen.context.restore();
}

/** Chariot bâché ; (x, y) est le bas de sa roue arrière gauche. */
export function drawWagon(pen: SettlementPen, x: number, y: number, size: number, look: WildPlaceLook) {
  const at = (points: string) => pointsAround([x, y], points, size),
    bed = at('-0.3,-0.34 -0.34,-0.62 1.4,-0.62 1.34,-0.34'),
    cover = smoothCurve(
      at('-0.42,-0.58 -0.52,-1.1 -0.3,-1.42 0.1,-1.36 0.5,-1.32 1,-1.38 1.42,-1.46 1.6,-1.1 1.46,-0.58'),
      5,
    );
  drawWheel(pen, x + size * 1.18, y - size * 0.34, size * 0.27);
  pen.post(at('1.3,-0.4')[0], at('2.05,-0.08')[0], 2, 1, SETTLEMENT_COLORS.wood);
  pen.outlinedFace(bed, SETTLEMENT_COLORS.wood, 1, { dark: 0.15, shade: 0.5 });
  pen.line(at('-0.3,-0.48 0.5,-0.47 1.36,-0.48'), 0.5, 0.8, 1);
  pen.face([...cover, cover[0]], look.canvas, { shade: 0.8 });
  for (const hoop of ['-0.02,-0.6 -0.1,-1 0.02,-1.36', '0.46,-0.6 0.42,-1 0.5,-1.31', '0.94,-0.6 0.96,-1 1,-1.37'])
    pen.line(at(hoop), 0.75, 0.8, 5);
  for (const fold of [
    '0.1,-0.62 0.16,-0.75 0.12,-0.95',
    '0.7,-0.62 0.66,-0.8 0.74,-0.98',
    '1.16,-0.62 1.2,-0.82 1.16,-1.02',
  ])
    pen.line(at(fold), 0.45, 0.55, 3);
  pen.line([...cover, cover[0]], 1.2, 1, 1);
  const opening = smoothCurve(at('-0.4,-0.62 -0.46,-1.05 -0.28,-1.3 -0.12,-1.05 -0.14,-0.62 -0.4,-0.62'), 4);
  pen.fill(opening, pen.color(TENT_SHADOW));
  pen.line(opening, 0.8, 1, 1);
  if (look.hasPatches)
    drawPatch(
      pen,
      surfaceBetween(...(at('0,-1.3 1,-1.3 1,-0.6 0,-0.6') as [Point, Point, Point, Point])),
      0.55,
      0.4,
      look.cloth,
    );
  drawWheel(pen, x, y - size * 0.32, size * 0.34);
}

/** Tapis étendu au sol, frangé et rayé. */
export function drawRug(pen: SettlementPen, x: number, y: number, width: number, color: string) {
  const at = surfaceBetween([x + 2, y - width * 0.26], [x + width + 2, y - width * 0.26], [x + width, y], [x, y]);
  pen.outlinedFace(patchOf(at, 0, 0, 1, 1), color, 0.7, { shade: 0.3 });
  for (const u of [0.14, 0.3, 0.7, 0.86])
    pen.taperedLine([at(u, 0.08), at(u, 0.92)], 0.8, pen.color(SETTLEMENT_COLORS.parchment), 0.9, 1);
  pen.line([at(0.5, 0.15), at(0.6, 0.5), at(0.5, 0.85), at(0.4, 0.5), at(0.5, 0.15)], 0.7, 0.9, 1);
  for (const v of [0.1, 0.4, 0.7, 1])
    for (const [u, reach] of [
      [0, -1.4],
      [1, 1.4],
    ])
      pen.segment(at(u, v), [at(u, v)[0] + reach, at(u, v)[1]], 0.4, 0.8);
}

/** Planche dressée ou palissade basse de pieux, le long d'une ligne. */
export function drawStakes(pen: SettlementPen, points: Point[], height: number) {
  for (const [x, y] of points) {
    const top = height * pen.random(0.88, 1.1),
      stake = [...rectangle(x - 1.5, y, 3, top)];
    stake.splice(2, 0, [x, y - top - 2.4]);
    pen.outlinedFace(stake, SETTLEMENT_COLORS.wood, 0.85, { shade: 0.8 });
    pen.segment([x - 0.4, y - 1], [x - 0.3, y - top * pen.random(0.5, 0.8)], 0.4, 0.6);
  }
}
