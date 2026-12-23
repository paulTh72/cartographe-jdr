/**
 * field-tones
 * Les couleurs des champs de la carte du monde, une palette par style : des teintes voisines de celles de la
 * prairie, des collines et des forêts du style, pour que les parcelles se distinguent sans jurer avec la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';

/** Assombrissement d'une culture pour ses sillons, sur les cartes en couleur. */
const FURROW_DARKENING = -0.3;

/** Les couleurs et les traits des champs dans un style. */
export interface FieldTones {
  /** Une teinte par culture. */
  crops: string[];
  hedge: string;
  hedgeWidth: number;
  /** Encre des sillons ; sans elle, la culture en plus foncé. */
  ink?: string;
  furrowOpacity: number;
}

const WATERCOLOR_FIELDS: FieldTones = {
  crops: ['#c5cb86', '#d6cb8b', '#afc27b', '#dfcf94', '#c8bb7b', '#a2b873', '#d3bd86'],
  hedge: '#6d8450',
  hedgeWidth: 0.75,
  furrowOpacity: 0.5,
};

/** Palettes des autres styles, par identifiant de style. */
const FIELDS_BY_STYLE: Record<string, FieldTones> = {
  brigandine: {
    crops: ['#aeaeaa', '#9c9c99', '#b9b9b4', '#a4a4a0', '#939390', '#c2c2bd'],
    hedge: '#4c4c4a',
    hedgeWidth: 0.7,
    furrowOpacity: 0.42,
  },
  dnd_encre: {
    crops: ['#e7d8b0', '#dccb9d', '#efe5c8', '#d5c596', '#e4d2a0', '#dbd2ab'],
    hedge: '#241a12',
    hedgeWidth: 0.6,
    ink: '#241a12',
    furrowOpacity: 0.26,
  },
  dnd_atlas: {
    crops: ['#cfa950', '#bf9a49', '#b5a656', '#dab865', '#a69c50', '#c4a05a', '#98a052'],
    hedge: '#6f6a34',
    hedgeWidth: 0.8,
    furrowOpacity: 0.45,
  },
  pirate: {
    crops: ['#dcc487', '#d0b676', '#e8d8a5', '#c8ac6d', '#d9ba79', '#cdbd86'],
    hedge: '#3a2414',
    hedgeWidth: 0.6,
    ink: '#3a2414',
    furrowOpacity: 0.28,
  },
};

/** Les couleurs des champs dans le style courant. */
export function fieldTonesForCurrentStyle(): FieldTones {
  return FIELDS_BY_STYLE[activeMapStyle.current.id] ?? WATERCOLOR_FIELDS;
}

/** Couleur des sillons d'une culture. */
export function furrowColor(tones: FieldTones, crop: string): string {
  return tones.ink ?? lightenOrDarken(crop, FURROW_DARKENING);
}
