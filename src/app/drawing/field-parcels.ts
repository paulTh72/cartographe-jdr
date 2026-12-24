/**
 * field-parcels
 * Les champs cultivés d'un plan de ville (ceux du monde : world-fields/) : un maillage de parcelles irrégulières
 * qui partagent leurs bords, chacune avec ses sillons (ou son herbe de pâture), sa haie et parfois un arbre.
 * Les couleurs suivent le style de la carte : cultures dorées et vertes en couleur, tons de parchemin et
 * traits d'encre sur les cartes à l'encre.
 */
import { activeMapStyle } from '../core/render-style.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { randomAt } from '../core/utils/math.util.js';
import { wTree } from './terrain-decor.js';

/** Écart maximal des sommets du maillage des parcelles (unités de décor : une case = 16). */
const VERTEX_JITTER = 5.5;
/** Taille d'une parcelle, en unités de décor. */
const PARCEL_SIZE = 16;
/** Part des parcelles laissées en pâture, et des sommets intérieurs plantés d'un arbre de haie. */
const PASTURE_SHARE = 0.18;
const HEDGE_TREE_SHARE = 0.16;
/** Écart des sillons : au moins tant, plus jusqu'à tant au hasard. */
const FURROW_GAP = 2.4;
const FURROW_GAP_SPREAD = 1.2;

/** Les couleurs et les traits d'un style pour les champs. */
interface FieldTones {
  crops: string[];
  pasture: string;
  fillOpacity: number;
  /** Couleur des sillons pour une culture donnée. */
  furrow: (crop: string) => string;
  furrowOpacity: number;
  furrowWidth: number;
  /** Petites touches d'herbe des pâtures. */
  pastureDots: string;
  hedge: string;
  hedgeOpacity: number;
  hedgeWidth: number;
  hedgeTrees: string[];
}

/** Les champs des cartes en couleur (aquarelle, atlas, brigandine). */
const COLOR_FIELD_TONES: FieldTones = {
  crops: ['#d7c67c', '#c9b462', '#b9c27a', '#dcb866', '#cfc98a', '#a9bf78', '#c7a86a', '#e0cf8a'],
  pasture: '#a9c27e',
  fillOpacity: 0.78,
  furrow: (crop) => lightenOrDarken(crop, -0.32),
  furrowOpacity: 0.5,
  furrowWidth: 0.55,
  pastureDots: 'rgba(90,120,60,.45)',
  hedge: '#6b8a4a',
  hedgeOpacity: 0.55,
  hedgeWidth: 0.9,
  hedgeTrees: ['#5f8f4c', '#6e9c55', '#4f7f45'],
};

/** Encre brune du pirate, encre noire des autres cartes à l'encre. */
const PIRATE_INK = '#3a2414';
const BLACK_INK = '#241a12';

/** Champs d'une carte à l'encre : tons de parchemin, sillons légers, haies à l'encre `ink`. */
function inkFieldTones(ink: string): FieldTones {
  const crops = ['#ebdcb2', '#e2cf9e', '#e7d6a8', '#d9c491', '#eee0bc'];
  return {
    crops,
    pasture: crops[0],
    fillOpacity: 0.55,
    furrow: () => ink,
    furrowOpacity: 0.3,
    furrowWidth: 0.45,
    pastureDots: ink,
    hedge: ink,
    hedgeOpacity: 0.65,
    hedgeWidth: 0.7,
    hedgeTrees: crops,
  };
}

/** Les tons des champs dans le style courant. */
function fieldTonesForCurrentStyle(): FieldTones {
  const style = activeMapStyle.current;
  if (style.icon !== 'ink') return COLOR_FIELD_TONES;
  return inkFieldTones(style.id === 'pirate' ? PIRATE_INK : BLACK_INK);
}

/** Sommet (i, j) du maillage des parcelles, décalé au hasard mais partagé entre voisins. */
function fieldVertex(i: number, j: number): [number, number] {
  return [
    i * PARCEL_SIZE + (randomAt(i, j, 61) - 0.5) * 2 * VERTEX_JITTER,
    j * PARCEL_SIZE + (randomAt(i, j, 62) - 0.5) * 2 * VERTEX_JITTER,
  ];
}

/** Les coins de la parcelle, son centre et, pour chaque coin, combien de parcelles cultivées le touchent. */
export interface ParcelShape {
  corners: [number, number][];
  rounded: number[][];
  touching: number[];
  centerX: number;
  centerY: number;
}

/** Calcule la forme d'une parcelle : en bordure de zone cultivée, ses coins rentrent pour casser l'escalier. */
export function parcelShape(column: number, row: number, isField: (i: number, j: number) => boolean): ParcelShape {
  const corners = [
    fieldVertex(column, row),
    fieldVertex(column + 1, row),
    fieldVertex(column + 1, row + 1),
    fieldVertex(column, row + 1),
  ];
  const touch = (i: number, j: number) =>
    +isField(i - 1, j - 1) + +isField(i, j - 1) + +isField(i - 1, j) + +isField(i, j);
  const touching = [touch(column, row), touch(column + 1, row), touch(column + 1, row + 1), touch(column, row + 1)];
  const centerX = (corners[0][0] + corners[1][0] + corners[2][0] + corners[3][0]) / 4,
    centerY = (corners[0][1] + corners[1][1] + corners[2][1] + corners[3][1]) / 4;
  const rounded = corners.map(([x, y], k) => {
    if (touching[k] >= 3) return [x, y];
    const pull = touching[k] === 1 ? 0.2 : 0.1;
    return [x + (centerX - x) * pull, y + (centerY - y) * pull];
  });
  return { corners, rounded, touching, centerX, centerY };
}

/** Trace le contour de la parcelle : anguleux à l'intérieur de la zone cultivée, arrondi au bord. */
function traceParcel(c: CanvasRenderingContext2D, shape: ParcelShape) {
  const { rounded, touching } = shape,
    middle = (k: number) => [
      (rounded[k][0] + rounded[(k + 1) % 4][0]) / 2,
      (rounded[k][1] + rounded[(k + 1) % 4][1]) / 2,
    ];
  c.beginPath();
  const start = middle(3);
  c.moveTo(start[0], start[1]);
  for (let k = 0; k < 4; k++) {
    const next = middle(k);
    if (touching[k] >= 2) {
      c.lineTo(rounded[k][0], rounded[k][1]);
      c.lineTo(next[0], next[1]);
    } else c.quadraticCurveTo(rounded[k][0], rounded[k][1], next[0], next[1]);
  }
  c.closePath();
}

/** Sillons parallèles à l'un des bords de la parcelle. */
function drawFurrows(
  c: CanvasRenderingContext2D,
  tones: FieldTones,
  shape: ParcelShape,
  crop: string,
  column: number,
  row: number,
) {
  const edge = randomAt(column, row, 65) < 0.5 ? 0 : 1,
    angle = Math.atan2(
      shape.corners[edge + 1][1] - shape.corners[edge][1],
      shape.corners[edge + 1][0] - shape.corners[edge][0],
    ),
    alongX = Math.cos(angle),
    alongY = Math.sin(angle),
    gap = FURROW_GAP + randomAt(column, row, 66) * FURROW_GAP_SPREAD;
  c.globalAlpha = tones.furrowOpacity;
  c.strokeStyle = tones.furrow(crop);
  c.lineWidth = tones.furrowWidth;
  c.beginPath();
  for (let offset = -15; offset <= 15; offset += gap) {
    const x = shape.centerX - alongY * offset,
      y = shape.centerY + alongX * offset;
    c.moveTo(x - alongX * PARCEL_SIZE, y - alongY * PARCEL_SIZE);
    c.lineTo(x + alongX * PARCEL_SIZE, y + alongY * PARCEL_SIZE);
  }
  c.stroke();
}

/** Quelques touches d'herbe dans une pâture. */
function drawPastureDots(
  c: CanvasRenderingContext2D,
  tones: FieldTones,
  shape: ParcelShape,
  column: number,
  row: number,
) {
  c.fillStyle = tones.pastureDots;
  for (let k = 0; k < 4; k++)
    c.fillRect(
      shape.centerX + (randomAt(column, row, 70 + k) - 0.5) * 12,
      shape.centerY + (randomAt(column, row, 80 + k) - 0.5) * 12,
      1,
      1,
    );
}

/**
 * Dessine la parcelle (column, row) : un quadrilatère irrégulier qui partage ses bords avec ses voisines (pas
 * d'interstice), arrondi en bordure de zone cultivée, avec sillons dans une direction propre, haie et quelques arbres.
 */
export function drawFieldParcel(
  c: CanvasRenderingContext2D,
  column: number,
  row: number,
  isField: (i: number, j: number) => boolean,
) {
  const tones = fieldTonesForCurrentStyle(),
    shape = parcelShape(column, row, isField),
    crop = tones.crops[(randomAt(column, row, 63) * tones.crops.length) | 0],
    pasture = randomAt(column, row, 64) < PASTURE_SHARE;
  c.globalAlpha = tones.fillOpacity;
  c.fillStyle = pasture ? tones.pasture : crop;
  traceParcel(c, shape);
  c.fill();
  c.globalAlpha = 1;
  c.save();
  traceParcel(c, shape);
  c.clip();
  if (pasture) drawPastureDots(c, tones, shape, column, row);
  else drawFurrows(c, tones, shape, crop, column, row);
  c.restore();
  c.globalAlpha = tones.hedgeOpacity;
  c.strokeStyle = tones.hedge;
  c.lineWidth = tones.hedgeWidth;
  traceParcel(c, shape);
  c.stroke();
  c.globalAlpha = 1;
  // arbres de haie, posés sur les sommets (chacun dessiné une seule fois)
  if (shape.touching[0] === 4 && randomAt(column, row, 67) < HEDGE_TREE_SHARE) {
    const treeColor = tones.hedgeTrees[(randomAt(column, row, 69) * 3) | 0] ?? tones.hedgeTrees[0];
    wTree(c, shape.corners[0][0], shape.corners[0][1], 2.2 + randomAt(column, row, 68), treeColor);
  }
}
