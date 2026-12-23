/**
 * ruins
 * Les cinq ruines de la carte du monde : donjon éventré, colonnes brisées, abbaye, aqueduc rompu et colosse enseveli.
 * Le pied de chaque dessin est en (0, 0).
 */
import { drawHangingBanner } from '../border-posts/pieces/post-ornaments.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { drawGroundShadow, drawMound, drawPath } from '../settlements/buildings/ground.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { type Point, pointsAround, readPoints } from '../ships/ship-surfaces.js';
import { drawBoulder, drawScree } from '../wild-places/rocks.js';
import type { AncientPlaceLook } from './ancient-place-looks.js';
import {
  archOpening,
  drawColumn,
  drawFallenBlock,
  drawFallenDrum,
  drawIvy,
  drawSlab,
  drawSteppedBase,
  drawStoneBox,
  drawStones,
} from './masonry.js';

/** Tout ce qui est au-dessus du sol, autour du colosse. */
const ABOVE_GROUND = '-70,-100 70,-100 70,1 -70,1';

/** Pierres tombées : place et taille. */
function dropBlocks(pen: SettlementPen, color: string, list: string) {
  readPoints(list).forEach(([x, y], i) =>
    drawFallenBlock(pen, x, y, [3.4, 2.4, 4][i % 3], color, [0.14, -0.2, 0.06][i % 3]),
  );
}

/** Touffes d'herbe au pied des murs. */
function growTufts(pen: SettlementPen, list: string) {
  for (const [x, y] of readPoints(list)) drawTuft(pen, x, y);
}

/** Donjon ouvert en deux : on voit ses planchers rompus, entre deux restes de rempart. */
export function drawBreachedKeep(pen: SettlementPen, look: AncientPlaceLook) {
  const color = look.wornStone;
  drawGroundShadow(pen, 2, 1, 52, 10);
  look.drawTree(pen, 38, -9, 23);
  // mur du fond, vu par la brèche
  drawSlab(pen, {
    outline: '-9,-9 -9,-50 -6,-53 -2,-49 2,-51 5,-44 9,-45 11,-38 15,-37 17,-28 21,-26 21,-9',
    color,
    depth: 2.5,
    openings: [archOpening(-1, -34, 4, 8), archOpening(11, -18, 4, 7)],
    drawOnFace: () => pen.fill(readPoints('-9,-9 -9,-56 21,-56 21,-9'), pen.shadeColor(1)),
  });
  drawBrokenFloors(pen);
  // rempart de gauche et de droite
  drawSlab(pen, {
    outline: '-46,4 -46,-7 -42,-7 -42,-11 -38,-11 -38,-8 -34,-8 -34,-13 -29,-13 -29,-10 -25,-10 -25,-14 -19,-14 -19,3',
    color,
    depth: 4,
  });
  drawSlab(pen, {
    outline: '18,3 18,-15 21,-13 23,-14 26,-9 30,-9 32,-5 36,-6 39,-1 43,0 44,4',
    color,
    depth: 4,
    openings: [archOpening(26, 3, 4.6, 8)],
  });
  drawKeepFront(pen, color);
  drawHangingBanner(pen, [-14.4, -30], [6.4, 13], look.banner, look.hasSkullBanner);
  drawIvy(pen, '-20,-46 -18.6,-38 -20,-30 -18.4,-22');
  drawIvy(pen, '10,-19 11.6,-12 10,-5');
  drawIvy(pen, '-33,-13 -32,-7 -33.4,-1', 1.4);
  dropBlocks(pen, color, '1,6 8,9 -5,10 30,8 -30,8');
  drawScree(pen, 3, 4, 9, 7, color);
  growTufts(pen, '-43,6 -24,6 20,7 39,6 -10,7');
}

/** Planchers de bois brisés entre les murs du donjon, et leurs poutres qui pendent. */
function drawBrokenFloors(pen: SettlementPen) {
  for (const [from, to] of ['-10,-32 6,-31', '-10,-29 1,-25', '-10,-16 14,-14.4', '18,-20 7,-10'].map(readPoints))
    pen.post(from, to, 3, 1.8, SETTLEMENT_COLORS.wood);
}

/** Façade du donjon : le coin gauche encore haut et crénelé, puis une déchirure jusqu'au sol. */
function drawKeepFront(pen: SettlementPen, color: string) {
  drawSlab(pen, {
    outline:
      '-24,4 -23,-56 -19.6,-56 -19.6,-52 -16.4,-52 -16.4,-57 -12.6,-57 -12.6,-51 -10,-49 -10.6,-44 -7,-41 -8,-35 -5,-31 -7,-26 -3.4,-22 -5,-16 -2,-12 -3.6,-7 -1,-3 -2,4',
    color,
    depth: 5,
    openings: [archOpening(-16, -37, 3.4, 7)],
  });
  drawSlab(pen, {
    outline: '8,4 9.4,-2 8,-6 11,-10 10,-15 13,-18 12.6,-23 15.6,-27 18,-25 20,-29 23,-28 23,4',
    color,
    depth: 6,
    openings: [archOpening(17.6, -12, 3.2, 6.4)],
  });
}

/** Reste d'un temple : quelques colonnes debout, un morceau de linteau et les tambours tombés. */
export function drawBrokenColumns(pen: SettlementPen, look: AncientPlaceLook) {
  const color = look.wornStone;
  drawGroundShadow(pen, 2, 1, 52, 10);
  look.drawTree(pen, 42, -6, 24);
  const floor = drawSteppedBase(pen, { x: -43, y: 4, width: 66, depth: 20 }, 2, color),
    column = (x: number, y: number, height: number, isBroken = true) =>
      drawColumn(pen, x, y, look.columnWidth * 1.3, height, { kind: look.column, color, isBroken });
  // rang du fond, puis linteau et rang de devant
  const backY = floor.y - 5.6;
  column(-17, backY, 34, false);
  column(-4, backY, 34, false);
  drawLintel(pen, [-22.4, backY - 34], 25, color);
  column(9, backY, 21);
  column(22, backY, 11);
  column(-34, floor.y - 0.6, 40);
  column(-20.6, floor.y - 0.6, 15);
  column(-7, floor.y - 0.6, 27);
  column(6.4, floor.y - 0.6, 7);
  drawIvy(pen, '-35.6,-42 -33,-34 -35.6,-25 -33.4,-17');
  drawIvy(pen, '-7.6,-28 -5.4,-21 -7.8,-14');
  drawIvy(pen, '0,-46 1.4,-39 0.4,-32', 1.4);
  drawFallenPediment(pen, look);
  drawFallenDrum(pen, 25, 9.4, 3.2, 8, color);
  drawFallenDrum(pen, 36, 6.4, 3, 5.4, color);
  drawFallenDrum(pen, 14, 12, 2.6, 5, color);
  dropBlocks(pen, color, '-40,9 40,11');
  drawScree(pen, 0, 7, 40, 7, color);
  growTufts(pen, '-46,5 -30,9 5,8 30,12 46,5');
}

/** Morceau de linteau resté en place, cassé à droite. */
function drawLintel(pen: SettlementPen, [x, y]: Point, width: number, color: string) {
  drawSlab(pen, {
    outline: pointsAround(
      [x, y],
      [
        [0, 0],
        [0, -6.4],
        [-1.4, -6.4],
        [-1.4, -8.6],
        [width * 0.7, -8.6],
        [width * 0.78, -6.8],
        [width * 0.9, -6.2],
        [width * 0.94, -2.6],
        [width, 0],
      ],
    ),
    color,
    depth: 5,
    drawOnFace: () => {
      pen.segment([x, y - 2.4], [x + width, y - 2.4], 0.55, 0.8);
      for (let dx = 2.4; dx < width * 0.85; dx += 3.6)
        for (const gap of [-0.6, 0.6]) pen.segment([x + dx + gap, y - 3.2], [x + dx + gap, y - 5.8], 0.5, 0.75);
    },
  });
}

/** Coin de fronton tombé devant le temple, à demi enfoncé, avec son soleil sculpté. */
function drawFallenPediment(pen: SettlementPen, look: AncientPlaceLook) {
  pen.context.save();
  pen.context.translate(-23, 13);
  pen.context.rotate(-0.16);
  drawSlab(pen, {
    outline: '-13,0 -12,-3 0,-10 3,-9 5,-10.6 12,-6 11,-3 13,1',
    color: look.wornStone,
    depth: 3,
    drawOnFace: () => pen.line('-9,-2.4 0,-7.6 9,-3.4', 0.7, 0.9, 1),
  });
  const sun = ellipseArc([0, -1], [3, 3], Math.PI, Math.PI * 2, 8);
  pen.fill(sun, pen.color(look.accent));
  pen.line([...sun, sun[0]], 0.75, 1, 1);
  pen.context.restore();
}

/** Abbaye sans toit : grand pignon à rosace vide, arcades de la nef et vieilles tombes. */
export function drawRuinedAbbey(pen: SettlementPen, look: AncientPlaceLook) {
  const color = look.wornStone;
  drawGroundShadow(pen, 2, 1, 52, 10);
  look.drawTree(pen, -40, -5, 24);
  // mur de la nef, au fond, dont les arcs se voient au travers
  drawSlab(pen, {
    outline: '2,-4 2,-34 7,-33 10,-36 15,-31 20,-32 24,-27 29,-28 33,-21 37,-20 39,-12 44,-10 45,-4',
    color,
    depth: 3,
    openings: [
      archOpening(13, -8, 7, 18, true),
      archOpening(24.5, -8, 7, 16, true),
      archOpening(35.4, -8, 5.4, 9.6, true),
    ],
  });
  drawAbbeyGable(pen, color);
  for (const [x, height] of [
    [-27, 26],
    [9.4, 19],
  ])
    drawButtress(pen, x, height, color);
  drawIvy(pen, '-20,-37 -21.4,-28 -19,-20 -21,-11');
  drawIvy(pen, '3.4,-39 5.4,-31 3.6,-23 5,-15');
  drawIvy(pen, '30,-26 29,-19 30.6,-12', 1.4);
  drawPath(pen, '-8,5 -7,9 -10,18', 12);
  drawGrave(pen, 20, 6, 'cross', color);
  drawGrave(pen, 29, 9, 'stele', color);
  drawGrave(pen, 37, 5, 'cross', color);
  dropBlocks(pen, color, '12,10 -25,9 3,9');
  drawScree(pen, 16, 3, 9, 4, color);
  growTufts(pen, '-31,7 -16,8 24,10 34,8 42,5');
}

/** Pignon de façade : portail en arc brisé, rosace vide aux nervures rompues, pointe à demi tombée. */
function drawAbbeyGable(pen: SettlementPen, color: string) {
  const roseCenter: Point = [-8.6, -33],
    rose = ellipseArc(roseCenter, [6.8, 6.8], 0, Math.PI * 2, 21).slice(0, -1);
  drawSlab(pen, {
    outline:
      '-25,4 -24.4,-36 -21,-39 -21,-43 -17,-47 -17,-50.6 -13,-54 -12.4,-58 -8,-62 -5,-59 -5.6,-55 -1.4,-53 -2,-48 2,-46 2.4,-41 5.6,-38 4.6,-33 7.6,-29 8,4',
    color,
    depth: 5,
    openings: [
      rose,
      archOpening(-8.6, 4, 11, 21, true),
      archOpening(-19.6, -14, 3.6, 10, true),
      archOpening(2.6, -14, 3.6, 10, true),
    ],
  });
  for (const angle of [0.5, 1.4, 2.5, 3.5, 4.5]) {
    const reach = angle === 1.4 ? 3.4 : 6.8;
    pen.post(
      [roseCenter[0] + Math.cos(angle) * 6.8, roseCenter[1] + Math.sin(angle) * 6.8],
      [roseCenter[0] + Math.cos(angle) * (6.8 - reach), roseCenter[1] + Math.sin(angle) * (6.8 - reach)],
      2,
      1.1,
      color,
    );
  }
  pen.line([...ellipseArc(roseCenter, [8.6, 8.6], 0, Math.PI * 2, 25)], 0.75, 0.85, 1);
  pen.line(archOpening(-8.6, 4, 14, 24, true), 0.75, 0.85, 1);
}

/** Contrefort à deux ressauts, le milieu de son pied en (x, 4). */
function drawButtress(pen: SettlementPen, x: number, height: number, color: string) {
  drawStoneBox(pen, { x: x - 3, y: 5, width: 5, depth: 3 }, height * 0.55, color);
  drawStoneBox(pen, { x: x - 2.2, y: 5 - height * 0.55, width: 3.8, depth: 2.4 }, height * 0.45, color);
}

/** Vieille tombe penchée : croix ou stèle. */
function drawGrave(pen: SettlementPen, x: number, y: number, kind: 'cross' | 'stele', color: string) {
  pen.context.save();
  pen.context.translate(x, y);
  pen.context.rotate(kind === 'cross' ? -0.1 : 0.12);
  const outline =
    kind === 'cross'
      ? '-1.2,0 -1.2,-5.4 -3.4,-5.4 -3.4,-7.6 -1.2,-7.6 -1.2,-10.4 1.2,-10.4 1.2,-7.6 3.4,-7.6 3.4,-5.4 1.2,-5.4 1.2,0'
      : '-2.8,0 -2.8,-6 -1.6,-8 0,-8.6 1.6,-8 2.8,-6 2.8,0';
  pen.outlinedFace(outline, color, 1, { shade: 0.9 });
  if (kind === 'stele') for (const level of [-5.6, -4, -2.4]) pen.segment([-1.6, level], [1.5, level], 0.5, 0.75);
  pen.context.restore();
}

/** Aqueduc rompu : deux rangs d'arches à gauche, une travée tombée, et une pile seule à droite. */
export function drawBrokenAqueduct(pen: SettlementPen, look: AncientPlaceLook) {
  const color = look.wornStone;
  drawGroundShadow(pen, 0, 1, 56, 9);
  look.drawTree(pen, 20, -7, 21);
  const upperArches = [-41.4, -31.8, -22.2, -12.6, -3].map((x) => archOpening(x, -30, 6, 11));
  drawSlab(pen, {
    outline:
      '-50,3 -50,-48 -20,-48 -8,-47.4 -6,-44 -2,-44.6 0,-40 3,-39 3,-33 6.6,-31 6,-27 9.6,-26 9,-22 6.4,-18 7,-12 5.6,-6 7,4',
    color,
    depth: 5,
    openings: [archOpening(-35.6, 3, 15, 27), archOpening(-12.4, 4, 15, 27), ...upperArches],
    drawOnFace: () => {
      for (const level of [-27.4, -44.4]) pen.segment([-50, level], [8, level], 0.8, 0.85);
    },
  });
  drawSlab(pen, {
    outline: '30,4 30.6,-20 28,-24 31,-27 30,-33 34,-35 36,-32 39,-34 41,-29 40,-25 43,-22 41,-16 41.6,4',
    color,
    depth: 5,
    drawOnFace: () => pen.segment([28, -25.6], [43, -25.6], 0.8, 0.85),
  });
  drawIvy(pen, '-47,-47 -45.4,-38 -47.4,-29 -45.6,-19');
  drawIvy(pen, '-24.4,-47 -26,-39 -23.6,-30 -25,-20');
  drawIvy(pen, '3.6,-25 5,-17 3.4,-9');
  drawIvy(pen, '38,-31 36.4,-23 38.4,-15');
  drawFallenArch(pen, color);
  dropBlocks(pen, color, '14,9 24,5 47,7 -22,8');
  drawScree(pen, 18, 6, 14, 7, color);
  growTufts(pen, '-48,5 -30,7 -14,8 33,7 44,6');
}

/** Morceau d'arche tombé entre les piles. */
function drawFallenArch(pen: SettlementPen, color: string) {
  const arc = (radius: number, from: number, to: number) => ellipseArc([19, 8], [radius, radius], from, to, 7),
    outline = [...arc(11, Math.PI * 1.02, Math.PI * 1.62), ...arc(6, Math.PI * 1.62, Math.PI * 1.02)];
  drawSlab(pen, { outline, color, depth: 3.4 });
  for (const share of [1.16, 1.31, 1.46]) {
    const angle = Math.PI * share;
    pen.segment(
      [19 + Math.cos(angle) * 6, 8 + Math.sin(angle) * 6],
      [19 + Math.cos(angle) * 11, 8 + Math.sin(angle) * 11],
      0.6,
      0.85,
    );
  }
}

/** Statue géante tombée : sa tête et sa main sortent de terre, ses jambes sont restées sur le socle. */
export function drawBuriedColossus(pen: SettlementPen, look: AncientPlaceLook) {
  const color = look.wornStone;
  drawGroundShadow(pen, 2, 1, 54, 10);
  look.drawTree(pen, 47, -9, 21);
  drawBrokenLegs(pen, color);
  // rien ne dépasse sous la terre : barbe et tentacules s'arrêtent au sol
  pen.clipTo(readPoints(ABOVE_GROUND), () => drawFallenHead(pen, look));
  drawReachingHand(pen, color);
  drawMound(pen, '-34,18 -27,3 -16,-3 -4,-1 8,-3 24,-2 40,1 50,18', look.ground, { tufts: 9 });
  dropBlocks(pen, color, '-20,8 22,10 -4,12');
  drawScree(pen, 0, 6, 26, 6, color);
  for (const [x, y] of [
    [-27, 5],
    [36, 5],
  ])
    drawBoulder(pen, x, y, 3.4, color);
}

/** Tête renversée de la statue, fendue par la chute. */
function drawFallenHead(pen: SettlementPen, look: AncientPlaceLook) {
  pen.context.save();
  pen.context.translate(-1, look.fallenHead.y);
  pen.context.rotate(-0.16);
  look.drawIdolHead(pen, look.fallenHead.scale, look.wornStone, look.accent);
  for (const crack of ['7,-22 4.4,-15 7.4,-10 5,-6 6.4,-1', '7.4,-10 10.6,-7.6 10,-4', '4.4,-15 1.6,-13'])
    pen.line(crack, 1, 0.95, 2);
  drawIvy(pen, pointsAround([0, 0], '-5,-5 -5.8,-2 -5,2', look.fallenHead.scale), 1.6);
  pen.context.restore();
}

/** Socle et jambes brisées aux genoux. */
function drawBrokenLegs(pen: SettlementPen, color: string) {
  drawStoneBox(pen, { x: -48, y: 1, width: 22, depth: 9 }, 7, color);
  for (const [x, height] of [
    [-41, 21],
    [-31, 13],
  ]) {
    const leg = pointsAround(
      [x, -7.4],
      [
        [-3.4, 0],
        [-2.8, -height * 0.5],
        [-3.8, -height],
        [-1.4, -height - 2.4],
        [0.6, -height + 0.6],
        [3.6, -height - 1.4],
        [3.2, -height * 0.5],
        [3.4, 0],
      ],
    );
    pen.outlinedFace(leg, color, 1.15, { shade: 1, drawTexture: () => drawStones(pen, leg, 0.25) });
    const foot = smoothCurve(pointsAround([x - 0.6, -6.2], '-4,0 -4,-3.4 0,-4.6 3.6,-3.2 4,0 -4,0'), 3);
    pen.face(foot, color, { shade: 0.7 });
    pen.line(foot, 1, 1, 1);
    for (const dx of [-2, -0.2, 1.6]) pen.segment([x + dx, -6.4], [x + dx, -8.4], 0.55, 0.9);
  }
}

/** Main ouverte qui sort de terre, un doigt cassé. */
function drawReachingHand(pen: SettlementPen, color: string) {
  const [x, y] = [35, 0];
  const finger = (base: Point, joint: Point, tip: Point) => {
    pen.dot(tip, 2.2 + 0.8 * pen.inkWidth, pen.style.ink);
    pen.taperedLine([base, joint, tip], 5.4 + 1.6 * pen.inkWidth, pen.style.ink, 0.82, 6);
    pen.dot(tip, 2.15, pen.color(color));
    pen.taperedLine([base, joint, tip], 5.2, pen.color(color), 0.8, 6);
    pen.taperedLine(
      [base, joint, tip].map(([pointX, pointY]): Point => [pointX + 1.5, pointY + 0.3]),
      1.6,
      pen.shadeColor(0.9),
      0.6,
      6,
    );
    pen.line(pointsAround(joint, '-1.8,-0.2 0,0.5 1.8,-0.3'), 0.6, 0.85, 3);
  };
  finger([x - 5, y - 12], [x - 6.4, y - 20], [x - 5, y - 26]);
  finger([x - 0.6, y - 13], [x - 0.8, y - 22], [x + 1, y - 29.4]);
  finger([x + 3.8, y - 12.6], [x + 4.6, y - 20], [x + 6.6, y - 26]);
  finger([x + 7.6, y - 10.6], [x + 9.2, y - 13.6], [x + 9.8, y - 15.6]);
  finger([x - 4, y - 2.6], [x - 10.6, y - 7.4], [x - 12.4, y - 14]);
  const palm = smoothCurve(pointsAround([x, y], '-6,4 -7.6,-6 -7.4,-13 -3,-15 4,-15 9.6,-12.4 10,-6 8,4 -6,4'), 4);
  pen.face(palm, color, { shade: 0.95 });
  pen.line(palm, 1.2, 1, 1);
  for (const line of ['-4,-10.6 1,-9 6.4,-10.4', '-3.6,-7 1,-5.4 5,-1', '2,-13.6 3,-10.6 1.8,-7'])
    pen.line(pointsAround([x, y], line), 0.75, 0.85, 4);
}
