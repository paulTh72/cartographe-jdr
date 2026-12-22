/**
 * label-spacing.service
 * Dernière étape de la génération d'un monde ou d'une ville : les textes écrits sur la carte (royaume, mer,
 * montagnes, forêt, fleuves, quartiers) s'écartent des symboles, des noms de lieux et des autres textes qu'ils
 * touchent, vers la place libre la plus proche. Les noms des lieux, eux, se rangent à chaque dessin
 * (voir drawing/labels/place-label-layout).
 *
 * Étapes : 1. ce qu'il faut éviter (symboles, place prévue des noms de lieux) ; 2. les textes, les plus grands
 * d'abord ; 3. pour chacun, le plus petit déplacement qui le dégage, sinon celui qui le dégage le mieux.
 * Aucun tirage au hasard : l'étape ne change pas les autres tirages de la génération.
 */
import { withStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { round1 } from '../core/utils/math.util.js';
import type { MapData, MapItem } from '../models/map.model.js';
import { assetDefinition } from '../drawing/assets.js';
import { boxAround, freeTextBoxes, overlapArea, type LabelBox } from '../drawing/labels/label-boxes.js';
import { placeLabelSize, WIDE_TITLE_LETTER_SPACING } from '../drawing/text.drawing.js';
import { withTemporaryMap } from './rivers.service.js';

/** Part du rayon d'une icône qu'un texte ne doit pas recouvrir. */
const ICON_SOLID_SHARE = 0.9;
/** Écart laissé autour de chaque lettre, en part de la taille du texte, pour qu'il ne colle pas à ce qu'il évite. */
const TEXT_GAP_SHARE = 0.15;
/** Sur la carte du monde, symboles assez petits pour qu'un texte passe dessus sans gêne. */
const WORLD_ICONS_TEXTS_MAY_COVER = ['pont'];
/** Largeur moyenne d'une lettre d'un nom de lieu, en part de sa taille, pour prévoir sa place avant le dessin. */
const PLACE_LETTER_WIDTH = 0.55;
/** Hauteur prévue d'un nom de lieu, halo compris, en part de sa taille. */
const PLACE_LABEL_HEIGHT = 1.3;
/** Un texte se déplace par pas de cette part de sa taille… */
const SHIFT_STEP_SHARE = 0.5;
/** … d'au plus tant de pas le long de son axe, et tant en travers : plus loin, il ne nommerait plus sa zone. */
const MAX_STEPS_ALONG = 8;
const MAX_STEPS_ACROSS = 4;
/** Un pas en travers du texte compte comme tant de pas le long : un nom de fleuve glisse le long de son cours. */
const ACROSS_STEP_COST = 2;

/**
 * Écarte chaque texte de la carte `map`, monde ou ville, de ce qu'il recouvre.
 * Les textes sont mesurés dans le style de `map`, dont dépend l'écriture des noms.
 * `canMove` choisit les textes à déplacer : les autres restent en place, et sont évités.
 */
export function spreadNamesApart(map: MapData, canMove: (text: MapItem) => boolean = () => true) {
  withTemporaryMap(map, () => withStyle(map.style, () => spreadTextsOfCurrentMap(map, canMove)));
}

/** Les étapes 1 à 3 sur la carte en cours de génération. */
function spreadTextsOfCurrentMap(map: MapData, canMove: (text: MapItem) => boolean) {
  const measuring = document.createElement('canvas').getContext('2d'),
    obstacles = [...symbolBoxes(map.kind), ...plannedPlaceLabelBoxes(map.kind)],
    width = map.w * appState.cellSize,
    height = map.h * appState.cellSize,
    mapBox = boxAround(width / 2, height / 2, width, height);
  const texts = map.objs.filter((item) => item.t === 'text').sort((first, second) => second.size - first.size);
  for (const text of texts.filter((other) => !canMove(other))) obstacles.push(...widestTextBoxes(measuring, text));
  for (const text of texts.filter(canMove)) {
    moveTextToFreeSpot(measuring, text, obstacles, mapBox);
    obstacles.push(...widestTextBoxes(measuring, text));
  }
}

/**
 * Les symboles qu'un texte ne doit pas recouvrir : sur le monde, les icônes (lieux, navires, vagues, monstres…) ;
 * sur un plan de ville, que maisons et arbres couvrent, les lieux nommés seulement.
 */
function symbolBoxes(kind: string): LabelBox[] {
  const boxes: LabelBox[] = [];
  for (const item of appState.currentMap.objs) {
    const definition = item.t === 'text' ? null : assetDefinition(item.t, kind);
    if (!definition) continue;
    if (kind === 'world' ? WORLD_ICONS_TEXTS_MAY_COVER.includes(item.t) : !item.label) continue;
    const solidRadius = definition.r * (item.s || 1) * ICON_SOLID_SHARE;
    boxes.push(boxAround(item.x, item.y, solidRadius * 2, solidRadius * 2));
  }
  return boxes;
}

/** La place que prendra le nom de chaque lieu, écrit sous son icône (avant d'être déplacé au dessin). */
function plannedPlaceLabelBoxes(kind: string): LabelBox[] {
  const boxes: LabelBox[] = [];
  for (const place of appState.currentMap.objs) {
    const definition = place.t === 'text' || !place.label ? null : assetDefinition(place.t, kind);
    if (!definition) continue;
    const size = placeLabelSize(place, kind, true),
      y = place.y + definition.r * (place.s || 1) * 0.95 + size * 0.7;
    boxes.push(boxAround(place.x, y, place.label.length * size * PLACE_LETTER_WIDTH, size * PLACE_LABEL_HEIGHT));
  }
  return boxes;
}

/** Déplace le texte du plus petit pas qui le dégage de tout ; sinon, là où il recouvre le moins. */
function moveTextToFreeSpot(
  measuring: CanvasRenderingContext2D,
  text: MapItem,
  obstacles: LabelBox[],
  mapBox: LabelBox,
) {
  const startX = text.x,
    startY = text.y,
    step = text.size * SHIFT_STEP_SHARE,
    alongX = Math.cos(text.r || 0),
    alongY = Math.sin(text.r || 0);
  let bestX = startX,
    bestY = startY,
    bestCovered = Infinity;
  for (const [along, across] of shiftsByCost()) {
    text.x = round1(startX + (along * alongX - across * alongY) * step);
    text.y = round1(startY + (along * alongY + across * alongX) * step);
    const gap = text.size * TEXT_GAP_SHARE,
      spacedLetters = widestTextBoxes(measuring, text).map((letter) => inflateBox(letter, gap)),
      covered = coveredArea(spacedLetters, obstacles, mapBox);
    if (covered === 0) return;
    if (covered < bestCovered) {
      bestX = text.x;
      bestY = text.y;
      bestCovered = covered;
    }
  }
  text.x = bestX;
  text.y = bestY;
}

/** Les lettres du texte, titres écrits large : le style de la carte peut changer après la génération. */
function widestTextBoxes(measuring: CanvasRenderingContext2D, text: MapItem): LabelBox[] {
  return freeTextBoxes(measuring, text, WIDE_TITLE_LETTER_SPACING);
}

/** Le rectangle agrandi de `margin` de chaque côté. */
function inflateBox(box: LabelBox, margin: number): LabelBox {
  return { left: box.left - margin, top: box.top - margin, right: box.right + margin, bottom: box.bottom + margin };
}

/** Surface que les lettres recouvrent : obstacles touchés, et ce qui sortirait de la carte. */
function coveredArea(letterBoxes: LabelBox[], obstacles: LabelBox[], mapBox: LabelBox): number {
  let covered = 0;
  for (const letter of letterBoxes) {
    covered += (letter.right - letter.left) * (letter.bottom - letter.top) - overlapArea(letter, mapBox);
    for (const obstacle of obstacles) covered += overlapArea(letter, obstacle);
  }
  return covered;
}

/** Les déplacements possibles, en pas (le long, en travers), du moins coûteux au plus coûteux ; (0, 0) d'abord. */
function shiftsByCost(): [number, number][] {
  const shifts: [number, number][] = [];
  for (let along = -MAX_STEPS_ALONG; along <= MAX_STEPS_ALONG; along++)
    for (let across = -MAX_STEPS_ACROSS; across <= MAX_STEPS_ACROSS; across++) shifts.push([along, across]);
  const cost = ([along, across]: [number, number]) => Math.hypot(along, across * ACROSS_STEP_COST);
  return shifts.sort((first, second) => cost(first) - cost(second));
}
