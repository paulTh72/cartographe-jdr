/**
 * label-boxes
 * Encombrement des noms et des icônes sur la carte, en rectangles droits : la mise en page des noms
 * s'en sert pour savoir si un nom en touche un autre ou recouvre un symbole.
 * Un texte libre tourné ou courbé est couvert par un petit carré par lettre, qui suit sa forme.
 */
import { isNameShown } from '../name-groups.js';
import { appState } from '../../core/state.js';
import type { MapItem } from '../../models/map.model.js';
import { assetDefinition, iconScale } from '../assets.js';
import { fontFor, layOutTextGlyphs } from '../text.drawing.js';

/** Un rectangle droit, en unités de dessin. `owner` est l'élément qu'il couvre, s'il y en a un. */
export interface LabelBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  owner?: MapItem;
}

/** Part du rayon d'une icône qu'un nom ne doit pas recouvrir : le bord des dessins est souvent vide ou effacé. */
const ICON_SOLID_SHARE = 0.8;
/** Demi-côté du carré qui couvre une lettre d'un texte libre, en part de la taille du texte (halo compris). */
const GLYPH_HALF_SIZE = 0.5;
/** Sur la carte du monde, symboles assez petits pour qu'un nom passe dessus sans gêne. */
const WORLD_ICONS_NAMES_MAY_COVER = ['pont'];

/** Rectangle de centre (x, y), de largeur `width` et de hauteur `height`. */
export function boxAround(x: number, y: number, width: number, height: number, owner?: MapItem): LabelBox {
  return { left: x - width / 2, top: y - height / 2, right: x + width / 2, bottom: y + height / 2, owner };
}

/** Surface commune à deux rectangles (0 s'ils ne se touchent pas). */
export function overlapArea(first: LabelBox, second: LabelBox): number {
  const width = Math.min(first.right, second.right) - Math.max(first.left, second.left),
    height = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
  return width > 0 && height > 0 ? width * height : 0;
}

/** Rayon, à l'échelle de la carte, du symbole qui représente un lieu. */
export function placeSymbolRadius(place: MapItem, exported: boolean): number {
  const definition = assetDefinition(place.t),
    scale = iconScale(place, definition, exported);
  return definition.r * scale;
}

/**
 * Les symboles qu'un nom ne doit pas recouvrir. Sur la carte du monde, ce sont toutes les icônes (lieux, navires,
 * vagues, monstres, rose des vents…). Sur un plan de ville, maisons et arbres couvrent tout : seuls comptent
 * les lieux nommés.
 */
export function iconBoxes(kind: string, exported: boolean): LabelBox[] {
  const boxes: LabelBox[] = [];
  for (const item of appState.currentMap.objs) {
    if (item.t === 'text' || !assetDefinition(item.t)) continue;
    if (kind === 'world' ? WORLD_ICONS_NAMES_MAY_COVER.includes(item.t) : !item.label) continue;
    const solidRadius = placeSymbolRadius(item, exported) * ICON_SOLID_SHARE;
    boxes.push(boxAround(item.x, item.y, solidRadius * 2, solidRadius * 2, item));
  }
  return boxes;
}

/**
 * Les carrés qui couvrent les lettres d'un texte libre (royaume, mer, montagnes, rivière…).
 * `titleSpacing` force l'écart des lettres d'un titre, au lieu de celui du style de la carte.
 */
export function freeTextBoxes(c: CanvasRenderingContext2D, text: MapItem, titleSpacing?: number): LabelBox[] {
  if (!text.text) return [];
  c.save();
  c.font = fontFor(text);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  const glyphs = layOutTextGlyphs(c, text, titleSpacing);
  c.restore();
  const cosine = Math.cos(text.r || 0),
    sine = Math.sin(text.r || 0),
    side = text.size * GLYPH_HALF_SIZE * 2;
  return glyphs.map((glyph) =>
    boxAround(text.x + glyph.x * cosine - glyph.y * sine, text.y + glyph.x * sine + glyph.y * cosine, side, side, text),
  );
}

/** Les carrés des textes libres affichés sur la carte, si la couche des textes est affichée. */
export function allFreeTextBoxes(c: CanvasRenderingContext2D, textsShown: boolean): LabelBox[] {
  if (!textsShown) return [];
  return appState.currentMap.objs
    .filter((item) => item.t === 'text' && isNameShown(item))
    .flatMap((text) => freeTextBoxes(c, text));
}
