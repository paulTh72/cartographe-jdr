/**
 * buoys
 * Les six balises et bouées de la carte du monde : bouée à cloche, tonneau flottant, balise à lanterne, perches de
 * chenal, tourelle à feu et mât au crâne. La ligne d'eau est à y = 0.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { bandOf, ellipseArc, rimAt } from '../settlements/tools/shapes.js';
import { drawMasonry } from '../settlements/tools/textures.js';
import { interpolate, type Point, pointsAround, readPoints, type Surface } from '../ships/ship-surfaces.js';
import { drawBanner, drawBarrel, drawFlame, drawLadder, drawSkull } from '../wild-places/camp-props.js';
import { drawBeam } from '../wild-places/mine-gear.js';
import { drawBoulder } from '../wild-places/rocks.js';
import type { WildPlaceLook } from '../wild-places/wild-place-looks.js';
import { drawPerchedGull, drawSeaShade, drawSurf } from './surf.js';

const IRON_COLOR = '#6d6a68';
const LAMP_GLOW = '#ffd976';
const ROPE_COLOR = '#cdb083';
/** Inclinaison de ce qui flotte, en radians. */
const BUOY_TILT = 0.1;
const BARREL_TILT = -0.12;

/** Dessine ce qui flotte, penché par la houle. */
function drawTilted(pen: SettlementPen, angle: number, draw: () => void) {
  pen.context.save();
  pen.context.rotate(angle);
  draw();
  pen.context.restore();
}

/** Flanc d'un tronc de cône posé en (0, y) : u de gauche à droite, v du haut vers le bas. */
function coneSurface(y: number, height: number, topRadius: number, footRadius: number): Surface {
  return (u, v) => {
    const angle = (u - 0.5) * Math.PI,
      radius = interpolate(topRadius, footRadius, v);
    return [radius * Math.sin(angle), y - height * (1 - v) + radius * 0.24 * Math.cos(angle)];
  };
}

/** Bande peinte sur un tronc de cône, entre deux hauteurs. */
function paintBand(pen: SettlementPen, at: Surface, from: number, to: number, hexColor: string) {
  pen.fill([...rimAt(at, from), ...rimAt(at, to).reverse()], pen.color(hexColor));
}

/** Bouée de tôle rivetée : flotteur rayé, cage de fer et cloche que la houle fait sonner. */
export function drawBellBuoy(pen: SettlementPen, look: WildPlaceLook) {
  drawSeaShade(pen, -24, 26);
  drawTilted(pen, BUOY_TILT, () => {
    const float = coneSurface(-1, 13, 13, 17.6),
      deck = ellipseArc([0, -14], [13, 3.1], 0, Math.PI * 2, 21);
    pen.face(bandOf(float), look.cloth, {
      shade: 0.95,
      drawTexture: () => paintBand(pen, float, 0.36, 0.7, SETTLEMENT_COLORS.parchment),
    });
    pen.fill([...rimAt(float, 0.36), ...rimAt(float, 0.7).reverse()].slice(16), pen.shadeColor(0.5));
    for (const level of [0.36, 0.7]) pen.line(rimAt(float, level), 0.7, 0.9, 1);
    for (let i = 1; i < 9; i++) pen.dot(float(i / 9, 0.14), 0.5, pen.ink(0.8));
    pen.line([...rimAt(float, 0), ...rimAt(float, 1).reverse(), float(0, 0)], 1.4, 1, 1);
    pen.face(deck, look.cloth, { shade: 0.4 });
    pen.line(deck, 1, 1, 1);
    drawBellCage(pen);
  });
  drawSurf(pen, -18, 19, 1);
}

/** Cage à quatre pieds, sa cloche et le voyant rond qui la coiffe. */
function drawBellCage(pen: SettlementPen) {
  const iron = (from: Point, to: Point) => pen.post(from, to, 2.9, 1.5, IRON_COLOR, 1);
  iron([-4, -15.5], [-1.5, -45]);
  iron([5, -15.5], [1.8, -45]);
  drawBell(pen, -37);
  iron([-10.5, -13.5], [-3.5, -45]);
  iron([10.5, -13.5], [3.5, -45]);
  for (const [y, half] of [
    [-22, 9],
    [-38, 5.3],
  ])
    pen.line(ellipseArc([0, y], [half, half * 0.22], Math.PI, 0, 9), 1.7, 1, 1);
  pen.outlinedFace('-5,-44 -4,-47 4,-47 5,-44', IRON_COLOR, 1, { shade: 0.6 });
  const mark = ellipseArc([0, -52], [5, 5], 0, Math.PI * 2, 19);
  pen.face(mark, SETTLEMENT_COLORS.gold, { shade: 0.9 });
  pen.line(mark, 1.1, 1, 1);
  pen.line('-4.8,-52.4 0,-50.8 4.8,-52.4', 0.7, 0.8, 4);
  pen.line('-1.4,-56.6 -2.4,-52 -1.2,-47.4', 0.6, 0.7, 4);
}

/** Cloche de bronze pendue à la hauteur `y`, avec son battant. */
function drawBell(pen: SettlementPen, y: number) {
  const at = (points: string) => pointsAround([0.4, y], points),
    bell = smoothCurve(at('-1.6,0 -3.4,3 -3.8,7.6 -6,11 0,12.4 6,11 3.8,7.6 3.4,3 1.6,0 -1.6,0'), 5);
  pen.line(at('0.4,10 0.8,14.4'), 1.2, 1, 1);
  pen.dot([1.3, y + 14.4], 1.5);
  pen.face(bell, SETTLEMENT_COLORS.gold, { shade: 1 });
  pen.line(at('-4.4,8.4 0,9.6 4.4,8.4'), 0.7, 0.8, 4);
  pen.taperedLine(at('-1.7,2 -2.3,5 -2.7,8'), 1, pen.light(0.6), 0.2);
  pen.line(bell, 1.1, 1, 1);
}

/** Tonneau goudronné, amarré par un cordage, un pavillon planté dedans. */
export function drawBarrelBuoy(pen: SettlementPen, look: WildPlaceLook) {
  drawSeaShade(pen, -24, 24);
  pen.taperedLine('12,-9 21,-7 27,2', 2.3, pen.style.ink, 0.9);
  pen.taperedLine('12,-9 21,-7 27,2', 1.2, pen.color(ROPE_COLOR), 0.9);
  drawTilted(pen, BARREL_TILT, () => {
    drawBanner(pen, 1, -24, 34, look);
    drawBarrel(pen, 0, 0.5, 30);
    for (const drop of [0, 1.8]) {
      const turn = pointsAround([0, -9.5 + drop], '-13,0 -6,1.8 0,2.4 6,1.8 13,0');
      pen.taperedLine(turn, 2.4, pen.style.ink, 0.95);
      pen.taperedLine(turn, 1.35, pen.color(ROPE_COLOR), 0.95);
    }
    for (let i = -5; i <= 5; i++) pen.segment([i * 2.3 - 0.5, -8.2], [i * 2.3 + 0.6, -5.8], 0.45, 0.8);
  });
  drawSurf(pen, -14, 14, 1);
  drawSurf(pen, 25, 29, 2.6);
}

/** Lanterne vitrée sur une plate-forme de pilotis, avec son échelle. */
export function drawLanternBeacon(pen: SettlementPen) {
  drawSeaShade(pen, -24, 26);
  drawBeam(pen, [-7, -1], [-4, -30], 2.4, SETTLEMENT_COLORS.darkWood);
  drawBeam(pen, [10, -1], [6, -30], 2.4, SETTLEMENT_COLORS.darkWood);
  drawBeam(pen, [-13, -7], [9, -23], 1.5);
  drawBeam(pen, [13, -7], [-9, -23], 1.5);
  drawBeam(pen, [-16, 3], [-9, -31], 3.2);
  drawBeam(pen, [16, 3], [9, -31], 3.2);
  drawLadder(pen, [1, 2], [0.4, -30], 5.4);
  pen.outlinedFace('-15,-30 -12,-34 13,-34 16,-30', SETTLEMENT_COLORS.hutWall, 1, { shade: 0.5 });
  pen.outlinedFace('-15,-27 -15,-30 16,-30 16,-27', SETTLEMENT_COLORS.wood, 1.1, { shade: 0.6 });
  for (const x of [-9, -3, 4, 10]) pen.segment([x, -30], [x + 0.2, -27.2], 0.5, 0.8);
  drawLantern(pen);
  drawSurf(pen, -18, -11, 2);
  drawSurf(pen, 12, 19, 2);
  drawSurf(pen, -4, 5, 1.2);
}

/** Halo, vitres, flamme et toit de cuivre de la lanterne. */
function drawLantern(pen: SettlementPen) {
  const { context } = pen,
    halo = context.createRadialGradient(0, -43, 3, 0, -43, 24),
    glow = pen.color(LAMP_GLOW);
  halo.addColorStop(0, glow.replace(/[^,]+\)$/, '0.75)'));
  halo.addColorStop(1, glow.replace(/[^,]+\)$/, '0)'));
  context.fillStyle = halo;
  context.fillRect(-26, -69, 52, 52);
  pen.outlinedFace('-7.5,-33 -8,-50 8,-50 7.5,-33', LAMP_GLOW, 1.2, { shade: 0.35 });
  drawFlame(pen, 0.2, -35, 10);
  for (const x of [-3.4, 3.6]) pen.segment([x, -33], [x * 1.05, -50], 0.95);
  pen.segment([-7.8, -41.5], [7.8, -41.5], 0.8);
  pen.outlinedFace('-9,-32 -8.6,-35 8.6,-35 9,-32', IRON_COLOR, 1, { shade: 0.7 });
  const roof = readPoints('-11,-49 -7,-54 -2,-61 2,-61 7,-54 11,-49 0,-47.6');
  pen.outlinedFace(roof, SETTLEMENT_COLORS.copper, 1.2, { shade: 1 });
  for (const seam of ['-1,-61 -3.4,-54 -4.6,-48.6', '1,-61 3,-54 4.4,-48.6']) pen.line(seam, 0.6, 0.75, 4);
  pen.segment([0, -61], [0, -66], 1.3);
  pen.dot([0, -66.4], 1.8);
  pen.dot([-0.1, -66.5], 1, pen.color(SETTLEMENT_COLORS.gold));
}

/** Pieux liés en faisceau avec un voyant peint, et une perche à balai plus loin. */
export function drawChannelPoles(pen: SettlementPen, look: WildPlaceLook) {
  drawSeaShade(pen, -22, 32);
  drawBeam(pen, [23, 1], [25, -34], 2);
  drawBroom(pen, 25, -34);
  drawBeam(pen, [-1, -1], [0.5, -58], 3.6, SETTLEMENT_COLORS.brown);
  drawBeam(pen, [-13, 2], [-3, -33], 3.6);
  drawBeam(pen, [12, 2], [3.6, -36], 3.6);
  drawBeam(pen, [-2, 4], [0.5, -30], 3.8);
  for (const [y, half] of [
    [-25, 7],
    [-12, 10.4],
  ])
    drawLashing(pen, y, half);
  const mark = readPoints('0.5,-68 -10,-51 11,-51');
  pen.outlinedFace(mark, look.cloth, 1.3, {
    shade: 0.8,
    drawTexture: () =>
      pen.fill(readPoints('-6.6,-56.5 7.6,-56.5 5.4,-60 -4.4,-60'), pen.color(SETTLEMENT_COLORS.parchment)),
  });
  for (const x of [-3, 4]) pen.segment([x, -51.4], [x + 0.2, x < 0 ? -61 : -60], 0.55, 0.7);
  drawPerchedGull(pen, -3.5, -34, 4.4);
  drawSurf(pen, -15, 14, 2);
  drawSurf(pen, 21, 26, 1);
}

/** Trois tours de corde qui serrent le faisceau. */
function drawLashing(pen: SettlementPen, y: number, half: number) {
  for (const drop of [0, 1.7, 3.4]) {
    const turn = pointsAround(
      [0, y + drop],
      [
        [-half, 0],
        [0, 1.2],
        [half, -0.2],
      ],
    );
    pen.taperedLine(turn, 2.3, pen.style.ink, 0.9);
    pen.taperedLine(turn, 1.25, pen.color(ROPE_COLOR), 0.9);
  }
}

/** Balai de genêt lié au bout d'une perche, comme sur les anciens chenaux. */
function drawBroom(pen: SettlementPen, x: number, y: number) {
  const brush = pointsAround([x, y], '-2,3 -5,-6 -8,-15 -4,-13 -2,-17 1,-14 4,-17 5,-13 8,-14 5,-5 2,3');
  pen.face(brush, SETTLEMENT_COLORS.thatch, { shade: 0.8 });
  for (const [dx, reach] of readPoints('-5,-12 -3,-14 -0.6,-13 1.6,-14 3.6,-13 5.6,-11'))
    pen.line(
      pointsAround(
        [x, y],
        [
          [dx * 0.25, 2],
          [dx * 0.7, reach * 0.5],
          [dx, reach],
        ],
      ),
      0.6,
      0.85,
      4,
    );
  pen.line([...brush, brush[0]], 1, 1, 1);
  pen.segment([x - 2.8, y + 0.6], [x + 2.8, y + 0.4], 1.6);
}

/** Tourelle maçonnée sur un écueil, son brasier allumé au sommet. */
export function drawFireTurret(pen: SettlementPen, look: WildPlaceLook) {
  drawSeaShade(pen, -28, 30);
  for (const [x, y, size] of [
    [-15, 0, 7],
    [16, 0, 8],
  ])
    drawBoulder(pen, x, y, size);
  const tower = coneSurface(0, 40, 9, 14);
  pen.face(bandOf(tower), SETTLEMENT_COLORS.stone, {
    shade: 1.1,
    drawTexture: () => {
      paintBand(pen, tower, 0.3, 0.58, look.cloth);
      drawMasonry(pen, tower, 9, 7, 0.75);
    },
  });
  pen.fill(
    [...rimAt(tower, 0.3), ...rimAt(tower, 0.58).reverse()].filter(([x]) => x > 1),
    pen.shadeColor(0.6),
  );
  pen.line([tower(0, 1), tower(0, 0)], 1.4, 1, 1);
  pen.line([tower(1, 0), tower(1, 1)], 1.6, 1, 1);
  drawLadder(pen, [-1, 1], [-1, -38], 4.6);
  const cornice = coneSurface(-38, 4, 11.4, 10);
  pen.face(bandOf(cornice), SETTLEMENT_COLORS.darkStone, { shade: 0.8 });
  pen.outline(bandOf(cornice), 0.9);
  const floor = ellipseArc([0, -42], [11.4, 2.8], 0, Math.PI * 2, 21);
  pen.face(floor, SETTLEMENT_COLORS.stone, { shade: 0.4 });
  pen.line(floor, 1, 1, 1);
  drawBrazier(pen, -43);
  drawBoulder(pen, -9, 5, 5);
  drawBoulder(pen, 9, 5, 4);
  drawSurf(pen, -23, 25, 3);
}

/** Panier de fer où brûle un feu, son pied à la hauteur `y`. */
function drawBrazier(pen: SettlementPen, y: number) {
  drawFlame(pen, 0, y - 5, 17);
  for (const side of [-1, 1]) pen.segment([side * 1.5, y - 3], [side * 4.4, y + 1], 1.2);
  pen.line(pointsAround([0, y], '-6.4,-8.6 -5,-3.6 0,-2 5,-3.6 6.4,-8.6'), 1.8, 1, 5);
  for (const x of [-3, 0, 3]) pen.segment([x * 0.8, y - 2.6], [x * 1.25, y - 8.8], 0.85);
  pen.line(pointsAround([0, y], '-6.6,-8.4 0,-6.8 6.6,-8.4'), 1.3, 1, 5);
}

/** Mât d'épave planté dans un écueil : crâne cloué, vergue et voile en loques. */
export function drawSkullMast(pen: SettlementPen, look: WildPlaceLook) {
  drawSeaShade(pen, -28, 28);
  drawBoulder(pen, -10, 1, 9);
  drawBoulder(pen, 13, 1, 8);
  pen.pole([1, 0], [6, -58], 4.4, 2.8);
  drawTornSail(pen, look);
  pen.pole([-14, -40], [24, -46], 2.2, 1.8);
  for (const x of [1.6, 3.4, 5.2]) pen.segment([x, -45.6], [x + 1.6, -40.4], 0.9);
  pen.rope([6, -57], [-13, -41], 1.5, 0.7, 1);
  pen.rope([6, -57], [23, -46.4], 1.5, 0.7, 1);
  pen.rope([-13, -40], [-17, -3], 2, 0.7, 1);
  drawSkull(pen, 6, -54, 7);
  pen.rope([22, -45], [22, -35], 0, 0.8, 1);
  drawHangingLamp(pen, 22, -35);
  for (const [x, y, size] of [
    [2, 4, 7],
    [-17, 4, 4.4],
    [19, 5, 4],
  ])
    drawBoulder(pen, x, y, size);
  drawSurf(pen, -22, 24, 3.4);
}

/** Reste de voile déchirée, pendu à la vergue. */
function drawTornSail(pen: SettlementPen, look: WildPlaceLook) {
  const sail = readPoints(
    '-13,-40 2,-42.5 20,-45.4 19,-36 17,-30 14.5,-33 12,-22 9.5,-27 6,-17 3,-24 0,-15 -3,-25 -6,-20 -8.5,-29 -12,-25 -11.6,-33',
  );
  pen.outlinedFace(sail, look.canvas, 1, { shade: 1 });
  for (const fold of ['-8,-40 -7,-34 -8,-29', '-1,-41 0,-32 -2,-24', '8,-42 8,-34 6,-24', '14,-43 14.6,-38 13,-31'])
    pen.line(fold, 0.65, 0.7, 4);
}

/** Petite lampe allumée au bout d'un cordage. */
function drawHangingLamp(pen: SettlementPen, x: number, y: number) {
  const at = (points: string) => pointsAround([x, y], points);
  pen.context.save();
  pen.context.globalAlpha = 0.35;
  pen.dot([x, y + 5], 7, pen.color(LAMP_GLOW));
  pen.context.restore();
  pen.outlinedFace(at('-2.6,2 -2.2,8 2.2,8 2.6,2'), LAMP_GLOW, 0.9, { shade: 0.3 });
  pen.outlinedFace(at('-3.4,2.4 0,-0.6 3.4,2.4'), IRON_COLOR, 0.9, { shade: 0.6 });
  pen.segment([x - 2.6, y + 8.4], [x + 2.6, y + 8.4], 1.4);
}
