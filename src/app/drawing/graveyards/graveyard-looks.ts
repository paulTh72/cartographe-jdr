/**
 * graveyard-looks
 * Couleurs et matières des cimetières dans chaque style de carte : herbe, allées, pierres tombales, fleurs, et les
 * formes de stèles propres au style. Le bois, l'encre et les ombres sont ceux des maisons (city-houses/house-looks).
 */
import type { TreeSpecies } from '../city-plants/plant-designs.js';
import type { PlantStyle } from '../city-plants/plant-palettes.js';

/** Formes de stèle : arrondie, en ogive, croix latine ou celtique, pierre à runes, planche, tête de mort, croix de bois. */
export type MarkerKind = 'round' | 'gothic' | 'latin' | 'celtic' | 'rune' | 'board' | 'skull' | 'woodenCross';

export interface GraveyardLook {
  grass: string;
  path: string;
  /** Terre fraîchement remuée. */
  soil: string;
  /** Trois pierres voisines, pour que deux tombes se distinguent. */
  stones: [string, string, string];
  flowers: [string, string, string];
  /** Stèles du style, dans l'ordre où elles se suivent d'une tombe à l'autre. */
  markers: MarkerKind[];
  mausoleumRoof: string;
  /** Épaisseur du contour, en part de celui des maisons : ces pièces sont petites, l'encre mangerait le dessin. */
  outlineShare: number;
  /** Style des arbres et des buissons, et les essences du cercle et du champ des croix. */
  plantStyle: PlantStyle;
  circleTree: { species: TreeSpecies; model: number };
  fieldTree: TreeSpecies;
  /** Tout est en bois et en terre : pieux au lieu des murets et des grilles, tertres au lieu des dalles. */
  isRustic?: boolean;
}

/** Réglages de chaque style, par identifiant de style. */
export const GRAVEYARD_LOOKS = {
  aquarelle: {
    grass: '#b4c48b',
    path: '#dccba4',
    soil: '#a98a66',
    stones: ['#cfc9bd', '#bcbab4', '#d8cdb6'],
    flowers: ['#c8574c', '#f3ead6', '#8a7fb0'],
    markers: ['round', 'latin', 'round', 'gothic'],
    mausoleumRoof: '#8093a3',
    outlineShare: 0.8,
    plantStyle: 'aquarelle',
    circleTree: { species: 'conifer', model: 0 },
    fieldTree: 'broadleaf',
  },
  brigandine: {
    grass: '#a9a9a5',
    path: '#d0d0cb',
    soil: '#7c7c79',
    stones: ['#e2e2de', '#cfcfca', '#d8d8d3'],
    flowers: ['#f4f4f0', '#dcdcd8', '#f4f4f0'],
    markers: ['gothic', 'celtic', 'gothic', 'round'],
    mausoleumRoof: '#777775',
    outlineShare: 0.6,
    plantStyle: 'brigandine',
    circleTree: { species: 'conifer', model: 0 },
    fieldTree: 'broadleaf',
  },
  dnd_encre: {
    grass: '#cdc696',
    path: '#e6d7ae',
    soil: '#a58a62',
    stones: ['#e2dac5', '#cfc6b1', '#d9ceb4'],
    flowers: ['#f3e6c4', '#c08e68', '#f3e6c4'],
    markers: ['rune', 'celtic', 'rune', 'round'],
    mausoleumRoof: '#b0936a',
    outlineShare: 0.62,
    plantStyle: 'dnd_encre',
    circleTree: { species: 'conifer', model: 0 },
    fieldTree: 'broadleaf',
  },
  dnd_atlas: {
    grass: '#8fae55',
    path: '#d8b479',
    soil: '#8a5f3c',
    stones: ['#b9bccb', '#a4a9bd', '#cbbfb0'],
    flowers: ['#d8483f', '#f6e6c0', '#f2bd45'],
    markers: ['round', 'latin', 'gothic', 'celtic'],
    mausoleumRoof: '#4d6fa6',
    outlineShare: 0.8,
    plantStyle: 'dnd_atlas',
    circleTree: { species: 'conifer', model: 0 },
    fieldTree: 'broadleaf',
  },
  pirate: {
    grass: '#c6b877',
    path: '#e8d5a0',
    soil: '#a87f4e',
    stones: ['#d8c79c', '#c6b385', '#cdb98c'],
    flowers: ['#b56c42', '#ecdcae', '#ecdcae'],
    markers: ['board', 'woodenCross', 'board', 'skull'],
    mausoleumRoof: '#b56c42',
    outlineShare: 0.7,
    plantStyle: 'pirate',
    circleTree: { species: 'signature', model: 1 },
    fieldTree: 'signature',
    isRustic: true,
  },
} satisfies Record<string, GraveyardLook>;
