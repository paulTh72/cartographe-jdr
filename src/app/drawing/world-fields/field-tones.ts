/**
 * field-tones
 * Les couleurs des champs dans les styles en couleur (flat-crops) : des teintes voisines de celles de la prairie, des
 * collines et des forêts du style, pour que les parcelles se distinguent sans jurer avec la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { lightenOrDarken } from '../../core/utils/color.util.js';

/** Assombrissement d'une culture pour ses sillons. */
const FURROW_DARKENING = -0.3;

/** Les couleurs et les traits des champs dans un style en couleur. */
export interface FieldTones {
  /** Une teinte par culture. */
  crops: string[];
  hedge: string;
  hedgeWidth: number;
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
  dnd_atlas: {
    crops: ['#cfa950', '#bf9a49', '#b5a656', '#dab865', '#a69c50', '#c4a05a', '#98a052'],
    hedge: '#6f6a34',
    hedgeWidth: 0.8,
    furrowOpacity: 0.45,
  },
};

/** Les couleurs des champs dans le style courant ; celles de l'aquarelle s'il n'en a pas. */
export function fieldTonesForCurrentStyle(): FieldTones {
  return FIELDS_BY_STYLE[activeMapStyle.current.id] ?? WATERCOLOR_FIELDS;
}

/** Couleur des sillons d'une culture. */
export function furrowColor(crop: string): string {
  return lightenOrDarken(crop, FURROW_DARKENING);
}
