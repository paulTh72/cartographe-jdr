/**
 * history-step
 * Une étape de l'historique : la carte écrite en texte par `serializeForHistory`, et relue ici.
 */
import { fromPlain } from './map-reading.js';
import type { MapData } from './map.model.js';

/** Ce que remet « Annuler » : tout champ qu'une action peut changer doit être ici, sinon l'annuler ne le ramène pas. */
const RESTORED_FIELDS = [
  'cells',
  'terrainUnderFields',
  'terrainUnderWater',
  'cityRelief',
  'blockRoofColor',
  'houseRoof',
  'districtRoofs',
  'terrainUnderSquares',
  'automaticDistricts',
  'cityCenter',
  'dist',
  'deco',
  'objs',
  'paths',
  'realm',
  'realms',
  'name',
  'style',
  'lettering',
  'icons',
  'relief',
  'unknownLandsEdge',
  'lay',
  'fog',
  'party',
  'notes',
  'zones',
  'culture',
  'shade',
];

/** Les champs que remet « Annuler », lus dans une étape de l'historique ; null si elle est illisible. */
export function readHistoryStep(step: string): Partial<MapData> | null {
  const map = fromPlain(JSON.parse(step));
  return map && Object.fromEntries(RESTORED_FIELDS.map((field) => [field, map[field]]));
}
