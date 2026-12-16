/**
 * settlement-house
 * Une maison des lieux habités, vue de trois quarts, en couches : ombre au sol, pignon à l'ombre
 * avec sa fenêtre, mur de façade (colombages, porte cintrée, fenêtres parfois éclairées),
 * pan de toit à l'ombre, toit de façade avec ses rehauts, et parfois une cheminée fine.
 * Une maison retournée (`flip`) montre son pignon à gauche.
 */
import { TAU } from '../../core/constants.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';
import { fillShapeInMapStyle, iconRandom, polyPath, rectPath, W_SIDE, W_WALL, wline } from '../watercolor.js';

/** Profondeur du pignon, en part de la largeur, et sa fuite vers le haut. */
const DEPTH_SHARE = 0.44;
const DEPTH_SLANT = 0.46;
/** Au-delà de ce tirage, la maison est à colombages ; au-delà du second, avec des écharpes en croix. */
const TIMBER_ABOVE = 0.34;
const CROSS_BRACES_ABOVE = 0.66;
/** Au-delà de ce tirage, les fenêtres sont éclairées. */
const LIT_WINDOWS_ABOVE = 0.56;
/** Au-delà de ce tirage, la maison a une cheminée ; au-delà du second, elle est en brique. */
const CHIMNEY_ABOVE = 0.36;
const BRICK_CHIMNEY_ABOVE = 0.62;
/** En dessous de ces largeurs, pas de colombages, de seconde fenêtre ni de cheminée. */
const MIN_TIMBER_WIDTH = 6.4;
const MIN_TWO_WINDOWS_WIDTH = 6.3;
const MIN_CHIMNEY_WIDTH = 6.2;
/** Débord du toit de façade au-delà des murs. */
const ROOF_OVERHANG = 0.9;

/** Une maison : posée par le milieu du bas de sa façade. */
export interface HouseShape {
  x: number;
  y: number;
  width: number;
  height: number;
  roofHeight: number;
}

/** Ce que les couches d'une maison partagent : forme, sens, et les deux tirages de la maison. */
interface HouseFrame extends HouseShape {
  c: CanvasRenderingContext2D;
  roof: string;
  /** 1 : pignon à droite ; -1 : pignon à gauche. */
  side: number;
  depth: number;
  look: number;
  chimneyRoll: number;
}

/** Dessine une maison. */
export function drawHouse(c: CanvasRenderingContext2D, shape: HouseShape, roof: string, flip = false) {
  const house: HouseFrame = {
    ...shape,
    c,
    roof,
    side: flip ? -1 : 1,
    depth: shape.width * DEPTH_SHARE,
    look: iconRandom(),
    chimneyRoll: iconRandom(),
  };
  drawGroundShadow(house);
  drawSideGable(house);
  drawFacadeWall(house);
  if (house.width >= MIN_TIMBER_WIDTH && house.look > TIMBER_ABOVE) drawTimbering(house);
  drawArchedDoor(house);
  drawFrontWindows(house);
  drawRoof(house);
  if (house.width >= MIN_CHIMNEY_WIDTH && house.chimneyRoll > CHIMNEY_ABOVE) drawChimney(house);
}

/** Couleur des fenêtres : éclairées ou sombres. */
function windowColor(house: HouseFrame) {
  return house.look > LIT_WINDOWS_ABOVE ? '#e9c46b' : '#445a6e';
}

/** Ombre douce au sol, poussée du côté du pignon. */
function drawGroundShadow({ c, x, y, width, depth, side }: HouseFrame) {
  c.globalAlpha = 0.16;
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.ellipse(x + side * depth * 0.35, y + 0.55, width * 0.62, Math.max(1.2, width * 0.17), 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
}

/** Pignon à l'ombre, assombri vers le fond, avec sa petite fenêtre. */
function drawSideGable(house: HouseFrame) {
  const { c, x, y, width, height, depth, side } = house,
    edge = x + side * (width / 2),
    back = x + side * (width / 2 + depth),
    rise = depth * DEPTH_SLANT;
  fillShapeInMapStyle(c, polyPath(c, [edge, y, back, y - rise, back, y - rise - height, edge, y - height]), W_SIDE);
  const middle = x + side * (width / 2 + depth * 0.4);
  c.globalAlpha = 0.1;
  c.fillStyle = '#4a3a30';
  c.beginPath();
  c.moveTo(middle, y - rise * 0.4);
  c.lineTo(back, y - rise);
  c.lineTo(back, y - rise - height);
  c.lineTo(middle, y - rise * 0.4 - height);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  const windowWidth = Math.max(0.85, width * 0.1),
    windowHeight = Math.max(1.25, height * 0.2),
    windowX = x + side * (width / 2 + depth * 0.52) - windowWidth / 2,
    windowY = y - rise * 0.55 - height * 0.72;
  fillShapeInMapStyle(c, rectPath(c, windowX, windowY, windowWidth, windowHeight), windowColor(house), false);
}

/** Mur de façade, avec une bande plus sombre au pied. */
function drawFacadeWall({ c, x, y, width, height }: HouseFrame) {
  fillShapeInMapStyle(c, rectPath(c, x - width / 2, y - height, width, height), W_WALL);
  c.globalAlpha = 0.11;
  c.fillStyle = '#6b543c';
  c.fillRect(x - width / 2, y - height * 0.18, width, height * 0.18);
  c.globalAlpha = 1;
}

/** Colombages : deux poteaux, une sablière, et parfois des écharpes en croix. */
function drawTimbering({ c, x, y, width, height, look }: HouseFrame) {
  const beam = '#8a6342',
    left = x - width / 2 + width * 0.13,
    right = x + width / 2 - width * 0.13,
    floor = y - height * 0.58;
  wline(c, beam, 0.45, 0.7, [
    [left, y - height, left, y],
    [right, y - height, right, y],
    [x - width / 2, floor, x + width / 2, floor],
  ]);
  if (look > CROSS_BRACES_ABOVE)
    wline(c, beam, 0.4, 0.5, [
      [left, floor, x + width * 0.03, y - height],
      [right, floor, x - width * 0.03, y - height],
    ]);
}

/** Porte cintrée, un peu décalée vers le côté opposé au pignon. */
function drawArchedDoor({ c, x, y, width, height, side }: HouseFrame) {
  const doorWidth = Math.max(1.5, width * 0.2),
    doorHeight = Math.max(2.6, height * 0.46),
    doorX = x - side * width * 0.06,
    shoulder = y - doorHeight + doorWidth * 0.45;
  const tracePath = () => {
    c.moveTo(doorX - doorWidth / 2, y);
    c.lineTo(doorX - doorWidth / 2, shoulder);
    c.quadraticCurveTo(doorX - doorWidth / 2, y - doorHeight, doorX, y - doorHeight);
    c.quadraticCurveTo(doorX + doorWidth / 2, y - doorHeight, doorX + doorWidth / 2, shoulder);
    c.lineTo(doorX + doorWidth / 2, y);
    c.closePath();
  };
  fillShapeInMapStyle(c, tracePath, '#5d3d28', false);
}

/** Une ou deux fenêtres sur la façade. */
function drawFrontWindows(house: HouseFrame) {
  const { c, x, y, width, height } = house,
    windowWidth = Math.max(1.05, width * 0.13),
    windowHeight = Math.max(1.45, height * 0.26),
    windowY = y - height * 0.78;
  fillShapeInMapStyle(c, rectPath(c, x - width * 0.37, windowY, windowWidth, windowHeight), windowColor(house), false);
  if (width >= MIN_TWO_WINDOWS_WIDTH)
    fillShapeInMapStyle(
      c,
      rectPath(c, x + width * 0.23, windowY, windowWidth, windowHeight),
      windowColor(house),
      false,
    );
}

/** Pan de toit à l'ombre avec ses rangs de tuiles, puis toit de façade, faîte éclairé et égout sombre. */
function drawRoof({ c, x, y, width, height, roofHeight, depth, side, roof }: HouseFrame) {
  const rise = depth * DEPTH_SLANT,
    eave = y - height,
    ridge = eave - roofHeight;
  fillShapeInMapStyle(
    c,
    polyPath(c, [
      x,
      ridge,
      x + side * depth,
      ridge - rise,
      x + side * (width / 2 + depth),
      eave - rise,
      x + side * (width / 2),
      eave,
    ]),
    lightenOrDarken(roof, -0.16),
  );
  const tileRows = [];
  for (let t = 0.3; t < 0.95; t += 0.3) {
    const rowX = x + side * (width / 2) * t,
      rowY = ridge + roofHeight * t;
    tileRows.push([rowX, rowY, rowX + side * depth, rowY - rise]);
  }
  wline(c, lightenOrDarken(roof, -0.42), 0.35, 0.42, tileRows);
  const overhang = width / 2 + ROOF_OVERHANG;
  fillShapeInMapStyle(c, polyPath(c, [x - overhang, eave + 0.1, x, ridge, x + overhang, eave + 0.1]), roof);
  wline(c, lightenOrDarken(roof, 0.3), 0.4, 0.5, [
    [x - width * 0.03, ridge + roofHeight * 0.15, x + side * depth * 0.65, ridge - rise * 0.6 + roofHeight * 0.12],
  ]);
  wline(c, lightenOrDarken(roof, -0.42), 0.45, 0.5, [
    [x - width / 2 - 0.6, eave + 0.2, x + width / 2 + 0.6, eave + 0.2],
  ]);
}

/** Cheminée fine plantée dans le toit de façade, du côté du pignon. */
function drawChimney({ c, x, y, width, height, roofHeight, side, chimneyRoll }: HouseFrame) {
  const dx = side * width * (0.17 + (chimneyRoll - CHIMNEY_ABOVE) * 0.16),
    roofY = y - height + 0.1 - roofHeight * (1 - Math.abs(dx) / (width / 2 + ROOF_OVERHANG)),
    chimneyWidth = Math.max(1.25, width * 0.175),
    chimneyHeight = Math.max(2.05, width * 0.3),
    top = roofY - chimneyHeight,
    chimneyX = x + dx,
    body = chimneyRoll > BRICK_CHIMNEY_ABOVE ? '#b5674f' : '#d6c3a4';
  // le pied descend un peu sous le toit pour ne pas laisser de jour
  fillShapeInMapStyle(
    c,
    rectPath(c, chimneyX - chimneyWidth / 2, top, chimneyWidth, chimneyHeight + 0.55),
    body,
    false,
  );
  c.globalAlpha = 0.22;
  c.fillStyle = '#fff6e4';
  c.fillRect(chimneyX - chimneyWidth / 2, top + 0.25, Math.max(0.4, chimneyWidth * 0.24), chimneyHeight - 0.05);
  c.globalAlpha = 1;
  fillShapeInMapStyle(
    c,
    rectPath(c, chimneyX - chimneyWidth / 2 - 0.25, top - 0.42, chimneyWidth + 0.5, 0.62),
    lightenOrDarken(body, -0.2),
    false,
  );
  c.fillStyle = 'rgba(48,33,24,.5)';
  c.fillRect(chimneyX - chimneyWidth * 0.26, top - 0.3, chimneyWidth * 0.52, 0.24);
}
