/**
 * party-tokens
 * Les cinq modèles du pion du groupe, chacun dessiné avec les choix du style courant.
 * Le milieu du socle est en (0, 0).
 */
import { drawHangingBanner, drawPostOrnament, drawSkull } from '../border-posts/pieces/post-ornaments.js';
import { drawGroundShadow } from '../settlements/buildings/ground.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { ellipseArc } from '../settlements/tools/shapes.js';
import { type Point, pointsAround } from '../ships/ship-surfaces.js';
import { drawWagon } from '../wild-places/tents.js';
import type { WildPlaceLook } from '../wild-places/wild-place-looks.js';
import type { PartyToken } from '../../models/party.model.js';
import type { PartyLook } from './party-looks.js';
import { drawMage, drawPartyShield, drawScout, drawSword, drawWarrior } from './pieces/adventurers.js';
import { drawHead } from './pieces/headgear.js';
import { drawHorse } from './pieces/horse.js';
import { drawLimb, drawRounded, drawTokenBase } from './pieces/party-shapes.js';

const { wood, brown, glass, gold, parchment, hutWall, earth } = SETTLEMENT_COLORS;

/** Le dessin d'un modèle, avec les choix d'un style. */
export type PartyTokenDrawing = (pen: SettlementPen, look: PartyLook, camp: WildPlaceLook) => void;

/** Ombre du pion et son socle. */
function drawStand(pen: SettlementPen, look: PartyLook, radius: number) {
  drawGroundShadow(pen, 2, 3, radius * 1.3, radius * 0.42);
  drawTokenBase(pen, radius, look.base, look.cloth);
}

/** La compagnie : le guerrier devant, le mage et l'éclaireur un pas derrière. */
function drawCompany(pen: SettlementPen, look: PartyLook) {
  drawStand(pen, look, 29);
  pen.drawAt(14.6, -2, 1, () => drawMage(pen, look));
  pen.drawAt(-14.6, -2, 1, () => drawScout(pen, look));
  pen.drawAt(0, 3, 1.06, () => drawWarrior(pen, look));
}

/** Le cavalier, sa cape au vent et sa lance à fanion. */
function drawRider(pen: SettlementPen, look: PartyLook) {
  drawStand(pen, look, 25);
  drawHorse(pen, look);
  drawRounded(
    pen,
    '-3,-36 -8,-33 -14.6,-31.6 -19,-26.6 -15,-26.8 -14,-22.4 -9.6,-23.6 -4.6,-20.6 0,-24',
    look.cloth,
    0.95,
    { dark: 0.15 },
  );
  for (const fold of ['-4,-33.4 -9.4,-29.6 -14,-27.6', '-3,-30 -7.4,-26.6 -10,-24.6']) pen.line(fold, 0.45, 0.7);
  drawLimb(pen, '-0.6,-22.4 3.4,-18 2.4,-11.6', [4.6, 3], brown);
  drawRounded(pen, '0.8,-12.4 4,-12.2 6.4,-9.6 1.4,-9.2', SETTLEMENT_COLORS.darkWood, 0.8);
  drawRounded(pen, '-4,-36 -0.4,-37.2 3,-36 3.8,-29 3.4,-21.8 -0.6,-20.8 -4.4,-21.8 -4.4,-29', glass, 1);
  pen.line('-4,-27 0,-26 3.6,-27', 1);
  for (const [x, y] of [
    [-1.8, -33.6],
    [0.6, -33],
    [-0.8, -30.8],
    [1.8, -30.4],
  ])
    pen.line(
      [
        [x - 0.8, y],
        [x, y + 0.7],
        [x + 0.8, y],
      ],
      0.4,
      0.7,
      2,
    );
  drawLance(pen, look);
  drawLimb(pen, '1.6,-34.6 4.6,-30.6 8.4,-29.4', [3.4, 2.5], glass);
  pen.dot([8.7, -29.4], 1.5);
  pen.dot([8.6, -29.5], 1, pen.color('#e8bd94'));
  drawHead(pen, [0, -37], look.warriorHeadgear, look.cloth, 1.05);
}

function drawLance(pen: SettlementPen, look: PartyLook) {
  const foot: Point = [7, -14],
    tip: Point = [11, -56];
  pen.post(foot, tip, 2, 1, wood);
  const pennant = pointsAround([10.8, -53.4], '0,0 7,1.6 14,-0.6 10,3.6 14.4,7.4 6.6,8.6 -0.8,8');
  drawRounded(pen, pennant, look.cloth, 0.9);
  pen.line(pointsAround([10.8, -53.4], '3.6,1.4 4.2,4.6 3.6,8'), 0.45, 0.6);
  pen.outlinedFace(pointsAround(tip, '-1.6,0.6 0.3,-5.6 1.9,0.8'), glass, 0.8);
}

/** Le chariot bâché, tiré par un cheval. */
function drawCaravan(pen: SettlementPen, look: PartyLook, camp: WildPlaceLook) {
  drawStand(pen, look, 34);
  drawWagon(pen, -23, 4, 17.5, camp);
  pen.drawAt(19, 1, 0.76, () => drawHorse(pen, look, true));
  pen.post([-29.4, -7], [-29.4, -34], 1.8, 0.9, wood);
  const flag = pointsAround([-29, -33.6], '0,0 6,1.6 12.4,-0.4 9,3.4 12,7 5.6,7.6 0,7');
  drawRounded(pen, flag, look.cloth, 0.9);
  pen.line(pointsAround([-29, -33.6], '3.4,1.2 4,4 3.4,7.2'), 0.45, 0.6);
}

/** L'étendard planté, le paquetage et les armes posés à son pied. */
function drawStandard(pen: SettlementPen, look: PartyLook) {
  drawStand(pen, look, 20);
  drawRounded(pen, '-12,1.6 -8,-2.4 0,-3.8 8,-2.6 12.4,1.4 6,3.6 -6,3.6', earth, 0.8);
  pen.post([0, 0], [0, -50], 3.4, 2, wood);
  pen.segment([-0.4, -4], [-0.3, -16], 0.45, 0.6);
  drawPostOrnament(pen, look.ornament, 0, -50, 1);
  drawHangingBanner(pen, [0, -45], [19, 27], look.cloth, look.hasSkullEmblem);
  drawSword(pen, [12.4, -18], [7, 1.6]);
  drawPartyShield(pen, [6.8, -5.4], 6.4, look);
  drawBackpack(pen, -8.4, 3);
  drawTuft(pen, 1, 3.8);
}

/** Sac à dos bouclé, une couverture roulée dessus ; (x, y) est le milieu de son pied. */
function drawBackpack(pen: SettlementPen, x: number, y: number) {
  const at = (points: string) => pointsAround([x, y], points);
  drawRounded(pen, at('-5,0 -5.8,-6 -4,-11 0,-12 4,-11 5.6,-6 5,0 0,0.8'), hutWall, 1);
  drawRounded(pen, at('-4.4,-7 -4,-11 0,-12 4,-11 4.4,-7 0,-5.4'), brown, 0.85);
  for (const dx of [-2, 2]) {
    pen.segment([x + dx, y - 10.6], [x + dx, y - 3.6], 0.9);
    pen.dot([x + dx, y - 4.6], 0.9);
    pen.dot([x + dx, y - 4.6], 0.5, pen.color(gold));
  }
  drawLimb(pen, at('-6.4,-13 0,-13.6 6.4,-13'), [4.4, 4.4], parchment);
  for (const dx of [-3.6, 3.4]) pen.line(at(`${dx},-15.6 ${dx + 0.5},-13.2 ${dx},-10.9`), 0.8);
  pen.line(at('6.2,-14.4 5.2,-13.2 6.2,-12'), 0.5, 0.8);
}

/** Profil d'un pion tourné : demi-largeur à chaque hauteur, du pied au col. */
const PAWN_PROFILE: [number, number][] = [
  [13, 0],
  [13.4, -3],
  [11, -5],
  [11.4, -7.4],
  [8.4, -9.6],
  [6.2, -14],
  [4.6, -20],
  [4.2, -25],
  [5, -27.4],
];
const PAWN_RINGS: [number, number][] = [
  [13.3, -3.2],
  [11.2, -6.6],
  [8.2, -9.6],
];

/** La pièce de jeu tournée, coiffée de l'emblème du style. */
function drawTurnedPawn(pen: SettlementPen, look: PartyLook) {
  drawGroundShadow(pen, 3, 2, 21, 7);
  const left = PAWN_PROFILE.map(([half, y]): Point => [-half, y]),
    right = [...PAWN_PROFILE].reverse().map(([half, y]): Point => [half, y]);
  drawRounded(pen, [...left, ...right, [7, 3], [0, 4], [-7, 3]], look.pawn, 1.2, { shadeStart: 0.25, shade: 1 });
  for (const [half, y] of PAWN_RINGS)
    pen.line(ellipseArc([0, y], [half * 0.97, half * 0.26], 0.05, Math.PI - 0.05, 11), 0.75, 0.9, 1);
  for (const vein of [
    '-3,-12 -2.2,-17 -2,-23',
    '1.4,-11 1,-16 1.2,-21',
    '-8,-1.4 -4,-0.2 0,0.2',
    '3.4,-12.6 2.8,-15 2.7,-17.4',
  ])
    pen.line(vein, 0.45, 0.55);
  pen.taperedLine('-5.4,-11.4 -3.6,-17 -3.2,-24', 0.9, pen.light(0.5), 0.2);
  const collar = [
    ...ellipseArc([0, -27.6], [7.6, 2.4], 0, Math.PI, 11),
    ...ellipseArc([0, -29.4], [7.6, 2.4], Math.PI, Math.PI * 2, 11),
  ];
  pen.face(collar, look.secondCloth, { shade: 0.6 });
  pen.line([...collar, collar[0]], 1, 1, 1);
  drawPawnHead(pen, look);
}

function drawPawnHead(pen: SettlementPen, look: PartyLook) {
  if (look.hasSkullEmblem) return drawSkull(pen, 0, -37, 2.3);
  if (look.ornament === 'dragon') return pen.drawAt(-0.5, -29, 1.5, () => drawPostOrnament(pen, 'dragon', 0, 0, 1));
  const head = ellipseArc([0, -36.6], [7.4, 7.4], 0, Math.PI * 2, 25);
  pen.face(head, look.pawn, { shadeStart: 0.3, shade: 0.9 });
  pen.line(head, 1.1, 1, 1);
  pen.taperedLine('-5,-36 -4.4,-39.4 -1.8,-41.6', 1.1, pen.light(0.6), 0.2);
  for (const crease of ['5.6,-35 5,-32.8 3.2,-31', '4,-35.6 3.6,-34 2.4,-32.6']) pen.line(crease, 0.45, 0.6);
  if (look.ornament === 'spike') return drawPawnCrown(pen);
  pen.drawAt(0, -43.6, 1, () => drawPostOrnament(pen, look.ornament, 0, 0, 1));
}

/** Couronne crénelée du pion de la Brigandine. */
function drawPawnCrown(pen: SettlementPen) {
  pen.outlinedFace(
    '-6.6,-39 -7.6,-46 -4.4,-46 -4.2,-43.6 -1.7,-43.2 -1.7,-46 1.7,-46 1.7,-43.2 4.2,-43.6 4.4,-46 7.6,-46 6.6,-39 0,-37.6',
    glass,
    1,
  );
  pen.line('-6.4,-40.8 0,-39.4 6.4,-40.8', 0.6, 0.8);
}

/** Le dessin de chaque pion, et le départ de sa suite de nombres fixes : il garde les détails validés sur la planche. */
export const PARTY_TOKEN_DESIGNS: Record<PartyToken, { draw: PartyTokenDrawing; seed: number }> = {
  compagnie: { draw: drawCompany, seed: 11 },
  cavalier: { draw: drawRider, seed: 12 },
  chariot: { draw: drawCaravan, seed: 13 },
  etendard: { draw: drawStandard, seed: 14 },
  piece: { draw: drawTurnedPawn, seed: 15 },
};
