/**
 * selection-inputs
 * Réglages de l'élément sélectionné (noms en `o-`) ou du tracé sélectionné (noms en `p-`).
 */
import { CITY_MARKS } from '../../../models/city-automation.model.js';
import type { MapItem, MapPath } from '../../../models/map.model.js';
import { setShapePointCount } from '../../../services/path-shape/path-shape-mode.service.js';
import type { PanelInputTable } from './panel-input.js';
import { editSelectedItem, setSelectedPathSinuosity } from './selection-actions.js';

/** Longueurs maximales d'un texte posé, du nom d'un lieu et de ses notes. */
const MAX_TEXT_LENGTH = 80;
const MAX_LABEL_LENGTH = 60;
const MAX_NOTE_LENGTH = 4000;
/** Noms posés automatiquement : retouchés à la main, ils sont gardés quand on les renomme tous. */
const AUTOMATIC_NAMES: unknown[] = ['range', CITY_MARKS.districtName, CITY_MARKS.suburb];

export const SELECTION_INPUTS: PanelInputTable = {
  'o-curve': ({ number }) => editSelectedItem((item) => (item.curve = number)),
  'o-text': ({ text }) => editSelectedItem((item) => rewriteText(item, text)),
  'o-label': ({ text }) => editSelectedItem((item) => (item.label = text.slice(0, MAX_LABEL_LENGTH))),
  'o-trade': ({ text }) => editSelectedItem((item) => (text ? (item.trade = text) : delete item.trade)),
  'o-note': ({ text }) => editSelectedItem((item) => (item.note = text.slice(0, MAX_NOTE_LENGTH))),
  'o-player-note': ({ text }) => editSelectedItem((item) => (item.playerNote = text.slice(0, MAX_NOTE_LENGTH))),
  'o-size': ({ number }) => editSelectedItem((item) => (item.size = number)),
  'o-rot': ({ number }) => editSelectedItem((item) => (item.r = (number * Math.PI) / 180)),
  'o-sc': ({ number }) => editSelectedItem((item) => (item.s = number / 100)),
  'o-span': ({ number }) => editSelectedItem((item) => (item.span = number / 100)),
  'p-w': ({ number }) => editSelectedItem((path) => setPathWidth(path, number / 100)),
  'p-sin': ({ number }) => setSelectedPathSinuosity(number),
  'p-shape-n': ({ number }) => setShapePointCount(number),
};

/** Change un texte posé sur la carte. */
function rewriteText(item: MapItem, text: string) {
  item.text = text.slice(0, MAX_TEXT_LENGTH);
  if (AUTOMATIC_NAMES.includes(item.auto)) item.hand = true;
}

/** Change l'épaisseur d'un tracé ; une rivière à largeur variable garde ses proportions. */
function setPathWidth(path: MapPath, width: number) {
  if (Array.isArray(path.wd)) {
    const ratio = width / (path.w || 1);
    path.wd = path.wd.map((pointWidth) => Math.round(pointWidth * ratio * 100) / 100);
  }
  path.w = width;
}
