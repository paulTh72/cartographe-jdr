/**
 * text.drawing
 * Textes (courbés) et étiquettes des lieux.
 * La taille du nom d'un lieu dit son rang : de la capitale, en lettres espacées, au hameau.
 */
import { TOWN_RANK, SETTLE } from '../models/asset.model.js';
import { activeMapStyle } from '../core/render-style.js';
import { INK } from '../core/constants.js';
import { appState } from '../core/state.js';
import { hexToRgb } from '../core/utils/color.util.js';
import type { MapItem } from '../models/map.model.js';

export const fontFor = (o) =>
  o.font === 'titre' ? `600 ${o.size}px Cinzel, serif` : `italic ${o.size}px "IM Fell English", serif`;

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
function placeLabelSize(place: MapItem, kind: string, exported: boolean): number {
  if (kind !== 'world') return CITY_LABEL_SIZE;
  const size = WORLD_LABEL_SIZE_BY_TYPE[place.t] ?? OTHER_WORLD_LABEL_SIZE,
    townScreenSize = WORLD_LABEL_SIZE_BY_TYPE.ville * appState.viewport.s;
  if (exported || townScreenSize >= MIN_READABLE_SCREEN_SIZE) return size;
  if (!MAJOR_PLACE_TYPES.includes(place.t) && townScreenSize < HIDE_MINOR_SCREEN_SIZE) return 0;
  // dézoomé, tous les noms grandissent ensemble pour rester lisibles sans perdre leur rang
  return (size * MIN_READABLE_SCREEN_SIZE) / townScreenSize;
}

/** Hauteur où s'écrit le nom : sous l'étoile ou le point des styles qui en ont, sinon sous l'icône. */
function placeLabelY(place: MapItem, iconRadius: number, kind: string, scale: number, size: number): number {
  const style = activeMapStyle.current,
    marked =
      (style.stars || style.dots) &&
      kind === 'world' &&
      SETTLE.includes(place.t) &&
      appState.currentMap.icons !== 'blason';
  if (marked) return place.y + ((style.dots ? 5 : 9) + (TOWN_RANK[place.t] ?? 2)) * scale + size * 0.35;
  return place.y + iconRadius * scale * 0.95 + size * 0.7;
}

/** Écrit le nom sur une plaque arrondie (style jeu de stratégie). */
function writeOnPlate(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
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
  c.fillStyle = label.col;
  c.fillText(text, x, y + size * 0.04);
}

/** Écrit le nom cerné d'un halo qui le détache du fond. */
function writeWithHalo(c: CanvasRenderingContext2D, text: string, x: number, y: number) {
  const label = activeMapStyle.current.label;
  c.strokeStyle = label.halo;
  c.lineWidth = label.haloW;
  c.strokeText(text, x, y);
  c.fillStyle = label.col;
  c.fillText(text, x, y);
}

/** Écrit le nom d'un lieu sous son icône, à une taille qui dit son rang. */
export function drawLabel(
  c: CanvasRenderingContext2D,
  place: MapItem,
  definition: { r: number },
  kind: string,
  scale: number,
  exported: boolean,
) {
  const size = placeLabelSize(place, kind, exported);
  if (!size) return;
  const label = activeMapStyle.current.label,
    capital = place.t === 'capitale';
  c.save();
  c.font = (capital ? label.cap : label.place).replace('{s}', String(size));
  // les capitales s'écrivent en lettres espacées, comme sur les cartes anciennes
  if ('letterSpacing' in c)
    c.letterSpacing = kind === 'world' && capital ? size * CAPITAL_LETTER_SPACING + 'px' : '0px';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const y = placeLabelY(place, definition.r, kind, scale, size);
  if (label.plate) writeOnPlate(c, place.label, place.x, y, size);
  else writeWithHalo(c, place.label, place.x, y);
  c.restore();
}

/** Écrit un texte libre (royaume, mer, montagnes…), droit ou courbé. */
export function drawText(c, o) {
  if (!o.text) return;
  c.save();
  c.translate(o.x, o.y);
  c.rotate(o.r || 0);
  c.font = fontFor(o);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const sp = o.font === 'titre' ? o.size * (activeMapStyle.current.textLight ? 0.38 : 0.12) : 0,
    chars = [...o.text],
    ws = chars.map((ch) => c.measureText(ch).width + sp),
    tot = ws.reduce((a, b) => a + b, 0) - sp,
    cv2 = (o.curve || 0) / 100,
    pl = [];
  let acc = 0;
  if (Math.abs(cv2) < 0.01) {
    for (let i = 0; i < chars.length; i++) {
      pl.push([acc + (ws[i] - sp) / 2 - tot / 2, 0, 0]);
      acc += ws[i];
    }
  } else {
    const A = cv2 * Math.PI * 0.9,
      R = tot / Math.abs(A),
      sg = Math.sign(A);
    for (let i = 0; i < chars.length; i++) {
      const th = (acc + (ws[i] - sp) / 2 - tot / 2) / R;
      pl.push([R * Math.sin(th), sg * R * (1 - Math.cos(th)) - (sg * R * (1 - Math.cos(A / 2))) / 2, sg * th]);
      acc += ws[i];
    }
  }
  // noir et blanc : titres (royaumes) en blanc cerné de noir, écritures à la plume (mers…) en noir
  const light = activeMapStyle.current.textLight && o.font === 'titre',
    dark = activeMapStyle.current.textLight && o.font !== 'titre';
  const col = light ? '#ffffff' : dark ? '#1e1e1e' : o.col || INK;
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
    for (let i = 0; i < chars.length; i++) {
      const [x, y, r] = pl[i];
      c.save();
      c.translate(x, y);
      c.rotate(r);
      pass ? c.fillText(chars[i], 0, 0) : c.strokeText(chars[i], 0, 0);
      c.restore();
    }
  c.restore();
}
