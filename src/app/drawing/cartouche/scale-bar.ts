/**
 * scale-bar
 * L'échelle graduée, en bas à gauche de la carte, habillée selon le style de la carte
 * et écrite dans l'écriture des noms de la carte.
 * Étapes : choisir une distance ronde, dessiner le fond du style, les segments alternés,
 * les graduations, puis les nombres et l'unité.
 * La longueur de la barre suit la carte ; seuls l'épaisseur, les textes et le fond grandissent avec elle.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { Lettering } from '../../models/lettering.model.js';
import { activeLettering } from '../text.drawing.js';
import { cartoucheLookFor, type CartoucheLook, type ScaleBarShape } from './cartouche-looks.js';
import { drawEngravedPanel, drawPlaqueFrame, PAINTED_COLORS } from './cartouche-frames.js';
import { hatchCurrentPath, penWidth, scorchCurrentPathEdges, traceTornRectangle } from './cartouche-ornaments.js';
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { drawScrollFrame } from './cartouche-scrolls.js';

/** Distances rondes proposées pour la barre. */
const ROUND_DISTANCES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
/** Longueur sur la carte d'une case, pour laquelle est donnée la distance réglée. */
const UNITS_PER_DISTANCE_STEP = 16;
/** La barre mesure au moins cette part de la largeur de la carte. */
const MIN_BAR_SHARE_OF_WIDTH = 0.12;
/** Nombre de grands segments de la barre. */
const MAIN_SEGMENT_COUNT = 4;
/** Taille des nombres et de l'unité. */
const NUMBER_SIZE = 11;
const UNIT_SIZE = 10;
/** Marges du fond autour de la barre et de ses textes. */
const PANEL_PADDING_X = 16;
const PANEL_TOP = -19;
const PANEL_BOTTOM_BELOW_BAR = 17;
/** Hauteur des grandes graduations au-dessus de la barre. */
const TICK_HEIGHT = 3.5;
/** Place en plus autour de la barre : cadres épais, rouleaux, compas du pirate au-dessus de la règle. */
const PANEL_EXTRA_ROOM: Record<ScaleBarShape, { top: number; bottom: number; sides: number; right?: number }> = {
  washed: { top: 2, bottom: 2, sides: 10 },
  checker: { top: 0, bottom: 0, sides: 0 },
  engraved: { top: 5, bottom: 5, sides: 4 },
  painted: { top: 6, bottom: 6, sides: 4 },
  ruler: { top: 22, bottom: 0, sides: 0, right: 38 },
};
/** Graine du bord déchiré du fond pirate. */
const TORN_PANEL_SEED = 73;

/** Dessin de la barre pour chaque forme : hauteur, lignes, sous-segments du premier segment. */
const BAR_SHAPES: Record<ScaleBarShape, { height: number; rows: number; subdivisions: number }> = {
  washed: { height: 6, rows: 1, subdivisions: 2 },
  checker: { height: 7, rows: 2, subdivisions: 4 },
  engraved: { height: 6, rows: 2, subdivisions: 5 },
  painted: { height: 7, rows: 1, subdivisions: 2 },
  ruler: { height: 5, rows: 1, subdivisions: 2 },
};

/** Une échelle à dessiner : distance ronde, unité, et longueur de la barre dans le repère de l'échelle. */
interface ScaleBar {
  distance: number;
  unit: string;
  length: number;
  look: CartoucheLook;
  lettering: Lettering;
}

/** Plus petite distance ronde dont la barre fait au moins une part de la largeur de la carte. */
function chooseRoundDistance(distancePerStep: number, mapWidth: number): number {
  for (const distance of ROUND_DISTANCES)
    if ((distance / distancePerStep) * UNITS_PER_DISTANCE_STEP >= mapWidth * MIN_BAR_SHARE_OF_WIDTH) return distance;
  return ROUND_DISTANCES[ROUND_DISTANCES.length - 1];
}

/** Bords des segments : le premier grand segment est coupé en `subdivisions` petits. */
function segmentEdges(length: number, subdivisions: number): number[] {
  const main = length / MAIN_SEGMENT_COUNT,
    edges: number[] = [];
  for (let i = 0; i < subdivisions; i++) edges.push((main * i) / subdivisions);
  for (let i = 1; i <= MAIN_SEGMENT_COUNT; i++) edges.push(main * i);
  return edges;
}

/** Fond net du style Brigandine : papier blanc, cadre noir épais et filet fin. */
function drawHeavyPanel(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  c.fillStyle = look.paper;
  c.fillRect(0, 0, width, height);
  c.strokeStyle = look.ink;
  c.lineWidth = 2.4;
  c.strokeRect(0, 0, width, height);
  c.lineWidth = 0.7;
  c.strokeRect(3, 3, width - 6, height - 6);
}

/** Bout de parchemin déchiré et roussi du pirate, ombré de hachures. */
function drawTornPanel(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  c.save();
  c.translate(3, 3);
  traceTornRectangle(c, width, height, 7, 1.8, TORN_PANEL_SEED);
  hatchCurrentPath(c, 0, 0, width + 3, height + 3, look.ink);
  c.restore();
  traceTornRectangle(c, width, height, 7, 1.8, TORN_PANEL_SEED);
  c.fillStyle = look.paper;
  c.fill();
  scorchCurrentPathEdges(c, 4);
  c.strokeStyle = look.ink;
  c.lineWidth = 0.9;
  c.stroke();
}

/** Fond de l'échelle selon le style, autour de la barre (dont le coin haut gauche est l'origine). */
function drawScalePanel(c: CanvasRenderingContext2D, bar: ScaleBar) {
  const shape = bar.look.scaleBar,
    room = PANEL_EXTRA_ROOM[shape],
    top = PANEL_TOP - room.top,
    bottom = BAR_SHAPES[shape].height + PANEL_BOTTOM_BELOW_BAR + room.bottom,
    padding = PANEL_PADDING_X + room.sides,
    width = bar.length + 2 * padding + (room.right || 0),
    height = bottom - top;
  c.save();
  c.translate(-padding, top);
  if (shape === 'washed') drawScrollFrame(c, bar.look, width, height, false);
  else if (shape === 'checker') drawHeavyPanel(c, bar.look, width, height);
  else if (shape === 'engraved') drawEngravedPanel(c, bar.look, width, height);
  else if (shape === 'painted') drawPlaqueFrame(c, bar.look, width, height);
  else drawTornPanel(c, bar.look, width, height);
  c.restore();
}

/** Remplit un segment de la barre, plein ou clair, selon la forme de l'échelle. */
function fillSegment(
  c: CanvasRenderingContext2D,
  bar: ScaleBar,
  x: number,
  y: number,
  width: number,
  height: number,
  dark: boolean,
) {
  const look = bar.look,
    shape = look.scaleBar;
  if (shape === 'painted') {
    const paint = c.createLinearGradient(0, y, 0, y + height);
    paint.addColorStop(0, dark ? PAINTED_COLORS.woodLight : PAINTED_COLORS.goldLight);
    paint.addColorStop(1, dark ? PAINTED_COLORS.woodDark : PAINTED_COLORS.gold);
    c.fillStyle = paint;
    c.fillRect(x, y, width, height);
    return;
  }
  c.fillStyle = look.paper;
  c.fillRect(x, y, width, height);
  if (!dark) return;
  if (shape === 'ruler') {
    c.beginPath();
    c.rect(x, y, width, height);
    hatchCurrentPath(c, x, y, x + width, y + height, look.barInk);
    return;
  }
  c.globalAlpha = shape === 'washed' ? 0.78 : 1;
  c.fillStyle = look.barInk;
  c.fillRect(x, y, width, height);
  c.globalAlpha = 1;
}

/** Segments alternés de la barre, sur une ou deux lignes décalées, puis leur contour. */
function drawSegments(c: CanvasRenderingContext2D, bar: ScaleBar) {
  const shape = BAR_SHAPES[bar.look.scaleBar],
    edges = segmentEdges(bar.length, shape.subdivisions),
    rowHeight = shape.height / shape.rows;
  if (bar.look.scaleBar === 'painted') {
    c.fillStyle = 'rgba(30,18,8,.4)';
    c.fillRect(1.5, 1.5, bar.length, shape.height);
  }
  for (let row = 0; row < shape.rows; row++)
    for (let i = 0; i < edges.length - 1; i++)
      fillSegment(c, bar, edges[i], row * rowHeight, edges[i + 1] - edges[i], rowHeight, (i + row) % 2 === 0);
  if (bar.look.scaleBar === 'washed') {
    c.fillStyle = bar.look.paperLight;
    c.globalAlpha = 0.45;
    c.fillRect(0, 0.6, bar.length, 1);
    c.globalAlpha = 1;
  }
  c.strokeStyle = bar.look.scaleBar === 'painted' ? PAINTED_COLORS.woodDark : bar.look.ink;
  c.lineWidth = bar.look.scaleBar === 'checker' ? 1.4 : 0.8;
  c.strokeRect(0, 0, bar.length, shape.height);
  if (shape.rows === 2) {
    c.lineWidth = 0.5;
    c.beginPath();
    c.moveTo(0, rowHeight);
    c.lineTo(bar.length, rowHeight);
    c.stroke();
  }
}

/** Graduations à la plume : grandes aux bouts et au milieu, moyennes aux quarts, petites sur le premier segment. */
function drawTicks(c: CanvasRenderingContext2D, bar: ScaleBar) {
  const shape = BAR_SHAPES[bar.look.scaleBar],
    main = bar.length / MAIN_SEGMENT_COUNT,
    color = bar.look.scaleBar === 'painted' ? PAINTED_COLORS.woodDark : bar.look.ink,
    tick = (x: number, height: number, width: number) =>
      taperedStroke(
        c,
        [
          [x, 0],
          [x, -height],
        ],
        (t) => width * (1 - t * 0.7),
        color,
        2,
      );
  for (let i = 0; i <= MAIN_SEGMENT_COUNT; i++) tick(i * main, i % 2 === 0 ? TICK_HEIGHT * 1.5 : TICK_HEIGHT, 0.9);
  for (let i = 1; i < shape.subdivisions; i++) tick((main * i) / shape.subdivisions, TICK_HEIGHT * 0.6, 0.6);
  if (bar.look.scaleBar !== 'ruler') return;
  for (let i = 0; i < MAIN_SEGMENT_COUNT * 2; i++)
    taperedStroke(
      c,
      [
        [(main * (i + 0.5)) / 2, shape.height],
        [(main * (i + 0.5)) / 2, shape.height + 2],
      ],
      () => 0.5,
      color,
      2,
    );
}

/** Écrit un nombre rond sans décimales inutiles. */
const formatDistance = (distance: number) => String(Math.round(distance * 100) / 100);

/**
 * Nombres au-dessus de la barre (0, moitié, total) et unité au-dessous.
 * Sur la règle du pirate, le compas prend le dessus : les nombres passent dessous, l'unité au bout.
 */
function drawScaleLabels(c: CanvasRenderingContext2D, bar: ScaleBar) {
  const height = BAR_SHAPES[bar.look.scaleBar].height,
    ruler = bar.look.scaleBar === 'ruler',
    numberY = ruler ? height + 3 : -TICK_HEIGHT * 1.5 - 1.5;
  c.font = bar.lettering.place.replace('{s}', String(NUMBER_SIZE));
  c.fillStyle = bar.look.ink;
  c.textAlign = 'center';
  c.textBaseline = ruler ? 'top' : 'bottom';
  c.fillText('0', 0, numberY);
  c.fillText(formatDistance(bar.distance / 2), bar.length / 2, numberY);
  c.fillText(formatDistance(bar.distance), bar.length, numberY);
  c.font = bar.lettering.cap.replace('{s}', String(UNIT_SIZE));
  c.fillStyle = bar.look.titleInk;
  if (ruler) {
    // au bout de la règle, l'unité garde la police des nombres : une écriture cursive y serait illisible
    c.font = bar.lettering.place.replace('{s}', String(NUMBER_SIZE));
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(bar.unit, bar.length + 7, height / 2);
  } else {
    c.textBaseline = 'top';
    c.fillText(bar.unit, bar.length / 2, height + 4);
  }
}

/** Hauteur de la charnière du compas au-dessus de la règle, et son rayon. */
const DIVIDERS_HINGE_HEIGHT = 34;
const DIVIDERS_HINGE_RADIUS = 3;

/** Une branche du compas, de la charnière à sa pointe posée sur la règle, avec son reflet. */
function drawDividerLeg(c: CanvasRenderingContext2D, bar: ScaleBar, hinge: Point, tipX: number) {
  const [hingeX, hingeY] = hinge,
    middle: Point = [(hingeX + tipX) / 2, hingeY / 2];
  taperedStroke(c, [hinge, [middle[0], middle[1] - 0.5], [tipX, -1]], (t) => 3 * (1 - t) + 0.3, bar.look.ink, 6);
  taperedStroke(c, [[hingeX + (tipX - hingeX) * 0.15, hingeY * 0.85], middle], penWidth(0.9), bar.look.paperLight, 4);
}

/** Compas à pointes sèches posé sur le premier segment de la règle, comme sur les cartes marines. */
function drawDividers(c: CanvasRenderingContext2D, bar: ScaleBar) {
  const span = bar.length / MAIN_SEGMENT_COUNT,
    hinge: Point = [span / 2, -DIVIDERS_HINGE_HEIGHT];
  for (const tipX of [0, span]) drawDividerLeg(c, bar, hinge, tipX);
  c.beginPath();
  c.arc(hinge[0], hinge[1], DIVIDERS_HINGE_RADIUS, 0, Math.PI * 2);
  c.fillStyle = bar.look.paperShade;
  c.fill();
  c.strokeStyle = bar.look.ink;
  c.lineWidth = 0.9;
  c.stroke();
  const handleTop: Point = [hinge[0] + 0.6, hinge[1] - DIVIDERS_HINGE_RADIUS - 5];
  taperedStroke(c, [[hinge[0], hinge[1] - DIVIDERS_HINGE_RADIUS], handleTop], penWidth(1.6), bar.look.ink, 3);
}

/**
 * Dessine l'échelle graduée dans le coin bas gauche, à `margin` du bord.
 * `distancePerStep` : la distance réglée dans la mise en page pour une case de la carte.
 */
export function drawScaleBar(
  c: CanvasRenderingContext2D,
  distancePerStep: number,
  unit: string,
  map: { width: number; height: number; scale: number; margin: number },
) {
  const look = cartoucheLookFor(activeMapStyle.current.id),
    distance = chooseRoundDistance(distancePerStep, map.width),
    barLength = (distance / distancePerStep) * UNITS_PER_DISTANCE_STEP,
    bar: ScaleBar = { distance, unit, length: barLength / map.scale, look, lettering: activeLettering() },
    bottomRoom = BAR_SHAPES[look.scaleBar].height + PANEL_BOTTOM_BELOW_BAR + PANEL_EXTRA_ROOM[look.scaleBar].bottom + 6;
  c.save();
  c.translate(
    map.margin + (PANEL_PADDING_X + PANEL_EXTRA_ROOM[look.scaleBar].sides + 8) * map.scale,
    map.height - map.margin - bottomRoom * map.scale,
  );
  c.scale(map.scale, map.scale);
  drawScalePanel(c, bar);
  drawSegments(c, bar);
  drawTicks(c, bar);
  if (look.scaleBar === 'ruler') drawDividers(c, bar);
  drawScaleLabels(c, bar);
  c.restore();
}
