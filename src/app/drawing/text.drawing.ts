/**
 * text.drawing
 * Textes (courbés) et étiquettes des lieux.
 * Un nom prend la couleur de ce qu'il désigne (mer, forêt, montagnes…) selon la palette du style
 * (drawing/name-colors).
 * La taille du nom d'un lieu dit son rang : de la capitale, en lettres espacées, au hameau.
 * Les mesures des noms servent aussi à la mise en page qui les empêche de se chevaucher (drawing/labels/).
 */
import { TOWN_RANK, SETTLE } from '../models/asset.model.js';
import { activeMapStyle } from '../core/render-style.js';
import { INK } from '../core/constants.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import { LETTERINGS, type Lettering } from '../models/lettering.model.js';
import type { MapItem } from '../models/map.model.js';
import { placeNameKind, styleNameColor, textNameKind } from './name-colors.js';

/** Écriture des noms de la carte en cours : celle qu'elle a choisie, sinon celle de son style. */
export function activeLettering(): Lettering {
  return LETTERINGS[appState.currentMap?.lettering] ?? LETTERINGS[activeMapStyle.current.lettering];
}

/** Police d'un texte libre dans l'écriture de la carte : titre (royaume) ou écriture à la plume. */
export function fontFor(text: MapItem): string {
  const lettering = activeLettering();
  return (text.font === 'titre' ? lettering.title : lettering.script).replace('{s}', String(text.size));
}

const isLight = (h) => {
  const [r, g, b] = hexToRgb(h);
  return r * 0.3 + g * 0.59 + b * 0.11 > 150;
};

/**
 * Taille des noms de lieux du monde selon leur rang : on lit tout de suite si un lieu est une capitale
 * ou un hameau. Les noms de royaume, écrits en grand sur la carte, restent au-dessus de tous.
 */
const WORLD_LABEL_SIZE_BY_TYPE: Record<string, number> = {
  hameau: 8.5,
  village: 9.5,
  bourg: 11,
  ville: 12.5,
  grandeville: 14.5,
  capitale: 16.5,
};
/** Taille du nom des autres lieux du monde (château, ruines, tour…). */
const OTHER_WORLD_LABEL_SIZE = 11;
/** Taille des noms sur un plan de ville. */
const CITY_LABEL_SIZE = 10.5;
/** Écart entre les lettres d'une capitale, en part de la taille du nom. */
const CAPITAL_LETTER_SPACING = 0.14;
/** Sur l'écran, le nom d'une ville ne descend pas sous cette taille en pixels : les autres noms grandissent d'autant. */
const MIN_READABLE_SCREEN_SIZE = 9;
/** En dessous de cette taille à l'écran (pour une ville), les petits lieux ne sont plus nommés. */
const HIDE_MINOR_SCREEN_SIZE = 6;
/** Lieux dont le nom reste écrit même très dézoomé. */
const MAJOR_PLACE_TYPES = ['capitale', 'grandeville', 'ville'];

/** Taille du nom d'un lieu (en unités de dessin), ou 0 s'il est trop petit à l'écran pour être écrit. */
export function placeLabelSize(place: MapItem, kind: string, exported: boolean): number {
  if (kind !== 'world') return CITY_LABEL_SIZE;
  const size = WORLD_LABEL_SIZE_BY_TYPE[place.t] ?? OTHER_WORLD_LABEL_SIZE,
    townScreenSize = WORLD_LABEL_SIZE_BY_TYPE.ville * appState.viewport.s;
  if (exported || townScreenSize >= MIN_READABLE_SCREEN_SIZE) return size;
  if (!MAJOR_PLACE_TYPES.includes(place.t) && townScreenSize < HIDE_MINOR_SCREEN_SIZE) return 0;
  // dézoomé, tous les noms grandissent ensemble pour rester lisibles sans perdre leur rang
  return (size * MIN_READABLE_SCREEN_SIZE) / townScreenSize;
}

/** Vrai si le lieu est dessiné par une étoile ou un point (styles atlas et encre) plutôt que par son icône. */
export function isDrawnAsMarker(place: MapItem, kind: string): boolean {
  const style = activeMapStyle.current;
  return (
    !!(style.stars || style.dots) &&
    kind === 'world' &&
    SETTLE.includes(place.t) &&
    appState.currentMap.icons !== 'blason'
  );
}

/** Distance du centre de l'étoile ou du point au haut du nom écrit dessous, avant la mise à l'échelle. */
function markerLabelGap(place: MapItem): number {
  return (activeMapStyle.current.dots ? 5 : 9) + (TOWN_RANK[place.t] ?? 2);
}

/** Hauteur où s'écrit le nom : sous l'étoile ou le point des styles qui en ont, sinon sous l'icône. */
export function placeLabelY(place: MapItem, iconRadius: number, kind: string, scale: number, size: number): number {
  if (isDrawnAsMarker(place, kind)) return place.y + markerLabelGap(place) * scale + size * 0.35;
  return place.y + iconRadius * scale * 0.95 + size * 0.7;
}

/** Écrit le nom sur une plaque arrondie (style jeu de stratégie). */
function writeOnPlate(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  const label = activeMapStyle.current.label,
    width = c.measureText(text).width + size * 0.9,
    height = size * 1.35;
  c.beginPath();
  c.roundRect(x - width / 2, y - height / 2, width, height, height * 0.3);
  c.fillStyle = label.plate.fill;
  c.fill();
  c.strokeStyle = label.plate.stroke;
  c.lineWidth = Math.max(0.6, size * 0.08);
  c.stroke();
  c.fillStyle = color;
  c.fillText(text, x, y + size * 0.04);
}

/** Écrit le nom cerné d'un halo qui le détache du fond. */
function writeWithHalo(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  const label = activeMapStyle.current.label;
  c.strokeStyle = label.halo;
  c.lineWidth = label.haloW;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}

/** Hauteur d'un nom écrit avec un halo, en part de sa taille (halo non compris). */
const HALO_LABEL_HEIGHT = 1;
/** Hauteur d'une plaque, en part de la taille du nom ; sa largeur dépasse le nom de PLATE_EXTRA_WIDTH tailles. */
const PLATE_HEIGHT = 1.35;
const PLATE_EXTRA_WIDTH = 0.9;

/** Taille et encombrement du nom d'un lieu, halo ou plaque compris. */
export interface PlaceLabelMetrics {
  size: number;
  width: number;
  height: number;
}

/** Choisit sur `c` la police du nom d'un lieu, et l'espacement des lettres des capitales. */
function usePlaceLabelFont(c: CanvasRenderingContext2D, place: MapItem, kind: string, size: number) {
  const lettering = activeLettering(),
    capital = place.t === 'capitale';
  c.font = (capital ? lettering.cap : lettering.place).replace('{s}', String(size));
  // les capitales s'écrivent en lettres espacées, comme sur les cartes anciennes
  if ('letterSpacing' in c)
    c.letterSpacing = kind === 'world' && capital ? size * CAPITAL_LETTER_SPACING + 'px' : '0px';
}

/** Mesure le nom d'un lieu tel qu'il sera écrit, ou null s'il est trop petit à l'écran pour l'être. */
export function measurePlaceLabel(
  c: CanvasRenderingContext2D,
  place: MapItem,
  kind: string,
  exported: boolean,
): PlaceLabelMetrics | null {
  const size = placeLabelSize(place, kind, exported);
  if (!size) return null;
  const label = activeMapStyle.current.label;
  c.save();
  usePlaceLabelFont(c, place, kind, size);
  const textWidth = c.measureText(place.label).width;
  c.restore();
  if (label.plate) return { size, width: textWidth + size * PLATE_EXTRA_WIDTH, height: size * PLATE_HEIGHT };
  return { size, width: textWidth + label.haloW, height: size * HALO_LABEL_HEIGHT + label.haloW };
}

/**
 * Écrit le nom d'un lieu à une taille qui dit son rang, dans la couleur de son type : sous son icône,
 * ou à `position` (centre du nom) quand la mise en page des noms l'a déplacé vers une place libre.
 */
export function drawLabel(
  c: CanvasRenderingContext2D,
  place: MapItem,
  definition: { r: number },
  kind: string,
  scale: number,
  exported: boolean,
  position?: { x: number; y: number },
) {
  const size = placeLabelSize(place, kind, exported);
  if (!size) return;
  const label = activeMapStyle.current.label;
  c.save();
  usePlaceLabelFont(c, place, kind, size);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const x = position ? position.x : place.x,
    y = position ? position.y : placeLabelY(place, definition.r, kind, scale, size);
  // les lieux d'intérêt et le relief prennent la couleur de leur type ; les villes gardent l'encre du style
  const color = styleNameColor(placeNameKind(place, kind), isLight(label.col)) ?? label.col;
  if (label.plate) writeOnPlate(c, place.label, x, y, size, color);
  else writeWithHalo(c, place.label, x, y, color);
  c.restore();
}

/** Place d'une lettre d'un texte libre, par rapport au centre du texte avant sa rotation. */
export interface GlyphPlace {
  character: string;
  x: number;
  y: number;
  /** Rotation propre de la lettre, en radians, quand le texte est courbé. */
  angle: number;
}

/** Arc total d'un texte à la courbure maximale (100), en part de demi-tour. */
const FULL_CURVE_ARC = 0.9;

/** Écart entre les lettres d'un titre (royaume), en part de sa taille ; plus large dans les styles noir et blanc. */
const TITLE_LETTER_SPACING = 0.12;
export const WIDE_TITLE_LETTER_SPACING = 0.38;

/**
 * Place chaque lettre d'un texte libre, droit ou courbé. La police du texte doit être déjà choisie sur `c`.
 * `titleSpacing` force l'écart des lettres d'un titre, au lieu de celui du style de la carte ;
 * un texte à la plume s'écrit en lettres espacées s'il a un `letterSpacing` (golfes, détroits).
 */
export function layOutTextGlyphs(c: CanvasRenderingContext2D, text: MapItem, titleSpacing?: number): GlyphPlace[] {
  const styleTitleSpacing = activeMapStyle.current.textLight ? WIDE_TITLE_LETTER_SPACING : TITLE_LETTER_SPACING,
    spacing = text.size * (text.font === 'titre' ? (titleSpacing ?? styleTitleSpacing) : text.letterSpacing || 0),
    characters = [...text.text],
    advances = characters.map((character) => c.measureText(character).width + spacing),
    totalWidth = advances.reduce((sum, advance) => sum + advance, 0) - spacing,
    curve = (text.curve || 0) / 100,
    glyphs: GlyphPlace[] = [];
  let travelled = 0;
  for (let i = 0; i < characters.length; i++) {
    const along = travelled + (advances[i] - spacing) / 2 - totalWidth / 2;
    travelled += advances[i];
    if (Math.abs(curve) < 0.01) {
      glyphs.push({ character: characters[i], x: along, y: 0, angle: 0 });
      continue;
    }
    // la courbe est un arc de cercle ; le texte reste centré sur la hauteur de l'arc
    const arc = curve * Math.PI * FULL_CURVE_ARC,
      radius = totalWidth / Math.abs(arc),
      side = Math.sign(arc),
      theta = along / radius;
    glyphs.push({
      character: characters[i],
      x: radius * Math.sin(theta),
      y: side * radius * (1 - Math.cos(theta)) - (side * radius * (1 - Math.cos(arc / 2))) / 2,
      angle: side * theta,
    });
  }
  return glyphs;
}

/** Écrit un texte libre (royaume, mer, montagnes…), droit ou courbé. */
export function drawText(c: CanvasRenderingContext2D, o: MapItem) {
  if (!o.text) return;
  c.save();
  c.translate(o.x, o.y);
  c.rotate(o.r || 0);
  c.font = fontFor(o);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const glyphs = layOutTextGlyphs(c, o);
  // un nom généré prend la couleur de son type dans la palette du style ;
  // sinon, en noir et blanc : titres (royaumes) en blanc cerné de noir, écritures à la plume (mers…) en noir
  const light = activeMapStyle.current.textLight && o.font === 'titre',
    dark = activeMapStyle.current.textLight && o.font !== 'titre';
  const col = styleNameColor(textNameKind(o), light) ?? (light ? '#ffffff' : dark ? '#1e1e1e' : o.col || INK);
  c.strokeStyle = light
    ? 'rgba(24,24,24,.9)'
    : dark
      ? 'rgba(255,255,255,.9)'
      : isLight(col)
        ? 'rgba(30,25,20,.6)'
        : 'rgba(250,244,230,.85)';
  c.lineWidth = Math.max(2, o.size * 0.22);
  c.fillStyle = col;
  for (const pass of [0, 1])
    for (const glyph of glyphs) {
      c.save();
      c.translate(glyph.x, glyph.y);
      c.rotate(glyph.angle);
      pass ? c.fillText(glyph.character, 0, 0) : c.strokeText(glyph.character, 0, 0);
      c.restore();
    }
  c.restore();
}
