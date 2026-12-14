/**
 * legend-frame
 * Le cadre de la légende, habillé selon le style de la carte :
 * papier et encre du style, puis une bordure propre à chacun
 * (double filet, cadre noir épais, filets gravés, cadre peint et doré, parchemin déchiré).
 */
import { randomAt } from '../../core/utils/math.util.js';

/** Habillage de la légende pour un style de carte. */
export interface LegendLook {
  paper: string;
  ink: string;
  /** Couleur du titre « Légende ». */
  titleInk: string;
  titleFont: string;
  entryFont: string;
  border: 'double' | 'heavy' | 'engraved' | 'gilded' | 'torn';
}

/** Habillage de chaque style ; un style absent de la table prend celui de l'aquarelle. */
const LEGEND_LOOKS: Record<string, LegendLook> = {
  aquarelle: {
    paper: '#f3e7c8',
    ink: '#3a2c22',
    titleInk: '#3a2c22',
    titleFont: '600 {s}px Cinzel, serif',
    entryFont: 'italic {s}px "IM Fell English", serif',
    border: 'double',
  },
  brigandine: {
    paper: '#f4f4f2',
    ink: '#161616',
    titleInk: '#161616',
    titleFont: '700 {s}px Cinzel, serif',
    entryFont: '600 {s}px Cinzel, serif',
    border: 'heavy',
  },
  dnd_encre: {
    paper: '#ece0bf',
    ink: '#1e150e',
    titleInk: '#1e150e',
    titleFont: '{s}px "IM Fell English", serif',
    entryFont: 'italic {s}px "IM Fell English", serif',
    border: 'engraved',
  },
  dnd_atlas: {
    paper: '#efdcae',
    ink: '#3b2516',
    titleInk: '#3b2516',
    titleFont: '700 {s}px Cinzel, serif',
    entryFont: '600 {s}px Cinzel, serif',
    border: 'gilded',
  },
  pirate: {
    paper: '#ead7a4',
    ink: '#3a2414',
    titleInk: '#a8322a',
    titleFont: 'italic {s}px "IM Fell English", serif',
    entryFont: 'italic {s}px "IM Fell English", serif',
    border: 'torn',
  },
};

/** Épaisseur du filet extérieur des cadres simples. */
const OUTER_LINE_WIDTH = 1.2;
/** Épaisseur des filets fins (filet intérieur, bord du cadre peint). */
const THIN_LINE_WIDTH = 0.7;
/** Épaisseur du cadre noir du style Brigandine. */
const HEAVY_LINE_WIDTH = 3;
/** Couleurs du cadre peint des cartes peintes : bois sombre fileté d'or. */
const GILDED_WOOD = '#5a3820';
const GILDED_GOLD = '#d6a84a';
/** Décalage de l'ombre portée sous la légende. */
const SHADOW_OFFSET = 4;
/** Couleur de l'ombre portée. */
const SHADOW_COLOR = 'rgba(30,20,10,.18)';
/** Écart entre les deux filets des bordures doubles. */
const INNER_LINE_GAP = 4;
/** Côté des petits carrés aux coins du cadre gravé. */
const ENGRAVED_CORNER_SIZE = 7;
/** Largeur du cadre peint des cartes peintes. */
const GILDED_FRAME_WIDTH = 6;
/** Espacement des dents du bord déchiré (style pirate). */
const TORN_EDGE_STEP = 9;
/** Profondeur maximale des dents du bord déchiré. */
const TORN_EDGE_DEPTH = 3;
/** Graine du bord déchiré : toujours la même découpe. */
const TORN_EDGE_SEED = 31;

/** Habillage de la légende pour le style `styleId`. */
export function legendLookFor(styleId: string | undefined): LegendLook {
  return LEGEND_LOOKS[styleId || 'aquarelle'] || LEGEND_LOOKS.aquarelle;
}

/** Police du style à la taille `size`. */
export function fontAtSize(font: string, size: number): string {
  return font.replace('{s}', String(size));
}

/** Contour du papier déchiré : une dent irrégulière tous les quelques pas, toujours la même. */
function tornPaperPath(c: CanvasRenderingContext2D, width: number, height: number) {
  const tooth = (i: number, side: number) => (randomAt(i, side, TORN_EDGE_SEED) - 0.5) * 2 * TORN_EDGE_DEPTH;
  c.beginPath();
  c.moveTo(0, 0);
  for (let x = TORN_EDGE_STEP, i = 0; x < width; x += TORN_EDGE_STEP, i++) c.lineTo(x, tooth(i, 1));
  c.lineTo(width, 0);
  for (let y = TORN_EDGE_STEP, i = 0; y < height; y += TORN_EDGE_STEP, i++) c.lineTo(width + tooth(i, 2), y);
  c.lineTo(width, height);
  for (let x = width - TORN_EDGE_STEP, i = 0; x > 0; x -= TORN_EDGE_STEP, i++) c.lineTo(x, height + tooth(i, 3));
  c.lineTo(0, height);
  for (let y = height - TORN_EDGE_STEP, i = 0; y > 0; y -= TORN_EDGE_STEP, i++) c.lineTo(tooth(i, 4), y);
  c.closePath();
}

/** Forme du papier de la légende (rectangle, ou bord déchiré pour le style pirate). */
function paperPath(c: CanvasRenderingContext2D, look: LegendLook, width: number, height: number) {
  if (look.border === 'torn') tornPaperPath(c, width, height);
  else {
    c.beginPath();
    c.rect(0, 0, width, height);
  }
}

/** Petits carrés pleins aux quatre coins, comme sur les cartes gravées. */
function drawEngravedCorners(c: CanvasRenderingContext2D, look: LegendLook, width: number, height: number) {
  const size = ENGRAVED_CORNER_SIZE;
  c.fillStyle = look.ink;
  for (const [x, y] of [
    [0, 0],
    [width - size, 0],
    [0, height - size],
    [width - size, height - size],
  ]) {
    c.fillRect(x, y, size, size);
    c.fillStyle = look.paper;
    c.fillRect(x + 2, y + 2, size - 4, size - 4);
    c.fillStyle = look.ink;
    c.fillRect(x + size / 2 - 1, y + size / 2 - 1, 2, 2);
  }
}

/** Bordure propre au style, tracée par-dessus le papier. */
function drawBorder(c: CanvasRenderingContext2D, look: LegendLook, width: number, height: number) {
  c.strokeStyle = look.ink;
  const gap = INNER_LINE_GAP;
  if (look.border === 'heavy') {
    c.lineWidth = HEAVY_LINE_WIDTH;
    c.strokeRect(0, 0, width, height);
    c.lineWidth = THIN_LINE_WIDTH;
    c.strokeRect(gap, gap, width - 2 * gap, height - 2 * gap);
  } else if (look.border === 'gilded') {
    const inset = GILDED_FRAME_WIDTH / 2;
    c.lineWidth = GILDED_FRAME_WIDTH;
    c.strokeStyle = GILDED_WOOD;
    c.strokeRect(inset, inset, width - GILDED_FRAME_WIDTH, height - GILDED_FRAME_WIDTH);
    c.lineWidth = OUTER_LINE_WIDTH;
    c.strokeStyle = GILDED_GOLD;
    c.strokeRect(inset, inset, width - GILDED_FRAME_WIDTH, height - GILDED_FRAME_WIDTH);
    c.strokeStyle = look.ink;
    c.lineWidth = THIN_LINE_WIDTH;
    c.strokeRect(0, 0, width, height);
  } else if (look.border === 'torn') {
    c.lineWidth = OUTER_LINE_WIDTH;
    tornPaperPath(c, width, height);
    c.stroke();
  } else {
    c.lineWidth = OUTER_LINE_WIDTH;
    c.strokeRect(0, 0, width, height);
    c.lineWidth = THIN_LINE_WIDTH;
    c.strokeRect(gap, gap, width - 2 * gap, height - 2 * gap);
    if (look.border === 'engraved') drawEngravedCorners(c, look, width, height);
  }
}

/** Papier, ombre et bordure de la légende, dans un repère dont l'origine est son coin haut gauche. */
export function drawLegendFrame(c: CanvasRenderingContext2D, look: LegendLook, width: number, height: number) {
  c.save();
  c.translate(SHADOW_OFFSET, SHADOW_OFFSET);
  paperPath(c, look, width, height);
  c.fillStyle = SHADOW_COLOR;
  c.fill();
  c.restore();
  paperPath(c, look, width, height);
  c.fillStyle = look.paper;
  c.fill();
  drawBorder(c, look, width, height);
}
